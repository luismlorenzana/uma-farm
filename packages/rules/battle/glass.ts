// The lantern's glass (HR18). Every element has four panes: a clear one colours her next hit, a wide one colours everybody's
// for a round at less strength, a ward turns away one attack of its colour, and a deep one leaves its trouble as well. And a
// woman you've freed gives you one of her own: her coven's rule, turned round for your side, with her own twist in it.
import { refuse } from './contracts'
import { ELEMENTS, TWISTS, type Element, type Twist } from './elements'
import { NUMBERS } from './numbers'

export type Cut = 'clear' | 'wide' | 'ward' | 'deep' | 'hers'
export type HerPane = `${Element}-hers` | `${Element}-hers-${Twist}`
/** A clear pane is called by its colour alone: `flame`, `flame-wide`, `flame-hers-spite`. */
export type Pane = Element | `${Element}-${'wide' | 'ward' | 'deep'}` | HerPane

export const elementOf = (pane: Pane): Element => pane.split('-')[0] as Element
export const cutOf = (pane: Pane): Cut => (pane.split('-')[1] ?? 'clear') as Cut
/** What's hers in one she gave you, if she had a twist. */
export const twistOf = (pane: Pane): Twist | undefined => TWISTS.find(twist => pane.endsWith(`-hers-${twist}`))
export const paneOf = (element: Element, cut: Exclude<Cut, 'hers'>): Pane => (cut === 'clear' ? element : `${element}-${cut}`)
export const herPane = (coven: Element, twist?: Twist): HerPane => (twist ? `${coven}-hers-${twist}` : `${coven}-hers`)
/** The forty anybody can find or melt, and the ninety that are somebody's. */
export const PANES: readonly Pane[] = ELEMENTS.flatMap(element => (['clear', 'wide', 'ward', 'deep'] as const).map(cut => paneOf(element, cut)))
export const HER_PANES: readonly HerPane[] = ELEMENTS.flatMap(element => [undefined, ...TWISTS].map(twist => herPane(element, twist)))
export const isPane = (name: string): name is Pane => (PANES as readonly string[]).includes(name) || (HER_PANES as readonly string[]).includes(name)

/** How many panes the lantern carries, by its rank: three at first, six in the end. */
export const holds = (rank: number): number => NUMBERS.rank.panes.filter(at => rank >= at).length

/** Melts two panes into a third, at home: the first one's colour, cut the way you choose. Both are used up. */
export function melt(glass: readonly Pane[], [first, second]: readonly [Pane, Pane], cut: 'wide' | 'ward' | 'deep'): Pane[] {
  if (cutOf(first) === 'hers' || cutOf(second) === 'hers') return refuse('She gave you that one. It isn\'t for melting.')
  if (first === second || !glass.includes(first) || !glass.includes(second)) return refuse('You need two panes you have.')
  const made = paneOf(elementOf(first), cut)
  if (glass.includes(made)) return refuse('You have that one already.')
  return [...glass.filter(one => one !== first && one !== second), made]
}
