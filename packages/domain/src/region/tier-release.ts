import { activeTierMembers, CONTENT_SHA, parseTierRoster, type TierRoster } from './tier'
import { parseStoryIndex, type StoryIndex } from '../story/release'
import { FARM_BASE_SLOTS, isFarmBaseOutfit, type FarmBaseOutfit } from '../story/farm-base-art'

export const TIER_PROTOCOL = 1
/** Revision 2 retains the outgoing edition for a morning cutover. Revision 1 is the existing launch pointer. */
export const TIER_COMPATIBILITY = 2
export const TIER_POINTER = 'active.json'
export const OFFICIAL_VALLEY_POINTER = 'official-active.json'
// A full valley includes 250 portraits, three walking atlases per resident and full-size and preview scene art.
const MAX_TIER_FILES = 30_000
export interface TierFile { path: string; sha256: string; bytes: number }
export interface RetainedEdition extends TierFile { edition: string }
export interface TierRelease {
  version: 1
  build: string
  compatibility?: 1 | typeof TIER_COMPATIBILITY
  save: 9
  family?: 'official'
  /** Actors whose routes come from the native Valley baseline. */
  nativeBaseline?: string[]
  roster: TierFile
  story: TierFile
  master: TierFile
  plates?: TierFile
  files: TierFile[]
  splashHashes: string[]
  retained?: RetainedEdition[]
}

const hashPath = /^(?:(?:roster|story|master)\/[a-z0-9]+(?:-[a-z0-9]+)*\.[a-f0-9]{8,64}\.(?:json|webp|png)|editions\/snapshot\.[a-f0-9]{64}\.json)$/
const restricted = /(?:^|[\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\/.]|$)/i
export const isTierPath = (path: string): boolean => hashPath.test(path) && !restricted.test(path)

function file(raw: unknown): TierFile {
  const { path, bytes, sha256 } = (raw ?? {}) as Partial<TierFile>
  const digest = typeof path === 'string' ? path.split('.').at(-2) : undefined
  if (typeof path !== 'string' || !isTierPath(path) || typeof sha256 !== 'string'
    || !CONTENT_SHA.test(sha256) || !digest || !sha256.startsWith(digest)
    || typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes < 1 || bytes > 32 * 1024 * 1024) {
    throw new Error('Invalid asset envelope in Farm release.')
  }
  return { path, bytes, sha256 }
}

export function parseTierRelease(raw: unknown): TierRelease {
  const row = (raw ?? {}) as Partial<TierRelease>
  if (row.version !== TIER_PROTOCOL || row.save !== 9 || typeof row.build !== 'string'
    || !/^(?:[a-f0-9]{40}|development)$/.test(row.build) || !Array.isArray(row.files) || row.files.length > MAX_TIER_FILES
    || (row.compatibility !== undefined && row.compatibility !== 1 && row.compatibility !== TIER_COMPATIBILITY)
    || !Array.isArray(row.splashHashes) || row.splashHashes.some(hash => typeof hash !== 'string' || !CONTENT_SHA.test(hash))) {
    throw new Error('Unknown Farm release protocol.')
  }
  const roster = file(row.roster), story = file(row.story), master = file(row.master)
  const plates = row.plates === undefined ? undefined : file(row.plates)
  const files = row.files.map(file)
  const images = new Set(files.filter(entry => /\.(?:png|webp)$/.test(entry.path)).map(entry => entry.sha256))
  if (!roster.path.startsWith('roster/selection.') || !story.path.startsWith('story/index.') || !master.path.startsWith('master/index.')
    || (plates && !/^master\/plates\.[a-f0-9]{64}\.json$/.test(plates.path))
    || files.some(entry => entry.path.startsWith('editions/'))
    || new Set([roster, story, master, ...(plates ? [plates] : []), ...files].map(entry => entry.path)).size !== files.length + (plates ? 4 : 3)
    || new Set(row.splashHashes).size !== row.splashHashes.length
    || row.splashHashes.some(hash => !images.has(hash))) {
    throw new Error('Invalid or duplicate Farm release index path.')
  }
  if (row.family !== undefined && (row.family !== 'official' || !plates || !Array.isArray(row.nativeBaseline)
    || row.nativeBaseline.length > 200 || row.nativeBaseline.some(id => typeof id !== 'string' || !/^s?[1-9]\d*$/.test(id))
    || new Set(row.nativeBaseline).size !== row.nativeBaseline.length)) {
    throw new Error('The official Valley release needs standard Base Art and a native Story register.')
  }
  if (row.family === undefined && row.nativeBaseline !== undefined) throw new Error('Unexpected native Story register.')
  let retained: RetainedEdition[] | undefined
  if (row.retained !== undefined) {
    if (!Array.isArray(row.retained) || row.retained.length > 32
      || (row.retained.length && row.compatibility !== TIER_COMPATIBILITY)) throw new Error('Invalid retained Farm editions.')
    const seen = new Set([roster.sha256])
    const snapshots = new Set<string>()
    retained = row.retained.map(entry => {
      const snapshot = file(entry)
      const edition = entry.edition
      if (typeof edition !== 'string' || !CONTENT_SHA.test(edition) || seen.has(edition)
        || snapshots.has(snapshot.path) || snapshot.path !== `editions/snapshot.${snapshot.sha256}.json`) {
        throw new Error('Invalid retained Farm edition.')
      }
      seen.add(edition)
      snapshots.add(snapshot.path)
      return { ...snapshot, edition }
    })
  }
  return { ...(row.family ? { family: row.family, nativeBaseline: row.nativeBaseline } : {}), version: 1, save: 9, build: row.build, compatibility: row.compatibility, roster, story, master, ...(plates ? { plates } : {}), files, splashHashes: row.splashHashes, retained }
}

/** Legacy staged pointers are build-pinned. Development pointers can never open in production. */
export function acceptsTierBuild(release: TierRelease, build: string): boolean {
  if (release.build === 'development' || build === 'development') return release.build === build
  return release.compatibility !== undefined || release.build.startsWith(build)
}

export const tierFiles = (release: TierRelease): TierFile[] => [release.roster, release.story, release.master, ...(release.plates ? [release.plates] : []), ...release.files]

export type FarmPlates = ReadonlyMap<string, ReadonlyMap<FarmBaseOutfit, TierFile>>

/** Offer today's approved Garden Party plate to an archived roster with the same resident identity. */
export function withCurrentOutingPlates(archivedRoster: TierRoster, archived: FarmPlates | undefined, activeRoster: TierRoster, current: FarmPlates): FarmPlates {
  const identities = new Map(activeTierMembers(activeRoster).map(member => [member.storyId, member.rankerId]))
  const result = new Map(archived)
  for (const { storyId, rankerId } of activeTierMembers(archivedRoster)) {
    if (identities.get(storyId) !== rankerId) continue
    const gardenParty = current.get(storyId)?.get('garden-party')
    if (!gardenParty) continue
    const plates = new Map(result.get(storyId))
    plates.set('garden-party', gardenParty)
    result.set(storyId, plates)
  }
  return result
}

/** A plate is an approved full-body PNG. Its release never supplies a portrait crop or a face layer. */
export function parseFarmPlates(raw: unknown, release: TierRelease, roster: TierRoster): FarmPlates {
  const catalog = (raw ?? {}) as { version?: unknown; plates?: unknown }
  if (!release.plates || catalog.version !== 1 || !Array.isArray(catalog.plates) || catalog.plates.length < 1 || catalog.plates.length > 2750) {
    throw new Error('Invalid Farm Base Art selection.')
  }
  const members = new Map(activeTierMembers(roster).map(row => [row.storyId, row.rankerId]))
  const files = new Map(release.files.map(row => [row.path, row]))
  const result = new Map<string, Map<FarmBaseOutfit, TierFile>>()
  for (const rawPlate of catalog.plates) {
    const { storyId, rankerId, outfit, sha256 } = (rawPlate ?? {}) as Record<string, unknown>
    const image = typeof sha256 === 'string' && CONTENT_SHA.test(sha256) ? files.get('master/plate.' + sha256 + '.png') : undefined
    if (typeof storyId !== 'string' || typeof rankerId !== 'string' || members.get(storyId) !== rankerId ||
        !isFarmBaseOutfit(outfit) || !image || image.sha256 !== sha256 || result.get(storyId)?.has(outfit)) {
      throw new Error('A Farm Base Art plate is outside its approved resident, outfit or release.')
    }
    const selected = result.get(storyId) ?? new Map<FarmBaseOutfit, TierFile>()
    selected.set(outfit, image)
    result.set(storyId, selected)
  }
  if (release.family === 'official' && (result.size !== members.size ||
    [...result.values()].some(outfits => outfits.size !== Object.keys(FARM_BASE_SLOTS).length))) {
    throw new Error('The official Valley requires every Base Art slot for every resident.')
  }
  return result
}

export function validateTierIndexes(release: TierRelease, rosterJson: unknown, storyJson: unknown): { roster: TierRoster; story: StoryIndex } {
  const roster = parseTierRoster(rosterJson), story = parseStoryIndex(storyJson)
  const active = new Set(roster.members.filter(member => roster.tiers.includes(member.tier)).map(member => member.storyId))
  const scripted = Object.keys(story.scripted)
  const nativeBaseline = release.nativeBaseline ?? []
  if (release.family === 'official' && (active.size !== 200 || roster.members.length !== 200 ||
      nativeBaseline.some(id => !active.has(id)) || nativeBaseline.some(id => scripted.includes(id)) ||
      roster.tiers.join(',') !== 'T1,T2,T3,T4')) {
    throw new Error('The official Valley roster or native Story register differs from its release.')
  }
  const allow = new Map(release.files.map(entry => [entry.path, entry]))
  if (Object.values(story.files).some(entry => {
    const listed = allow.get(entry.path)
    return !listed || listed.sha256 !== entry.sha256 || listed.bytes !== entry.bytes
  }) || scripted.length + nativeBaseline.length !== active.size || scripted.some(id => !active.has(id))
    || Object.keys(story.pairs).some(key => !key.split('-').every(id => active.has(id)))
    || Object.keys(story.files).some(name => name.startsWith('uma-') && !active.has(name.slice(4)))) {
    throw new Error('The story index does not match the active Farm roster and release.')
  }
  return { roster, story }
}
