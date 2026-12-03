import { parseSave } from '../save/save'
import { SaveRuleError } from '../save/rules'
import { type FarmSave, type SaveV9 } from '../save/v4'
import { ESTATE_WINGS } from './estate'
import { farmForTown, withTownFarm } from './farms'
import { houseRegionalSpouse, startRegionalPlay, type RegionalPlay } from './play'
import type { RegionTown } from './turn'
import { CAST_REVISION } from '../story/roster-revision'

const ORIGINAL = 'town-1'

/** The first farm stays in the established root fields. Extra farms share one account and clock. */
export function encodeRegionalSave(state: RegionalPlay): SaveV9 {
  const { save, ...rest } = state
  const { [ORIGINAL]: primary, ...farms } = state.farms
  const { [ORIGINAL]: firstDay, ...days } = state.days
  const { [ORIGINAL]: firstShipments, ...shipments } = state.shipments
  if (!primary || !save.castRevision) throw new SaveRuleError('not-ready', 'Load the verified farm cast before opening the region.')
  const packed = parseSave({
    ...withTownFarm(save, primary),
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
  return {
    ...region,
    save: { ...base, version: save.relationshipCredits ? 8 : 7 },
    farms: { ...region.farms, [ORIGINAL]: farmForTown(save) },
    days: { ...region.days, [ORIGINAL]: save.today },
    shipments: { ...region.shipments, [ORIGINAL]: save.diary.shipped },
  }
}

/** Switch at a new morning. The current farm keeps its date, stock, work schedules and relationship history. */
export function migrateRegionalSave(save: FarmSave, homeTown: Record<string, RegionTown>): SaveV9 {
  if (isRegionalSave(save)) return save
  if (save.today.actions || save.today.eventActions || save.today.crew || save.longGame?.night || save.today.town) {
    throw new SaveRuleError('not-ready', 'Finish this day on the original farm before opening the region.')
  }
  const state = startRegionalPlay(save, homeTown)
  let housed = state
  for (const [id, relationship] of Object.entries(save.love)) {
    if (relationship.stage !== 'spouse') continue
    const available = ESTATE_WINGS.find(wing =>
      Object.values(housed.estate.residents).filter(room => room.wing === wing).length < housed.estate.capacity[wing])
    if (!available) throw new SaveRuleError('locked', 'The estate has no remaining rooms.')
    const room = Object.values(housed.estate.residents).filter(room => room.wing === available).length + 1
    housed = houseRegionalSpouse(housed, id, { wing: available, room })
  }
  return encodeRegionalSave(housed)
}
