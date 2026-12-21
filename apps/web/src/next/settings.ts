// The new edition's own words and parts. Everything else it does is `@luismlorenzana/uma-engine`, the same in all three games.
import type { Extension, GameWords } from '@luismlorenzana/uma-engine/react'
import { sketchLayer } from '@luismlorenzana/uma-engine/sample'

export const GAME = 'farm'

export const WORDS: GameWords = {
  title: 'Uma Farm',
  tagline: 'A lamplit city that knows everybody',
  office: 'the mayor',
  askName: 'What does the city call you?',
  askHeroine: 'Who do you meet first?',
  begin: 'New game',
  tiers: { met: 'You two have met', friend: 'Friends', trusted: 'She trusts you', dating: 'You’re together', 'true-love': 'You promised' },
}

// The RPG's session registers its screens, rules and battles by adding `src/rpg/next.tsx`. Nothing here changes for it.
const found = import.meta.glob<{ default: Extension }>('../rpg/next.tsx', { eager: true })

/** What each track adds, in order. `sketch` draws places until published pictures have them. */
export const EXTENSIONS: readonly Extension[] = [...Object.values(found).map((file) => file.default), { id: 'sketch', art: [sketchLayer(GAME)] }]
