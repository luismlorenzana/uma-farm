// The city's upkeep (docs/city.md, "Upkeep: power, lantern fuel and the budget"): the Farm's three stores on uma-life's shared
// stores engine, the budget's dials that settle them each day, and what a store running short does, a step at a time. Never a
// game over, and nothing drains while the game is closed: the engine settles on Life's new day only.
import { QUARTERS, type Quarter } from './index'

export const STORES = ['power', 'fuel', 'budget'] as const
export type Store = (typeof STORES)[number]
/** The dials: what each standing order does to the stores every day. The first is where a new game starts. */
export const DIALS = ['steady', 'lean', 'bright'] as const
export type Dial = (typeof DIALS)[number]

/** The Farm's stores, as uma-life's `stores(config)` takes them (uma-platform's docs/ecosystem/place.md). Every number here is the
 * page's, so tuning is an edit. */
export const UPKEEP = {
  stores: { power: { start: 20, cap: 40 }, fuel: { start: 12, cap: 24 }, budget: { start: 30, cap: 90 } },
  orders: {
    /** The city as it runs: the grid draws a day's power, the lamps burn a night's fuel, and the budget gathers a little. */
    steady: { power: -1, fuel: -1, budget: 3 },
    /** Saving: the budget gathers faster while the grid and the lamps run down faster. */
    lean: { power: -2, fuel: -2, budget: 6 },
    /** Buying in: power and fuel for the city, paid from the budget. */
    bright: { power: 2, fuel: 2, budget: -4 },
  },
} as const satisfies { stores: Record<Store, { start: number; cap: number }>; orders: Record<Dial, Partial<Record<Store, number>>> }

/** What each store's shortfall does, and what the city needs kept up before an op. */
export const SHORT = {
  /** Districts dim by days short: the lowest standing first, one more every `step` days, at most `most`. */
  dim: { step: 2, most: 2 },
  /** Short of fuel, a lamp gives this share of its Light. */
  lamp: 0.5,
  /** Before an op: what the ledger asks of each store, and the op's Light each one kept up adds. */
  op: { needs: { power: 10, fuel: 6, budget: 10 }, light: 10 },
} as const

/** What the stores engine keeps, as far as the Farm reads it. */
export interface StoresView { have: Readonly<Record<string, number>>; order?: string; short: Readonly<Record<string, number>>; last?: { day: number; changed: Readonly<Record<string, number>>; short: readonly string[] } }
const short = (view: StoresView | undefined, store: Store): number => view?.short[store] ?? 0

/** The districts the grid can't keep lit: none while there's power, then the quarter with the lowest standing, and one more every
 * two days short, two at most. A dim district closes its afternoon visits and its street lamps don't stay lit by night. */
export function dimmed(view: StoresView | undefined, standing: Readonly<Record<Quarter, number>>): Quarter[] {
  const days = short(view, 'power')
  if (!days) return []
  const n = Math.min(SHORT.dim.most, 1 + Math.floor((days - 1) / SHORT.dim.step))
  return [...QUARTERS].sort((a, b) => standing[a] - standing[b] || QUARTERS.indexOf(a) - QUARTERS.indexOf(b)).slice(0, n)
}
/** What the night reads from the stores: short of power, the lamps mended by day don't light as you come in; short of fuel, a lamp
 * gives half its Light and there's no fire for camp; short of the budget, the café packs no supper. */
export interface Shortfall { power: boolean; fuel: boolean; budget: boolean }
export const shortfallOf = (view: StoresView | undefined): Shortfall => ({ power: short(view, 'power') > 0, fuel: short(view, 'fuel') > 0, budget: short(view, 'budget') > 0 })

/** Before a city's op: what's kept up, store by store, and the Light it adds to the op. */
export function readiness(view: StoresView | undefined): { rows: { store: Store; have: number; need: number; ok: boolean }[]; light: number } {
  const rows = STORES.map((store) => { const have = view?.have[store] ?? 0, need = SHORT.op.needs[store]; return { store, have, need, ok: have >= need } })
  return { rows, light: rows.filter((one) => one.ok).length * SHORT.op.light }
}
