import { refuse } from './contracts'
import { OPPOSITE, type Element } from './elements'
import { FIRST_FIGHT, FIVE_FIGHT, MASKS_FIGHT } from './numbers'

/** What a lost thing does with its turn. A nipper hits something each time. A swinger takes one turn to swing back at the
 * lantern, in plain sight, and lands it on the next. A Storm woman calls lightning on whoever last held the light, then hits. */
export type Plan = 'nip' | 'swing' | 'storm'
/** One of a coven woman's masks: a phase with its own colour and strength (HR30). */
export interface Mask { element: Element; health: number; power: number; bolt: number }
export interface FoeSpec {
  id: string
  /** What it was before somebody lost it: which picture it gets. */
  thing: 'umbrella' | 'suitcase' | 'clock' | 'herald'
  element: Element
  health: number
  power: number
  pace: number
  /** How often it goes for the lantern and not for somebody. */
  greed: number
  plan: Plan
  /** Moves a round. */
  turns?: 2
  masks?: Mask[]
}
export interface Encounter {
  id: string
  light: number
  foes: FoeSpec[]
  /** Her opening: she hits one foe at a time whatever her way of fighting, and theirs carry no colour (HR31). */
  gentle?: true
}

/** An encounter by its id. `first` takes the opposite of whatever colour she has, so any Heroine can open the game. */
export function encounter(id: string, lead: Element): Encounter {
  if (id === 'first') {
    const element = OPPOSITE[lead], { light, small, big } = FIRST_FIGHT
    return { id, light, gentle: true, foes: [
      { id: 'small', thing: 'umbrella', element, plan: 'nip', ...small },
      { id: 'big', thing: 'suitcase', element, plan: 'swing', ...big },
    ] }
  }
  if (id === 'five') {
    const { light, small, big, hunter } = FIVE_FIGHT
    return { id, light, foes: [
      { id: 'small', thing: 'umbrella', element: 'tide', plan: 'nip', ...small },
      { id: 'big', thing: 'suitcase', element: 'steel', plan: 'swing', ...big },
      { id: 'hunter', thing: 'clock', element: 'thorn', plan: 'nip', ...hunter },
    ] }
  }
  if (id === 'masks') {
    const { light, herald, masks } = MASKS_FIGHT, colours = ['storm', 'shade', 'frost'] as const, all = masks.map((mask, i) => ({ ...mask, element: colours[i]! }))
    return { id, light, foes: [{ id: 'herald', thing: 'herald', plan: 'storm', turns: 2, masks: all, element: all[0]!.element, health: all[0]!.health, power: all[0]!.power, ...herald }] }
  }
  return refuse('There\'s no fight called ' + id + '.')
}
