import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdir, readFile, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { FARM_ORIGIN, verifyLanternwellOperatorRuntime } from './lanternwell-operator.mjs'
import { publishLanternwell } from './lanternwell-publish-core.mjs'
import { gcloudEnv } from './ship.mjs'
import { standardFile } from './tier-release.mjs'
import { DERIVED_VISUALS_FILE, parseDerivedVisuals } from '../../packages/domain/src/story/derived-visuals.ts'
import { FARM_STANDARD_SPLASH_RETIREMENT_PATH, parseStandardSplashRetirement } from '../../packages/domain/src/story/splash-retirement.ts'

const optionalFile = path => readFile(path).catch(error => {
  if (error.code === 'ENOENT') return null
  throw error
})
const allowed = /^(?:release\.json|catalog\.json|rehearsal(?:-release)?\.json|(?:book|pointer)\.[a-f0-9]{64}\.json|asset\.[a-f0-9]{64}\.webp)$/
function safePath(path) {
  if (!allowed.test(path)) throw new Error('Invalid Lanternwell object name.')
  return path
}

function fixtureStore(root) {
  const file = path => join(root, safePath(path) + '.fixture')
  const get = async path => {
    const raw = await optionalFile(file(path))
    if (!raw) return null
    const row = JSON.parse(raw)
    return { generation: row.generation, bytes: Buffer.from(row.bytes, 'base64') }
  }
  return {
    get,
    async put(path, bytes, expected) {
      const lock = file(path) + '.lock'
      await mkdir(lock)
      const temporary = file(path) + '.' + randomUUID()
      try {
        const before = await get(path)
        if ((before?.generation ?? '0') !== expected) throw new Error('Fixture storage generation precondition failed.')
        const generation = (BigInt(expected) + 1n).toString()
        await writeFile(temporary, JSON.stringify({ generation, bytes: bytes.toString('base64') }), { flag: 'wx' })
        await rename(temporary, file(path))
        return generation
      } finally {
        await rm(temporary, { force: true })
        await rmdir(lock)
      }
    },
    async remove(path, expected) {
      const lock = file(path) + '.lock'
      await mkdir(lock)
      try {
        if ((await get(path))?.generation !== expected) throw new Error('Fixture rollback generation precondition failed.')
        await rm(file(path))
      } finally {
        await rmdir(lock)
      }
    },
  }
}

function cloudCommand(args) {
  const env = gcloudEnv()
  let result
  if (process.platform === 'win32') {
    // Send arguments as data instead of interpolating paths into a command line.
    const command = Buffer.from('$lwArgs = ConvertFrom-Json $env:LANTERNWELL_CLOUD_ARGS; & gcloud.cmd @lwArgs; exit $LASTEXITCODE', 'utf16le').toString('base64')
    result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', command], {
      encoding: 'utf8', env: { ...env, LANTERNWELL_CLOUD_ARGS: JSON.stringify(args) }, windowsHide: true,
    })
  } else result = spawnSync('gcloud', args, { encoding: 'utf8', env })
  if (result.error) throw result.error
  return { ok: result.status === 0, out: result.stdout?.trim() ?? '', error: result.stderr?.trim() ?? '' }
}

export function cloudStorage(bucket, token) {
  const request = (path, method = 'GET', headers = {}, body) => fetch('https://storage.googleapis.com' + path, {
    method, headers: { Authorization: 'Bearer ' + token, ...headers }, body, redirect: 'error', signal: AbortSignal.timeout(30000),
  })
  const readObject = async (name, generation) => {
    const prefix = '/storage/v1/b/' + bucket + '/o/' + encodeURIComponent(name)
    const suffix = generation ? '&generation=' + generation : ''
    const result = await request(prefix + '?alt=media' + suffix)
    if (result.status === 404) return null
    if (!result.ok) throw new Error('Lanternwell storage read failed for ' + name + ': HTTP ' + result.status)
    const revision = result.headers.get('x-goog-generation')
    if (!revision || !/^[1-9][0-9]*$/.test(revision) || generation && revision !== generation) {
      throw new Error('Invalid storage generation for ' + name)
    }
    return { bytes: Buffer.from(await result.arrayBuffer()), generation: revision }
  }
  return {
    readObject,
    get: path => readObject('lanternwell/' + safePath(path)),
    async put(path, bytes, expected, immutable) {
      const name = 'lanternwell/' + safePath(path)
      const contentType = path.endsWith('.webp') ? 'image/webp' : 'application/json'
      const boundary = 'farm-' + randomUUID()
      const metadata = { name, contentType, cacheControl: immutable ? 'private,max-age=31536000,immutable' : 'private,no-store' }
      const multipart = Buffer.concat([
        Buffer.from('--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
          JSON.stringify(metadata) + '\r\n--' + boundary + '\r\nContent-Type: ' + contentType + '\r\n\r\n'),
        bytes, Buffer.from('\r\n--' + boundary + '--\r\n'),
      ])
      const result = await request('/upload/storage/v1/b/' + bucket + '/o?uploadType=multipart&ifGenerationMatch=' + expected,
        'POST', { 'Content-Type': 'multipart/related; boundary=' + boundary }, multipart)
      if (!result.ok) throw new Error('Lanternwell conditional write failed for ' + path + ': HTTP ' + result.status)
      const { generation } = await result.json()
      if (typeof generation !== 'string' || !/^[1-9][0-9]*$/.test(generation)) {
        throw new Error('Cloud Storage did not confirm the written generation for ' + path)
      }
      return generation
    },
    async remove(path, expected) {
      const name = encodeURIComponent('lanternwell/' + safePath(path))
      const result = await request('/storage/v1/b/' + bucket + '/o/' + name + '?ifGenerationMatch=' + expected, 'DELETE')
      if (!result.ok) throw new Error('Lanternwell conditional rollback failed for ' + path + ': HTTP ' + result.status)
    },
  }
}

function storageToken() {
  const result = cloudCommand(['--quiet', 'auth', 'print-access-token'])
  if (!result.ok || !result.out) throw new Error('Scoped Farm storage authentication is unavailable.')
  return result.out
}

async function main() {
  const { values } = parseArgs({ options: {
    candidate: { type: 'string' }, 'story-receipt': { type: 'string' }, 'art-receipt': { type: 'string' },
    'derived-neutral-receipt': { type: 'string' }, 'derived-neutral-proofs': { type: 'string' },
    'expected-previous': { type: 'string' }, 'expected-generation': { type: 'string' },
    'fixture-store': { type: 'string' }, bucket: { type: 'string' }, 'deployed-build': { type: 'string' },
    select: { type: 'boolean', default: false }, 'storage-stage': { type: 'boolean', default: false },
  } })
  if (!values.candidate || !values['story-receipt'] || !values['art-receipt'] ||
    !values['expected-previous'] || !values['expected-generation'] || !!values['fixture-store'] === !!values.bucket) {
    throw new Error('Supply the candidate, both receipts, expected pointer digest or absent, expected generation, and exactly one storage target.')
  }
  if (values.select && values['storage-stage']) throw new Error('Storage-only staging cannot select a Lanternwell release.')
  if (!!values['derived-neutral-receipt'] !== !!values['derived-neutral-proofs']) {
    throw new Error('Supply both the derived Neutral receipt and its private proof directory.')
  }
  const candidate = await realpath(resolve(values.candidate))
  const files = path => standardFile(candidate, safePath(path)).catch(error => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  const load = async path => JSON.parse(await readFile(path, 'utf8'))
  const manifest = await load(resolve(values.candidate, 'release.json'))
  const story = await load(values['story-receipt'])
  const art = await load(values['art-receipt'])
  const proofDir = values['derived-neutral-proofs'] && await realpath(resolve(values['derived-neutral-proofs']))
  const derivedNeutral = proofDir ? {
    receipt: await load(values['derived-neutral-receipt']),
    readProof: path => standardFile(proofDir, path),
  } : undefined
  let store, readPublished, confirmRuntime, retiredAssets, retiredVisuals, splashRetirement, confirmVisualPolicy
  if (values['fixture-store']) {
    const root = resolve(values['fixture-store'])
    await mkdir(root, { recursive: true })
    store = fixtureStore(root)
    if (derivedNeutral) derivedNeutral.readIndex = generation => standardFile(proofDir, 'farm-art.' + generation + '.json')
  } else {
    if (values.bucket !== (process.env.STORY_BUCKET || 'uma-farm-content') ||
      !/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(values.bucket)) throw new Error('Use the configured Farm story bucket.')
    const token = process.env.LANTERNWELL_OWNER_TOKEN
    if (values.select && !/^[a-f0-9]{40}$/.test(values['deployed-build'] ?? '')) {
      throw new Error('Supply --deployed-build for the exact production Farm release.')
    }
    if (values['deployed-build']) confirmRuntime = () =>
      verifyLanternwellOperatorRuntime({ expectedBuild: values['deployed-build'], release: manifest.release })
    const access = storageToken()
    store = cloudStorage(values.bucket, access)
    const pointers = ['lanternwell/' + DERIVED_VISUALS_FILE, FARM_STANDARD_SPLASH_RETIREMENT_PATH]
    const policies = await Promise.all(pointers.map(key => store.readObject(key)))
    const derived = policies[0] && parseDerivedVisuals(JSON.parse(policies[0].bytes), 'lanternwell')
    const splashPolicy = policies[1]
    if (!splashPolicy) throw new Error('Farm standard splash policy is missing.')
    splashRetirement = parseStandardSplashRetirement(JSON.parse(splashPolicy.bytes))
    retiredVisuals = derived?.retired
    retiredAssets = release => new Set([
      ...(derived?.pins.has(release) ? derived.retired : []),
      ...(splashRetirement?.lanternwellBooks.has(release) ? splashRetirement.lanternwell : []),
    ])
    confirmVisualPolicy = async () => {
      const latest = await Promise.all(pointers.map(key => store.readObject(key)))
      if (latest.some((row, i) => row?.generation !== policies[i]?.generation)) {
        throw new Error('Farm visual retirement changed during Lanternwell publication.')
      }
    }
    if (derivedNeutral) {
      const standard = cloudStorage('uma-platform-content', access)
      derivedNeutral.readIndex = async generation =>
        (await standard.readObject('art/universes/farm-life/index.json', generation))?.bytes
    }
    if (token) readPublished = async path => {
      const result = await fetch(new URL('/api/lanternwell/' + safePath(path), FARM_ORIGIN), {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20000),
      })
      if (result.status === 404) return null
      if (!result.ok) throw new Error('Owner readback failed for ' + path + ': HTTP ' + result.status)
      return new Uint8Array(await result.arrayBuffer())
    }
  }
  const report = await publishLanternwell({ manifest, files, story, art, derivedNeutral, store, readPublished, confirmRuntime,
    retiredAssets, retiredVisuals, splashRetirement, confirmVisualPolicy, select: values.select,
    expectedPrevious: values['expected-previous'] === 'absent' ? null : values['expected-previous'],
    expectedGeneration: values['expected-generation'], storageOnly: values['storage-stage'],
  })
  process.stdout.write(JSON.stringify({ target: values['fixture-store'] ? 'fixture' : 'farm', ...report }, null, 2) + '\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error instanceof SyntaxError ? 'Invalid Lanternwell publishing JSON.' : error.message)
    process.exitCode = 1
  })
}
