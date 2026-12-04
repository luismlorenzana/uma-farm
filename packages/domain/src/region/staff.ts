import type { StoryPack } from '../story/pack'
import type { ProfessionSeats, TownProfession } from '../town/professions'
import type { ExpansionPlacement } from './roster'
import { REGION_TOWNS, type RegionTown } from './turn'

export interface RegionalStaff {
  homeTown: Record<string, RegionTown>
  town: Record<RegionTown, NonNullable<StoryPack['town']>>
}

/** Every service remains available. An unoccupied seat has no actor or relationship rewards. */
export function regionalStaff(pack: Pick<StoryPack, 'town'>, placements: readonly ExpansionPlacement[]): RegionalStaff {
  const offices = new Map((pack.town?.professions ?? []).map(job => [job.id, job]))
  const homeTown: RegionalStaff['homeTown'] = {}
  const partnersByTown = new Map(REGION_TOWNS.map(town => [town, new Map<string, [string | null, string | null]>()]))
  for (const { actor, town, profession, seat } of placements) {
    const partners = partnersByTown.get(town)
    const job = offices.get(profession)
    if (!partners || !job || homeTown[actor]) throw new Error('Invalid regional profession assignment.')
    const atOffice = partners.get(profession) ?? [null, null]
    const early = job.partners[0] === actor
    const late = job.partners[1] === actor
    const slot = seat ?? (early ? 0 : late ? 1 : atOffice[0] === null ? 0 : 1)
    if (atOffice[slot] !== null) throw new Error('A regional office seat has more than one worker.')
    homeTown[actor] = town
    atOffice[slot] = actor
    partners.set(profession, atOffice)
  }
  const town = Object.fromEntries(REGION_TOWNS.map(id => {
    const professions = [...offices.values()].map(job => {
      const partners: ProfessionSeats = partnersByTown.get(id)!.get(job.id) ?? [null, null]
      return { ...job, partners } satisfies TownProfession
    })
    return [id, { ...pack.town, professions }]
  })) as RegionalStaff['town']
  return { homeTown, town }
}
