// The city's upkeep (docs/city.md, "Upkeep: power, lantern fuel and the budget"): its shortfalls a step at a time, its readiness
// before an op, and a year on uma-life's own settling that neither starves nor floods.
import { settle, stores, type StoresState } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { cropOf, dimmed, DIALS, farmStores, GATHER, lotCost, priceOn, readiness, restDay, resting, SHORT, shortfallOf, STORES, UPKEEP, weekOf, type Dial } from './upkeep'
import { startCity } from './city'

const config = UPKEEP as unknown as Parameters<typeof settle>[1]
const fresh = (): StoresState => stores(config).start({} as never) as StoresState

/** A year of days with a policy for the dial, read once a week; how low and how full each store ran, and the days short. */
function year(policy: (state: StoresState, day: number) => Dial | undefined) {
  let state = fresh()
  const low: Record<string, number> = {}, full: Record<string, number> = {}, short: Record<string, number> = {}
  for (let day = 2; day <= 121; day++) {
    const dial = policy(state, day)
    if (dial) state = { ...state, order: dial }
    state = settle(state, config, day)
    for (const store of STORES) {
      low[store] = Math.min(low[store] ?? Infinity, state.have[store]!)
      if (state.have[store] === UPKEEP.stores[store].cap) full[store] = (full[store] ?? 0) + 1
      if (state.short[store]) short[store] = (short[store] ?? 0) + 1
    }
  }
  return { low, full, short }
}
/** Somebody who looks at the desk once a week and turns the dial by what's low. */
const weekly = (state: StoresState, day: number): Dial | undefined => {
  if (day % 7) return undefined
  const { power = 0, fuel = 0, budget = 0 } = state.have
  return fuel < 8 || power < 8 ? 'bright' : budget < 12 ? 'lean' : 'steady'
}

describe('the city\'s stores', () => {
  it('are three, each with a cap, never more, and three dials, steady first', () => {
    expect(Object.keys(UPKEEP.stores)).toEqual([...STORES]); expect(Object.keys(UPKEEP.orders)).toEqual([...DIALS])
    expect(fresh()).toMatchObject({ have: { power: 20, fuel: 12, budget: 30 }, order: 'steady' })
  })
  it('never starve nor flood for somebody who turns the dial once a week', () => {
    const { low, full, short } = year(weekly)
    if (process.env.SHOW) console.log('UPKEEP', JSON.stringify({ low, full, short }))
    expect(short).toEqual({})
    for (const store of STORES) expect(low[store], store).toBeGreaterThan(0)
    for (const store of STORES) expect(full[store] ?? 0, store).toBeLessThan(30)
  })
  it('come up short of power and fuel, a step at a time, for somebody who never touches the dial, and never end anything', () => {
    const { short, low } = year(() => undefined)
    expect(Object.keys(short).sort()).toEqual(['fuel', 'power']); expect(low.budget).toBeGreaterThanOrEqual(UPKEEP.stores.budget.start)
  })
})

describe('what a shortfall does', () => {
  const view = (short: Record<string, number>) => ({ have: { power: 0, fuel: 0, budget: 0 }, short })
  it('dims the quarter with the lowest standing first, then one more after two more days, two at most', () => {
    const standing = { ...startCity().standing, river: 1, shore: 2 }
    expect(dimmed(view({}), standing)).toEqual([])
    expect(dimmed(view({ power: 1 }), standing)).toEqual(['river']); expect(dimmed(view({ power: 2 }), standing)).toEqual(['river'])
    expect(dimmed(view({ power: 3 }), standing)).toEqual(['river', 'shore']); expect(dimmed(view({ power: 30 }), standing)).toHaveLength(SHORT.dim.most)
  })
  it('says which of the night\'s needs are short', () => {
    expect(shortfallOf(view({ fuel: 1 }))).toEqual({ power: false, fuel: true, budget: false }); expect(shortfallOf(undefined)).toEqual({ power: false, fuel: false, budget: false })
  })
  it('reads the city\'s readiness before an op, and gives the op Light for each store kept up', () => {
    expect(readiness({ have: { power: 12, fuel: 2, budget: 40 }, short: {} })).toMatchObject({ light: 2 * SHORT.op.light, rows: [{ store: 'power', ok: true }, { store: 'fuel', ok: false }, { store: 'budget', ok: true }] })
    expect(readiness(undefined).light).toBe(0)
  })
})

describe('gathering (docs/city.md, "Gathering")', () => {
  const keeper = 'keeper-a', SEED = 5
  /** Life as the stores read it: the day, the save's seed, and one shop of hers open. */
  const world = (day: number, keepers = [keeper]) => ({ read: (id: string) => (id === 'life' ? { day, seed: SEED, city: { projects: keepers.map((her) => ({ her, step: 'open' })) } } : undefined) }) as never
  const module = farmStores(stores(config))
  const run = (state: StoresState, command: unknown, day = 1) => module.apply(state, command as never, world(day)).state as StoresState
  const hear = (state: StoresState, event: unknown, day = 1) => module.hear!(state, event as never, world(day)) as StoresState
  it('reads the market a week ahead, the same for a save every time, within its range', () => {
    const week = weekOf('fuel', 10, 7)
    expect(week).toHaveLength(GATHER.market.ahead); expect(weekOf('fuel', 10, 7)).toEqual(week)
    for (let day = 1; day < 200; day++) for (const store of ['power', 'fuel'] as const) { const n = priceOn(store, day, 3); expect(n).toBeGreaterThanOrEqual(GATHER.market.low); expect(n).toBeLessThanOrEqual(GATHER.market.high) }
    expect(new Set(Array.from({ length: 30 }, (_, day) => priceOn('power', day, 3))).size).toBe(GATHER.market.high - GATHER.market.low + 1)
  })
  it('buys a lot at today\'s price, and only when the budget can pay', () => {
    const bought = run(fresh(), { type: 'stores/buy', store: 'fuel' }, 3)
    expect(bought.have).toMatchObject({ fuel: 12 + GATHER.market.lot, budget: 30 - lotCost('fuel', 3, SEED) })
    expect(() => run({ ...fresh(), have: { ...fresh().have, budget: 1 } }, { type: 'stores/buy', store: 'power' })).toThrow(/budget/)
    expect(() => run(fresh(), { type: 'stores/buy', store: 'budget' })).toThrow()
  })
  it('sets the gardens up once, from the budget; their crop builds to its cap, and is the café\'s menu until it\'s sold', () => {
    let state = run(fresh(), { type: 'stores/build', source: 'gardens' })
    expect(state.have.budget).toBe(30 - GATHER.gardens.setup); expect(() => run(state, { type: 'stores/build', source: 'gardens' })).toThrow()
    for (let day = 2; day <= 9; day++) state = hear(state, { type: 'life/day', day }, day)
    expect(cropOf(state)).toBe(UPKEEP.sources.gardens.cap.budget)
    const eaten = hear(state, { type: 'farm/stores', draw: { source: 'gardens', amounts: { budget: GATHER.menu.crop } } })
    expect(cropOf(eaten)).toBe(UPKEEP.sources.gardens.cap.budget - GATHER.menu.crop)
    const sold = run(eaten, { type: 'stores/gather' })
    expect(sold.have.budget).toBe(eaten.have.budget! + UPKEEP.sources.gardens.cap.budget - GATHER.menu.crop); expect(cropOf(sold)).toBe(0)
  })
  it('brings a trade run back after its days, never failing, gathered in one tap', () => {
    let state = run(fresh(), { type: 'stores/send', run: 'trade', who: ['a-city'] })
    for (let day = 2; day <= 1 + UPKEEP.runs.trade.days; day++) state = hear(state, { type: 'life/day', day }, day)
    const after = run(state, { type: 'stores/gather' })
    expect(after.have.power).toBe(Math.min(UPKEEP.stores.power.cap, state.have.power! + UPKEEP.runs.trade.brings.power)); expect(after.away).toEqual([])
  })
  it('hears what the city\'s other rules paid or brought, to each store\'s cap and never below nothing', () => {
    const state = hear(fresh(), { type: 'farm/stores', spend: { budget: 16 }, add: { fuel: 40 }, open: 'shops' })
    expect(state.have).toMatchObject({ budget: 14, fuel: UPKEEP.stores.fuel.cap }); expect(state.open.shops).toEqual({})
    expect(hear(fresh(), { type: 'farm/stores', spend: { budget: 99 } }).have.budget).toBe(0)
  })
  it('gives a keeper one rest day a week, and the shops take nothing on a day every keeper rests', () => {
    const day = Array.from({ length: 7 }, (_, i) => 14 + i).find((d) => resting(keeper, d, SEED))!
    expect(Array.from({ length: 7 }, (_, i) => resting(keeper, 14 + i, SEED)).filter(Boolean)).toHaveLength(1); expect(day % 7).toBe(restDay(keeper, SEED))
    const open = run(fresh(), { type: 'stores/open', source: 'shops' })
    expect(hear(open, { type: 'life/day', day }, day).open.shops).toEqual({})
    expect(hear(open, { type: 'life/day', day: day + 1 }, day + 1).open.shops).toEqual({ budget: UPKEEP.sources.shops.daily.budget })
  })
  /** A year as somebody plays it: four nights a week with two things given back after each, three meals a week from the garden
   * menu, a shift a week, the gardens, the shops and a trade run gathered every four days, the city's ribbons paid as they come, the
   * market bought on its cheapest day when a store's low, and the dial by what's low. */
  function played() {
    let state = run(run(fresh(), { type: 'stores/build', source: 'gardens' }), { type: 'stores/open', source: 'shops' })
    const low: Record<string, number> = {}, full: Record<string, number> = {}, short: Record<string, number> = {}
    for (let day = 2; day <= 121; day++) {
      state = hear(state, { type: 'life/day', day }, day)
      if (day % 7 < 4) state = hear(state, { type: 'farm/stores', add: { fuel: 2 * GATHER.back.fuel } }, day)
      if (day % 7 === 5) state = hear(state, { type: 'farm/stores', add: { budget: GATHER.shift.budget } }, day)
      if (day % 7 % 2 === 1 && cropOf(state) >= GATHER.menu.crop) state = hear(state, { type: 'farm/stores', draw: { source: 'gardens', amounts: { budget: GATHER.menu.crop } } }, day)
      if (!state.away.length) state = run(state, { type: 'stores/send', run: 'trade', who: ['a-city'] }, day)
      if (day % 4 === 0) try { state = run(state, { type: 'stores/gather' }, day) } catch { /* nothing ready */ }
      // The city's projects: a ribbon every four days while the works go up, then every five, paid when the budget can.
      const cost = day <= 60 ? (day % 4 === 2 ? 16 : 0) : day % 5 === 2 ? 12 : 0
      if (cost && state.have.budget! >= cost) state = hear(state, { type: 'farm/stores', spend: { budget: cost } }, day)
      for (const store of ['power', 'fuel'] as const)
        if ((state.have[store] ?? 0) < 8 && priceOn(store, day, SEED) === GATHER.market.low && state.have.budget! >= lotCost(store, day, SEED)) state = run(state, { type: 'stores/buy', store }, day)
      if (day % 7 === 0) state = { ...state, order: state.have.fuel! > 18 || state.have.power! > 32 ? 'lean' : state.have.fuel! < 8 || state.have.power! < 8 ? 'bright' : 'steady' }
      for (const store of STORES) { low[store] = Math.min(low[store] ?? Infinity, state.have[store]!); if (state.have[store] === UPKEEP.stores[store].cap) full[store] = (full[store] ?? 0) + 1; if (state.short[store]) short[store] = (short[store] ?? 0) + 1 }
    }
    return { low, full, short }
  }
  it('neither starves nor floods over a year as somebody plays it', () => {
    const { low, full, short } = played()
    if (process.env.SHOW) console.log('GATHER', JSON.stringify({ low, full, short }))
    expect(short).toEqual({})
    for (const store of STORES) { expect(low[store], store).toBeGreaterThan(0); expect(full[store] ?? 0, store).toBeLessThan(40) }
  })
})
