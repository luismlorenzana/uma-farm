// No writes unless --promote and the staged build plus the expected cloud generation are named.
import { createHash } from 'node:crypto'
import { realpath } from 'node:fs/promises'
import { resolve } from 'node:path'
import { realGcloud } from './ship.mjs'
import { standardFile } from './tier-release.mjs'

const { parseTierRelease, TIER_POINTER, tierFiles, validateTierIndexes } = await import('../../packages/domain/src/region/tier-release.ts')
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

async function main() {
  const candidate = options.get('--candidate')
  if (!candidate) throw new Error('Use --candidate=<staged directory> for a local readback.')
  const root = await realpath(resolve(candidate))
  const pointer = await standardFile(root, TIER_POINTER)
  const release = parseTierRelease(json(pointer))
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
  const active = describe(TIER_POINTER)
  if ((String(active?.generation ?? '0')) !== generation) throw new Error('The active Farm release changed.')
  if (active) {
    const current = parseTierRelease(JSON.parse(cmd(['storage', 'cat', PREFIX + TIER_POINTER + '#' + generation])))
    const previous = Buffer.from(cmd(['storage', 'cat', PREFIX + current.roster.path]), 'utf8')
    if (sum(previous) !== current.roster.sha256) throw new Error('The active roster differs from its published digest.')
    checkTierAddition(json(previous), roster)
  }
  for (const [path, checksum] of verification) {
    if (!describe(path)) {
      const type = path.endsWith('.json') ? 'application/json' : path.endsWith('.png') ? 'image/png' : 'image/webp'
      cmd(['storage', 'cp', '--if-generation-match=0', '--cache-control=private,max-age=31536000,immutable',
        '--content-type=' + type, resolve(root, path), PREFIX + path])
    }
    if (md5At(describe(path) ?? {}) !== checksum) throw new Error('Published object differs from its verified bytes.')
  }
  cmd(['storage', 'cp', '--if-generation-match=' + generation, '--cache-control=private,no-store',
    '--content-type=application/json', resolve(root, TIER_POINTER), PREFIX + TIER_POINTER])
  if (md5At(describe(TIER_POINTER) ?? {}) !== sum(pointer, 'md5', 'base64')) throw new Error('The active pointer failed readback.')
  console.log('Farm regional pointer published and verified.')
}
main().catch(error => { console.error(error.message); process.exitCode = 1 })
