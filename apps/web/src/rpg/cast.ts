// Five invented Heroines, so the slice has somebody to play. Real ones come from the game's own content by id.
import { rpg } from '@farm/domain'
import type { Look } from './art/paper'
import { GLASS } from './theme'

export interface Fighter { id: string; name: string; element: rpg.Element; skill: string; look: Look }
const fighter = (name: string, element: rpg.Element, skill: string, look: Omit<Look, 'dress'>): Fighter =>
  ({ id: 'stand-in-' + name.toLowerCase(), name, element, skill, look: { ...look, dress: GLASS[element].hue } })
export const CAST: readonly Fighter[] = [
  fighter('Tansy', 'gale', 'Crosswind', { hair: '#3d7a5d', hairDark: '#275642', eyes: '#2f8f66', dressDark: '#5fae8a', trim: '#f6f3ec' }),
  fighter('Bryony', 'storm', 'Thunderhead', { hair: '#39478f', hairDark: '#262f66', eyes: '#4a63d8', dressDark: '#4d66bd', trim: '#ffe08a' }),
  fighter('Sorrel', 'flame', 'Hot step', { hair: '#8d3626', hairDark: '#5f2118', eyes: '#c2481f', dressDark: '#c94f2c', trim: '#ffe3ae' }),
  fighter('Linnet', 'radiance', 'Noon', { hair: '#a8752a', hairDark: '#76501a', eyes: '#b07a17', dressDark: '#d09a2c', trim: '#fff7dc' }),
  fighter('Marlow', 'frost', 'Cold snap', { hair: '#567f97', hairDark: '#385a6e', eyes: '#2f7fa8', dressDark: '#6faccc', trim: '#ffffff' }),
]
export const fighterOf = (id: string): Fighter => CAST.find(one => one.id === id) ?? CAST[0]!
export const heroSpec = (one: Fighter): rpg.HeroSpec => ({ id: one.id, element: one.element, ...rpg.NUMBERS.hero })
