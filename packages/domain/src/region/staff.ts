import type { StoryPack } from '../story/pack'
import type { TownProfession } from '../town/professions'
import type { ExpansionPlacement } from './roster'
import { REGION_TOWNS, type RegionTown } from './turn'

export interface RegionalStaff {
  homeTown: Record<string, RegionTown>
  town: Record<RegionTown, NonNullable<StoryPack['town']>>
}

/** The same office id can exist in every town. Only its two local staff share its schedule. */
export function regionalStaff(pack: Pick<StoryPack, 'town'>, placements: readonly ExpansionPlacement[]): RegionalStaff {
  const offices = new Map((pack.town?.professions ?? []).map(job => [job.id, job]))
  const homeTown: RegionalStaff['homeTown'] = {}
  const partnersByTown = new Map(REGION_TOWNS.map(town => [town, new Map<string, string[]>()]))
  for (const { actor, town, profession } of placements) {
    const partners = partnersByTown.get(town)
    if (!partners || !offices.has(profession) || homeTown[actor]) throw new Error('Invalid regional profession assignment.')
    const atOffice = partners.get(profession) ?? []
    if (atOffice.length === 2) throw new Error('A regional office has more than two staff.')
    homeTown[actor] = town
    partners.set(profession, [...atOffice, actor])
  }
  const town = Object.fromEntries(REGION_TOWNS.map(id => {
    const professions = [...offices.values()].flatMap(job => {
      const pair = partnersByTown.get(id)!.get(job.id)
      if (!pair) return []
      const [early, late] = pair
      if (!early || !late) throw new Error('A regional office needs two staff.')
      // Existing shift partners retain their order even when placements are sorted by character.
      const partners = job.partners.includes(early) && job.partners.includes(late) ? job.partners : [early, late] as const
      return [{ ...job, partners } satisfies TownProfession]
    })
    return [id, { ...pack.town, professions }]
  })) as RegionalStaff['town']
  return { homeTown, town }
}
