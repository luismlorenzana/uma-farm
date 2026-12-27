// How the shell finds the city. It draws in 3D, so it loads when somebody goes out.
import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'city',
  screens: [{ path: 'city', title: 'The city', menu: false, load: () => import('./City') }],
  menu: [{ at: 'map', title: 'The city', path: 'city' }],
} satisfies Extension
