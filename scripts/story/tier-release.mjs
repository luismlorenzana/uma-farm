// Compile an approved private Farm edition. The output is local staging and contains no deployment command.
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, realpath, rename, stat, writeFile } from 'node:fs/promises'
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildRelease, readPack } from './release.mjs'
import { projectFarmProfiles } from './tier-profiles.mjs'
import { verifyWardrobeMaster } from './tier-wardrobe.mjs'

const tier = await import('../../packages/domain/src/region/tier.ts')
const content = await import('../../packages/domain/src/region/tier-release.ts')
const { checkTierStory, projectTierStory } = await import('../../packages/domain/src/region/tier-story.ts')
const { umaStatus } = await import('../../packages/domain/src/story/complete.ts')
const SHA = bytes => createHash('sha256').update(bytes).digest('hex')
const JSON_BYTES = value => Buffer.from(JSON.stringify(value) + '\n')
const RESERVED = /(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i
const inside = (root, file) => {
  const path = relative(root, file)
  return path !== '' && !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
}
const FORMS = ['spring', 'summer', 'fall', 'winter', 'swimsuit', 'kimono', 'dinner', 'wedding', 'farm-work', 'garden-party']
const LOOKS = ['portrait', 'profile', 'walk-spring', 'walk-farm-work', 'walk-pajamas',
  ...FORMS.map(look => 'base-' + look),
  ...[1, 2, 5, 9, 10].flatMap(slot => ['pajamas-' + slot, 'bedside-' + slot]),
  ...[1, 2, 3, 4, 5].flatMap(slot => ['anniversary-' + slot, 'anniversary-scene-' + slot])]

export async function standardFile(root, path) {
  const requested = resolve(root, path)
  if (RESERVED.test(path) || !inside(root, requested) || RESERVED.test(requested)) throw new Error('Expected a normal Farm release file.')
  const actual = await realpath(requested)
  if (!inside(root, actual) || RESERVED.test(actual) || !(await stat(actual)).isFile()) throw new Error('Farm source link is outside the standard release.')
  return readFile(actual)
}

export function rosterFromAnnex(annex, tiers) {
  return tier.parseTierRoster(annex.members
    ? { ...annex, tiers }
    : { version: 1, ranker: annex.source, tiers,
      members: [...annex.active, ...annex.rosterMapping].filter(row => tier.FARM_TIERS.includes(row.tier)) })
}

async function stageMaster(directory, receipt, stage, roster, development, wardrobe) {
  const root = await realpath(directory)
  const manifest = JSON.parse(await standardFile(root, 'manifest.json'))
  const active = new Set(tier.activeTierMembers(roster).map(row => row.storyId))
  const allowed = new Set([...active, ...(receipt.sharedStoryIds ?? [])])
  if ([...(receipt.sharedStoryIds ?? [])].some(id => roster.members.some(row => row.storyId === id) && !active.has(id))) {
    throw new Error('An unreleased actor cannot be a shared story role.')
  }
  const approved = new Map(receipt.files.map(row => [row.path, row]))
  if (approved.size !== receipt.files.length) throw new Error('The master receipt lists a path twice.')
  const coverage = new Map([...active].map(id => [id, new Set()]))
  const files = new Map(), splashes = new Set()
  const art = new Map()
  if (new Set(manifest.files.map(file => file.path)).size !== manifest.files.length) throw new Error('Duplicate scoped master path.')
  for (const entry of manifest.files) {
    const approval = approved.get(entry.path)
    if (!approval || approval.sha256 !== entry.sha256 || !Array.isArray(approval.actors)
      || approval.actors.some(id => !allowed.has(id))) throw new Error('Master object has no approval for the selected cast.')
  }
  async function readVerified(entry) {
    if (!entry) throw new Error('Missing scoped master file.')
    const bytes = await standardFile(root, entry.path)
    if (entry.bytes !== bytes.length || entry.sha256 !== SHA(bytes)) throw new Error('Master object changed after approval.')
    return bytes
  }
  if (wardrobe) {
    const byPath = new Map(manifest.files.map(entry => [entry.path, entry]))
    const read = async path => JSON.parse(await readVerified(byPath.get(path)))
    await verifyWardrobeMaster({
      catalog: wardrobe, members: tier.activeTierMembers(roster),
      art: await read(manifest.art), files: approved, read,
    })
  }
  const { replacements, unused } = await projectFarmProfiles(manifest, readVerified)
  const retained = manifest.files.filter(entry => !unused.has(entry.path))
  const logicalFiles = retained.map(entry => replacements.get(entry.path)?.file ?? entry)
  if (new Set(logicalFiles.map(file => file.path)).size !== logicalFiles.length) throw new Error('Duplicate projected master path.')
  async function stageFile(source) {
    const replacement = replacements.get(source.path)
    const entry = replacement?.file ?? source
    const bytes = replacement?.bytes ?? await readVerified(source)
    const approval = approved.get(source.path)
    const ext = extname(entry.path)
    if (!['.json', '.png', '.webp'].includes(ext)) throw new Error('Unexpected file type in regional master data.')
    if (ext === '.json') {
      const value = JSON.parse(bytes)
      if (value.set === 'characters' || value.set === 'outfits') {
        if (!Array.isArray(value.items) || value.items.some(row => !allowed.has(String(value.set === 'characters' ? row.id : row.characterId)))) {
          throw new Error('Scoped character data contains an inactive actor.')
        }
      } else if (value.set && (!Array.isArray(value.items) || value.items.length)) {
        throw new Error('Only Farm character and outfit data belong in the regional master sets.')
      }
      if (source.path === manifest.art) {
        for (const family of ['dialoguePortraits', 'illustrations', 'characterSprites']) {
          const indexed = Object.entries(value[family] ?? {})
          if (indexed.some(([id]) => !allowed.has(id))) throw new Error('An art index names an inactive actor.')
          art.set(family, new Set(indexed.map(([id]) => id)))
        }
      }
    } else {
      for (const id of approval.actors) for (const look of approval.looks ?? []) coverage.get(id)?.add(look)
      if (approval.splash === true) splashes.add(entry.sha256)
    }
    const path = 'master/object.' + entry.sha256 + ext
    if (!files.has(path)) {
      files.set(path, { path, bytes: entry.bytes, sha256: entry.sha256 })
      await writeFile(join(stage, path), bytes, { flag: 'wx' })
    }
  }
  for (let at = 0; at < retained.length; at += 24) {
    await Promise.all(retained.slice(at, at + 24).map(stageFile))
  }
  if (!development && [...coverage].some(([id, looks]) => LOOKS.some(look => !looks.has(look))
    || ['dialoguePortraits', 'illustrations', 'characterSprites'].some(family => !art.get(family)?.has(id)))) {
    throw new Error('At least one active actor is missing required base, profile, expression, walking or night art.')
  }
  if (!development && receipt.sceneCoverageApproved !== true) throw new Error('The approved Tier scene coverage receipt is required.')
  const version = SHA(Buffer.from(logicalFiles.map(file => file.sha256).sort().join(''))).slice(0, 12)
  const index = { ...manifest, art: replacements.get(manifest.art)?.file.path ?? manifest.art, files: logicalFiles, version, sources: { farm: 'tier-release' } }
  return {
    index,
    files: [...files.values()].sort((a, b) => a.path.localeCompare(b.path)),
    splashes: [...splashes].sort(),
  }
}

export async function compileTierRelease({ from, out, roster, master, receipt, build = 'development', previous, wardrobe }) {
  const root = resolve(out)
  if (!root.split(/[\\/]/).some(part => part === 'content' || part === '.cache') || RESERVED.test(root)) {
    throw new Error('Stage the Farm release under ignored content or cache.')
  }
  if (previous) tier.checkTierAddition(previous, roster)
  const source = await readPack(from)
  if (source.errors.length > 0) throw new Error(source.errors.join('\n'))
  const edition = projectTierStory(source.files, roster)
  const checked = checkTierStory(edition, roster)
  if (checked.errors.length > 0) throw new Error(checked.errors.join('\n'))
  if (build !== 'development') {
    const incomplete = tier.activeTierMembers(roster).flatMap(({ storyId }) => {
      const { parts: { route } } = umaStatus(checked.files, storyId)
      return route.missing || route.default ? [`${storyId}: ${route.missing} missing, ${route.default} scaffolded`] : []
    })
    if (incomplete.length > 0) throw new Error(`Complete the required Tier routes before release.\n${incomplete.join('\n')}`)
  }
  await mkdir(root, { recursive: true })
  const stage = await mkdtemp(join(root, 'candidate-'))
  await mkdir(join(stage, 'master'))
  await mkdir(join(stage, 'roster'))
  const story = await buildRelease({ edition, out: stage, validate: ({ errors }) => {
    if (errors.length) throw new Error(errors.join('\n'))
  } })
  const art = await stageMaster(master, receipt, stage, roster, build === 'development', wardrobe)
  const packaged = { ...roster, contentRevision: SHA(JSON_BYTES([story.index.release, art.index.version])) }
  const writeIndex = async (stem, value) => {
    const bytes = JSON_BYTES(value), sha256 = SHA(bytes), path = stem + '.' + sha256 + '.json'
    await writeFile(join(stage, path), bytes, { flag: 'wx' })
    return { path, bytes: bytes.length, sha256 }
  }
  const release = content.parseTierRelease({
    version: 1, build, compatibility: content.TIER_COMPATIBILITY, save: 9,
    roster: await writeIndex('roster/selection', packaged),
    story: await writeIndex('story/index', story.index),
    master: await writeIndex('master/index', art.index),
    files: [...Object.values(story.index.files), ...art.files],
    splashHashes: art.splashes,
  })
  content.validateTierIndexes(release, packaged, story.index)
  // The pointer is deliberately last. A candidate with a failed check has no active pointer.
  const pointer = join(stage, content.TIER_POINTER)
  await writeFile(pointer + '.part', JSON_BYTES(release), { flag: 'wx' })
  await rename(pointer + '.part', pointer)
  return { stage, release, summary: story.summary }
}

async function main() {
  const options = Object.fromEntries(process.argv.slice(2).map(arg => {
    const at = arg.indexOf('=')
    if (!arg.startsWith('--') || at < 3) throw new Error('Use --from= --out= --roster= --tiers= --master= --receipt= [--build=] [--previous=] [--wardrobe=].')
    return [arg.slice(2, at), arg.slice(at + 1)]
  }))
  const read = async file => {
    if (!file || RESERVED.test(resolve(file)) || RESERVED.test(await realpath(file))) throw new Error('Expected a standard release manifest.')
    return JSON.parse(await readFile(file, 'utf8'))
  }
  const roster = rosterFromAnnex(await read(options.roster), options.tiers?.split(',') ?? ['T1'])
  const previous = options.previous ? tier.parseTierRoster(await read(options.previous)) : undefined
  const wardrobe = options.wardrobe ? await read(options.wardrobe) : undefined
  const result = await compileTierRelease({ ...options, roster, receipt: await read(options.receipt), previous, wardrobe })
  console.log(`Staged ${roster.tiers.join(', ')} with ${result.summary.cast} residents in ${result.stage}`)
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
