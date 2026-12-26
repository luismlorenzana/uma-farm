// The Hollow's slice of a save: the fight in progress and what's been won. `rpg` is what the shell takes. A fight is kept
// whole, so closing the game in the middle loses nothing.
import type { Module } from '@luismlorenzana/uma-engine'
import { refuse } from './contracts'
import { lastMask, prepare, step, type Fight, type Move, type Order } from './battle'
import type { Element, Petals } from './elements'
import { applyNight, backOut, beginNight, meet, type Night, type NightCommand } from './night'
import { WALL_GLASS } from './streets'

export interface RpgState {
  fight?: { order: Order; now: Fight; moves: Move[]; tries: number }
  /** The night you're on, from the first street to home. */
  night?: Night
  /** Each encounter's wins. */
  won: Record<string, number>
  /** Which side of each petal you've turned up, for whoever you've changed. */
  petals?: Record<string, Petals>
  /** The panes your lantern can hold. */
  glass: Element[]
}
export type RpgCommand =
  | { type: 'rpg/begin'; order: Order }
  | { type: 'rpg/move'; move: Move }
  /** After a loss: from the start, or from the mask you'd reached. */
  | { type: 'rpg/again'; from?: 'start' | 'mask' }
  /** Turns a petal over: her colour's, or her part's. Only between nights. */
  | { type: 'rpg/petal'; who: string; petals: Petals }
  /** Puts away a fight that's over, or a night that is. */
  | { type: 'rpg/leave' }
  | NightCommand

export const startRpg = (): RpgState => ({ won: {}, glass: [] })

export function applyRpg(state: RpgState, command: RpgCommand): RpgState {
  const { fight, night } = state
  switch (command.type) {
    case 'rpg/begin':
      if (fight && !fight.now.over) return refuse('There\'s a fight on already.')
      return { ...state, fight: { order: command.order, now: prepare(command.order), moves: [], tries: 1 } }
    case 'rpg/move': {
      if (!fight) return refuse('There\'s no fight on.')
      const now = step(fight.now, command.move), next = { ...state, fight: { ...fight, now, moves: [...fight.moves, command.move] } }
      // Out on the streets, glass is something you find.
      if (now.over !== 'won' || (night && now.encounter !== 'masks')) return next
      const pane = now.foes[0]!.element
      return { ...next, won: { ...state.won, [now.encounter]: (state.won[now.encounter] ?? 0) + 1 }, glass: state.glass.includes(pane) ? state.glass : [...state.glass, pane] }
    }
    case 'rpg/again':
      if (fight?.now.over !== 'lost') return refuse('You can only try again after a loss.')
      return { ...state, fight: { order: fight.order, ...((command.from === 'mask' && lastMask(fight.order, fight.moves)) || { now: prepare(fight.order), moves: [] }), tries: fight.tries + 1 } }
    case 'rpg/leave': {
      const { fight: _, night: __, ...rest } = state
      if (!fight && night?.over) return rest
      if (!fight?.now.over) return refuse('Finish the fight first.')
      return { ...rest, ...(night && { night: night.meeting ? backOut(night, fight.now) : night }) }
    }
    case 'rpg/petal':
      if (fight || night) return refuse('Do that at home, before you go down.')
      return { ...state, petals: { ...state.petals, [command.who]: command.petals } }
    case 'rpg/night':
      if (fight || (night && !night.over)) return refuse('You\'re out already.')
      return { ...state, night: beginNight(command.order) }
    case 'rpg/meet': {
      if (!night || night.over || fight) return refuse('You\'re not out on the streets.')
      const met = meet(night, command.foe, command.how, command.at)
      return { ...state, night: met.night, fight: { order: met.order, now: prepare(met.order), moves: [], tries: 1 } }
    }
    default: {
      if (!night || night.over || fight) return refuse('You\'re not out on the streets.')
      const glass = command.type === 'rpg/find' && command.what === 'glass' && !state.glass.includes(WALL_GLASS) ? [...state.glass, WALL_GLASS] : state.glass
      return { ...state, night: applyNight(night, command), glass }
    }
  }
}

export const rpg: Module<RpgState, RpgCommand> = {
  id: 'rpg',
  version: 1,
  start: startRpg,
  apply: (state, command) => ({ state: applyRpg(state, command) }),
}
