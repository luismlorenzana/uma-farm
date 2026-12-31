// The place you run, played with the real rules: a year of the city's stores as somebody plays it (docs/city.md, "Gathering"),
// and a season at the desk with the council voting (docs/city.md, "The council's pace"). The tests hold what the page says; the
// design export charts them.
import { stores, type StoresState } from '@luismlorenzana/uma-life'
import { answer, BELT, beltOn, council, cut, isCouncilDay, matterOn, refill, startCity, stepOf, waiting as waitingLines, type City } from '../world/city'
import { cropOf, farmStores, GATHER, lotCost, priceOn, STORES, UPKEEP, type Store } from '../world/upkeep'

const config = UPKEEP as unknown as Parameters<typeof stores>[0]
const SEED = 5, KEEPER = 'keeper-a'
/** Life as the stores read it: the day, the save's seed, and one shop of hers open. */
const world = (day: number) => ({ read: (id: string) => (id === 'life' ? { day, seed: SEED, city: { projects: [{ her: KEEPER, step: 'open' }] } } : undefined) }) as never
const module = farmStores(stores(config))
const run = (state: StoresState, command: unknown, day = 1) => module.apply(state, command as never, world(day)).state as StoresState
const hear = (state: StoresState, event: unknown, day = 1) => module.hear!(state, event as never, world(day)) as StoresState

export interface Season { days: number[]; have: Record<Store, number[]>; low: Record<string, number>; full: Record<string, number>; short: Record<string, number>; /** What the budget couldn't pay when the routine wanted it: days a ribbon waited, crews' asks and market lots left. */ skipped: { ribbon: number; belt: number; market: number } }
/** A year as somebody plays it: four nights a week with two lost things given back after each, three meals a week from the garden
 * menu, a shift a week, every crew of the green belt given what it asks, the gardens, the shops and a trade run gathered every four days, the city's ribbons paid as they come, the
 * market bought on its cheapest day when a store's low, and the dial by what's low. Each store's count at each day's end. */
export function playedYear(last = 121): Season {
  let state = run(run(stores(config).start({} as never) as StoresState, { type: 'stores/build', source: 'gardens' }), { type: 'stores/open', source: 'shops' })
  const low: Record<string, number> = {}, full: Record<string, number> = {}, short: Record<string, number> = {}, days: number[] = []
  const have = Object.fromEntries(STORES.map((store) => [store, [] as number[]])) as Record<Store, number[]>, skipped = { ribbon: 0, belt: 0, market: 0 }, owed: number[] = []
  for (let day = 2; day <= last; day++) {
    state = hear(state, { type: 'life/day', day }, day)
    if (day % 7 < 4) state = hear(state, { type: 'farm/stores', add: { fuel: 2 * GATHER.back.fuel } }, day)
    if (day % 7 === 5) state = hear(state, { type: 'farm/stores', add: { budget: GATHER.shift.budget } }, day)
    if (day % 7 % 2 === 1 && cropOf(state) >= GATHER.menu.crop) state = hear(state, { type: 'farm/stores', draw: { source: 'gardens', amounts: { budget: GATHER.menu.crop } } }, day)
    if (!state.away.length) state = run(state, { type: 'stores/send', run: 'trade', who: ['a-city'] }, day)
    if (day % 4 === 0) try { state = run(state, { type: 'stores/gather' }, day) } catch { /* nothing ready */ }
    // The city's projects: a ribbon every four days while the works go up, then every five, paid when the budget can, and counted when
    // it can't. So is every crew's ask, and every lot the market would have sold.
    // A ribbon the budget can't pay waits, as in the game, and each day it waits is counted.
    const cost = day <= 60 ? (day % 4 === 2 ? 16 : 0) : day % 5 === 2 ? 12 : 0
    if (cost) owed.push(cost)
    while (owed[0] && state.have.budget! >= owed[0]) state = hear(state, { type: 'farm/stores', spend: { budget: owed.shift()! } }, day)
    skipped.ribbon += owed.length
    if (beltOn(day)) { if (state.have.budget! >= BELT.ask) state = hear(state, { type: 'farm/stores', spend: { budget: BELT.ask } }, day); else skipped.belt++ }
    for (const store of ['power', 'fuel'] as const)
      if ((state.have[store] ?? 0) < 8 && priceOn(store, day, SEED) === GATHER.market.low) { if (state.have.budget! >= lotCost(store, day, SEED)) state = run(state, { type: 'stores/buy', store }, day); else skipped.market++ }
    if (day % 7 === 0) state = { ...state, order: state.have.fuel! > 18 || state.have.power! > 32 ? 'lean' : state.have.fuel! < 8 || state.have.power! < 8 ? 'bright' : 'steady' }
    days.push(day)
    for (const store of STORES) {
      have[store].push(state.have[store]!)
      low[store] = Math.min(low[store] ?? Infinity, state.have[store]!)
      if (state.have[store] === UPKEEP.stores[store].cap) full[store] = (full[store] ?? 0) + 1
      if (state.short[store]) short[store] = (short[store] ?? 0) + 1
    }
  }
  return { days, have, low, full, short, skipped }
}

/** A season at the desk with the council voting: somebody who answers every day, siding with the quarter that's behind, and cuts
 * every ribbon the day it's ready. How many projects stand open at each day's end. */
export function deskSeason(days: number, seed: number): number[] {
  let city: City = refill(startCity(), 1)
  const open: number[] = []
  for (let day = 1; day <= days; day++) {
    city = council(city, day, seed)
    for (const one of city.projects) if (stepOf(one, day) === 'ribbon') city = cut(city, one.id, day) as City
    const matter = matterOn(city, day, seed)
    const spread: 0 | 1 = matter.kind === 'small' ? (city.standing[matter.quarters[0]] <= city.standing[matter.quarters[1]] ? 0 : 1) : 0
    city = answer(city, matter, spread, day)
    open.push(city.projects.filter((one) => one.step === 'open').length)
  }
  return open
}

/** The desk's pace (docs/city.md, "The four steps"): somebody who answers every day with the first answer, cuts every ribbon the day
 * it's ready, and has every budget line pass at the next sitting. The day the first three public works stand open, all five first
 * ranks, the first third rank, and all fifteen. */
export function deskPace(seed: number, last = 120): { three?: number; firsts?: number; third?: number; fifteen?: number } {
  let city: City = refill(startCity(), 1)
  const pace: { three?: number; firsts?: number; third?: number; fifteen?: number } = {}
  for (let day = 1; day <= last && pace.fifteen === undefined; day++) {
    if (isCouncilDay(day)) city = { ...city, projects: city.projects.map((one) => (one.step === 'vote' && one.since < day ? { ...one, step: 'build' as const, since: day } : one)) }
    for (const one of city.projects) if (stepOf(one, day) === 'ribbon') city = cut(city, one.id, day) as City
    city = answer(city, matterOn(city, day, seed), 0, day)
    const open = city.projects.filter((one) => one.rank && one.step === 'open')
    if (open.length >= 3) pace.three ??= day
    if (open.filter((one) => one.rank === 1).length === 5) pace.firsts ??= day
    if (open.some((one) => one.rank === 3)) pace.third ??= day
    if (open.length === 15) pace.fifteen ??= day
  }
  return pace
}
/** The council's pace (docs/city.md, "The council's pace"): the same player with the council voting, siding with the quarter that's
 * furthest behind (`spread`) or always taking the first answer. For each rank, how many of its lines waited past their first sitting;
 * the day the first third rank came to a vote; and the day all fifteen stood open. */
export function councilPace(seed: number, spread: boolean, last = 120): { waited: Record<1 | 2 | 3, number>; firsts: number[]; thirdVote?: number; fifteen?: number } {
  let city: City = refill(startCity(), 1)
  const sittings: Record<string, number> = {}, waited: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 }, firsts: number[] = []
  let thirdVote: number | undefined, fifteen: number | undefined
  for (let day = 1; day <= last && fifteen === undefined; day++) {
    const before = isCouncilDay(day) ? waitingLines(city, day) : []
    if (before.some((one) => one.rank === 3)) thirdVote ??= day
    city = council(city, day, seed)
    for (const line of before) {
      sittings[line.id] = (sittings[line.id] ?? 0) + 1
      const passed = city.projects.find((one) => one.id === line.id)!.step === 'build'
      if (passed && line.rank === 1) firsts.push(day)
      if (sittings[line.id] === 2 && line.rank) waited[line.rank]++
    }
    for (const one of city.projects) if (stepOf(one, day) === 'ribbon') city = cut(city, one.id, day) as City
    const matter = matterOn(city, day, seed)
    const choice: 0 | 1 = spread && matter.kind === 'small' ? (city.standing[matter.quarters[0]] <= city.standing[matter.quarters[1]] ? 0 : 1) : 0
    city = answer(city, matter, choice, day)
    if (city.projects.filter((one) => one.rank && one.step === 'open').length === 15) fifteen ??= day
  }
  return { waited, firsts, ...(thirdVote !== undefined && { thirdVote }), ...(fifteen !== undefined && { fifteen }) }
}
