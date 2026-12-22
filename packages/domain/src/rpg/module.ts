// The Hollow's slice of a save: the fight in progress and what's been won. Shaped as uma-engine's `Module`, so the shell can
// take it as it is. A fight is kept whole, so closing the game in the middle loses nothing.
import { refuse } from './contracts'
import { lastMask, prepare, step, type Fight, type Move, type Order } from './battle'
import type { Element } from './elements'

export interface RpgState {
  fight?: { order: Order; now: Fight; moves: Move[]; tries: number }
  /** Each encounter's wins. */
  won: Record<string, number>
  /** The panes your lantern can hold. */
  glass: Element[]
}
export type RpgCommand =
  | { type: 'rpg/begin'; order: Order }
  | { type: 'rpg/move'; move: Move }
  /** After a loss: from the start, or from the mask you'd reached. */
  | { type: 'rpg/again'; from?: 'start' | 'mask' }
  | { type: 'rpg/leave' }

export const startRpg = (): RpgState => ({ won: {}, glass: [] })

export function applyRpg(state: RpgState, command: RpgCommand): RpgState {
  const { fight } = state
  switch (command.type) {
    case 'rpg/begin':
      if (fight && !fight.now.over) return refuse('There\'s a fight on already.')
      return { ...state, fight: { order: command.order, now: prepare(command.order), moves: [], tries: 1 } }
    case 'rpg/move': {
      if (!fight) return refuse('There\'s no fight on.')
      const now = step(fight.now, command.move), next = { ...state, fight: { ...fight, now, moves: [...fight.moves, command.move] } }
      if (now.over !== 'won') return next
      const pane = now.foes[0]!.element
      return { ...next, won: { ...state.won, [now.encounter]: (state.won[now.encounter] ?? 0) + 1 }, glass: state.glass.includes(pane) ? state.glass : [...state.glass, pane] }
    }
    case 'rpg/again':
      if (fight?.now.over !== 'lost') return refuse('You can only try again after a loss.')
      return { ...state, fight: { order: fight.order, ...((command.from === 'mask' && lastMask(fight.order, fight.moves)) || { now: prepare(fight.order), moves: [] }), tries: fight.tries + 1 } }
    case 'rpg/leave': {
      if (!fight?.now.over) return refuse('Finish the fight first.')
      const { fight: _, ...rest } = state
      return rest
    }
  }
}
