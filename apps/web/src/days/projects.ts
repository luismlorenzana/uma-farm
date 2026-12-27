// docs/life.md. Keep the visible result alongside Life's own last answer. Old saves start with empty streets.
import { life, type LifeState } from '@luismlorenzana/uma-life'
import type { Quarter } from '@farm/rules/world'

export const WORKS: readonly [Quarter, string, string, string][] = [
  ['hill', 'Roof access', 'Open stairs', 'Night lift'],
  ['market', 'Stall permits', 'More market tables', 'Covered stalls'],
  ['works', 'Workshop fund', 'Shared tools', 'Practice booths'],
  ['river', 'Public stage', 'Floating stage', 'Choir steps'],
  ['shore', 'Team grounds', 'Practice track', 'Equipment store'],
]
type Site = { matter: number; choice: 0 | 1 }
export type Town = LifeState & { sites?: Partial<Record<Quarter, Site>> }

export const matterFor = (state: Pick<LifeState, 'day' | 'seed'>) => (state.day - 1 + Math.abs(state.seed)) % WORKS.length

export function streetSign(life: Town, quarter: Quarter) {
  const sign = life.sites?.[quarter]
  return sign && WORKS[sign.matter]?.[2 + sign.choice]
}

/** Use Life's once-a-day check and save the sign in that same command. No second write or points. */
export const farmLife: typeof life = {
  ...life,
  apply(state: Town, command, world) {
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
