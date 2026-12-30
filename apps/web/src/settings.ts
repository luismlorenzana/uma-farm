// This game's own words, and the parts it's made of.
import type { Extension, GameWords } from '@luismlorenzana/uma-engine/react'
import { lifeWith } from '@luismlorenzana/uma-life/react'
import city from './city/extension'
import night from './night/extension'
import road from './road/extension'
import { createElement } from 'react'

export const GAME = 'farm'

/** What the Farm calls things (docs/look.md). Life has the rest of its words, the romance bar's name among them. */
export const WORDS: GameWords = {
  title: 'Uma Farm',
  tagline: 'A lamplit city that knows everybody',
  office: 'Mayor',
  begin: 'New game',
  tiers: { met: 'You two have met', friend: 'Friends', trusted: 'She trusts you', dating: 'You’re together', 'true-love': 'Married' },
}

/** The city by morning, behind the title. */
const look: Extension = { id: 'look', layers: async () => ({ art: [(await import('./look/title')).titleLayer] }) }

// The battle adds itself with `battle/extension.tsx`. Nothing here changes for it.
const battle = import.meta.glob<{ default: Extension }>('./battle/extension.tsx', { eager: true })

/** Pictures drawn by code for whatever has no approved art yet, loaded once the game is open. */
const standIns: Extension = {
  id: 'stand-ins',
  layers: async (about) => {
    const [{ createStandIns }, { sketchLayer }] = await Promise.all([import('@luismlorenzana/uma-stand-in-art'), import('@luismlorenzana/uma-engine/sample')])
    const known = (id: string) => { const main = about.person(id)?.colour; return main ? { theme: { main } } : {} }
    return { art: [createStandIns({ game: GAME, known, backdrop: false }), sketchLayer(GAME)] }
  },
}

/** Add the opening to Life's day and pages without replacing its visits or calendar. */
const lifeExtension = lifeWith({ place: () => import('./city/CityDay') })
const days: Extension = {
  ...lifeExtension,
  module: () => import('./days/projects').then((m) => m.farmLife),
  screens: (lifeExtension.screens ?? []).map((screen) => screen.home ? {
    ...screen, load: async () => {
      const [{ default: Home }, { Day }] = await Promise.all([screen.load(), import('./ChapterPages')])
      return { default: () => createElement(Day, { Home }) }
    },
  } : screen),
}
const chapters: Extension = {
  id: 'chapters',
  menu: [{ at: 'record', title: 'Chapters', path: 'chapters' }, { at: 'more', title: 'Home together', path: 'house' }],
  screens: [{ path: 'house', title: 'Home together', menu: false, load: () => import('./days/House') },
    { path: 'chapters', title: 'Chapters', menu: false, load: () => import('./ChapterPages') }],
}
/** The city's upkeep: power, lamp fuel and the budget, settled each day on the dial you set (docs/city.md). */
const upkeep: Extension = { id: 'upkeep', module: () => import('./days/upkeep').then((m) => m.upkeep) }
export const EXTENSIONS: readonly Extension[] = [days, upkeep, chapters, city, night, road,...Object.values(battle).map((file) => file.default), look, standIns]
