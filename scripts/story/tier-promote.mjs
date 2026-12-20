// No writes unless --promote and the staged build plus the expected cloud generation are named.
import { createHash } from 'node:crypto'
import { mkdtemp, realpath, rmdir, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { realGcloud } from './ship.mjs'
import { standardFile } from './tier-release.mjs'
import { parseStandardSplashRetirement, SPLASH_RETIREMENT_FILE, usesRetiredSplash } from '../../packages/domain/src/story/splash-retirement.ts'

const { parseTierRelease, TIER_COMPATIBILITY, TIER_POINTER, tierFiles, validateTierIndexes } = await import('../../packages/domain/src/region/tier-release.ts')
const { checkTierAddition } = await import('../../packages/domain/src/region/tier.ts')
const PREFIX = 'gs://uma-farm-content/regional/'
const sum = (bytes, algorithm = 'sha256', encoding = 'hex') => createHash(algorithm).update(bytes).digest(encoding)
const json = bytes => JSON.parse(bytes.toString('utf8'))
const options = new Map(process.argv.slice(2).map(arg => {
  const i = arg.indexOf('=')
  return i < 0 ? [arg, ''] : [arg.slice(0, i), arg.slice(i + 1)]
}))
const cmd = args => {
  const result = realGcloud(args)
  if (!result.ok) throw new Error('Cloud verification or upload failed: ' + result.stderr.trim().split(/\r?\n/)[0])
  return result.stdout
}
const md5At = raw => raw.md5_hash ?? raw.md5Hash
function describe(path) {
  const result = realGcloud(['storage', 'objects', 'describe', PREFIX + path, '--format=json'])
  if (result.ok) return JSON.parse(result.stdout)
  if (/matched no objects|no urls matched|\b404\b/i.test(result.stderr)) return null
  throw new Error('Cannot verify the current Farm object generation.')
}

export function retainTierEdition(release, current) {
  const retained = current?.retained ?? []
  if (!current || current.roster.sha256 === release.roster.sha256) {
    return { pointer: parseTierRelease({ ...release, retained }), snapshot: null }
  }
  const bytes = Buffer.from(JSON.stringify({ ...current, retained: undefined }))
  const sha256 = sum(bytes)
  const ref = { path: `editions/snapshot.${sha256}.json`, sha256, bytes: bytes.length, edition: current.roster.sha256 }
  return { pointer: parseTierRelease({ ...release, retained: [ref, ...retained] }), snapshot: { ref, bytes } }
}

async function main() {
  const candidate = options.get('--candidate')
  if (!candidate) throw new Error('Use --candidate=<staged directory> for a local readback.')
  const root = await realpath(resolve(candidate))
  const pointer = await standardFile(root, TIER_POINTER)
  const release = parseTierRelease(json(pointer))
  if (release.retained?.length) throw new Error('The promoter derives retained editions from the active Farm release.')
  const verification = new Map()
  const files = tierFiles(release)
  for (let at = 0; at < files.length; at += 24) {
    const checks = await Promise.all(files.slice(at, at + 24).map(async entry => {
      const bytes = await standardFile(root, entry.path)
      if (bytes.length !== entry.bytes || sum(bytes) !== entry.sha256) throw new Error('Staged bytes changed: ' + entry.path)
      return [entry.path, sum(bytes, 'md5', 'base64')]
    }))
    for (const [path, checksum] of checks) verification.set(path, checksum)
  }
  const { roster } = validateTierIndexes(release, json(await standardFile(root, release.roster.path)), json(await standardFile(root, release.story.path)))
  console.log(`Verified ${roster.tiers.join(', ')} for ${release.build}. ${verification.size} immutable objects.`)
  if (!options.has('--promote')) return
  const generation = options.get('--expect-generation')
  if (release.build === 'development' || options.get('--deployed-build') !== release.build || !/^\d+$/.test(generation ?? '')) {
    throw new Error('Promotion needs the deployed build and expected pointer generation. Development candidates stay local.')
  }
  if (release.compatibility !== TIER_COMPATIBILITY) throw new Error('Stage this edition with the morning cutover release protocol.')
  const active = describe(TIER_POINTER)
  if ((String(active?.generation ?? '0')) !== generation) throw new Error('The active Farm release changed.')
  const current = active ? parseTierRelease(JSON.parse(cmd(['storage', 'cat', PREFIX + TIER_POINTER + '#' + generation]))) : null
  const splash = describe(SPLASH_RETIREMENT_FILE)
  if (splash) {
    const policy = parseStandardSplashRetirement(JSON.parse(cmd(['storage', 'cat', PREFIX + SPLASH_RETIREMENT_FILE + '#' + splash.generation])))
    const master = json(await standardFile(root, release.master.path))
    if ([...files, ...master.files.map(file => ({ ...file, sourceSha256: file.sourceSha256 ?? file.wardrobeSourceSha256 }))]
      .some(file => usesRetiredSplash(policy, 'valley', file))) throw new Error('A new Valley release cannot publish an exact retired normal splash.')
  }
  if (current) {
    const previous = Buffer.from(cmd(['storage', 'cat', PREFIX + current.roster.path]), 'utf8')
    if (sum(previous) !== current.roster.sha256) throw new Error('The active roster differs from its published digest.')
    checkTierAddition(json(previous), roster)
  }
  const next = retainTierEdition(release, current)
  for (const [path, checksum] of verification) {
    if (!describe(path)) {
      const type = path.endsWith('.json') ? 'application/json' : path.endsWith('.png') ? 'image/png' : 'image/webp'
      cmd(['storage', 'cp', '--if-generation-match=0', '--cache-control=private,max-age=31536000,immutable',
        '--content-type=' + type, resolve(root, path), PREFIX + path])
    }
    if (md5At(describe(path) ?? {}) !== checksum) throw new Error('Published object differs from its verified bytes.')
  }
  const scratch = await mkdtemp(resolve(root, '.promotion-'))
  const snapshotFile = resolve(scratch, 'snapshot.json'), activeFile = resolve(scratch, TIER_POINTER)
  try {
    if (next.snapshot) {
      const { ref, bytes } = next.snapshot
      if (!describe(ref.path)) {
        await writeFile(snapshotFile, bytes)
        cmd(['storage', 'cp', '--if-generation-match=0', '--cache-control=private,max-age=31536000,immutable',
          '--content-type=application/json', snapshotFile, PREFIX + ref.path])
      }
      if (md5At(describe(ref.path) ?? {}) !== sum(bytes, 'md5', 'base64')) throw new Error('The previous Farm edition failed readback.')
    }
    const published = Buffer.from(JSON.stringify(next.pointer))
    await writeFile(activeFile, published)
    if (describe(SPLASH_RETIREMENT_FILE)?.generation !== splash?.generation) throw new Error('Farm splash retirement changed during promotion.')
    cmd(['storage', 'cp', '--if-generation-match=' + generation, '--cache-control=private,no-store',
      '--content-type=application/json', activeFile, PREFIX + TIER_POINTER])
    if (md5At(describe(TIER_POINTER) ?? {}) !== sum(published, 'md5', 'base64')) throw new Error('The active pointer failed readback.')
  } finally {
    await Promise.all([snapshotFile, activeFile].map(path => unlink(path).catch(error => { if (error.code !== 'ENOENT') throw error })))
    await rmdir(scratch)
  }
  console.log('Farm regional pointer published and verified.')
}
if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
