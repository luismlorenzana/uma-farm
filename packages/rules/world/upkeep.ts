// The city's upkeep (docs/city.md, "Upkeep: power, lantern fuel and the budget"): the Farm's three stores on uma-life's shared
// stores engine, the budget's dials that settle them each day, and what a store running short does, a step at a time. Never a
// game over, and nothing drains while the game is closed: the engine settles on Life's new day only.
import { refuse, type Command, type Module } from '@luismlorenzana/uma-engine'
import { add, take, type StoresConfig, type StoresState } from '@luismlorenzana/uma-life'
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
    steady: { power: -1, fuel: -1, budget: 2 },
    /** Saving: the budget gathers faster while the grid and the lamps run down faster. */
    lean: { power: -2, fuel: -2, budget: 5 },
    /** Buying in: power and fuel for the city, paid from the budget. */
    bright: { power: 2, fuel: 2, budget: -4 },
  },
  /** What builds up while you play, to a cap, gathered in one tap at the desk (docs/city.md, "Gathering"). */
  sources: {
    /** The rooftop gardens and the city farm, once you set them up: what they grow, sold through the café when you gather it, and
     * until then the café's garden menu, eaten with her. */
    gardens: { daily: { budget: 2 }, cap: { budget: 6 } },
    /** The shops the women run, once the first of their projects opens: their takings, but on a day every keeper rests. */
    shops: { daily: { budget: 2 }, cap: { budget: 6 } },
  },
  /** Trade runs by train: one to each city whose line runs, back after four days, never failing. */
  runs: { trade: { days: 4, brings: { power: 4, budget: 2 } } },
} as const satisfies { stores: Record<Store, { start: number; cap: number }>; orders: Record<Dial, Partial<Record<Store, number>>>; sources: Record<string, { daily: Partial<Record<Store, number>>; cap: Partial<Record<Store, number>> }>; runs: Record<string, { days: number; brings: Partial<Record<Store, number>> }> }

/** Gathering the modern way (docs/city.md, "Gathering"): the market's prices, an evening's shift, and what the Hollow gives back. */
export const GATHER = {
  /** The market sells power and lamp fuel in lots of four, at a price a unit that moves from day to day, read a week ahead. */
  market: { lot: 4, low: 1, high: 3, ahead: 7 },
  /** Setting up the rooftop gardens and the city farm: once, from the budget. */
  gardens: { setup: 12 },
  /** A meal with her from the garden menu: what it eats of the gardens' unsold crop, and the suppers it sends down tonight. */
  menu: { crop: 2, suppers: 1 },
  /** An evening's part-time shift with her in a quarter: what it pays the budget, and the standing it earns there. */
  shift: { budget: 6, standing: 1 },
  /** A shop's keeper works six days and rests the seventh, on a day of her own. */
  rest: { every: 7 },
  /** Each lost thing given back the next day brings this much lamp fuel: what the Hollow gives back, burning bright. */
  back: { fuel: 1 },
  /** What cutting a project's ribbon draws on the budget: public works by rank, and her project (docs/city.md, "The four steps"). */
  ribbon: { works: [8, 16, 24], hers: 12 },
} as const
/** What a project's ribbon costs the budget. */
export const ribbonCost = (project: { rank?: 1 | 2 | 3 }): number => (project.rank ? GATHER.ribbon.works[project.rank - 1]! : GATHER.ribbon.hers)
const mix = (n: number) => { let x = (n ^ 0x9e3779b9) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0; x = Math.imul(x ^ (x >>> 16), 0x45d9f3b) >>> 0; return (x ^ (x >>> 16)) >>> 0 }
/** The market's price a unit of power or lamp fuel on a day: the same for a save every time, so a week ahead can be read. */
export const priceOn = (store: 'power' | 'fuel', day: number, seed: number): number => {
  const { low, high } = GATHER.market
  return low + (mix(day * 31 + Math.abs(Math.trunc(seed)) * 7 + (store === 'fuel' ? 17 : 0)) % (high - low + 1))
}
/** The week's prices from today, for the market's board. */
export const weekOf = (store: 'power' | 'fuel', day: number, seed: number): number[] => Array.from({ length: GATHER.market.ahead }, (_, i) => priceOn(store, day + i, seed))
/** What a lot costs the budget today. */
export const lotCost = (store: 'power' | 'fuel', day: number, seed: number): number => GATHER.market.lot * priceOn(store, day, seed)
const idHash = (id: string) => [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7)
/** Her rest day in the week: the same for a save every week. */
export const restDay = (her: string, seed: number): number => mix(idHash(her) + Math.abs(Math.trunc(seed))) % GATHER.rest.every
/** Life's weekday for a day: uma-life's `dateOf(game, day).weekday`, day 1 the week's first. */
export const weekdayOf = (day: number): number => (day - 1) % GATHER.rest.every
/** A keeper resting today: her rest day by Life's own weekday, which Life is passed too (`life/workplace`'s `rests`), so the desk and
 * where Life places her agree. */
export const resting = (her: string, day: number, seed: number): boolean => weekdayOf(day) === restDay(her, seed)
/** The shops' keepers: whoever's own project is open. */
export const keepersOf = (projects: readonly { her?: string; step: string }[] | undefined): string[] => (projects ?? []).flatMap((one) => (one.her && one.step === 'open' ? [one.her] : []))

/** What each store's shortfall does, and what the city needs kept up before an op. */
export const SHORT = {
  /** Districts dim by days short: the lowest standing first, one more every `step` days, at most `most`. */
  dim: { step: 2, most: 2 },
  /** Short of fuel, a lamp gives this share of its Light. */
  lamp: 0.5,
  /** Before an op: what the ledger asks of each store, and the op's Light each one kept up adds. */
  op: { needs: { power: 10, fuel: 6, budget: 10 }, light: 10 },
} as const

declare module '@luismlorenzana/uma-engine' {
  interface GameEvents {
    /** Another of the Farm's rules paid from the city's stores, added to them or set a source up (docs/city.md, "Gathering"): a
     * ribbon cut, a meal from the garden menu, a shift's pay, what the Hollow gave back. The rule that sent it checked it first. */
    'farm/stores': { spend?: Readonly<Record<string, number>>; add?: Readonly<Record<string, number>>; open?: string; draw?: { source: string; amounts: Readonly<Record<string, number>> } }
  }
}

/** What the stores engine keeps, as far as the Farm reads it. */
export interface StoresView { have: Readonly<Record<string, number>>; order?: string; short: Readonly<Record<string, number>>; last?: { day: number; changed: Readonly<Record<string, number>>; short: readonly string[] }; open?: Readonly<Record<string, Readonly<Record<string, number>>>>; away?: readonly { run: string; who: readonly string[]; days: number; fights: number }[] }
const short = (view: StoresView | undefined, store: Store): number => view?.short[store] ?? 0

/** How many whole days each store lasts at a dial (docs/city.md, "Upkeep"): for a store the dial draws from, its amount over the
 * day's draw; a store the dial fills or leaves as it is has none. Gathering isn't counted: it's the player's own. */
export function daysLeft(view: Pick<StoresView, 'have'> | undefined, dial: Dial): Partial<Record<Store, number>> {
  return Object.fromEntries(STORES.flatMap((store) => { const n = (UPKEEP.orders[dial] as Partial<Record<Store, number>>)[store] ?? 0; return n < 0 ? [[store, Math.floor(Math.max(0, view?.have[store] ?? 0) / -n)]] : [] }))
}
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

/** The Farm's own stores commands, beside the shared engine's: a market lot bought at today's price, and the gardens set up. */
export type FarmStoresCommand = { type: 'stores/buy'; store: 'power' | 'fuel' } | { type: 'stores/build'; source: 'gardens' }
type Kept = StoresView & { have: Record<string, number>; open: Record<string, Record<string, number>> }
type Day = { day: number; seed: number; city?: { projects: readonly { her?: string; step: string }[] } }

/** The shared stores engine with the Farm's gathering on it (docs/city.md, "Gathering"): it hears what the city's other rules paid or
 * brought, buys at the market, sets the gardens up, and holds the shops' takings on a day every keeper rests. */
export function farmStores<S extends Kept, C extends Command>(base: Module<S, C>): Module<S, C | FarmStoresCommand> {
  return {
    ...base,
    apply(state, command, world) {
      const life = world.read<Day>('life')
      if (command.type === 'stores/buy') {
        const store = (command as FarmStoresCommand & { type: 'stores/buy' }).store
        if (store !== 'power' && store !== 'fuel') return refuse('The market doesn’t sell that.')
        const cost = lotCost(store, life?.day ?? 1, life?.seed ?? 0)
        if ((state.have.budget ?? 0) < cost) return refuse('The budget can’t pay for that today.')
        return { state: paid(state, { spend: { budget: cost }, add: { [store]: GATHER.market.lot } }, life?.day ?? 0) }
      }
      if (command.type === 'stores/build') {
        if (state.open.gardens) return refuse('That’s already running.')
        if ((state.have.budget ?? 0) < GATHER.gardens.setup) return refuse('The budget can’t pay to set them up yet.')
        return { state: paid(state, { spend: { budget: GATHER.gardens.setup }, open: 'gardens' }, life?.day ?? 0) }
      }
      return base.apply(state, command as C, world)
    },
    hear(state, event, world) {
      if (event.type === 'farm/stores') return paid(state, event, world.read<Day>('life')?.day ?? 0)
      const next = base.hear ? base.hear(state, event, world) : state
      const day = (event as { type: string; day?: number }).type === 'life/day' ? (event as { day?: number }).day : undefined
      if (day === undefined || !next.open.shops) return next
      const life = world.read<Day>('life'), keepers = keepersOf(life?.city?.projects)
      // Every keeper resting: the shops took nothing today.
      return keepers.length && keepers.every((her) => resting(her, day, life?.seed ?? 0)) ? { ...next, open: { ...next.open, shops: state.open.shops ?? {} } } : next
    },
  }
}
/** Pays on uma-life's `take` (what there is, never below nothing, the rest counted short, though whoever sent it checked first),
 * adds on its `add` (to each store's cap), sets a source up, and draws on what a source has built up. */
export function paid<S extends Kept>(state: S, what: { spend?: Readonly<Record<string, number>>; add?: Readonly<Record<string, number>>; open?: string; draw?: { source: string; amounts: Readonly<Record<string, number>> } }, day: number): S {
  const config = UPKEEP as unknown as StoresConfig
  let kept = state as unknown as StoresState
  if (what.spend && Object.keys(what.spend).length) kept = take(kept, config, what.spend, day)
  if (what.add && Object.keys(what.add).length) kept = add(kept, config, what.add)
  const after = { ...state, have: { ...kept.have }, short: kept.short, ...(kept.last && { last: kept.last }) } as S
  let open = what.open && !after.open[what.open] ? { ...after.open, [what.open]: {} } : after.open
  const built = what.draw && open[what.draw.source]
  if (what.draw && built) open = { ...open, [what.draw.source]: Object.fromEntries(Object.entries(built).map(([store, n]) => [store, Math.max(0, n - (what.draw!.amounts[store] ?? 0))])) }
  return { ...after, open }
}
/** What the gardens have grown and not yet sold: the café's garden menu. */
export const cropOf = (view: StoresView | undefined): number => view?.open?.gardens?.budget ?? 0
