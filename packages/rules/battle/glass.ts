// The lantern's glass (HR18). Every element has four panes: a clear one colours her next hit, a wide one colours everybody's
// for a round at less strength, a ward turns away one attack of its colour, and a deep one leaves its trouble as well.
import { refuse } from './contracts'
import { ELEMENTS, type Element } from './elements'
import { NUMBERS } from './numbers'

export type Cut = 'clear' | 'wide' | 'ward' | 'deep'
/** A clear pane is called by its colour alone: `flame`, `flame-wide`. */
export type Pane = Element | `${Element}-${Exclude<Cut, 'clear'>}`

export const elementOf = (pane: Pane): Element => pane.split('-')[0] as Element
export const cutOf = (pane: Pane): Cut => (pane.split('-')[1] ?? 'clear') as Cut
export const paneOf = (element: Element, cut: Cut): Pane => (cut === 'clear' ? element : `${element}-${cut}`)
export const isPane = (name: string): name is Pane => ELEMENTS.includes(elementOf(name as Pane)) && ['clear', 'wide', 'ward', 'deep'].includes(cutOf(name as Pane)) && name === paneOf(elementOf(name as Pane), cutOf(name as Pane))
export const PANES: readonly Pane[] = ELEMENTS.flatMap(element => (['clear', 'wide', 'ward', 'deep'] as const).map(cut => paneOf(element, cut)))

/** How many panes the lantern carries, by its rank: three at first, six in the end. */
export const holds = (rank: number): number => NUMBERS.rank.panes.filter(at => rank >= at).length

/** Melts two panes into a third, at home: the first one's colour, cut the way you choose. Both are used up. */
export function melt(glass: readonly Pane[], [first, second]: readonly [Pane, Pane], cut: Exclude<Cut, 'clear'>): Pane[] {
  if (first === second || !glass.includes(first) || !glass.includes(second)) return refuse('You need two panes you have.')
  const made = paneOf(elementOf(first), cut)
  if (glass.includes(made)) return refuse('You have that one already.')
  return [...glass.filter(one => one !== first && one !== second), made]
}
