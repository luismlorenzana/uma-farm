// How the shell finds the night (docs/night.md): the well's page, a night out and the next day's giving back. It loads when you
// open the well, so none of it is in the first load.
import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'night',
  screens: [{ path: 'night', title: 'The well', menu: false, load: () => import('./Night') }],
} satisfies Extension
