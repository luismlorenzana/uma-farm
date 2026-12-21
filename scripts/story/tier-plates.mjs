import { createHash } from 'node:crypto'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { realGcloud } from './ship.mjs'
import { retainTierEdition } from './tier-promote.mjs'

const { parseFarmPlates, parseTierRelease, TIER_COMPATIBILITY, validateTierIndexes } = await import('../../packages/domain/src/region/tier-release.ts')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const bytesOf = value => Buffer.from(JSON.stringify(value) + '\n')
const digits = /^\d+$/
const hex = /^[a-f0-9]{64}$/
const id = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const privatePath = /(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i
const SOURCE = 'uma-platform-content'
const DESTINATION = 'uma-farm-content'
const activePath = 'regional/active.json'
const sourceIndex = 'art/universes/farm-life/index.json'
const layoutIndex = 'character-art/uma-farm/source-layout.json'
// Published art is filed by the five groups; the four older folder names stay readable until those copies are cleared.
const canonical = /^character-art\/uma-farm\/(?:uma|gen|hsr|wuwa|zzz|human|elf|devil|angel)\/base-art\/images\/[a-z0-9-]+\.[a-f0-9]{16}\.png$/
const fields = 'generation,size,md5Hash'

function artifact(stem, value) {
  const bytes = bytesOf(value), sha256 = sha(bytes)
  return { bytes, ref: { path: stem + '.' + sha256 + '.json', sha256, bytes: bytes.length } }
}

export function composeTierPlates(current, rosterJson, storyJson, selected, build) {
  const { roster } = validateTierIndexes(current, rosterJson, storyJson)
  const rows = selected.map(({ storyId, rankerId, outfit, sha256 }) => ({ storyId, rankerId, outfit, sha256 }))
  const plates = artifact('master/plates', { version: 1, plates: rows })
  const members = { ...roster, contentRevision: sha(bytesOf([current.story.sha256, current.master.sha256, plates.ref.sha256])) }
  const selection = artifact('roster/selection', members)
  const files = new Map(current.files.filter(file => !file.path.startsWith('master/plate.')).map(file => [file.path, file]))
  for (const item of selected) {
    if (!hex.test(item.sha256)) throw new Error('Expected exact Base Art SHA-256.')
    const path = 'master/plate.' + item.sha256 + '.png'
    const file = { path, sha256: item.sha256, bytes: item.bytes }
    if (files.has(path) && files.get(path).bytes !== file.bytes) throw new Error('Conflicting plate byte counts.')
    files.set(path, file)
  }
  const release = parseTierRelease({ ...current, build, compatibility: TIER_COMPATIBILITY, roster: selection.ref,
    plates: plates.ref, retained: undefined, files: [...files.values()] })
  validateTierIndexes(release, members, storyJson)
  parseFarmPlates(JSON.parse(plates.bytes), release, members)
  return { release, selection, plates, ...retainTierEdition(release, current) }
}

async function ordinary(path) {
  const actual = await realpath(resolve(path))
  if (!actual.split(/[\\/]/).some(part => part === 'content' || part === '.cache') || privatePath.test(actual)) {
    throw new Error('Use ordinary ignored Farm content for the Base Art receipt.')
  }
  return actual
}

function storage(token) {
  const base = 'https://storage.googleapis.com'
  const object = (bucket, key) => '/storage/v1/b/' + bucket + '/o/' + encodeURIComponent(key)
  const request = async (path, query, init = {}, allowMissing = false) => {
    const response = await fetch(base + path + '?' + new URLSearchParams(query), {
      ...init, signal: AbortSignal.timeout(90_000), headers: { Authorization: 'Bearer ' + token, ...init.headers },
    })
    if (allowMissing && response.status === 404) return null
    if (!response.ok) throw new Error('Farm Cloud Storage request failed with HTTP ' + response.status + '.')
    return response
  }
  const meta = async (bucket, key) => (await request(object(bucket, key), { fields }, {}, true))?.json() ?? null
  const read = async (bucket, key, generation) => Buffer.from(await (await request(object(bucket, key),
    { alt: 'media', ...(generation ? { ifGenerationMatch: generation } : {}) })).arrayBuffer())
  const write = async (key, bytes, generation) => request('/upload/storage/v1/b/' + DESTINATION + '/o',
    { uploadType: 'media', name: key, ifGenerationMatch: generation }, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bytes,
    })
  const copy = async (key, generation, destination) => {
    const path = object(SOURCE, key) + '/rewriteTo/b/' + DESTINATION + '/o/' + encodeURIComponent(destination)
    let rewriteToken
    do {
      const result = await (await request(path, { sourceGeneration: generation, ifSourceGenerationMatch: generation,
        ifGenerationMatch: '0', ...(rewriteToken ? { rewriteToken } : {}) }, { method: 'POST' })).json()
      if (result.done) return
      rewriteToken = result.rewriteToken
      if (!rewriteToken) throw new Error('Missing Farm plate transfer continuation.')
    } while (rewriteToken)
  }
  return { meta, read, write, copy }
}

async function parallel(rows, limit, run) {
  const output = new Array(rows.length)
  let i = 0
  const workers = await Promise.allSettled(Array.from({ length: Math.min(rows.length, limit) }, async () => {
    while (i < rows.length) {
      const index = i++
      output[index] = await run(rows[index])
    }
  }))
  for (const worker of workers) if (worker.status === 'rejected') throw worker.reason
  return output
}

async function main() {
  const options = new Map(process.argv.slice(2).map(arg => {
    const at = arg.indexOf('=')
    return at === -1 ? [arg, ''] : [arg.slice(0, at), arg.slice(at + 1)]
  }))
  const generation = options.get('--expect-generation'), build = options.get('--build') ?? 'development'
  if (!digits.test(generation ?? '') || !options.get('--source') || !options.get('--out')) {
    throw new Error('Use --source=<verified normal source receipt> --out=<ignored directory> --expect-generation=<generation>.')
  }
  const promote = options.has('--promote')
  if (promote && (!/^[a-f0-9]{40}$/.test(build) || !hex.test(options.get('--expect-plates') ?? ''))) {
    throw new Error('Farm promotion needs the deployed --build and the staged --expect-plates digest.')
  }
  const receipt = JSON.parse(await readFile(await ordinary(options.get('--source')), 'utf8'))
  const pins = new Map(receipt.sourceIndexMetadata.map(ref => [ref.key, ref]))
  const auth = realGcloud(['auth', 'print-access-token'])
  if (!auth.ok || !auth.stdout.trim()) throw new Error('Farm content authentication unavailable.')
  const cloud = storage(auth.stdout.trim())
  const active = parseTierRelease(JSON.parse(await cloud.read(DESTINATION, activePath, generation)))
  const readRegional = async ref => {
    const bytes = await cloud.read(DESTINATION, 'regional/' + ref.path)
    if (sha(bytes) !== ref.sha256 || bytes.length !== ref.bytes) throw new Error('Pinned regional JSON has different bytes.')
    return JSON.parse(bytes)
  }
  const readSource = async key => {
    const ref = pins.get(key)
    if (!ref || !digits.test(ref.generation) || !hex.test(ref.sha256)) throw new Error('The standard Farm source receipt is incomplete.')
    const bytes = await cloud.read(SOURCE, key, ref.generation)
    if (sha(bytes) !== ref.sha256) throw new Error('The standard Farm source index changed.')
    return JSON.parse(bytes)
  }
  const selection = receipt.selectedEntries.filter(row => row.storyId !== null)
  if (!selection.length || new Set(selection.map(row => row.id)).size !== selection.length ||
      selection.some(row => !id.test(row.id) || !canonical.test(row.canonicalPath) || !hex.test(row.sha256))) {
    throw new Error('The art selection needs exact canonical Farm keys.')
  }
  const catalogPaths = [...new Set(selection.map(row => row.canonicalPath.replace(/\/images\/[^/]+$/, '/index.json')))]
  const [roster, story, looks, layout, catalogs] = await Promise.all([
    readRegional(active.roster), readRegional(active.story), readSource(sourceIndex), readSource(layoutIndex),
    parallel(catalogPaths, 5, readSource),
  ])
  const earlier = new Map(looks.looks.map(row => [row.id, row]))
  const aliases = new Map(layout.moves.map(row => [row.from, row]))
  const assets = new Map(catalogs.flatMap(catalog => catalog.assets.map(row => ['character-art/' + row.path, row])))
  const selected = await parallel(selection, 12, async row => {
    const look = earlier.get(row.id), asset = assets.get(row.canonicalPath)
    const sourcePath = 'images/' + row.id + '.' + row.sha256.slice(0, 16) + '.png'
    const alias = aliases.get('art/universes/farm-life/' + sourcePath)
    if (look?.path !== sourcePath || look.sha256 !== row.sha256 || look.outfit !== row.slot || look.category ||
        (look.kind !== undefined && look.kind !== 'look') ||
        alias?.to !== row.canonicalPath || alias.sha256 !== row.sha256 || alias.bytes !== look.bytes ||
        asset?.actorId !== row.rankerId || asset.sha256 !== row.sha256 || asset.bytes !== look.bytes) {
      throw new Error('The Farm source no longer verifies this exact Base Art slot.')
    }
    const source = await cloud.meta(SOURCE, row.canonicalPath)
    if (!source?.md5Hash || !digits.test(source.generation) || Number(source.size) !== asset.bytes) {
      throw new Error('The canonical standard Base Art object is missing or changed.')
    }
    return { storyId: row.storyId, rankerId: row.rankerId, outfit: row.slot, sha256: row.sha256,
      bytes: asset.bytes, path: row.canonicalPath, generation: source.generation, md5: source.md5Hash }
  })
  const stage = composeTierPlates(active, roster, story, selected, build)
  const { plates, pointer, snapshot } = stage
  const target = resolve(options.get('--out'))
  if (!target.split(/[\\/]/).some(part => part === 'content' || part === '.cache') || privatePath.test(target)) {
    throw new Error('Stage the Farm cutover in ordinary ignored content.')
  }
  await mkdir(target, { recursive: true })
  const out = await ordinary(target)
  await writeFile(resolve(out, 'plate-cutover.json'), bytesOf({
    expectedGeneration: generation, candidate: pointer, sourcePins: [...pins.values()], selected,
  }))
  console.log(JSON.stringify({ plates: selected.length, actors: new Set(selected.map(row => row.storyId)).size,
    plateSha256: plates.ref.sha256, edition: pointer.roster.sha256, story: pointer.story.sha256, master: pointer.master.sha256 }))
  if (!promote) return
  if (!snapshot || plates.ref.sha256 !== options.get('--expect-plates')) throw new Error('Farm promotion differs from the staged plate selection.')
  const health = await fetch('https://uma-farm.web.app/api/health', { signal: AbortSignal.timeout(25_000), cache: 'no-store' })
  if (!health.ok || (await health.json()).build !== build) throw new Error('The plate reader build is not deployed.')
  for (const key of [sourceIndex, layoutIndex, ...catalogPaths]) {
    if ((await cloud.meta(SOURCE, key))?.generation !== pins.get(key)?.generation) throw new Error('The approved Farm source moved during staging.')
  }
  const distinct = new Map(selected.map(row => [row.sha256, row]))
  await parallel([...distinct.values()], 12, async row => {
    const key = 'regional/master/plate.' + row.sha256 + '.png'
    let found = await cloud.meta(DESTINATION, key)
    if (!found) {
      await cloud.copy(row.path, row.generation, key)
      found = await cloud.meta(DESTINATION, key)
    }
    if (found?.md5Hash !== row.md5 || Number(found.size) !== row.bytes) throw new Error('A regional Base Art plate failed storage readback.')
  })
  for (const { ref, bytes } of [stage.selection, plates, snapshot]) {
    const key = 'regional/' + ref.path
    if (!(await cloud.meta(DESTINATION, key))) await cloud.write(key, bytes, '0')
    if (sha(await cloud.read(DESTINATION, key)) !== ref.sha256) throw new Error('A staged Farm descriptor failed readback.')
  }
  const published = bytesOf(pointer)
  await cloud.write(activePath, published, generation)
  const live = await cloud.read(DESTINATION, activePath)
  if (sha(live) !== sha(published)) throw new Error('The selected Farm release failed readback.')
  console.log(JSON.stringify({ promoted: true, pointerSha256: sha(live), generation: (await cloud.meta(DESTINATION, activePath)).generation,
    verifiedImages: distinct.size, archived: snapshot.ref.edition }))
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
