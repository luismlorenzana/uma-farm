import { REFRESHED_CAST } from '../story/roster-revision'
import type { StoryPack } from '../story/pack'
import { REGION_TOWNS, type RegionTown } from './turn'

export interface ExpansionPlacement {
  actor: string
  town: RegionTown
  class: string
  profession: string
  seat?: 0 | 1
}

/** Validates the whole activation without loading any art or dialogue bytes. */
export function expansionReadiness(
  pack: StoryPack, placements: readonly ExpansionPlacement[], approvedBases: ReadonlySet<string>,
) {
  const returning = new Set(REFRESHED_CAST)
  const newIds = new Set(pack.world?.expansionCast)
  const expected = new Set([...returning, ...newIds])
  const entries = new Map(pack.cast.umas.map(uma => [uma.characterId, uma]))
  const cities = new Map(REGION_TOWNS.map(town => [town, placements.filter(item => item.town === town)]))
  const assigned = new Set(placements.map(item => item.actor))
  const classes = new Map<string, Set<RegionTown>>()
  for (const placement of placements) {
    const towns = classes.get(placement.class) ?? new Set<RegionTown>()
    towns.add(placement.town)
    classes.set(placement.class, towns)
  }
  const professionIds = new Set(pack.town?.professions?.map(job => job.id))
  const towns = Object.fromEntries([...cities].map(([town, rows]) => {
    const filled = [...professionIds].filter(id => rows.filter(row => row.profession === id).length === 2).length
    return [town, { actors: rows.length, staffedProfessions: filled }]
  }))
  const missingActors = [...expected].filter(id => !entries.has(id) || !pack.bibles.has(id) || !pack.scripted.get(id)?.size).length
  const missingNewcomerNames = [...newIds].filter(id => !entries.get(id)?.name?.trim()).length
  const missingBaseArt = [...newIds].filter(id => !approvedBases.has(id)).length
  const missingNewcomerRoutes = [...newIds].filter(id => pack.scripted.get(id)?.size !== 78).length
  const completeClasses = [...classes].filter(([name, sectors]) => name.trim() && sectors.size === REGION_TOWNS.length).length
  const validPlacement = assigned.size === 250 && placements.length === 250 && [...assigned].every(id => expected.has(id))
    && placements.every(row => returning.has(row.actor) === (row.town === REGION_TOWNS[0]))
  const ready = newIds.size === 200 && expected.size === 250 && entries.size === 250 && pack.cast.umas.length === 250
    && !missingActors && !missingNewcomerNames && !missingNewcomerRoutes && !missingBaseArt
    && validPlacement && classes.size === 50 && completeClasses === 50 && professionIds.size === 25
    && Object.values(towns).every(row => row.actors === 50 && row.staffedProfessions === 25)
  return {
    ready, actors: entries.size, newcomers: newIds.size, towns, completeClasses, validPlacement,
    missingActors, missingNewcomerNames, missingNewcomerRoutes, missingBaseArt,
  }
}
