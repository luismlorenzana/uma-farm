// The new edition's own words and parts. Everything else it does is `@luismlorenzana/uma-engine`, the same in all three games.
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

// The RPG's session registers its screens, rules and battles by adding `src/rpg/next.tsx`. Nothing here changes for it.
const found = import.meta.glob<{ default: Extension }>('../rpg/next.tsx', { eager: true })

/** Pictures and sounds made in code, for whatever isn't drawn or recorded yet. Loaded with the new edition, never before.
 * The sounds stay behind while uma-engine's sound switch is off. */
const standIns: Extension = {
  id: 'stand-ins',
  layers: async (about) => {
    const [{ createStandIns }, sounds] = await Promise.all([import('@luismlorenzana/uma-stand-in-art'), about.hasSound ? import('@luismlorenzana/uma-stand-in-art/sound') : undefined])
    const known = (id: string) => { const main = about.person(id)?.colour; return { ...(main && { theme: { main } }), friendsOnly: about.friendsOnly(id) } }
    return { art: [createStandIns({ game: GAME, known, backdrop: false })], ...(sounds && { sounds: [sounds.createStandInSounds(GAME)] }) }
  },
}

/** What each track adds, in order. `sketch` draws a place if the stand-ins can't be loaded. */
export const EXTENSIONS: readonly Extension[] = [lifeExtension, ...Object.values(found).map((file) => withHollow(file.default)), standIns, { id: 'sketch', art: [sketchLayer(GAME)] }]
