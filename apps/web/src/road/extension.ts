// How the shell finds the road (docs/night.md, "The road"): its slice of the save, and a trip's page. A trip's page loads when you
// take a train, so none of it is in the first load.
import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'road',
  module: () => import('@farm/rules/road').then((rules) => rules.road),
  screens: [{ path: 'road', title: 'The road', menu: false, load: () => import('./Road') }],
} satisfies Extension
