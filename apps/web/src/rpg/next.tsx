import type { Extension } from './extension'

/** The Hollow, for the new game's shell to find. Nothing here loads until somebody goes there. */
export default {
  id: 'rpg',
  screens: [{ path: 'rpg', title: 'The Hollow', load: () => import('./Hollow') }],
  battle: { load: () => import('./StoryBattle') },
} satisfies Extension
