// The city's upkeep (docs/city.md, "Upkeep: power, lantern fuel and the budget"): its shortfalls a step at a time, its readiness
// before an op, and a year on uma-life's own settling that neither starves nor floods.
import { settle, stores, type StoresState } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { dimmed, DIALS, readiness, SHORT, shortfallOf, STORES, UPKEEP, type Dial } from './upkeep'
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
  it('are three, each with a cap, and three dials, steady first', () => {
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
