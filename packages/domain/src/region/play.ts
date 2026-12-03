import { settleCrewShift } from '../farm/farmhands'
import { talentsD, type TalentOf } from '../farm/talents'
import { setOrchardFruit } from '../fields/fields'
import { settleAccounts } from '../farm/economy'
import { settleUnfinished } from '../kitchen/kitchen'
import { payTownOrders } from '../town/requests'
import type { StoryPack } from '../story/pack'
import { completeVisit, planVisit, settleVisits } from '../romance/long-game'
import type { Visit } from '../save/long-game'
import { noPack } from '../story/placeholders'
import {
  checkGoals, finishTheLoads, growCrops, payTheBin, raiseBuildings, runNight,
  tendAnimals, turnCalendar, witherCrops,
} from '../night/end-day'
import { SaveRuleError } from '../save/rules'
import { newTodayV4, type FarmSave, type TodayV4 } from '../save/v4'
import { ESTATE_WINGS, moveEstateResident, type Estate, type EstateRoom } from './estate'
import { farmForTown, startTownFarms, withTownFarm, type TownFarms } from './farms'
import { finishRegionalPhase, REGION_BUDGETS, REGION_TOWNS, spendRegionalActions, startRegionalTurn, townInPlay, type RegionalTurn, type RegionTown } from './turn'

export interface RegionalState {
  turn: RegionalTurn
  farms: TownFarms
  days: Partial<Record<RegionTown, TodayV4>>
  shipments: Partial<Record<RegionTown, FarmSave['diary']['shipped']>>
  homeTown: Record<string, RegionTown>
  estate: Estate
  visitors: Visit[]
}

export interface RegionalPlay extends RegionalState {
  save: FarmSave
}

export function startRegionalPlay(save: FarmSave, homeTown: Record<string, RegionTown> = {}): RegionalPlay {
  return {
    save, turn: startRegionalTurn(save.calendar.day, REGION_TOWNS),
    farms: startTownFarms(save, REGION_TOWNS), days: { 'town-1': save.today },
    shipments: { 'town-1': save.diary.shipped }, homeTown,
    estate: { capacity: { 'wing-1': 50, 'wing-2': 50, 'wing-3': 50, 'wing-4': 50, 'wing-5': 50 }, residents: {} },
    visitors: [],
  }
}

/** Project the active farm into the original rules, with each worker in only her own town. */
export function regionalFarm(state: RegionalPlay, town: RegionTown): FarmSave {
  const farm = state.farms[town]
  if (!farm) throw new SaveRuleError('bad-job', 'That farm isn’t active.')
  const roster = Object.fromEntries(Object.entries(state.save.roster)
    .filter(([id]) => (state.homeTown[id] ?? 'town-1') === town))
  const today = state.days[town] ?? newTodayV4()
  return {
    ...withTownFarm(state.save, farm), roster, today,
    diary: { ...state.save.diary, shipped: state.shipments[town] ?? {} },
  }
}

function recordFarm(state: RegionalPlay, town: RegionTown, farm: FarmSave): RegionalPlay {
  return {
    ...state,
    save: { ...state.save, gold: farm.gold, roster: { ...state.save.roster, ...farm.roster },
      diary: { ...farm.diary, shipped: state.save.diary.shipped },
      farm: { ...state.save.farm, loans: farm.farm.loans } },
    farms: { ...state.farms, [town]: farmForTown(farm) },
    days: { ...state.days, [town]: farm.today },
    shipments: { ...state.shipments, [town]: farm.diary.shipped },
  }
}

export function playRegionalFarmAction(
  state: RegionalPlay, expectedPhase: string, town: RegionTown, act: (farm: FarmSave) => FarmSave,
): RegionalPlay {
  if (town !== townInPlay(state.turn)) throw new SaveRuleError('not-ready', 'This farm’s daytime pass is closed.')
  const before = regionalFarm(state, town)
  const after = act(before)
  const turn = spendRegionalActions(state.turn, expectedPhase, after.today.actions - before.today.actions)
  return { ...recordFarm(state, town, after), turn }
}

const FARM_NIGHT = [payTheBin, growCrops, tendAnimals, finishTheLoads, witherCrops]

export function finishRegionalPlayPhase(
  state: RegionalPlay, expectedPhase: string, storyFor?: (town: RegionTown) => StoryPack, talentOf: TalentOf = talentsD,
): RegionalPlay {
  let requestRevenue = 0
  let restaurantRevenue = 0
  const result = finishRegionalPhase(state, state.turn, expectedPhase, {
    finishMorning: (current, town) => recordFarm(current, town, settleCrewShift(regionalFarm(current, town), talentOf, storyFor?.(town) ?? null)),
    settleFarm: (current, town) => {
      const farm = settleUnfinished(regionalFarm(current, town), { story: storyFor?.(town) ?? null, talentOf })
      const orders = payTownOrders(runNight(farm, {}, FARM_NIGHT.map(run => ({ run }))))
      requestRevenue += orders.gold
      const service = farm.workshops.restaurant?.last
      if (service?.day === current.turn.day) restaurantRevenue += service.sales + service.tips
      return recordFarm(current, town, orders.save)
    },
    advanceDate: (current, nextDate) => {
      // The five farms earn independently. The shared account sweeps that income once.
      const income = current.save.gold - state.save.gold + restaurantRevenue
      const billed = settleAccounts(settleVisits(current.save, null), income, null, restaurantRevenue, requestRevenue).save
      const shared = runNight(billed, {}, [{ run: turnCalendar }])
      if (shared.calendar.day !== nextDate) throw new Error('The regional date is out of sync.')
      let next = { ...current, save: shared }
      for (const town of current.turn.towns) {
        const local = regionalFarm(next, town)
        const farm = { ...local, today: newTodayV4(),
          farm: { ...local.farm, ...(town === 'town-1' ? { owed: billed.farm.owed, short: billed.farm.short,
            income: billed.farm.income, accounts: billed.farm.accounts, financeLog: billed.farm.financeLog } : {}) },
        }
        next = recordFarm(next, town, runNight(setOrchardFruit(farm), {}, [{ run: raiseBuildings }, { run: checkGoals }]))
      }
      return { ...next, days: {}, visitors: [] }
    },
  })
  return { ...result.state, turn: result.turn }
}

export function houseRegionalSpouse(state: RegionalPlay, id: string, room: EstateRoom): RegionalPlay {
  return { ...state, estate: moveEstateResident(state.save, state.estate, id, room) }
}

const birthdayAlone = () => false

function forEstateVisit(state: RegionalPlay, id: string): FarmSave | null {
  const relationship = state.save.love[id]
  const room = state.estate.residents[id]
  if (state.turn.phase !== 'night' || relationship?.stage !== 'spouse' || !room || !ESTATE_WINGS.includes(room.wing)) return null
  return {
    ...state.save, today: newTodayV4(), love: { ...state.save.love, [id]: { ...relationship, house: 0 } },
    longGame: { weddings: [], celebrations: {}, love: {}, ...state.save.longGame, night: { day: state.turn.day, visits: state.visitors } },
  }
}

export function estateVisitOf(state: RegionalPlay, id: string): Visit | null {
  const save = forEstateVisit(state, id)
  return save ? planVisit(save, noPack(), [id], 'pajamas', birthdayAlone, undefined, undefined, REGION_BUDGETS[state.turn.budget].night) : null
}

/** The estate keeps one evening budget, using the existing rewards and replay receipt rules. */
export function spendEstateVisit(state: RegionalPlay, expectedPhase: string, visit: Visit, slot: number): RegionalPlay {
  const projected = forEstateVisit(state, visit.who[0])
  if (!projected) throw new SaveRuleError('locked', 'Visit an estate resident during the shared night.')
  const turn = spendRegionalActions(state.turn, expectedPhase, 1)
  const completed = completeVisit(projected, noPack(), visit, slot, birthdayAlone, undefined, REGION_BUDGETS[state.turn.budget].night)
  const { night, ...longGame } = completed.longGame!
  return { ...state, turn, save: { ...state.save, longGame }, visitors: night!.visits }
}
