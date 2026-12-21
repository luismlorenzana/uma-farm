import { parseSave } from '../save/save'
import { SaveRuleError } from '../save/rules'
import { type FarmSave, type SaveV9 } from '../save/v4'
import { ESTATE_WINGS } from './estate'
import { farmForTown, withTownFarm, withValleyFinances } from './farms'
import { houseRegionalSpouse, regionalActorActive, startRegionalPlay, type RegionalPlay } from './play'
import type { RegionTown } from './turn'
import { tierHomeTowns, type TierRoster } from './tier'
import { CAST_REVISION } from '../story/roster-revision'

const ORIGINAL = 'town-1'

/** The first farm stays in the established root fields. Extra farms share one account and clock. */
export function encodeRegionalSave(state: RegionalPlay): SaveV9 {
  const { save, ...rest } = state.edition ? houseActiveSpouses(state) : state
  const { [ORIGINAL]: primary, ...farms } = state.farms
  const { [ORIGINAL]: firstDay, ...days } = state.days
  const { [ORIGINAL]: firstShipments, ...shipments } = state.shipments
  if (!primary || !save.castRevision) throw new SaveRuleError('not-ready', 'Load the verified farm cast before opening the region.')
  const original = withTownFarm(save, primary)
  const packed = parseSave({
    ...original,
    farm: withValleyFinances(original.farm, save.farm),
    today: firstDay ?? save.today,
    diary: { ...save.diary, shipped: firstShipments ?? {} },
    version: 9, region: { ...rest, farms, days, shipments },
  })
  return packed as SaveV9
}

export function isRegionalSave(save: FarmSave): save is SaveV9 {
  return save.version === 9 && save.castRevision === CAST_REVISION && save.region !== undefined
}

export function openRegionalSave(save: SaveV9): RegionalPlay {
  const { region, ...base } = save
  const sequence = Math.max(save.farm.counts['credit-sequence'] ?? 0,
    ...Object.values(region.farms).map(farm => farm.farm.counts['credit-sequence'] ?? 0),
    ...save.farm.loans.map(loan => /^credit:\d+$/.test(loan.for) ? Number(loan.for.slice(7)) : 0))
  const farm = sequence ? { ...base.farm, counts: { ...base.farm.counts, 'credit-sequence': sequence } } : base.farm
  return {
    ...region,
    save: { ...base, farm, version: save.relationshipCredits ? 8 : 7 },
    farms: { ...region.farms, [ORIGINAL]: farmForTown(save) },
    days: { ...region.days, [ORIGINAL]: save.today },
    shipments: { ...region.shipments, [ORIGINAL]: save.diary.shipped },
    farmMilestones: { [ORIGINAL]: save.diary.milestones.filter(id => !id.startsWith('town-')), ...region.farmMilestones },
  }
}

/** Switch at a new morning. The current farm keeps its date, stock, work schedules and relationship history. */
export function canOpenRegion(save: FarmSave): boolean {
  return !save.today.actions && !save.today.eventActions && !save.today.crew && !save.longGame?.night
    && !save.today.town && !save.workshops.current && !save.workshops.festival?.active
}

function houseActiveSpouses(state: RegionalPlay): RegionalPlay {
  let housed = state
  for (const [id, relationship] of Object.entries(state.save.love)) {
    if (relationship.stage !== 'spouse' || !regionalActorActive(state, id) || housed.estate.residents[id]) continue
    const available = ESTATE_WINGS.find(wing =>
      Object.values(housed.estate.residents).filter(room => room.wing === wing).length < housed.estate.capacity[wing])
    if (!available) throw new SaveRuleError('locked', 'The estate has no remaining rooms.')
    const rooms = new Set(Object.values(housed.estate.residents).filter(room => room.wing === available).map(room => room.room))
    let room = 1
    while (rooms.has(room)) room++
    housed = houseRegionalSpouse(housed, id, { wing: available, room })
  }
  return housed
}

export function migrateRegionalSave(save: FarmSave, homeTown: Record<string, RegionTown>, edition?: string): SaveV9 {
  if (isRegionalSave(save)) return save
  if (!canOpenRegion(save)) {
    throw new SaveRuleError('not-ready', 'Finish this day on the original farm before opening the region.')
  }
  const state = { ...startRegionalPlay(save, homeTown), ...(edition ? { edition } : {}) }
  return encodeRegionalSave(edition ? state : houseActiveSpouses(state))
}

export function activateRegionalTier(save: FarmSave, roster: TierRoster, edition: string): SaveV9 {
  const homeTown = tierHomeTowns(roster)
  if (!isRegionalSave(save)) return migrateRegionalSave(save, homeTown, edition)
  if (save.region.edition === edition) return save
  const play = openRegionalSave(save)
  if (play.edition && Object.entries(play.homeTown).some(([id, town]) => homeTown[id] !== town)) {
    throw new SaveRuleError('not-ready', 'This edition does not include everyone already released on this farm.')
  }
  if (play.dates?.open || play.turn.index !== 0 || play.turn.phase !== 'morning' || play.turn.spent !== 0) return save
  return encodeRegionalSave({ ...play, homeTown, edition })
}
