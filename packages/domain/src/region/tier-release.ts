import { CONTENT_SHA, parseTierRoster, type TierRoster } from './tier'
import { parseStoryIndex, type StoryIndex } from '../story/release'

export const TIER_PROTOCOL = 1
/** Builds that can read the same edition indexes and regional saves share this revision. */
export const TIER_COMPATIBILITY = 1
export const TIER_POINTER = 'active.json'
export interface TierFile { path: string; sha256: string; bytes: number }
export interface TierRelease {
  version: 1
  build: string
  compatibility?: typeof TIER_COMPATIBILITY
  save: 9
  roster: TierFile
  story: TierFile
  master: TierFile
  files: TierFile[]
  splashHashes: string[]
}

const hashPath = /^(?:roster|story|master)\/[a-z0-9]+(?:-[a-z0-9]+)*\.[a-f0-9]{8,64}\.(?:json|webp|png)$/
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
    || !/^(?:[a-f0-9]{40}|development)$/.test(row.build) || !Array.isArray(row.files) || row.files.length > 20_000
    || (row.compatibility !== undefined && row.compatibility !== TIER_COMPATIBILITY)
    || !Array.isArray(row.splashHashes) || row.splashHashes.some(hash => typeof hash !== 'string' || !CONTENT_SHA.test(hash))) {
    throw new Error('Unknown Farm release protocol.')
  }
  const roster = file(row.roster), story = file(row.story), master = file(row.master)
  const files = row.files.map(file)
  if (!roster.path.startsWith('roster/selection.') || !story.path.startsWith('story/index.') || !master.path.startsWith('master/index.')
    || new Set([roster, story, master, ...files].map(entry => entry.path)).size !== files.length + 3
    || new Set(row.splashHashes).size !== row.splashHashes.length
    || row.splashHashes.some(hash => !files.some(entry => entry.sha256 === hash && /\.(?:png|webp)$/.test(entry.path)))) {
    throw new Error('Invalid or duplicate Farm release index path.')
  }
  return { version: 1, save: 9, build: row.build, compatibility: row.compatibility, roster, story, master, files, splashHashes: row.splashHashes }
}

/** Legacy staged pointers are build-pinned. Development pointers can never open in production. */
export function acceptsTierBuild(release: TierRelease, build: string): boolean {
  if (release.build === 'development' || build === 'development') return release.build === build
  return release.compatibility === TIER_COMPATIBILITY || release.build.startsWith(build)
}

export const tierFiles = (release: TierRelease): TierFile[] => [release.roster, release.story, release.master, ...release.files]

export function validateTierIndexes(release: TierRelease, rosterJson: unknown, storyJson: unknown): { roster: TierRoster; story: StoryIndex } {
  const roster = parseTierRoster(rosterJson), story = parseStoryIndex(storyJson)
  const active = new Set(roster.members.filter(member => roster.tiers.includes(member.tier)).map(member => member.storyId))
  const allow = new Map(release.files.map(entry => [entry.path, entry]))
  if (Object.values(story.files).some(entry => {
    const listed = allow.get(entry.path)
    return !listed || listed.sha256 !== entry.sha256 || listed.bytes !== entry.bytes
  }) || Object.keys(story.scripted).length !== active.size || Object.keys(story.scripted).some(id => !active.has(id))
    || Object.keys(story.pairs).some(key => !key.split('-').every(id => active.has(id)))
    || Object.keys(story.files).some(name => name.startsWith('uma-') && !active.has(name.slice(4)))) {
    throw new Error('The story index does not match the active Farm roster and release.')
  }
  return { roster, story }
}
