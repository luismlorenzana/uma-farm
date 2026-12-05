import { FARM_TIERS, TOWN_LANES, parseTierRoster, type FarmTier, type TierMember } from './tier'
import type { PackFiles } from '../story/pack'

export const FIXTURE_EDITION = 'a'.repeat(64)
export const FIXTURE_NEXT_EDITION = 'b'.repeat(64)
export const TIER_MEMBERS: TierMember[] = FARM_TIERS.flatMap((tier, release) => TOWN_LANES.flatMap(([town, lane], city) =>
  Array.from({ length: 10 }, (_, i) => {
    const number = 9960001 + release * 50 + city * 10 + i
    return { tier, town, lane, rankerId: 'test-' + number, storyId: String(number), slot: i + 1 }
  })))

export const tierFixture = (tiers: FarmTier[] = ['T1']) => parseTierRoster({
  version: 1, ranker: { revision: 2, sha256: FIXTURE_EDITION }, tiers, members: TIER_MEMBERS,
})

const opening = { steps: [{ narrate: 'The gate for this farm stands open.' }] }
const membersOf = (town: string, tier: FarmTier, index: number) =>
  TIER_MEMBERS.filter(member => member.town === town && member.tier === tier)[index]?.storyId ?? null
export const FIRST_ID = TIER_MEMBERS[0]!.storyId
export const BRIDGE_ID = TIER_MEMBERS[60]!.storyId

export function tierStoryFixture(): PackFiles {
  const a = FIRST_ID, b = BRIDGE_ID
  const unseated = new Map(TOWN_LANES.map(([town]) => [town, TIER_MEMBERS
    .filter(member => member.town === town && member.tier !== 'T1' && member.tier !== 'T2')
    .map(member => member.storyId)] as const))
  const professions = Array.from({ length: 25 }, (_, job) => {
    const seats = (town: typeof TOWN_LANES[number][0]) => {
      const seats = job === 0 ? [null, membersOf(town, 'T1', 0)]
        : job === 10 ? [membersOf(town, 'T2', 9), null]
        : [membersOf(town, 'T1', job), membersOf(town, 'T2', job - 1)]
      return seats.map(actor => actor ?? unseated.get(town)?.shift() ?? null)
    }
    return {
      id: 'desk-' + job, name: 'Office ' + job, at: 'plaza', off: job === 1 ? 'monday' : job === 10 ? 'sunday' : 'tuesday',
      partners: seats('willowmere'), partnersByTown: Object.fromEntries(TOWN_LANES.slice(1).map(([town]) => [town, seats(town)])),
    }
  })
  return {
    cast: { version: 1, umas: TIER_MEMBERS.map(member => ({
      characterId: member.storyId, name: 'Resident ' + member.storyId.slice(-3), town: member.town, spot: 'plaza',
      ...(member.storyId === a ? { routine: [{ at: 'library', days: [2], seasons: ['spring', 'summer'] },
        { at: 'plaza', host: b, town: 'rookhaven', days: [1], seasons: ['spring'], replaces: 2 },
        { at: 'plaza', host: b, town: 'rookhaven', days: [3], seasons: ['summer'], replaces: 2 }] }
        : member.storyId === b ? { freeAt: 'market', routine: [{ at: 'plaza', days: [1], seasons: ['spring'] },
          { at: 'plaza', days: [3], seasons: ['summer'] }] } : {}),
    })) },
    ties: { version: 1, ties: [{ a, b, kind: 'friends' }] },
    town: { people: [], locations: [], professions },
    world: { names: { town: 'Home Town', farm: 'Home Farm' }, towns: Object.fromEntries(TOWN_LANES.slice(1).map(([town], i) => [
      town, { names: { town: 'Town ' + (i + 2), farm: 'Farm ' + (i + 2) }, places: {}, notes: [] },
    ])) },
    opening: { ...opening, towns: Object.fromEntries(TOWN_LANES.slice(1).map(([town]) => [town, opening])) },
    household: { duos: [], houseLines: {}, duoLines: {} },
    umas: Object.fromEntries(TIER_MEMBERS.map(member => [member.storyId, { characterId: member.storyId, dream: 'A year in the valley.' }])),
    routes: Object.fromEntries(TIER_MEMBERS.map(member => [member.storyId, { characterId: member.storyId,
      events: [{ id: 'arrival', steps: [{ say: member.storyId, line: 'See you at the square.' }] }],
    }])),
    pairs: { [a + '-' + b]: { a, b, levels: [{ hearts: 1, steps: [{ say: b, line: 'The market is open.' }] }] } },
  }
}
