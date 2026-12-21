// The story pack's one loader seam: the private pack from farm-api's
// `/api/content/story…` (`delivery.ts`: the index fresh, each file verified by hash and cached, the last index offline),
// with master data's placeholders (`storyOf`): each character's default outfit and her line from her stats. When farm-api
// serves no pack at all (a 404 for `story.json`: nothing published yet, or no `content/story-release/` on the dev server),
// the game plays with no pack, on placeholders, so a farm always opens and plays whole. Either way the cast is the launch
// cast's 50 (`launchCast`, F96): the story's entry for each, else a bare one. The
// invented stand-in is the tests' only (`VITE_FARM_STORY=stand-in`, Vitest's): no production build holds it
// (`scripts/check-size.mjs`'s `DEV_ONLY_MODULES`). Loaded on demand, with the pack, so none of it reaches the initial JS.
import {
  birthdaysOf, castEntry, festivalsOf, isCastId, isSister, LAUNCH_CAST, launchCast, masterCastFrom, outfitOf, sisterNameOf, speakerId, STAND_IN_FILES, storyOf, storyPackFrom, type MasterCast, type MasterOutfit,
  CAST_REVISION, CAST_STORY_INDEX, isRetiredUma, refreshedStory, verifyRefreshedStory, withLaunchProfessions, type SpecialDays, type StoryPack,
} from '@farm/domain'
import type { OutfitRowBase } from '@luismlorenzana/uma-kit/roster'
import { CONTENT, setScopedMaster } from '../content/client'
import { masterReady, readMasterView, setMasterLens, stageMasterView, type MasterView } from '../master/master'
import { deviceIndexStore, LAST_INDEX_KEY, loadReleasedPack } from './delivery'
export { refreshTownRequests, upgradeRoster } from '@farm/domain'
import { keepArrived } from './news'
import { unknownName } from './story'
import { loadRegionalEdition, type RegionalEdition } from './regional-delivery'
import { officialValley } from '../app/valley-profile'

/** Keeps a roster's Umas on the cast (`story.ts`'s `keepOnCast`), and the year's festivals (`story.ts`'s
 * `useStoryYear`), loaded with the seam. */
export { activateLongGame, festivalsOf, withCast, isRetiredUma } from '@farm/domain'

/** Master data's birthdays as the pack loaded with them: the special days read them through the cast. */
let birthdays: MasterView['birthdays'] = new Map()
let edition: RegionalEdition | null = null
export const regionalEdition = () => edition
const standIn = () => import.meta.env.DEV && import.meta.env.VITE_FARM_STORY === 'stand-in'

export async function stageRegionalStory(preferred?: string, unchanged?: string) {
  if (standIn()) return null
  const opened = await loadRegionalEdition(preferred, unchanged)
  if (!opened) return null
  const { edition: next, content } = opened
  const view = await readMasterView(content).catch(error => { content.dispose(); throw error })
  const pack = storyOf(next.pack, masterCast(view))
  return {
    edition: next, pack, resolve: artResolver(pack),
    install() {
      edition = next
      birthdays = view.birthdays
      setScopedMaster(content)
      return stageMasterView({ ...view, plates: next.plates, derived: next.derived }, castLens(pack))
    },
  }
}
export type StagedRegionalStory = NonNullable<Awaited<ReturnType<typeof stageRegionalStory>>>

/** The story the game plays: the release farm-api serves, or no pack when it serves none, with master data's
 * placeholders. Both wait for master data, as the boot does. A shipped release new to this device waits for the
 * morning's "New story arrived" (`news.ts`). In the tests, the invented stand-in alone. */
/** The story pack the game plays: the released one (else none), with master data's placeholders, its cast kept to the
 * launch cast (`launch`, the Ranker's Tier 1–5; the tests name their own). */
export async function loadStoryPack(launch?: readonly string[], preferred?: string): Promise<StoryPack> {
  if (standIn()) {
    const fixture = storyPackFrom(STAND_IN_FILES)
    return import.meta.env.VITE_REGION_SAVE_PLAYTEST === '1' ? { ...fixture, castRevision: CAST_REVISION } : fixture
  }
  if (!launch) {
    const regional = await stageRegionalStory(preferred)
    if (regional) {
      regional.install()()
      return regional.pack
    }
    if (officialValley) throw new Error('The new Valley edition is unavailable.')
  }
  const arrived = (index: { number?: number }) => { if (index.number) keepArrived({ number: index.number }) }
  const readLegacy = () => loadReleasedPack(CONTENT, deviceIndexStore(), { missing: async () => null, arrived })
  const readStory = async () => {
    // Explicit fixture rosters and the local authoring preview can still use the legacy story.
    if (launch) return { pack: await readLegacy(), refreshed: false }
    const updated = await loadReleasedPack(CONTENT, deviceIndexStore(undefined, LAST_INDEX_KEY + ':' + CAST_STORY_INDEX), {
      indexPath: CAST_STORY_INDEX,
      verify: verifyRefreshedStory,
      arrived,
      ...(import.meta.env.DEV ? { missing: async () => null } : {}),
    })
    if (import.meta.env.DEV && !updated) return { pack: await readLegacy(), refreshed: false }
    return { pack: updated, refreshed: true }
  }
  const [{ pack, refreshed }, view] = await Promise.all([readStory(), masterReady()])
  birthdays = view.birthdays
  const all = storyOf(pack, masterCast(view))
  const baseline = launch ?? LAUNCH_CAST
  const base = refreshed ? refreshedStory(all) : withLaunchProfessions(launchCast(all, baseline))
  const core = base.coreCast ?? baseline
  const extras = new Set((all.world?.expansionCast ?? []).filter(id => !core.includes(id) && (!base.castRevision || !isRetiredUma(id))))
  const expansion = all.cast.umas.filter(uma => extras.has(uma.characterId))
  const expansionProfessions = all.town?.professions?.filter(job => job.partners.every(id => id !== null && extras.has(id)))
  const town = base.town?.professions ? { ...base.town, professions: base.town.professions.filter(job => job.partners.every(id => id !== null && core.includes(id))) } : base.town
  return { ...base, town, expansion, expansionProfessions }
}

/** The special days: the year's festivals (the story's) and the cast's birthdays (her cast entry's, else master data's). */
export const specialDaysOf = (pack: StoryPack): SpecialDays => ({ festivals: festivalsOf(pack), birthdays: birthdaysOf(pack, birthdays) })

/** What master data gives the placeholders: each character's default outfit and each outfit's line from its stats. */
export function masterCast(view: Pick<MasterView, 'outfits' | 'stats'>): MasterCast {
  const outfits = [...view.outfits].flatMap(([id, o]): MasterOutfit[] => {
    const stats = view.stats.get(id)
    return stats ? [{ id, characterId: o.characterId, variant: o.variant, stats: stats.stats, growthRatePercents: stats.growthRatePercents }] : []
  })
  return masterCastFrom(outfits)
}

/** An album row for a character master data doesn't hold (the stand-ins): her lettered disc's name, nothing else. */
function unknownRow(id: string, name: string | null = null): OutfitRowBase {
  const grades = <K extends string>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, 'G'])) as Record<K, 'G'>
  return {
    id, name: name ?? unknownName(id), title: null, rarity: 3, releasedAt: '',
    aptitudes: { surface: grades(['turf', 'dirt']), distance: grades(['sprint', 'mile', 'medium', 'long']), strategy: grades(['front', 'pace', 'late', 'end']) },
    art: { icon: id, bust: id, face: id, chibi: `${id}-a` },
  }
}

/** Master data seen through the resolver: each cast Uma's character id gets her outfit's album row (the cast's outfit,
 * else her default from master data; her name is her character's, a sister's the pack's) and stats, so the screens, the
 * talents and the pickers read the roster's character ids as outfits. A character master data lacks gets a lettered
 * disc's row and no stats (D talents). */
export function castLens(pack: StoryPack): (view: MasterView) => MasterView {
  return (view) => {
    const album = new Map(view.album)
    const stats = new Map(view.stats)
    const expansion = new Set(pack.world?.expansionCast)
    for (const { characterId, name: castName } of pack.cast.umas) {
      const outfit = outfitOf(pack, characterId)
      const row = view.album.get(outfit)
      // A sister's name is the pack's (else her elder's, as her sister): her outfit's row names her elder.
      const name = isSister(characterId) ? sisterNameOf(pack, characterId, row?.name || null)
        : expansion.has(characterId) ? castName ?? null : null
      album.set(characterId, row ? { ...row, id: characterId, ...(name ? { name } : {}) }
        : unknownRow(characterId, name ?? view.names.get(characterId) ?? castName ?? null))
      const stat = view.stats.get(outfit)
      if (stat) stats.set(characterId, stat)
    }
    return { ...view, album, stats }
  }
}

/** The outfit anyone's art shows: a cast Uma's (her cast entry's, else master data's default); a sister's own outfit;
 * one of the town's roles, the Uma who plays it; any other character of master data's, her default outfit; anything
 * else (an outfit id itself), as it is. Outfit ids and character ids never meet, so a character id maps safely. */
export function artResolver(pack: StoryPack): (id: string) => string {
  return (id) => {
    if (castEntry(pack, id) || isSister(id)) return outfitOf(pack, id)
    const who = isCastId(id) ? speakerId(pack, id) : id
    return pack.master?.outfits.get(who) ?? who
  }
}

/** Turns the pack on: master data's view through the cast, and the resolver the album's art reads. */
export function installStory(pack: StoryPack): (id: string) => string {
  setMasterLens(castLens(pack))
  return artResolver(pack)
}
