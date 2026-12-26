// Five invented Heroines, so the slice has somebody to play. Real ones come from the game's own content by id.
import * as rpg from '@farm/rules/battle'
import type { Look } from './art/paper'
import { GLASS } from './theme'

export interface Fighter {
  id: string; name: string; element: rpg.Element; style: rpg.Style; part: rpg.Part; look: Look
  habit: rpg.Habit
  /** The one rule that's hers. */
  flourish: rpg.Flourish
  /** Her colour's skill, and her part's. */
  skill: string; gift: string
}
const FLOURISHES = { star: 'finisher', trickster: 'jumps', muse: 'lends', shield: 'feeds', healer: 'lowlight' } as const
const HABITS = { star: 'held', trickster: 'weak', muse: 'lift', shield: 'cover', healer: 'heal' } as const
const HOLDS = { blade: 'sword', shot: 'bow', spell: 'staff' } as const
const fighter = (name: string, element: rpg.Element, style: rpg.Style, part: rpg.Part, skill: string, gift: string, look: Omit<Look, 'dress' | 'holds'>): Fighter =>
  ({ id: 'stand-in-' + name.toLowerCase(), name, element, style, part, habit: HABITS[part], flourish: FLOURISHES[part], skill, gift, look: { ...look, dress: GLASS[element].hue, holds: HOLDS[style] } })
export const CAST: readonly Fighter[] = [
  fighter('Tansy', 'gale', 'blade', 'star', 'Crosswind', 'Long stride', { hair: '#3d7a5d', hairDark: '#275642', eyes: '#2f8f66', dressDark: '#5fae8a', trim: '#f6f3ec', cut: 'long' }),
  fighter('Bryony', 'storm', 'shot', 'trickster', 'Thunderhead', 'Sour note', { hair: '#39478f', hairDark: '#262f66', eyes: '#4a63d8', dressDark: '#4d66bd', trim: '#ffe08a', cut: 'short' }),
  fighter('Sorrel', 'flame', 'spell', 'muse', 'Hot step', 'Encore', { hair: '#8d3626', hairDark: '#5f2118', eyes: '#c2481f', dressDark: '#c94f2c', trim: '#ffe3ae', cut: 'high' }),
  fighter('Linnet', 'radiance', 'blade', 'shield', 'Noon', 'Behind me', { hair: '#a8752a', hairDark: '#76501a', eyes: '#b07a17', dressDark: '#d09a2c', trim: '#fff7dc', cut: 'high' }),
  fighter('Marlow', 'frost', 'spell', 'healer', 'Cold snap', 'Warm hands', { hair: '#567f97', hairDark: '#385a6e', eyes: '#2f7fa8', dressDark: '#6faccc', trim: '#ffffff', cut: 'wave' }),
]
const strangers = new Map<string, Fighter>()
/** Who an id is. The game's own Heroines aren't drawn yet, so one of them borrows a stand-in's look and colour, and keeps her
 * own id and the name the game gives her. In a component, use `useFighter`, which asks the game. */
export function fighterOf(id: string, name?: string): Fighter {
  const known = CAST.find(one => one.id === id)
  if (known && !name) return known
  const key = id + '|' + (name ?? ''), had = strangers.get(key), made = had ?? { ...(known ?? CAST[0]!), id, name: name ?? 'Somebody' }
  if (!had) strangers.set(key, made)
  return made
}
/** One Heroine for a fight, with her petals the way you've turned them. Alone, in her opening, everyone starts the same. */
export const heroSpec = (one: Fighter, alone = false, petals?: rpg.Petals): rpg.HeroSpec =>
  ({ id: one.id, element: one.element, style: one.style, part: one.part, habit: one.habit, breath: rpg.NUMBERS.hero.breath, ...(alone ? rpg.NUMBERS.hero : { ...rpg.NUMBERS.parts[one.part], flourish: one.flourish, petals: rpg.petalsOf(one.style, one.part, petals) }) })
/** The Herald, by the mask she's wearing. Her gown is the Hollow's; the mask is her coven's colour. */
export const herald = (element: rpg.Element, mask: number): Look =>
  ({ hair: mask === 2 ? '#6b4a3a' : '#2f2b3a', hairDark: mask === 2 ? '#4a3126' : '#1d1a26', eyes: '#6b4a3a', dress: '#4b4658', dressDark: '#332f3f', trim: GLASS[element].hue, cut: 'wave', holds: 'staff', masked: { mask, hue: GLASS[element].hue } })
