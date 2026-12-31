// How the shell finds the city. It draws in 3D, so it loads when somebody goes out. Her page's City tab loads when it's turned to.
import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'city',
  screens: [{ path: 'city', title: 'The city', menu: false, load: () => import('./City') }],
  menu: [{ at: 'map', title: 'The city', path: 'city' }],
  heroineTabs: [{ id: 'city', title: 'City', load: () => import('./HerCity') }],
} satisfies Extension
