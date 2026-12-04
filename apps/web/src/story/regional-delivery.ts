import {
  acceptsTierBuild, CAST_REVISION, parseTierRelease, releasedStoryPack, tierStories, validateTierIndexes,
  type RegionTown, type StoryPack, type TierFile, type TierRoster,
} from '@farm/domain'
import { parseReleaseManifest, verifyReleaseVersion } from '@luismlorenzana/uma-data'
import { CONTENT, setScopedMaster } from '../content/client'

export interface RegionalEdition {
  id: string
  roster: TierRoster
  pack: StoryPack
  forTown(town: RegionTown): StoryPack
}

const CACHE_KEY = 'farm.regional-pointer.v1'
const read = async (file: TierFile) => {
  const path = 'regional/' + file.path
  return JSON.parse(new TextDecoder().decode(await CONTENT.pack(path, { ...file, path }))) as unknown
}

async function open(raw: unknown): Promise<RegionalEdition> {
  const release = parseTierRelease(raw)
  if (import.meta.env.PROD && !acceptsTierBuild(release, __APP_BUILD_ID__)) throw new Error('Update the Farm to open the regional edition.')
  const [rosterJson, storyJson, masterJson] = await Promise.all([release.roster, release.story, release.master].map(read))
  const { roster, story } = validateTierIndexes(release, rosterJson, storyJson)
  const master = parseReleaseManifest(masterJson, 'regional master')
  await verifyReleaseVersion(master)
  const storyPack = await releasedStoryPack(story, (_, file) => read(file))
  const coreCast = roster.members.filter(member => roster.tiers.includes(member.tier)).map(member => member.storyId)
  if (storyPack.cast.umas.length !== coreCast.length || storyPack.cast.umas.some(actor => !coreCast.includes(actor.characterId))) {
    throw new Error('The regional story cast differs from its roster.')
  }
  const pack = { ...storyPack, coreCast, castRevision: CAST_REVISION }
  const { forTown } = tierStories(pack, roster)
  setScopedMaster(master)
  return { id: release.roster.sha256, roster, pack, forTown }
}

export async function loadRegionalEdition(): Promise<RegionalEdition | null> {
  let previous: string | null = null
  try { previous = localStorage.getItem(CACHE_KEY) } catch { /* The network may still work. */ }
  let raw: unknown
  try {
    raw = JSON.parse(new TextDecoder().decode(await CONTENT.pack('regional/active.json')))
  } catch (error) {
    const status = (error as { status?: unknown } | null)?.status
    if (status === 401 || status === 403) throw error
    if (previous) return open(JSON.parse(previous))
    if (status === 404 || status === null) return null
    throw error
  }
  try {
    const edition = await open(raw)
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(raw)) } catch { /* Keep the validated edition in memory. */ }
    return edition
  } catch (error) {
    if (previous) return open(JSON.parse(previous))
    throw error
  }
}

let edition: RegionalEdition | null = null
export const regionalEdition = (): RegionalEdition | null => edition
export async function prepareRegionalEdition(): Promise<RegionalEdition | null> {
  edition = await loadRegionalEdition()
  return edition
}
