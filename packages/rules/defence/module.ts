// The city's defence as its part of a save (docs/defence.md): a breach opens on its day, and the player's whole fight comes back as
// one command, replayed here from its moves, so what's kept is what the rules say happened. The stores pay for it in the same
// command, and the city hears whether the quarter held.
import { refuse, type Module } from '@luismlorenzana/uma-engine'
import type { City } from '../world/city'
import { isQuarter, type Quarter } from '../world/index'
import type { StoresView } from '../world/upkeep'
import { breachOn, covenOf, ledgerOf, type Breach } from './city'
import { play, type HeroIn, type Move, type Play, type Setup } from './fight'
import { DEFENCE as D } from './numbers'

declare module '@luismlorenzana/uma-engine' {
  interface GameEvents {
    /** A breach is over (docs/defence.md, "Holding and losing"): the city hears whether the quarter held. */
    'farm/defence': { quarter: Quarter; held: boolean }
  }
}
export interface DefenceState {
  /** The breach waiting to be held, if any. */
  open?: Breach
  /** The day the last breach opened. */
  last?: number
  /** Every breach held, by its day and quarter, and the day each quarter was last lost. */
  held: { day: number; quarter: Quarter }[]
  lost?: Partial<Record<Quarter, number>>
}
/** The whole fight, as the screen played it: who stood where and every move, at its step. */
export type DefenceCommand = { type: 'defence/hold'; quarter: Quarter; heroes: HeroIn[]; moves: Move[] }
type LifeView = { day: number; seed: number; city?: City }

/** The setup a breach plays from: today's ledger, your five, and the coven woman its day deals. */
export function setupOf(open: Breach, heroes: readonly HeroIn[], life: LifeView, view: StoresView | undefined): Setup {
  return { quarter: open.quarter, seed: life.seed, day: open.day, heroes, arms: ledgerOf(life.city, life.day, open.quarter, view).arms, coven: covenOf(life.seed, open.day) }
}

export const defence: Module<DefenceState, DefenceCommand> = {
  id: 'defence',
  version: 1,
  start: () => ({ held: [] }),
  apply(state, command, world) {
    const open = state.open, life = world.read<LifeView>('life'), view = world.read<StoresView>('stores')
    if (!open || !life) return refuse('There\'s no breach tonight.')
    if (command.quarter !== open.quarter || !isQuarter(command.quarter)) return refuse('The breach is somewhere else.')
    const ids = command.heroes.map((one) => one.id)
    if (!ids.length || ids.length > 5 || new Set(ids).size !== ids.length) return refuse('Your five hold it together.')
    const ledger = ledgerOf(life.city, life.day, open.quarter, view), setup = setupOf(open, command.heroes, life, view)
    const over: Play = play(setup, command.moves), held = over.over === 'held', repairs = ledger.arms.repairs - over.repairs
    return {
      state: { ...state, open: undefined, last: open.day, ...(held ? { held: [...state.held, { day: open.day, quarter: open.quarter }] } : { lost: { ...state.lost, [open.quarter]: life.day } }) } as DefenceState,
      events: [
        { type: 'farm/stores', spend: { power: ledger.spend.power, fuel: ledger.spend.fuel, budget: repairs * D.ledger.repair } },
        { type: 'farm/defence', quarter: open.quarter, held },
      ],
    }
  },
  /** A new day: shadows break in when the calendar or the grid says so. */
  hear(state, event, world) {
    if (event.type !== 'life/day') return state
    const day = (event as { day?: number }).day, life = world.read<LifeView & { city?: City }>('life')
    if (day === undefined || !life?.city) return state
    const breach = breachOn(day, life.city.standing, world.read<StoresView>('stores'), state.open, state.last)
    return breach ? { ...state, open: breach, last: day } : state
  },
}
