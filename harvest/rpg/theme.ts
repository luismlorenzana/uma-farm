// The Hollow's look, all of it: the element colours and shapes, the interface's colours and the timings. Stained glass on
// grey. To change the look, change this file; rpg.css reads these as variables and the stage reads them directly.
import type * as rpg from '@farm/rules/battle'

type Element = rpg.Element
/** Each element's name, glass colour and shape on a 24 × 24 grid. A shape always goes with the colour. */
export const GLASS: Record<Element, { name: string; hue: string; shape: string }> = {
  flame: { name: 'Flame', hue: '#ff7a4d', shape: 'M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 3-7 2 1 3 2 3 4 1-3 2-6 1-10z' },
  frost: { name: 'Frost', hue: '#a7dcf5', shape: 'M12 2l8.7 5v10L12 22l-8.7-5V7z' },
  radiance: { name: 'Radiance', hue: '#ffd75e', shape: 'M12 1l2.6 6 6-2.6L18 10.4l6 1.6-6 1.6 2.6 6-6-2.6L12 23l-2.6-6-6 2.6 2.6-6L0 12l6-1.6-2.6-6 6 2.6z' },
  shade: { name: 'Shade', hue: '#a48cf0', shape: 'M15 2a10 10 0 1 0 7 15A9 9 0 0 1 15 2z' },
  storm: { name: 'Storm', hue: '#7ea2ff', shape: 'M14 1L4 14h6l-2 9 11-14h-7z' },
  tide: { name: 'Tide', hue: '#4cc3bd', shape: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z' },
  gale: { name: 'Gale', hue: '#9fe8c4', shape: 'M2 8h12a3 3 0 1 0-3-3h-2.5a5.5 5.5 0 1 1 5.5 5.5H2zM2 14h16a4 4 0 1 1-4 4h2.5a1.5 1.5 0 1 0 1.5-1.5H2z' },
  thorn: { name: 'Thorn', hue: '#62b86f', shape: 'M12 1c8 5 8 14 0 22C4 15 4 6 12 1z' },
  steel: { name: 'Steel', hue: '#c9ced8', shape: 'M3 3h18v18H3z' },
  dream: { name: 'Dream', hue: '#f39ad0', shape: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 6a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' },
}

export const INK = '#17161a'
export const PAPER = '#f6f3ec'
export const AMBER = '#ffc870'
export const DANGER = '#c2255a'
export const VARIABLES = { '--ink': INK, '--paper': PAPER, '--amber': AMBER, '--danger': DANGER, '--pane': '#2c2b30', '--dim': '#8b888f' } as const

/** How long the picture holds on a hit, in ms, and how far it shakes, in px. */
export const HIT = {
  plain: { hold: 50, shake: 0 },
  weak: { hold: 90, shake: 3 },
  dazzle: { hold: 160, shake: 6 },
  blow: { hold: 200, shake: 10 },
} as const
