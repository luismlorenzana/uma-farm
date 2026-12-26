// How the shell finds the Hollow. Its rules load as the game opens, and its screens when a scene opens a fight or somebody turns to
// her Battle tab, so none of it is in the first load.
import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'rpg',
  module: () => import('@farm/rules/battle').then((rules) => rules.rpg),
  battle: { load: () => import('./StoryBattle') },
  heroineTabs: [{ id: 'battle', title: 'Battle', load: () => import('./HerBattle') }],
} satisfies Extension
