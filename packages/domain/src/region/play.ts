import { setAutoWork, setTasks, settleCrewShift } from '../farm/farmhands'
import { talentsD, type TalentOf } from '../farm/talents'
import { setOrchardFruit } from '../fields/fields'
import { setFieldPlan } from '../fields/production'
import type { Season } from '../farm/calendar'
import { settleAccounts, upkeepOf, UPKEEP_BUILDING, UPKEEP_RESIDENT, type FoodBill } from '../farm/economy'
import { eatTonight } from '../farm/food'
import { packExpeditions } from '../expeditions/expeditions'
import { settleUnfinished } from '../kitchen/kitchen'
import { CAFE_TUTORIAL_DONE, payTownOrders } from '../town/requests'
import { withFarmPoints } from '../farm/diary'
import { availableStock, pinSupplyProject } from '../farm/production'
import { setStationPlan } from '../gathering/stations'
import { requestHolds } from '../town/request-stock'
import { parseStockKey } from '../save/warehouse'
import { availableDishes } from '../expeditions/stock'
import { awayForNight } from '../expeditions/presence'
import type { StoryPack } from '../story/pack'
import { completeVisit, longGameEnabled, partnerLock, planVisit, settleVisits } from '../romance/long-game'
import type { Visit, VisitKind } from '../save/long-game'
import { isBirthday, NO_BIRTHDAYS, type Birthdays } from '../romance/days'
import { wantsBirthdayAlone } from '../romance/homestead'
import { festivalsOf, noPack } from '../story/placeholders'
import {
  checkGoals, finishTheLoads, growCrops, payTheBin, raiseBuildings, runNight, tendAnimals, turnCalendar, witherCrops,
  farmhandsWork, ranchNightChores, nightExtras, nightChores, tickRanks, tickBonds, payLine, countWellFed,
  buildSummary, householdMilestones, openRingBench, returnTheExpeditions, levelAtNight, unlockTownNotes, festivalPreparations,
} from '../night/end-day'
import { SaveRuleError } from '../save/rules'
import { isDishId, newTodayV4, type FarmSave, type FarmTask, type FieldPlan, type StationTarget, type TodayV4 } from '../save/v4'
import type { StationId } from '../gathering/ids'
import type { FarmPlaceId } from '../farm/places'
import { ESTATE_WINGS, moveEstateResident, type Estate, type EstateRoom } from './estate'
import { farmForTown, startTownFarms, transferTownStock, withTownFarm, withValleyFinances, type TownFarms } from './farms'
import { finishRegionalPhase, REGION_BUDGETS, REGION_TOWNS, regionalPhaseKey, spendRegionalActions, startRegionalTurn, townInPlay, type RegionalTurn, type RegionTown } from './turn'
import { regionalPairPresent, regionalPresence } from './tier-story'
import { onFarmToday } from '../town/town'
import { expireFestivalPlan, releaseFestivalPlan } from '../festivals/journal'

import type { ValleyDates } from './date-state'
import type { ValleyEndings } from './ending-state'

export interface RegionalState {
  turn: RegionalTurn
  farms: TownFarms
  days: Partial<Record<RegionTown, TodayV4>>
  shipments: Partial<Record<RegionTown, FarmSave['diary']['shipped']>>
  farmMilestones?: Partial<Record<RegionTown, string[]>>
  homeTown: Record<string, RegionTown>
  estate: Estate
  visitors: Visit[]
  dates?: ValleyDates
  endings?: ValleyEndings
  stay?: true
  /** When present, homeTown is the active roster. Unlisted records are retained for a later edition. */
  edition?: string
  family?: 'official'
}

export const regionalActorActive = (state: RegionalState, id: string): boolean => !state.edition || Object.hasOwn(state.homeTown, id)
const selectActors = <T>(state: RegionalState, data: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(data).filter(([id]) => regionalActorActive(state, id)))

/** A gameplay view. The durable save retains inactive actors and exact historical receipts. */
export function activeRegionalSave(state: RegionalPlay): FarmSave {
  const { save } = state
  if (!state.edition) return save
  const active = (id: string) => regionalActorActive(state, id)
  const pair = (ids: readonly string[]) => ids.every(active)
  const game = save.longGame
  return {
    ...save,
    roster: selectActors(state, save.roster),
    love: selectActors(state, save.love),
    arrivals: save.arrivals.filter(active),
    memories: selectActors(state, save.memories),
    gallery: selectActors(state, save.gallery),
    library: save.library && selectActors(state, save.library),
    town: selectActors(state, save.town),
    bonds: Object.fromEntries(Object.entries(save.bonds).filter(([key]) => pair(key.split(':')))),
    longGame: game && {
      ...game, weddings: game.weddings.filter(active), love: selectActors(state, game.love),
      duos: game.duos?.filter(pair), outings: game.outings?.filter(outing => pair(outing.who)),
      gifts: game.gifts?.map(gift => ({ ...gift, crew: gift.crew.filter(active) })),
      morning: game.morning && pair(game.morning.who) ? game.morning : undefined,
      earned: game.earned && Object.fromEntries(Object.entries(game.earned).map(([id, earned]) =>
        [id, { ...earned, guests: earned.guests.filter(active) }])),
    },
  }
}

function recordShared(state: RegionalPlay, after: FarmSave): FarmSave {
  const before = state.save
  const { regionalView: _runtime, farmScope: _sector, ...clean } = after
  if (!state.edition) return clean
  const active = (id: string) => regionalActorActive(state, id)
  const restore = <T>(old: Record<string, T>, updated: Record<string, T>): Record<string, T> =>
    ({ ...Object.fromEntries(Object.entries(old).filter(([id]) => !active(id))), ...updated })
  const dormant = (who: readonly string[]) => who.some(id => !active(id))
  const prior = before.longGame, game = after.longGame
  return {
    ...clean,
    love: restore(before.love, after.love),
    arrivals: [...new Set([...before.arrivals.filter(id => !active(id)), ...after.arrivals])],
    memories: restore(before.memories, after.memories),
    gallery: restore(before.gallery, after.gallery),
    library: before.library || after.library ? restore(before.library ?? {}, after.library ?? {}) : undefined,
    town: restore(before.town, after.town),
    bonds: { ...Object.fromEntries(Object.entries(before.bonds).filter(([key]) => dormant(key.split(':')))), ...after.bonds },
    longGame: game && {
      ...game,
      weddings: [...new Set([...prior?.weddings ?? [], ...game.weddings])].sort((a, b) =>
        (after.love[a]?.wed ?? before.love[a]?.wed ?? 0) - (after.love[b]?.wed ?? before.love[b]?.wed ?? 0)),
      love: restore(prior?.love ?? {}, game.love),
      earned: prior?.earned || game.earned ? { ...game.earned, ...prior?.earned } : undefined,
      duos: prior?.duos || game.duos ? [...prior?.duos?.filter(dormant) ?? [], ...game.duos ?? []] : undefined,
      outings: prior?.outings || game.outings ? [...prior?.outings?.filter(outing => dormant(outing.who)) ?? [], ...game.outings ?? []] : undefined,
      gifts: game.gifts?.map(gift => {
        const historical = prior?.gifts?.find(row => row.day === gift.day && row.key === gift.key)
        return { ...gift, crew: [...new Set([...gift.crew, ...historical?.crew.filter(id => !active(id)) ?? []])] }
      }),
    },
  }
}

export interface RegionalPlay extends RegionalState {
  save: FarmSave
}

export function startRegionalPlay(save: FarmSave, homeTown: Record<string, RegionTown> = {}): RegionalPlay {
  return {
    save, turn: startRegionalTurn(save.calendar.day, REGION_TOWNS),
    farms: startTownFarms(save, REGION_TOWNS), days: { 'town-1': save.today },
    shipments: { 'town-1': save.diary.shipped },
    farmMilestones: { 'town-1': save.diary.milestones }, homeTown,
    estate: { capacity: { 'wing-1': 50, 'wing-2': 50, 'wing-3': 50, 'wing-4': 50, 'wing-5': 50 }, residents: {} },
    visitors: [],
  }
}

/** Project the active farm into the original rules, with each worker in only her own town. */
export function regionalFarm(state: RegionalPlay, town: RegionTown): FarmSave {
  const farm = state.farms[town]
  if (!farm) throw new SaveRuleError('bad-job', 'That farm isn’t active.')
  const active = activeRegionalSave(state)
  const roster = Object.fromEntries(Object.entries(active.roster)
    .filter(([id]) => (state.homeTown[id] ?? 'town-1') === town))
  const today = state.days[town] ?? newTodayV4()
  const local = withTownFarm(active, farm)
  const journal = active.eventJournal
  const foreignPlan = journal?.plan && (journal.plan.town ?? 'town-1') !== town
  const milestones = state.farmMilestones?.[town] ?? (town === 'town-1'
    ? active.diary.milestones.filter(id => !id.startsWith('town-'))
    : active.diary.milestones.includes(`${town}:${CAFE_TUTORIAL_DONE}`) ? [CAFE_TUTORIAL_DONE] : [])
  const view = {
    ...local, roster, today, ...(state.edition ? { farmScope: town } : {}),
    ...(foreignPlan ? { eventJournal: { ...journal, plan: undefined } } : {}),
    farm: withValleyFinances(local.farm, active.farm),
    diary: { ...active.diary, shipped: state.shipments[town] ?? {}, milestones },
  }
  return town !== 'town-1' && !state.farmMilestones?.[town] ? withFarmPoints(view) : view
}

export function regionalActionView(state: RegionalPlay, storyFor?: (town: RegionTown) => StoryPack): FarmSave {
  const town = townInPlay(state.turn)
  const view = regionalFarm(state, town ?? 'town-1')
  const { phase, budget } = state.turn
  const limit = phase === 'night' ? view.today.actions : view.today.actions + REGION_BUDGETS[budget][phase] - state.turn.spent
  const cache = new Map<number, ReturnType<typeof regionalPresence>>()
  const forDay = (day: number) => {
    const prior = cache.get(day)
    if (prior) return prior
    const current = storyFor ? regionalPresence(state, storyFor, day) : new Map()
    cache.set(day, current)
    return current
  }
  return {
    ...view, roster: activeRegionalSave(state).roster,
    today: { ...view.today, dayParts: true, regionalPass: { part: phase, limit } },
    ...(storyFor ? { regionalView: {
      sector: town,
      homeFarm: id => regionalFarm(state, state.homeTown[id] ?? 'town-1'),
      homeStory: id => storyFor(state.homeTown[id] ?? 'town-1'),
      local: id => town !== null && state.homeTown[id] === town,
      location: (id, day) => forDay(day).get(id),
      occasions: new Set(Object.values(state.days).flatMap(day => day.occasions ?? [])),
      presence: (id, day) => {
        const here = forDay(day).get(id)
        return here && here.town === town ? { at: here.place, by: here.by } : { at: null, by: null }
      },
      together: (a, b) => {
        if (phase === 'night') return !!state.estate.residents[a] && !!state.estate.residents[b]
        const at = forDay(state.turn.day)
        if (at.get(a)?.town === town && regionalPairPresent(a, b, at)) return true
        return town !== null && state.homeTown[a] === town && state.homeTown[b] === town
          && onFarmToday(view, storyFor(town), a) && onFarmToday(view, storyFor(town), b)
      },
    } } : {}),
  }
}

function recordFarm(state: RegionalPlay, town: RegionTown, farm: FarmSave): RegionalPlay {
  const { regionalPass: _view, ...today } = farm.today
  const prior = state.save.eventJournal?.plan
  const owner = prior?.town ?? 'town-1'
  const foreign = prior && owner !== town
  const replaced = foreign && !!farm.eventJournal?.plan
  const released = replaced ? releaseFestivalPlan(regionalFarm(state, owner)) : null
  const shared = recordShared(state, { ...farm, roster: { ...state.save.roster, ...farm.roster },
    ...(foreign && !replaced ? { eventJournal: { ...farm.eventJournal, plan: prior } } : {}),
  })
  const farms = { ...state.farms, [town]: farmForTown(farm) }
  if (released) farms[owner] = farmForTown(released)
  const milestones = [...new Set([
    ...state.save.diary.milestones,
    ...farm.diary.milestones.map(id => id === CAFE_TUTORIAL_DONE && town !== 'town-1' ? `${town}:${id}` : id),
  ])]
  return {
    ...state,
    save: { ...shared, ...farmForTown(state.save), gold: farm.gold,
      diary: { ...farm.diary, shipped: state.save.diary.shipped, milestones },
      farm: withValleyFinances(state.save.farm, farm.farm) },
    farms,
    days: { ...state.days, [town]: today },
    shipments: { ...state.shipments, [town]: farm.diary.shipped },
    farmMilestones: { ...state.farmMilestones, [town]: farm.diary.milestones },
  }
}

export function playRegionalFarmAction(
  state: RegionalPlay, expectedPhase: string, town: RegionTown, act: (farm: FarmSave) => FarmSave,
): RegionalPlay {
  if (state.dates?.open) throw new SaveRuleError('not-ready', 'Finish the open date first.')
  if (town !== townInPlay(state.turn)) throw new SaveRuleError('not-ready', 'This farm’s daytime pass is closed.')
  const before = regionalActionView(state)
  const after = act(before)
  const turn = spendRegionalActions(state.turn, expectedPhase, after.today.actions - before.today.actions)
  return { ...recordFarm(state, town, after), turn }
}

export type CrewPlanEdit = { worker: string; tasks: readonly FarmTask[]; append?: boolean } | { workers: readonly string[]; automatic: boolean }
  | { fieldPlan: FieldPlan | null; plot: number; row: number; season: Season }
  | { stationPlan: readonly StationTarget[]; station: StationId }
  | { project: FarmPlaceId }
  | { fieldsPolicy: NonNullable<FarmSave['farm']['autoFields']> }

/** Planning changes the named farm and its own workers without spending or passing the turn. */
export function editRegionalCrewPlan(state: RegionalPlay, town: RegionTown, edit: CrewPlanEdit): RegionalPlay {
  const farm = regionalFarm(state, town)
  const local = (planned: FarmSave): RegionalPlay => ({ ...state, farms: { ...state.farms, [town]: farmForTown(planned) } })
  if ('fieldPlan' in edit) return local(setFieldPlan(farm, edit.plot, edit.row, edit.season, edit.fieldPlan))
  if ('stationPlan' in edit) return local(setStationPlan(farm, edit.station, edit.stationPlan))
  if ('project' in edit) return local(pinSupplyProject(farm, edit.project))
  if ('fieldsPolicy' in edit) {
    const { rows, buySeeds } = edit.fieldsPolicy
    if (!Number.isInteger(rows) || rows < 0 || rows > 8 || typeof buySeeds !== 'boolean') throw new SaveRuleError('bad-job', 'Choose up to eight automatic rows.')
    return local({ ...farm, farm: { ...farm.farm, autoFields: { rows, buySeeds } } })
  }
  const ids = 'worker' in edit ? [edit.worker] : edit.workers
  if (ids.some(id => farm.roster[id]?.farmhand === undefined)) throw new SaveRuleError('bad-job', 'Choose a farmhand assigned to this farm.')
  let planned: FarmSave
  if ('worker' in edit) {
    const tasks = edit.append ? [...farm.roster[edit.worker]?.tasks ?? []] : []
    for (const task of edit.tasks) {
      if (edit.append && tasks.some(existing => JSON.stringify(existing) === JSON.stringify(task))) throw new SaveRuleError('bad-job', 'She already has that task.')
      tasks.push(task)
    }
    planned = setTasks(farm, edit.worker, tasks)
  } else planned = setAutoWork(farm, edit.workers, edit.automatic)
  return { ...state, save: { ...state.save, roster: { ...state.save.roster, ...planned.roster } } }
}

/** Read receipts, household decisions and other free actions can be committed from the estate. */
export function playRegionalNightAction(state: RegionalPlay, view: FarmSave): RegionalPlay {
  const before = regionalActionView(state)
  if (state.turn.phase !== 'night' || view.today.actions !== before.today.actions || view.calendar.day !== before.calendar.day) {
    throw new SaveRuleError('no-actions', 'This action is unavailable at the estate.')
  }
  return recordFarm(state, 'town-1', view)
}

/** Transfer goods out of the active farm. Source reserves and exact lots promised to Requests stay there. */
export function movableTownStock(farm: FarmSave, stock: string): number {
  const lot = parseStockKey(stock)
  if (!lot) return 0
  const held = isDishId(lot.id) ? availableDishes(farm, stock) : (farm.items[lot.id]?.[lot.stars - 1] ?? 0)
  const promised = requestHolds(farm, lot.id)
  const promisedCount = [...promised.values()].reduce((sum, count) => sum + count, 0)
  return Math.max(0, Math.min(held - (promised.get(lot.stars) ?? 0),
    availableStock(farm, lot.id) - promisedCount))
}

export function sendRegionalStock(state: RegionalPlay, expectedPhase: string, from: RegionTown, to: RegionTown, stock: string, amount: number): RegionalPlay {
  if (regionalPhaseKey(state.turn) !== expectedPhase || townInPlay(state.turn) !== from) {
    throw new SaveRuleError('not-ready', 'Send goods during the source farm’s daytime pass.')
  }
  if (amount > movableTownStock(regionalFarm(state, from), stock)) {
    throw new SaveRuleError('no-items', 'Not enough unreserved stock of that grade to send.')
  }
  return { ...state, farms: transferTownStock(state.farms, from, to, stock, amount) }
}

const FARM_NIGHT = [payTheBin, farmhandsWork, growCrops, tendAnimals, ranchNightChores, finishTheLoads,
  nightExtras, nightChores, tickRanks, tickBonds, payLine, countWellFed, witherCrops]

export function finishRegionalPlayPhase(
  state: RegionalPlay, expectedPhase: string, storyFor?: (town: RegionTown) => StoryPack, talentOf: TalentOf = talentsD,
): RegionalPlay {
  if (state.dates?.open) throw new SaveRuleError('not-ready', 'Finish the open date first.')
  let requestRevenue = 0
  let restaurantRevenue = 0
  let upkeep = 0
  const food: FoodBill = { pantry: 0, takeout: 0, spoiled: 0, fed: 0, staff: null }
  const result = finishRegionalPhase(state, state.turn, expectedPhase, {
    finishMorning: (current, town) => recordFarm(current, town, settleCrewShift(regionalFarm(current, town), talentOf, storyFor?.(town) ?? null)),
    settleFarm: (current, town) => {
      const farm = settleUnfinished(regionalFarm(current, town), { story: storyFor?.(town) ?? null, talentOf })
      const localTrips = farm.expeditions.filter(trip => (current.homeTown[trip.party[0]!] ?? 'town-1') === town)
      const fed = eatTonight(packExpeditions({ ...farm, expeditions: localTrips }), farm.today.crew?.lines.map(row => row.id) ?? [], town === 'town-1')
      food.pantry += fed.pantry
      food.takeout += fed.takeout
      food.spoiled += fed.spoiled
      food.fed += fed.fed.length
      const costs = upkeepOf(farm)
      upkeep += UPKEEP_BUILDING * costs.places + (town === 'town-1' ? UPKEEP_BUILDING * costs.houses : 0)
      const orders = payTownOrders(runNight({ ...fed.save, expeditions: farm.expeditions.map(trip => {
        const index = localTrips.indexOf(trip)
        return index === -1 ? trip : fed.save.expeditions[index] ?? trip
      }) },
        { story: storyFor?.(town), talentOf }, FARM_NIGHT.map(run => ({ run }))))
      requestRevenue += orders.gold
      const service = farm.workshops.restaurant?.last
      if (service?.day === current.turn.day) restaurantRevenue += service.sales + service.tips
      return recordFarm(current, town, orders.save)
    },
    advanceDate: (current, nextDate) => {
      // The five farms earn independently. The shared account sweeps that income once.
      const income = current.save.gold - state.save.gold + restaurantRevenue
      const visible = activeRegionalSave(current)
      const residents = Object.keys(current.estate.residents).filter(id => regionalActorActive(current, id)).length
      const last = current.stay ? current.visitors.at(-1) : undefined
      const visit = last ? forEstateVisit(current, last.who) : null
      const stayed = visit?.longGame?.night ? settleVisits({
        ...visit, longGame: { ...visit.longGame, night: { ...visit.longGame.night, stay: true } },
      }, last!.who[0]) : settleVisits(visible, null)
      const billed = settleAccounts({ ...visible, longGame: stayed.longGame }, income, food, restaurantRevenue, requestRevenue,
        upkeep + residents * UPKEEP_RESIDENT).save
      const primary = storyFor?.('town-1')
      const plan = billed.eventJournal?.plan
      const daily = plan ? { ...billed, eventJournal: { ...billed.eventJournal, plan: undefined } } : billed
      const nextDay = runNight(daily, { story: primary, talentOf }, [
        returnTheExpeditions, levelAtNight, turnCalendar, householdMilestones, festivalPreparations, buildSummary,
      ].map(run => ({ run })))
      const shared = recordShared(current, { ...nextDay, roster: { ...current.save.roster, ...nextDay.roster },
        ...(plan ? { eventJournal: { ...nextDay.eventJournal, plan } } : {}),
      })
      if (shared.calendar.day !== nextDate) throw new Error('The regional date is out of sync.')
      let next = { ...current, save: shared }
      for (const town of current.turn.towns) {
        const local = regionalFarm(next, town)
        const gathered = [...new Set([...local.today.gathered, ...local.today.crew?.gathered ?? []])]
        const today = newTodayV4()
        const story = storyFor?.(town)
        const farm = expireFestivalPlan({ ...local, today: { ...today, gathered } }, { festivals: festivalsOf(story), birthdays: NO_BIRTHDAYS })
        const opened = runNight(setOrchardFruit(farm),
          { story, talentOf, rewardedMilestones: new Set(next.save.diary.milestones) },
          [raiseBuildings, checkGoals, openRingBench, unlockTownNotes].map(run => ({ run })))
        next = recordFarm(next, town, { ...opened, today })
      }
      const { stay: _spent, ...settled } = next
      return { ...settled, days: {}, visitors: [] }
    },
  })
  return { ...result.state, turn: result.turn }
}

export type RegionalDaytimeDestination = RegionTown | 'night'

/** Advance to a later town's morning or to shared night, running each pending crew shift in order. */
export function skipRegionalDaytime(
  state: RegionalPlay, expectedPhase: string, destination: RegionalDaytimeDestination,
  storyFor?: (town: RegionTown) => StoryPack, talentOf: TalentOf = talentsD,
): RegionalPlay {
  const { turn } = state
  if (turn.phase === 'night' || (destination !== 'night' && turn.towns.indexOf(destination) <= turn.index)) {
    throw new SaveRuleError('not-ready', 'Choose a later town or shared night during the day.')
  }
  let next = finishRegionalPlayPhase(state, expectedPhase, storyFor, talentOf)
  while (next.turn.phase !== 'night' && townInPlay(next.turn) !== destination) {
    next = finishRegionalPlayPhase(next, regionalPhaseKey(next.turn), storyFor, talentOf)
  }
  return next
}

/** Forecast the next settlement using the same remaining shifts and bills as live play. */
export function forecastRegionalNight(state: RegionalPlay, storyFor?: (town: RegionTown) => StoryPack, talentOf: TalentOf = talentsD): FarmSave {
  let forecast = state.dates?.open ? { ...state, dates: { ...state.dates, open: undefined } } : state
  while (forecast.turn.day === state.turn.day) {
    forecast = finishRegionalPlayPhase(forecast, regionalPhaseKey(forecast.turn), storyFor, talentOf)
  }
  return regionalFarm(forecast, 'town-1')
}

export function houseRegionalSpouse(state: RegionalPlay, id: string, room: EstateRoom): RegionalPlay {
  if (!regionalActorActive(state, id)) throw new SaveRuleError('locked', 'This resident is unavailable.')
  return { ...state, estate: moveEstateResident(state.save, state.estate, id, room) }
}

function forEstateVisit(state: RegionalPlay, who: Visit['who']): FarmSave | null {
  const save = activeRegionalSave(state)
  const love = { ...save.love }
  if (state.turn.phase !== 'night') return null
  for (const id of who) {
    const relationship = love[id], room = state.estate.residents[id]
    if (relationship?.stage !== 'spouse' || !room || !ESTATE_WINGS.includes(room.wing)) return null
    love[id] = { ...relationship, house: 0 }
  }
  return {
    ...save, today: newTodayV4(), love,
    longGame: { weddings: [], celebrations: {}, love: {}, ...save.longGame, night: { day: state.turn.day, visits: state.visitors } },
  }
}

export function estateVisitOf(
  state: RegionalPlay, id: string, pack = noPack(), kind: VisitKind = 'pajamas', birthdays: Birthdays = NO_BIRTHDAYS, partner?: string,
): Visit | null {
  const who: Visit['who'] = partner ? [id, partner] : [id]
  const save = forEstateVisit(state, who)
  const solo = (actor: string) => wantsBirthdayAlone(pack, actor) && isBirthday(birthdays, actor, state.turn.day, state.save.calendar)
  return save ? planVisit(save, pack, who, kind, solo, birthdays, undefined, REGION_BUDGETS[state.turn.budget].night) : null
}

export function estateVisitBlock(state: RegionalPlay, id: string, pack: StoryPack, birthdays: Birthdays, partner?: string): string | null {
  if (state.turn.phase !== 'night') return 'Visits open at shared night'
  if (state.turn.spent >= REGION_BUDGETS[state.turn.budget].night) return 'All visits are used tonight'
  const who: Visit['who'] = partner ? [id, partner] : [id]
  if (who.some(actor => state.save.love[actor]?.stage !== 'spouse')) return 'Visits open after marriage'
  if (who.some(actor => !state.estate.residents[actor])) return partner ? 'Both spouses need an estate room' : 'Assign her an estate room'
  if (who.some(actor => awayForNight(state.save, actor, state.turn.day))) return partner ? 'A spouse is on an expedition' : 'She is on an expedition'
  const save = forEstateVisit(state, who)
  if (!save || !save.roster[id] || !longGameEnabled(save, pack)) return 'Her visit is unavailable in this edition'
  return who.length === 2 ? partnerLock(save, pack, who, actor => wantsBirthdayAlone(pack, actor)
    && isBirthday(birthdays, actor, state.turn.day, save.calendar)) : null
}

/** The estate keeps one evening budget, using the existing rewards and replay receipt rules. */
export function spendEstateVisit(
  state: RegionalPlay, expectedPhase: string, visit: Visit, slot: number, pack = noPack(), birthdays: Birthdays = NO_BIRTHDAYS,
): RegionalPlay {
  if (state.dates?.open) throw new SaveRuleError('not-ready', 'Finish the open date first.')
  const projected = forEstateVisit(state, visit.who)
  if (!projected) throw new SaveRuleError('locked', 'Visit an estate resident during the shared night.')
  const turn = spendRegionalActions(state.turn, expectedPhase, 1)
  const solo = (actor: string) => wantsBirthdayAlone(pack, actor) && isBirthday(birthdays, actor, state.turn.day, state.save.calendar)
  const completed = completeVisit(projected, pack, visit, slot, solo, birthdays, REGION_BUDGETS[state.turn.budget].night)
  const { night, ...longGame } = completed.longGame!
  return { ...state, turn, save: recordShared(state, { ...activeRegionalSave(state), roster: state.save.roster, longGame }), visitors: night!.visits }
}

export function stayAtEstate(state: RegionalPlay): RegionalPlay {
  if (state.turn.phase !== 'night' || !state.visitors.length || state.turn.spent !== REGION_BUDGETS[state.turn.budget].night) {
    throw new SaveRuleError('not-ready', 'Stay after the last visit.')
  }
  return { ...state, stay: true }
}
