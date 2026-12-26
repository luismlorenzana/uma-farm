// This game's own words and parts for the shared shell. Everything else it does is `@luismlorenzana/uma-engine`, the same in all
// three games.
import type { Extension, GameWords } from '@luismlorenzana/uma-engine/react'
import { sketchLayer } from '@luismlorenzana/uma-engine/sample'
import { lifeExtension } from '@luismlorenzana/uma-life/react'
import { withHollow } from './hollow'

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

// The battle registers its fights by adding `rpg/next.tsx`. Nothing here changes for it.
const found = import.meta.glob<{ default: Extension }>('../rpg/next.tsx', { eager: true })

/** Pictures and sounds made in code, for whatever isn't drawn or recorded yet. Loaded when the game opens, never in its first
 * load. The sounds stay behind while uma-engine's sound switch is off. */
const standIns: Extension = {
  id: 'stand-ins',
  layers: async (about) => {
    const [{ createStandIns }, sounds] = await Promise.all([import('@luismlorenzana/uma-stand-in-art'), about.hasSound ? import('@luismlorenzana/uma-stand-in-art/sound') : undefined])
    // Whoever the library restricts is drawn as a friend and never more. `courtship.test.ts` holds this to it.
    const known = (id: string) => { const main = about.person(id)?.colour; return { ...(main && { theme: { main } }), courtshipRestricted: about.restrictsCourtship(id) } }
    return { art: [createStandIns({ game: GAME, known, backdrop: false })], ...(sounds && { sounds: [sounds.createStandInSounds(GAME)] }) }
  },
}

/** What each track adds, in order. `sketch` draws a place if the stand-ins can't be loaded. */
export const EXTENSIONS: readonly Extension[] = [lifeExtension, ...Object.values(found).map((file) => withHollow(file.default)), standIns, { id: 'sketch', art: [sketchLayer(GAME)] }]
