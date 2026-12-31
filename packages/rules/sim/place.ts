// The place you run, played with the real rules: a year of the city's stores as somebody plays it (docs/city.md, "Gathering"),
// and a season at the desk with the council voting (docs/city.md, "The council's pace"). The tests hold what the page says; the
// design export charts them.
import { stores, type StoresState } from '@luismlorenzana/uma-life'
import { answer, BELT, beltOn, council, cut, matterOn, refill, startCity, stepOf, type City } from '../world/city'
import { cropOf, farmStores, GATHER, lotCost, priceOn, STORES, UPKEEP, type Store } from '../world/upkeep'
import { FACILITY } from '../world/facilities'

const config = UPKEEP as unknown as Parameters<typeof stores>[0]
const SEED = 5, KEEPER = 'keeper-a'
/** Life as the stores read it: the day, the save's seed, and one shop of hers open. */
const world = (day: number) => ({ read: (id: string) => (id === 'life' ? { day, seed: SEED, city: { projects: [{ her: KEEPER, step: 'open' }] } } : undefined) }) as never
const module = farmStores(stores(config))
const run = (state: StoresState, command: unknown, day = 1) => module.apply(state, command as never, world(day)).state as StoresState
const hear = (state: StoresState, event: unknown, day = 1) => module.hear!(state, event as never, world(day)) as StoresState

export interface Season { days: number[]; have: Record<Store, number[]>; low: Record<string, number>; full: Record<string, number>; short: Record<string, number>; /** Facility-days dark, and the most kept at once (docs/city.md, "Facilities"). */ dark: number; kept: number }
/** The facilities somebody keeps as the year goes: one more asked every so many days from the first, while power's at least `ask`; the latest
 * thanked at the week's look when power's under `thank`. A trade run to one more city every `lines` days, as the road opens them. */
export const KEEPING = { first: 12, every: 12, most: 5, ask: 12, thank: 6, lines: 30, cities: 4 } as const
/** A year as somebody plays it: four nights a week with two lost things given back after each, three meals a week from the garden
 * menu, a shift a week, every crew of the green belt given what it asks, the gardens, the shops and a trade run to every city whose
 * line runs gathered every four days, the city's ribbons paid as they come, the public works she's asked to look after drawing their
 * power at each day's end (`KEEPING`), the market bought on its cheapest day when a store's low, and the dial by what's low. Each
 * store's count at each day's end. */
export function playedYear(last = 121): Season {
  let state = run(run(stores(config).start({} as never) as StoresState, { type: 'stores/build', source: 'gardens' }), { type: 'stores/open', source: 'shops' })
  const low: Record<string, number> = {}, full: Record<string, number> = {}, short: Record<string, number> = {}, days: number[] = []
  const have = Object.fromEntries(STORES.map((store) => [store, [] as number[]])) as Record<Store, number[]>
  const kept: number[] = []
  let dark = 0, most = 0
  for (let day = 2; day <= last; day++) {
    // The day's end: each facility on duty tomorrow draws its power first, in the order it was asked; what the grid can't pay is dark.
    const duty = kept.filter((since) => day >= since && (day - since) % (FACILITY.on + FACILITY.off) < FACILITY.on).length
    const paid = Math.min(duty, Math.floor((state.have.power ?? 0) / FACILITY.draw))
    dark += duty - paid
    if (paid) state = hear(state, { type: 'farm/stores', spend: { power: paid * FACILITY.draw } }, day)
    state = hear(state, { type: 'life/day', day }, day)
    if (day % 7 < 4) state = hear(state, { type: 'farm/stores', add: { fuel: 2 * GATHER.back.fuel } }, day)
    if (day % 7 === 5) state = hear(state, { type: 'farm/stores', add: { budget: GATHER.shift.budget } }, day)
    if (day % 7 % 2 === 1 && cropOf(state) >= GATHER.menu.crop) state = hear(state, { type: 'farm/stores', draw: { source: 'gardens', amounts: { budget: GATHER.menu.crop } } }, day)
    const lines = Math.min(KEEPING.cities, 1 + Math.floor(day / KEEPING.lines))
    for (let city = 0; city < lines; city++) if (!state.away.some((one) => one.who.includes(`city-${city}`))) state = run(state, { type: 'stores/send', run: 'trade', who: [`city-${city}`] }, day)
    // A woman asked to look after one more, while the grid can carry it; the latest thanked at the week's look when it can't.
    if (day >= KEEPING.first && (day - KEEPING.first) % KEEPING.every === 0 && kept.length < KEEPING.most && (state.have.power ?? 0) >= KEEPING.ask) kept.push(day + 1)
    if (day % 7 === 0 && kept.length && (state.have.power ?? 0) < KEEPING.thank) kept.pop()
    most = Math.max(most, kept.length)
    if (day % 4 === 0) try { state = run(state, { type: 'stores/gather' }, day) } catch { /* nothing ready */ }
    // The city's projects: a ribbon every four days while the works go up, then every five, paid when the budget can.
    const cost = day <= 60 ? (day % 4 === 2 ? 16 : 0) : day % 5 === 2 ? 12 : 0
    if (cost && state.have.budget! >= cost) state = hear(state, { type: 'farm/stores', spend: { budget: cost } }, day)
    // The green belt's agreements: every crew given what it asks, when the budget can.
    if (beltOn(day) && state.have.budget! >= BELT.ask) state = hear(state, { type: 'farm/stores', spend: { budget: BELT.ask } }, day)
    for (const store of ['power', 'fuel'] as const)
      if ((state.have[store] ?? 0) < 8 && priceOn(store, day, SEED) === GATHER.market.low && state.have.budget! >= lotCost(store, day, SEED)) state = run(state, { type: 'stores/buy', store }, day)
    if (day % 7 === 0) state = { ...state, order: state.have.fuel! > 18 || state.have.power! > 32 ? 'lean' : state.have.fuel! < 8 || state.have.power! < 8 ? 'bright' : 'steady' }
    days.push(day)
    for (const store of STORES) {
      have[store].push(state.have[store]!)
      low[store] = Math.min(low[store] ?? Infinity, state.have[store]!)
      if (state.have[store] === UPKEEP.stores[store].cap) full[store] = (full[store] ?? 0) + 1
      if (state.short[store]) short[store] = (short[store] ?? 0) + 1
    }
  }
  return { days, have, low, full, short, dark, kept: most }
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
