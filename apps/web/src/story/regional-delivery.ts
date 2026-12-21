import {
  acceptsTierBuild, CAST_REVISION, DERIVED_VISUALS_FILE, parseFarmPlates, parseTierRelease, parseTierRoster, releasedStoryPack, tierStories, validateTierIndexes, withCurrentOutingPlates,
  type DerivedVisuals,
  type FarmPlates, type RegionTown, type StoryPack, type TierFile, type TierRelease, type TierRoster,
} from '@farm/domain'
import { parseReleaseManifest, verifyReleaseVersion } from '@luismlorenzana/uma-data'
import { CONTENT, scopedMaster } from '../content/client'
import { openContentCache } from '../content/cache'
import { loadDerivedVisuals } from '../content/derived-visuals'

export interface RegionalEdition {
  id: string
  roster: TierRoster
  plates?: FarmPlates
  derived?: DerivedVisuals
  pack: StoryPack
  forTown(town: RegionTown): StoryPack
}

import { officialValley, regionalPackPath } from '../app/valley-profile'

const CACHE_KEY = officialValley ? 'farm.official-valley-pointer.v1' : 'farm.regional-pointer.v1'
const pointerCacheUrl = 'https://uma-kit.invalid/farm/' + (officialValley ? 'official-valley-pointer' : 'regional-pointer')

function editionPointer(raw: unknown): TierRelease {
  const release = parseTierRelease(raw)
  if (officialValley !== (release.family === 'official')) throw new Error('This release belongs to another Valley profile.')
  return release
}
const read = async (file: TierFile) => {
  const path = regionalPackPath(file.path)
  return JSON.parse(new TextDecoder().decode(await CONTENT.pack(path, { ...file, path }))) as unknown
}

async function addCurrentOutingPlates(edition: RegionalEdition, active: TierRelease) {
  if (!active.plates) return
  try {
    const [rosterJson, platesJson] = await Promise.all([read(active.roster), read(active.plates)])
    const roster = parseTierRoster(rosterJson)
    edition.plates = withCurrentOutingPlates(edition.roster, edition.plates, roster, parseFarmPlates(platesJson, active, roster))
  } catch {
    // Retained Story stays playable offline. The same-actor portrait is the optional plate's fallback.
  }
}

async function open(release: TierRelease) {
  if (import.meta.env.PROD && !acceptsTierBuild(release, __APP_BUILD_ID__)) throw new Error('Update the Farm to open the regional edition.')
  const [[rosterJson, storyJson, masterJson], derived] = await Promise.all([
    Promise.all([release.roster, release.story, release.master].map(read)),
    loadDerivedVisuals('valley', release.master.sha256, async () =>
      JSON.parse(new TextDecoder().decode(await CONTENT.pack(regionalPackPath(DERIVED_VISUALS_FILE)))) as unknown),
  ])
  const { roster, story } = validateTierIndexes(release, rosterJson, storyJson)
  const plates = release.plates ? parseFarmPlates(await read(release.plates), release, roster) : undefined
  const master = parseReleaseManifest(masterJson, 'regional master')
  await verifyReleaseVersion(master)
  const storyPack = await releasedStoryPack(story, (_, file) => read(file))
  const coreCast = roster.members.filter(member => roster.tiers.includes(member.tier)).map(member => member.storyId)
  if (storyPack.cast.umas.length !== coreCast.length || storyPack.cast.umas.some(actor => !coreCast.includes(actor.characterId))) {
    throw new Error('The regional story cast differs from its roster.')
  }
  const pack = { ...storyPack, coreCast, castRevision: CAST_REVISION, edition: release.roster.sha256 }
  const { forTown } = tierStories(pack, roster)
  const objects = new Map(release.files.filter(file => file.path.startsWith('master/')).map(file => [file.sha256, file]))
  const edition: RegionalEdition = { id: release.roster.sha256, roster, pack, forTown, plates, derived }
  return { edition, content: scopedMaster(master, objects) }
}

async function cached(): Promise<TierRelease | null> {
  try {
    const stored = await (await openContentCache())?.match(pointerCacheUrl)
    if (stored) return editionPointer(await stored.json())
  } catch { /* Older app builds stored their pointer in localStorage. */ }
  try { return editionPointer(JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null')) } catch { return null }
}

async function remember(release: TierRelease) {
  try {
    const cache = await openContentCache()
    if (cache) { await cache.put(pointerCacheUrl, Response.json(release)); return }
  } catch { /* Fall back to the original pointer store. */ }
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(release)) } catch { /* The session can keep playing. */ }
}

const statusOf = (error: unknown) => (error as { status?: number | null } | null)?.status
const authFailed = (error: unknown) => statusOf(error) === 401 || statusOf(error) === 403

async function activeRelease(): Promise<TierRelease | null> {
  try {
    return editionPointer(JSON.parse(new TextDecoder().decode(await CONTENT.pack(regionalPackPath('active.json')))))
  } catch (error) {
    if (authFailed(error)) throw error
    const previous = await cached()
    if (previous) return previous
    const status = statusOf(error)
    if (status === 404 || status === null) return null
    throw error
  }
}

async function retainedEdition(active: TierRelease | null, id: string): Promise<TierRelease> {
  const file = active?.retained?.find(row => row.edition === id)
  const release = file ? editionPointer(await read(file)) : null
  if (!release || release.roster.sha256 !== id) throw new Error('Connect to load this farm’s regional edition.')
  return release
}

/** Replays read old story files without changing the current game edition or loading its art. */
export async function loadRegionalReplayStory(id: string): Promise<StoryPack> {
  const active = await activeRelease()
  const release = active?.roster.sha256 === id ? active : await retainedEdition(active, id)
  const [roster, index] = await Promise.all([release.roster, release.story].map(read))
  const { story } = validateTierIndexes(release, roster, index)
  return { ...await releasedStoryPack(story, (_, file) => read(file)), edition: id }
}

/** Open the save's edition or stage the latest one. Neither call changes what the player sees. */
export async function loadRegionalEdition(preferred?: string, unchanged?: string) {
  const active = await activeRelease()
  if (!preferred && (!active || active.roster.sha256 === unchanged)) return null
  const release = preferred && active?.roster.sha256 !== preferred ? await retainedEdition(active, preferred) : active!
  // Keep a verified copy of the outgoing pointer before replacing the device's active pointer.
  if (unchanged) await retainedEdition(active, unchanged)
  const opened = await open(release)
  if (active && release !== active) await addCurrentOutingPlates(opened.edition, active)
  // An approved retained snapshot is cached by hash. The cached active pointer contains its reference.
  if (active) await remember(active)
  return opened
}
