import { randomUUID } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, realpath, rename, rm, rmdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { publishLanternwell } from './lanternwell-publish-core.mjs'
import { gcloudEnv } from './ship.mjs'
import { standardFile } from './tier-release.mjs'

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
      } finally {
        await rm(temporary, { force: true })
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

function cloudStore(bucket) {
  const address = path => 'gs://' + bucket + '/lanternwell/' + safePath(path)
  async function temporary(run) {
    const dir = await mkdtemp(join(tmpdir(), 'lanternwell-object-'))
    const file = join(dir, 'object')
    try { return await run(file) } finally {
      await rm(file, { force: true })
      await rmdir(dir)
    }
  }
  const run = (...args) => cloudCommand(['--quiet', 'storage', ...args])
  const requireOk = (result, path) => {
    if (!result.ok) throw new Error('Lanternwell storage request failed for ' + path + ': ' + result.error)
    return result.out
  }
  return {
    async get(path) {
      const url = address(path)
      const metadata = run('objects', 'describe', url, '--format=value(generation)')
      if (!metadata.ok && /HTTPError 404|not found|No URLs matched|matched no objects/i.test(metadata.error)) return null
      const generation = requireOk(metadata, path)
      if (!/^[1-9][0-9]*$/.test(generation)) throw new Error('Invalid generation for ' + path)
      return temporary(async file => {
        requireOk(run('cp', url + '#' + generation, file), path)
        return { bytes: await readFile(file), generation }
      })
    },
    async put(path, bytes, expected, immutable) {
      await temporary(async file => {
        await writeFile(file, bytes, { flag: 'wx' })
        requireOk(run('cp', file, address(path), '--if-generation-match=' + expected,
          '--content-type=' + (path.endsWith('.webp') ? 'image/webp' : 'application/json'),
          '--cache-control=' + (immutable ? 'private,max-age=31536000,immutable' : 'private,no-store')), path)
      })
    },
  }
}

async function main() {
  const { values } = parseArgs({ options: {
    candidate: { type: 'string' }, 'story-receipt': { type: 'string' }, 'art-receipt': { type: 'string' },
    'expected-previous': { type: 'string' }, 'expected-generation': { type: 'string' },
    'fixture-store': { type: 'string' }, bucket: { type: 'string' },
    select: { type: 'boolean', default: false }, 'storage-stage': { type: 'boolean', default: false },
  } })
  if (!values.candidate || !values['story-receipt'] || !values['art-receipt'] ||
    !values['expected-previous'] || !values['expected-generation'] || !!values['fixture-store'] === !!values.bucket) {
    throw new Error('Supply the candidate, both receipts, expected pointer digest or absent, expected generation, and exactly one storage target.')
  }
  if (values.select && values['storage-stage']) throw new Error('Storage-only staging cannot select a Lanternwell release.')
  const candidate = await realpath(resolve(values.candidate))
  const files = path => standardFile(candidate, safePath(path)).catch(error => {
    if (error.code === 'ENOENT') return null
    throw error
  })
  const load = async path => JSON.parse(await readFile(path, 'utf8'))
  const manifest = await load(resolve(values.candidate, 'release.json'))
  const story = await load(values['story-receipt'])
  const art = await load(values['art-receipt'])
  let store, readPublished
  if (values['fixture-store']) {
    const root = resolve(values['fixture-store'])
    await mkdir(root, { recursive: true })
    store = fixtureStore(root)
    readPublished = async path => (await store.get(path))?.bytes ?? null
  } else {
    if (values.bucket !== (process.env.STORY_BUCKET || 'uma-farm-content') ||
      !/^[a-z0-9][a-z0-9.-]*[a-z0-9]$/.test(values.bucket)) throw new Error('Use the configured Farm story bucket.')
    const token = process.env.LANTERNWELL_OWNER_TOKEN
    if (!token && !values['storage-stage']) throw new Error('Owner authentication is required for published Lanternwell readback.')
    const origin = 'https://uma-farm.web.app'
    store = cloudStore(values.bucket)
    if (token) readPublished = async path => {
      const result = await fetch(new URL('/api/lanternwell/' + safePath(path), origin), {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20000),
      })
      if (result.status === 404) return null
      if (!result.ok) throw new Error('Owner readback failed for ' + path + ': HTTP ' + result.status)
      return new Uint8Array(await result.arrayBuffer())
    }
  }
  const report = await publishLanternwell({ manifest, files, story, art, store, readPublished, select: values.select,
    expectedPrevious: values['expected-previous'] === 'absent' ? null : values['expected-previous'],
    expectedGeneration: values['expected-generation'], storageOnly: values['storage-stage'],
  })
  process.stdout.write(JSON.stringify({ target: values['fixture-store'] ? 'fixture' : 'farm', ...report }, null, 2) + '\n')
}

main().catch(error => {
  console.error(error instanceof SyntaxError ? 'Invalid Lanternwell publishing JSON.' : error.message)
  process.exitCode = 1
})
