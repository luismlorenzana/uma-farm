import { refuse } from './contracts'
import { OPPOSITE, type Element } from './elements'
import { FIRST_FIGHT } from './numbers'

/** What a lost thing does with its turn. A nipper hits something each time. A swinger takes one turn to swing back, in plain
 * sight, and lands it on the next. */
export type Plan = 'nip' | 'swing'
export interface FoeSpec {
  id: string
  /** What it was before somebody lost it: which picture it gets. */
  thing: 'umbrella' | 'suitcase'
  element: Element
  health: number
  power: number
  pace: number
  plan: Plan
}
export interface Encounter { id: string; light: number; foes: FoeSpec[] }

/** An encounter by its id. `first` takes the opposite of whatever colour she has, so any Heroine can open the game. */
export function encounter(id: string, lead: Element): Encounter {
  if (id === 'first') {
    const element = OPPOSITE[lead], { light, small, big } = FIRST_FIGHT
    return { id, light, foes: [
      { id: 'small', thing: 'umbrella', element, plan: 'nip', ...small },
      { id: 'big', thing: 'suitcase', element, plan: 'swing', ...big },
    ] }
  }
  return refuse('There\'s no fight called ' + id + '.')
}
