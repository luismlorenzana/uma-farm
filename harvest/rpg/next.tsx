import type { Extension } from '@luismlorenzana/uma-engine/react'

/** The Hollow's fights, for the game's shell to find. Nothing here loads until a scene opens one. */
export default {
  id: 'rpg',
  battle: { load: () => import('./StoryBattle') },
} satisfies Extension
