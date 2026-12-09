import { REGION_TOWNS, type RegionTown } from './turn'

export const FARM_TIERS = ['T1', 'T2', 'T3', 'T4', 'T5'] as const
export type FarmTier = typeof FARM_TIERS[number]
export const TOWN_LANES = [
  ['willowmere', 'uma'], ['rookhaven', 'human'], ['larkcliff', 'aasimar'],
  ['emberwick', 'tiefling'], ['heronsford', 'elf'],
] as const
export type StoryTown = (typeof TOWN_LANES)[number][0]
export type FarmLane = (typeof TOWN_LANES)[number][1]
export const PRIMARY_TOWN: StoryTown = 'willowmere'
export const townSector = (town: StoryTown): RegionTown => REGION_TOWNS[TOWN_LANES.findIndex(([key]) => key === town)]!
export const storyTown = (sector: RegionTown): StoryTown => TOWN_LANES[REGION_TOWNS.indexOf(sector)]![0]
export const isStoryTown = (value: unknown): value is StoryTown => TOWN_LANES.some(([town]) => town === value)

export const ACTOR_ID = /^s?[1-9]\d*$/
const RANKER_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const CONTENT_SHA = /^[0-9a-f]{64}$/

export interface TierMember {
  rankerId: string
  storyId: string
  tier: FarmTier
  slot: number
  lane: FarmLane
  town: StoryTown
}

export interface TierRoster {
  version: 1
  ranker: { revision: number; sha256: string }
  tiers: FarmTier[]
  members: TierMember[]
  /** Packaged content can advance at dawn without changing the Ranker placements. */
  contentRevision?: string
}

const validTier = (value: unknown): value is FarmTier => FARM_TIERS.some(tier => tier === value)
const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected a tier release record.')
  return value as Record<string, unknown>
}

/** Also normalizes the public roster to its six allowed fields. Authoring metadata stays in the source annex. */
export function parseTierRoster(raw: unknown): TierRoster {
  const row = record(raw), ranker = record(row.ranker)
  const tiers = row.tiers
  if (row.version !== 1 || typeof ranker.revision !== 'number' || !Number.isSafeInteger(ranker.revision) || ranker.revision < 1
    || typeof ranker.sha256 !== 'string' || !CONTENT_SHA.test(ranker.sha256) || !Array.isArray(tiers)
    || !tiers.every(validTier) || tiers[0] !== 'T1'
    || tiers.some((tier, i) => i > 0 && FARM_TIERS.indexOf(tiers[i - 1]!) >= FARM_TIERS.indexOf(tier))) {
    throw new Error('Expected a pinned Ranker revision and ordered, explicit Farm tiers beginning with T1.')
  }
  if (!Array.isArray(row.members) || row.members.length > FARM_TIERS.length * 50) throw new Error('Invalid Farm roster size.')
  const ids = new Set<string>(), identities = new Set<string>(), slots = new Set<string>()
  const members = row.members.map((value: unknown): TierMember => {
    const { rankerId, storyId, tier, slot, lane, town } = record(value)
    if (typeof rankerId !== 'string' || !RANKER_ID.test(rankerId) || identities.has(rankerId)
      || typeof storyId !== 'string' || !ACTOR_ID.test(storyId) || ids.has(storyId)
      || !validTier(tier) || !isStoryTown(town) || TOWN_LANES.find(([place]) => place === town)?.[1] !== lane
      || typeof slot !== 'number' || !Number.isInteger(slot) || slot < 1 || slot > 10
      || slots.has(`${tier}:${town}:${slot}`)) throw new Error('Duplicate or invalid Farm roster placement.')
    ids.add(storyId)
    identities.add(rankerId)
    slots.add(`${tier}:${town}:${slot}`)
    return { rankerId, storyId, tier, slot, lane: lane as FarmLane, town }
  })
  for (const tier of tiers) {
    if (members.filter(member => member.tier === tier).length !== 50) throw new Error(`${tier} needs ten verified actors in each town.`)
  }
  if (row.contentRevision !== undefined && (typeof row.contentRevision !== 'string' || !CONTENT_SHA.test(row.contentRevision))) {
    throw new Error('Invalid regional content revision.')
  }
  return { version: 1, ranker: { revision: ranker.revision, sha256: ranker.sha256 }, tiers, members,
    ...(row.contentRevision === undefined ? {} : { contentRevision: row.contentRevision }) }
}

export const activeTierMembers = (roster: TierRoster): TierMember[] => roster.members.filter(member => roster.tiers.includes(member.tier))

/** A published actor keeps her ID and town when a later content pack opens. */
export function checkTierAddition(previous: TierRoster, next: TierRoster): void {
  const after = new Map(activeTierMembers(next).map(member => [member.rankerId, member]))
  if (previous.tiers.some(tier => !next.tiers.includes(tier)) || activeTierMembers(previous).some(member => {
    const match = after.get(member.rankerId)
    return match?.storyId !== member.storyId || match.town !== member.town
  })) throw new Error('A tier addition may not remove or remap an active member.')
}

export function tierHomeTowns(roster: TierRoster): Record<string, RegionTown> {
  return Object.fromEntries(activeTierMembers(roster).map(member => [member.storyId, townSector(member.town)]))
}
