import { farmForTown, TOWN_FARM_FIELDS } from '../region/farms'
import { ESTATE_WINGS, type Estate } from '../region/estate'
import { datesSpentTonight, parseValleyDates } from '../region/date-state'
import { parseValleyEndings } from '../region/ending-state'
import type { RegionalState } from '../region/play'
import { REGION_BUDGETS, parseRegionalTurn } from '../region/turn'
import { int, object, oneOf, record, SaveParseError } from './parse'
import { keys } from './parse-loop'
import { parseLongGame } from './parse-long-game'
import { parseSaveV7 } from './parse-v4'
import { marriedCount, newSave, newTodayV4, type SaveV7 } from './v4'
import { CONTENT_SHA } from '../region/tier'

const ACTOR_ID = /^s?[1-9]\d*$/

export function readRegionalHeader(value: unknown, path: string) {
  const row = object(value, path, ['turn', 'homeTown', 'farms', 'days', 'shipments', 'farmMilestones', 'estate', 'visitors', 'edition', 'stay', 'dates', 'endings', 'family'])
  const edition = row.edition
  if (edition !== undefined && (typeof edition !== 'string' || !CONTENT_SHA.test(edition))) {
    throw new SaveParseError(path + '.edition', 'expected a verified roster digest')
  }
  if (row.family !== undefined && (row.family !== 'official' || !edition)) {
    throw new SaveParseError(path + '.family', 'expected the official Valley and a pinned edition')
  }
  const turn = parseRegionalTurn(row.turn, path + '.turn')
  const homeTown: RegionalState['homeTown'] = {}
  for (const [id, value] of Object.entries(record(row.homeTown, path + '.homeTown'))) {
    if (!ACTOR_ID.test(id)) throw new SaveParseError(path + '.homeTown', 'expected an Uma id')
    homeTown[id] = oneOf(value, path + '.homeTown.' + id, turn.towns)
  }
  return { row, turn, homeTown, edition }
}

function parseEstate(value: unknown, path: string, save: SaveV7): Estate {
  const row = object(value, path, ['capacity', 'residents'])
  const capacity = object(row.capacity, path + '.capacity', ESTATE_WINGS)
  const rooms = Object.fromEntries(ESTATE_WINGS.map(wing => [wing, int(capacity[wing], path + '.capacity.' + wing, 1, 250)])) as Estate['capacity']
  const residents: Estate['residents'] = {}
  const occupied = new Set<string>()
  for (const [id, address] of Object.entries(record(row.residents, path + '.residents'))) {
    const at = path + '.residents.' + id
    const apartment = object(address, at, ['wing', 'room'])
    const wing = oneOf(apartment.wing, at + '.wing', ESTATE_WINGS)
    const room = int(apartment.room, at + '.room', 1, rooms[wing])
    const key = wing + ':' + room
    if (!save.roster[id] || save.love[id]?.stage !== 'spouse' || occupied.has(key)) {
      throw new SaveParseError(at, 'expected a spouse in a unique room')
    }
    residents[id] = { wing, room }
    occupied.add(key)
  }
  return { capacity: rooms, residents }
}

export function parseRegionalSave(header: ReturnType<typeof readRegionalHeader>, path: string, save: SaveV7): RegionalState {
  const { row, turn, homeTown, edition } = header
  if (turn.day !== save.calendar.day || save.longGame?.night) {
    throw new SaveParseError(path + '.turn', 'expected one shared date and night')
  }
  const secondary = turn.towns.slice(1)
  const rawFarms = object(row.farms, path + '.farms', secondary)
  const rawDays = object(row.days, path + '.days', secondary)
  const rawShipments = object(row.shipments, path + '.shipments', secondary)
  const farms: RegionalState['farms'] = {}
  const days: RegionalState['days'] = {}
  const shipments: RegionalState['shipments'] = {}
  const farmMilestones: NonNullable<RegionalState['farmMilestones']> = {}
  const milestonesPath = path + '.farmMilestones'
  const rawMilestones = row.farmMilestones === undefined ? {} : object(row.farmMilestones, milestonesPath, turn.towns)
  for (const town of turn.towns) {
    if (rawMilestones[town] !== undefined) {
      farmMilestones[town] = [...new Set(keys(rawMilestones[town], milestonesPath + '.' + town))]
    }
  }
  const estate = parseEstate(row.estate, path + '.estate', save)
  const foundation = newSave(save.account.uid, save.account.createdAt)
  const social = { roster: new Set(Object.keys(save.roster)), married: marriedCount(save) }
  for (const town of secondary) {
    const at = path + '.farms.' + town
    const local = object(rawFarms[town], at, [...TOWN_FARM_FIELDS, 'farm'])
    const farm = record(local.farm, at + '.farm')
    if (Object.hasOwn(farm, 'loans')) throw new SaveParseError(at + '.farm.loans', 'loans belong to the shared account')
    const roster = Object.fromEntries(Object.entries(save.roster).filter(([id]) => homeTown[id] === town))
    const parsed = parseSaveV7({
      ...foundation, ...local, version: 7, castRevision: save.castRevision,
      calendar: save.calendar, farm: { ...farm, loans: [] },
      roster, love: Object.fromEntries(Object.entries(save.love).filter(([id]) => !!roster[id])),
      homestead: { ...save.homestead, alone: null, companion: undefined },
      today: rawDays[town] ?? newTodayV4(),
      diary: { ...foundation.diary, shipped: rawShipments[town] ?? {} },
    }, at, undefined, social)
    farms[town] = farmForTown(parsed)
    if (rawDays[town] !== undefined) days[town] = parsed.today
    if (rawShipments[town] !== undefined) shipments[town] = parsed.diary.shipped
  }
  const budget = REGION_BUDGETS[turn.budget]
  for (const [index, town] of turn.towns.entries()) {
    const today = town === 'town-1' ? save.today : days[town] ?? newTodayV4()
    const finishedMorning = turn.phase === 'night' || index < turn.index || index === turn.index && turn.phase === 'afternoon'
    const min = index === turn.index && turn.phase !== 'night' ? turn.spent : 0
    const max = index > turn.index ? 0 : index < turn.index || turn.phase === 'night' ? budget.morning + budget.afternoon
      : turn.phase === 'afternoon' ? budget.morning + turn.spent : turn.spent
    if (today.actions < min || today.actions > max || !!today.crew !== finishedMorning) {
      throw new SaveParseError(path + '.days.' + town, 'work and actions must match the saved pass')
    }
  }
  const dates = row.dates === undefined ? undefined : parseValleyDates(row.dates, path + '.dates', turn, edition)
  if (row.endings !== undefined && row.family !== 'official') throw new SaveParseError(path + '.endings', 'expected an official Valley profile')
  const endings = row.endings === undefined ? undefined : parseValleyEndings(row.endings, path + '.endings', dates, turn.day)
  const at = path + '.visitors'
  if (!Array.isArray(row.visitors) || row.visitors.length !== (turn.phase === 'night' ? turn.spent - datesSpentTonight(dates, turn.day) : 0)) {
    throw new SaveParseError(at, 'completed visits must match the shared night budget')
  }
  const visitors = row.visitors.length ? parseLongGame({
    weddings: [], celebrations: {}, love: {}, ...save.longGame, night: { day: turn.day, visits: row.visitors },
  }, at, save, budget.night).night!.visits : []
  if (visitors.some(visit => visit.who.some(id => !estate.residents[id] || edition && !Object.hasOwn(homeTown, id)))) {
    throw new SaveParseError(at, 'expected every visitor to live at the estate')
  }
  if (row.stay !== undefined && (row.stay !== true || turn.phase !== 'night' || !visitors.length || turn.spent !== budget.night)) {
    throw new SaveParseError(path + '.stay', 'expected a completed night at the estate')
  }
  return { turn, farms, days, shipments, homeTown, estate, visitors, farmMilestones,
    ...(row.family === 'official' ? { family: row.family } : {}), ...(dates ? { dates } : {}), ...(endings ? { endings } : {}), ...(edition ? { edition } : {}), ...(row.stay ? { stay: true as const } : {}) }
}
