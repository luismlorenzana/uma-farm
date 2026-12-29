// docs/life.md. Keep the visible result alongside Life's own last answer. Old saves start with empty streets.
import { refuse, type Module } from '@luismlorenzana/uma-engine'
import { festivalOn, life, nextWith, type LifeState, type LifeCommand } from '@luismlorenzana/uma-life'
import type { Quarter } from '@farm/rules/world'

export const WORKS: readonly [Quarter, string, string, string][] = [
  ['hill', 'Roof access', 'Open stairs', 'Night lift'],
  ['market', 'Stall permits', 'More market tables', 'Covered stalls'],
  ['works', 'Workshop fund', 'Shared tools', 'Practice booths'],
  ['river', 'Public stage', 'Floating stage', 'Choir steps'],
  ['shore', 'Team grounds', 'Practice track', 'Equipment store'],
]
type Site = { matter: number; choice: 0 | 1 }
export type Booking = { day: number; answer: string; choice: string; at: number }
export type Book = { type: 'life/book'; her: string; when: Booking }
export type Town = LifeState & { weddings?: Record<string, Booking>; sites?: Partial<Record<Quarter, Site>> }

export const matterFor = (state: Pick<LifeState, 'day' | 'seed'>) => (state.day - 1 + Math.abs(state.seed)) % WORKS.length

export function streetSign(life: Town, quarter: Quarter) {
  const sign = life.sites?.[quarter]
  return sign && WORKS[sign.matter]?.[2 + sign.choice]
}

export function freeDay(state: Town, day: number, her: string) {
  return Number.isSafeInteger(day) && day >= state.day && !festivalOn('farm', day, state.days) &&
    !state.plans.some(p => p.day === day) &&
    !Object.entries(state.weddings ?? {}).some(([id, plan]) => id !== her && plan.day === day)
}

/** Use Life's once-a-day check and save the sign in that same command. No second write or points. */
export const farmLife: Module<Town, LifeCommand | Book> = {
  ...life,
  apply(state: Town, command, world) {
    if (command.type === 'life/book') {
      const { her, when } = command
      const next = nextWith({ bonds: state.bonds, cast: state.cast }, 'farm', her)
      if (next?.step !== 'true-love' || (!next.ready && !state.promises?.[her]) || state.bonds[her]?.tier !== 'dating') return refuse('Give it time.')
      if (!freeDay(state, when.day, her)) return refuse('Pick another day.')
      const free = state.promises?.[her] ? state : life.apply(state, { type: 'life/agree', heroine: her }, world).state
      const booked = life.apply(free, { type: 'life/schedule', heroine: her, day: when.day }, world)
      return { ...booked, state: { ...booked.state, weddings: { ...state.weddings, [her]: when } } }
    }
    // Life's own paper would otherwise report a different file the next day.
    const result = life.apply(state, command, world)
    if (command.type === 'life/turn' && result.state.day > state.day && state.sites && result.state.desk) {
      const { desk: _, ...rest } = result.state
      return { ...result, state: rest }
    }
    if (command.type !== 'life/desk') return result
    const { matter, choice } = command, quarter = WORKS[matter]?.[0]
    if (!quarter) return result
    const next: Town = { ...result.state, sites: { ...state.sites, [quarter]: { matter, choice } } }
    return { ...result, state: next }
  },
}
