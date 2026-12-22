// Five invented Heroines, so the slice has somebody to play. Real ones come from the game's own content by id.
import { rpg } from '@farm/domain'
import type { Look } from './art/paper'
import { GLASS } from './theme'

export interface Fighter {
  id: string; name: string; element: rpg.Element; style: rpg.Style; part: rpg.Part; look: Look
  /** Her colour's skill, and her part's. */
  skill: string; gift: string
}
const HOLDS = { blade: 'sword', shot: 'bow', spell: 'staff' } as const
const fighter = (name: string, element: rpg.Element, style: rpg.Style, part: rpg.Part, skill: string, gift: string, look: Omit<Look, 'dress' | 'holds'>): Fighter =>
  ({ id: 'stand-in-' + name.toLowerCase(), name, element, style, part, skill, gift, look: { ...look, dress: GLASS[element].hue, holds: HOLDS[style] } })
export const CAST: readonly Fighter[] = [
  fighter('Tansy', 'gale', 'blade', 'star', 'Crosswind', 'Long stride', { hair: '#3d7a5d', hairDark: '#275642', eyes: '#2f8f66', dressDark: '#5fae8a', trim: '#f6f3ec', cut: 'long' }),
  fighter('Bryony', 'storm', 'shot', 'trickster', 'Thunderhead', 'Sour note', { hair: '#39478f', hairDark: '#262f66', eyes: '#4a63d8', dressDark: '#4d66bd', trim: '#ffe08a', cut: 'short' }),
  fighter('Sorrel', 'flame', 'spell', 'muse', 'Hot step', 'Encore', { hair: '#8d3626', hairDark: '#5f2118', eyes: '#c2481f', dressDark: '#c94f2c', trim: '#ffe3ae', cut: 'high' }),
  fighter('Linnet', 'radiance', 'blade', 'shield', 'Noon', 'Behind me', { hair: '#a8752a', hairDark: '#76501a', eyes: '#b07a17', dressDark: '#d09a2c', trim: '#fff7dc', cut: 'high' }),
  fighter('Marlow', 'frost', 'spell', 'healer', 'Cold snap', 'Warm hands', { hair: '#567f97', hairDark: '#385a6e', eyes: '#2f7fa8', dressDark: '#6faccc', trim: '#ffffff', cut: 'wave' }),
]
export const fighterOf = (id: string): Fighter => CAST.find(one => one.id === id) ?? CAST[0]!
/** One Heroine for a fight. Alone, in her opening, everyone starts the same. */
export const heroSpec = (one: Fighter, alone = false): rpg.HeroSpec =>
  ({ id: one.id, element: one.element, style: one.style, part: one.part, breath: rpg.NUMBERS.hero.breath, ...(alone ? rpg.NUMBERS.hero : rpg.NUMBERS.parts[one.part]) })
