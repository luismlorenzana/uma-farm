
import { createHash } from 'node:crypto'
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { realGcloud } from './ship.mjs'

const { parseTierRelease, tierFiles, validateTierIndexes } = await import('../../packages/domain/src/region/tier-release.ts')
const { nightRetirementPath, outingRetirementPath, parseNightRetirement } = await import('../../packages/domain/src/region/tier-night-retirement.ts')
const { withoutNumberedNightPortraits, withoutNumberedNightScenes, withoutRetiredOutingPortraits, withoutRetiredOutingScenes,
  withoutStandaloneNightWalking } = await import('../../packages/domain/src/story/farm-base-art.ts')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const encode = value => Buffer.from(JSON.stringify(value) + '\n')
const hex = /^[a-f0-9]{64}$/
const digits = /^\d+$/
const picture = /\.(?:webp|png)$/
const supported = /^master\/object\.[a-f0-9]{64}\.(?:webp|png)$/
const privatePath = /(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i
const activeKey = 'active.json'
const bucket = 'uma-farm-content'
const base = 'https://storage.googleapis.com'
const host = 'https://uma-farm.web.app'
const region = path => 'regional/' + path

function collectStrings(value, strings) {
  if (typeof value === 'string') strings.add(value)
  else if (value && typeof value === 'object') for (const item of Object.values(value)) collectStrings(item, strings)
  return strings
}

function logicalObject(file) {
  return 'master/object.' + file.sha256 + file.path.slice(file.path.lastIndexOf('.'))
}

async function parallel(items, count, run) {
  let next = 0, failed = false
  const values = new Array(items.length)
  const workers = await Promise.allSettled(Array.from({ length: Math.min(items.length, count) }, async () => {
    while (!failed && next < items.length) {
      const i = next++
      try { values[i] = await run(items[i]) } catch (error) { failed = true; throw error }
    }
  }))
  for (const worker of workers) if (worker.status === 'rejected') throw worker.reason
  return values
}

/** All live logical paths are a veto, including aliases of the same content-addressed PNG or WebP. */
export async function planNightDetachment(releases, readFile) {
  return planDetachment(releases, readFile, [
    ['dialoguePortraits', withoutNumberedNightPortraits],
    ['illustrations', withoutNumberedNightScenes],
    ['characterSprites', withoutStandaloneNightWalking],
  ])
}

export async function planOutingDetachment(releases, readFile) {
  return planDetachment(releases, readFile, [
    ['dialoguePortraits', withoutRetiredOutingPortraits],
    ['illustrations', withoutRetiredOutingScenes],
  ])
}

async function planDetachment(releases, readFile, families) {
  const allowed = new Map(releases.flatMap(tierFiles).map(file => [file.path, file]))
  const required = new Map()
  const possible = new Map()
  const references = new Map()
  const jsonByDigest = new Map()
  const json = file => {
    if (!file || privatePath.test(file.path)) throw new Error('Expected a standard Valley metadata file.')
    if (!jsonByDigest.has(file.sha256)) jsonByDigest.set(file.sha256, readFile(file))
    return jsonByDigest.get(file.sha256)
  }
  const masters = [...new Map(releases.map(release => [release.master.sha256, release.master])).values()]
  for (const master of masters) {
    const manifest = await json(master)
    const logical = new Map(manifest.files.map(entry => [entry.path, entry]))
    const projected = new Map()
    if (manifest.art) {
      const index = await json(allowed.get(logicalObject(logical.get(manifest.art))))
      for (const [family, projection] of families) {
        for (const [actor, path] of Object.entries(index[family] ?? {})) {
          if (projected.has(path)) throw new Error('A Valley descriptor is shared by renderer families.')
          projected.set(path, { actor, family, projection })
        }
      }
    }
    const retired = new Set(), stillRead = new Set()
    const docs = [...logical.values()].filter(file => file.path.endsWith('.json'))
    await parallel(docs, 24, async file => {
      const raw = await json(allowed.get(logicalObject(file)))
        const binding = projected.get(file.path)
        const surviving = collectStrings(binding ? binding.projection(raw) : raw, new Set())
      for (const value of surviving) stillRead.add(value)
        if (binding) for (const value of collectStrings(raw, new Set())) {
          const replaced = logical.get(value)
          if (!picture.test(value) || !replaced || surviving.has(value)) continue
          retired.add(value)
          const key = logicalObject(replaced)
          const uses = references.get(key) ?? []
          uses.push({ master: master.sha256, actor: binding.actor, family: binding.family, logical: value })
          references.set(key, uses)
      }
    })
    for (const file of logical.values()) {
      if (!picture.test(file.path)) continue
      const key = logicalObject(file), physical = allowed.get(key)
      if (!supported.test(key) || !physical || physical.bytes !== file.bytes) throw new Error('Valley media is outside the scoped release.')
      if (retired.has(file.path)) possible.set(key, physical)
      if (!retired.has(file.path) || stillRead.has(file.path)) {
        const uses = required.get(key) ?? []
        uses.push({ master: master.sha256, logical: file.path, survivingReference: stillRead.has(file.path) })
        required.set(key, uses)
      }
    }
  }
  const files = [...possible.values()].filter(entry => !required.has(entry.path)).sort((a, b) => a.path.localeCompare(b.path))
  const heldFiles = [...possible.values()].flatMap(file => {
    const uses = required.get(file.path)
    return uses ? [{ ...file, uses }] : []
  })
  return { files, allowed, held: heldFiles.length, heldFiles, references }
}

function remote(token) {
  const path = key => '/storage/v1/b/' + bucket + '/o/' + encodeURIComponent(region(key))
  const ask = async (path, params, options = {}, missing = false) => {
    const url = base + path + '?' + new URLSearchParams(params)
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(40_000),
      headers: { Authorization: 'Bearer ' + token, ...options.headers } })
    if (response.status === 404 && missing) return null
    if (!response.ok) throw new Error('Valley retirement storage request failed with HTTP ' + response.status + '.')
    return response
  }
  const metadata = async key => (await ask(path(key), { fields: 'generation,size' }, {}, true))?.json() ?? null
  const read = async (key, generation) => Buffer.from(await (await ask(path(key),
    { alt: 'media', ...(generation ? { ifGenerationMatch: generation } : {}) })).arrayBuffer())
  const upload = (key, bytes) => ask('/upload/storage/v1/b/' + bucket + '/o',
    { uploadType: 'media', name: region(key), ifGenerationMatch: '0' },
    { method: 'POST', body: bytes, headers: { 'Content-Type': 'application/json' } })
  const remove = (key, generation) => ask(path(key), { ifGenerationMatch: generation }, { method: 'DELETE' }, true)
  const media = async () => {
    const seen = new Map()
    let pageToken
    do {
      const { items = [], nextPageToken } = await (await ask('/storage/v1/b/' + bucket + '/o',
        { prefix: 'regional/master/object.', fields: 'nextPageToken,items(name,generation,size,md5Hash,crc32c)',
          maxResults: '1000', ...(pageToken ? { pageToken } : {}) })).json()
      for (const item of items) seen.set(item.name.slice('regional/'.length), item)
      pageToken = nextPageToken
    } while (pageToken)
    return seen
  }
  return { metadata, read, upload, remove, media }
}

async function main() {
  const argv = new Map(process.argv.slice(2).map(arg => {
    const at = arg.indexOf('=')
    return at < 0 ? [arg, ''] : [arg.slice(0, at), arg.slice(at + 1)]
  }))
  const outOption = argv.get('--out'), generation = argv.get('--expect-generation'), build = argv.get('--build')
  const apply = argv.has('--apply'), retire = argv.has('--retire'), expected = argv.get('--expect-sidecar')
  const scope = argv.get('--scope') ?? 'night'
  if (!['night', 'outings'].includes(scope) || !outOption || !digits.test(generation ?? '') ||
      ((apply || retire) && (!/^[a-f0-9]{40}$/.test(build ?? '') || !hex.test(expected ?? '')))) {
    throw new Error('Use --out=<ignored-content> --expect-generation=<generation>. For --apply or --retire include --build and --expect-sidecar.')
  }
  const out = resolve(outOption)
  const ordinary = path => path.split(/[\\/]/).some(part => part === 'content' || part === '.cache') && !privatePath.test(path)
  if (!ordinary(out)) throw new Error('Expected an ordinary ignored content directory.')
  await mkdir(out, { recursive: true })
  if (!ordinary(await realpath(out))) throw new Error('The retirement receipt left ordinary ignored content.')
  const signed = realGcloud(['auth', 'print-access-token'])
  if (!signed.ok || !signed.stdout.trim()) throw new Error('Farm content authentication unavailable.')
  const cloud = remote(signed.stdout.trim())
  const raw = await cloud.read(activeKey, generation)
  const fingerprint = sha(raw), active = parseTierRelease(JSON.parse(raw))
  const verify = async file => {
    const bytes = await cloud.read(file.path)
    if (bytes.length !== file.bytes || sha(bytes) !== file.sha256) throw new Error('An immutable Valley index differs from its fingerprint.')
    return JSON.parse(bytes)
  }
  const releases = [active, ...await parallel(active.retained ?? [], 5, async ref => {
    const release = parseTierRelease(await verify(ref))
    if (release.roster.sha256 !== ref.edition) throw new Error('A Valley snapshot differs from its save pin.')
    return release
  })]
  for (const release of releases) {
    validateTierIndexes(release, await verify(release.roster), await verify(release.story))
  }
  const outings = scope === 'outings'
  const plan = await (outings ? planOutingDetachment : planNightDetachment)(releases, verify)
  if (!plan.files.length) {
    const report = { scope, fingerprint, generation, optional: 0, held: plan.held }
    await writeFile(resolve(out, scope + '-detachment.json'), encode({ ...report, eligible: [], heldFiles: plan.heldFiles }))
    console.log(JSON.stringify(report))
    return
  }
  const sidecar = { version: 1, activeSha256: fingerprint, files: plan.files }
  parseNightRetirement(sidecar, fingerprint, plan.allowed)
  const bytes = encode(sidecar), sidecarSha256 = sha(bytes)
  const key = (outings ? outingRetirementPath : nightRetirementPath)(fingerprint)
  const otherKey = (outings ? nightRetirementPath : outingRetirementPath)(fingerprint)
  const observed = await cloud.media()
  const eligible = plan.files.flatMap(file => {
    const meta = observed.get(file.path)
    if (!meta) return []
    if (Number(meta.size) !== file.bytes || !digits.test(meta.generation)) throw new Error('An obsolete standard object differs from its retained envelope.')
    return [{ ...file, generation: meta.generation, md5Hash: meta.md5Hash, crc32c: meta.crc32c,
      ...(outings && { bindings: plan.references.get(file.path) }) }]
  })
  const report = { scope, fingerprint, generation, sidecarSha256, optional: plan.files.length, held: plan.held, live: eligible.length,
    retained: releases.slice(1).map(row => row.roster.sha256) }
  await verifyActiveGeneration()
  await writeFile(resolve(out, scope + '-detachment.json'), encode({ ...report, sidecar, eligible, heldFiles: plan.heldFiles }))
  console.log(JSON.stringify(report))
  if (!apply && !retire) return
  if (expected !== sidecarSha256) throw new Error('The exact Valley sidecar differs from its staged receipt.')
  const ready = async () => {
    const get = path => fetch(host + path, { signal: AbortSignal.timeout(25_000), cache: 'no-store' })
    const valley = await get('/api/ready/valley')
    const response = valley.status === 404 ? await get('/api/ready') : valley
    if (!response.ok) throw new Error('The hosted Farm archive reader is unavailable.')
    const health = await response.json()
    if (health.build !== build || health.regional !== true) throw new Error('The exact archive-safe Farm reader is not deployed.')
    return health.retiredStandardVisuals
  }
  async function verifyActiveGeneration() {
    if ((await cloud.metadata(activeKey))?.generation !== generation) throw new Error('The active Valley edition changed during retirement.')
  }
  await ready()
  await verifyActiveGeneration()
  if (apply && !(await cloud.metadata(key))) await cloud.upload(key, bytes)
  if (sha(await cloud.read(key)) !== sidecarSha256) throw new Error('The published Valley sidecar differs from its staged bytes.')
  const detached = new Set(plan.files.map(file => file.path))
  if (await cloud.metadata(otherKey)) {
    const other = parseNightRetirement(JSON.parse(await cloud.read(otherKey)), fingerprint, plan.allowed)
    for (const path of other) detached.add(path)
  }
  let cold = false
  for (let attempt = 0; attempt < 12; ++attempt) {
    if (await ready() === detached.size) { cold = true; break }
    await new Promise(done => setTimeout(done, 1500))
  }
  if (!cold) throw new Error('The hosted reader has not verified the cold Valley archives and this detachment.')
  if (retire) {
    for (let at = 0; at < eligible.length; at += 128) {
      await verifyActiveGeneration()
      await parallel(eligible.slice(at, at + 128), 16, row => cloud.remove(row.path, row.generation))
    }
    await verifyActiveGeneration()
    const remaining = await cloud.media()
    if (plan.files.some(file => remaining.has(file.path))) throw new Error('Some exact detached standard objects remain live.')
    if (await ready() !== detached.size) throw new Error('The hosted archive check did not survive the retirement.')
    await writeFile(resolve(out, scope + '-retired-production.json'), encode({ ...report, removed: eligible.length, live: 0, hostedCold: true }))
  }
  console.log(JSON.stringify({ hostedCold: true, detached: plan.files.length, removed: retire ? eligible.length : 0 }))
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
