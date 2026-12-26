// The city's five quarters, as places you walk. Each has a way to its neighbours, a tram, its farm's cart, and two spots for every place
// Life sends people to there (`SPOTS`): hers, and `-2` for whoever's with her. Their ids say what they are; the pack says their names.
import type { PlaceDesign } from '@luismlorenzana/uma-stage/formats'
import { each, GROUND, lay, one, OUT, OVER, table, WIDE } from './plan'

const page = (id: string) => ({ place: id, door: 'page' })

/** Shops round a square, and your own front door. */
const market: PlaceDesign = {
  id: 'market', kit: 'market', around: 'path', ground: GROUND, light: OUT,
  cells: lay(42, 25, 'p', [['t', 12, 8, 18, 6], ['r', 0, 16, 42, 2], ['g', 0, 20, 17, 5], ['g', 24, 20, 18, 5], ['g', 0, 0, 2, 6]]),
  buildings: [
    { id: 'house', x: 2, z: 0, w: 10, d: 6, storeys: 2, door: 2, style: 'shop' },
    { id: 'hall', x: 15, z: -2, w: 10, d: 8, storeys: 2, style: 'hall' },
    { id: 'radio', x: 27, z: 0, w: 4, d: 6, storeys: 3, door: 0 },
    { id: 'bakery', x: 33, z: 0, w: 8, d: 6, storeys: 1, door: 1, style: 'shop' },
    { id: 'far-row', x: 0, z: -12, w: 14, d: 6, storeys: 3 }, { id: 'far-row-2', x: 26, z: -12, w: 16, d: 6, storeys: 4 },
    { id: 'left-row', x: -10, z: 4, w: 6, d: 10, storeys: 3 }, { id: 'right-row', x: 46, z: 3, w: 6, d: 10, storeys: 2 },
  ],
  props: [
    one('mast', 29, 3, { y: 9, solid: false }), one('clock', 21, 11, { solid: { w: 3, d: 3 } }),
    ...[14.5, 27.5].map((x) => one('stall', x, 9.5, { solid: { w: 3, d: 2 } })), one('stall', 27.5, 12.6, { solid: { w: 3, d: 2 } }), one('stall', 33.5, 11.6, { solid: { w: 3, d: 2 } }),
    one('cart', 37.5, 11.6, { solid: { w: 3, d: 2 } }), ...each('crate', [[31, 9], [31, 10], [39, 8]]), ...each('barrel', [[12, 12], [25, 8]]),
    one('shelter', 8, 14.2, { solid: { w: 4, d: 1 } }), one('tram', 4, 17, { solid: { w: 7, d: 2 } }),
    ...each('lamp', [[13, 7], [31, 7], [11, 15], [24, 15], [38, 15], [16, 19], [24, 19]]), ...each('planter', [[4, 7], [10, 7]], WIDE), one('board', 13.5, 14.3, WIDE), one('sign', 1.5, 7.5),
    ...each('tree', [[3, 21], [9, 22], [14, 20], [27, 21], [33, 22], [39, 20]]), ...each('bush', [[6, 20], [30, 20], [36, 21]]), ...each('flowers', [[11, 21], [5, 23], [31, 23], [25, 22]], OVER), ...each('bench', [[12, 19], [28, 19]], WIDE),
  ],
  doors: [
    { id: 'house', x: 6, z: 6, wide: 2, side: 'n', to: { place: 'cafe', door: 'street' } },
    { id: 'radio', x: 27, z: 6, wide: 2, side: 'n', to: page('radio') },
    { id: 'tram', x: 8, z: 15, wide: 2, side: 's', to: page('map') },
    { id: 'cart', x: 37, z: 13, side: 'n', to: page('farm') },
    { id: 'yard', x: 0, z: 9, side: 'w', to: { place: 'yard', door: 'gate' } },
    { id: 'to-hill', x: 0, z: 18, side: 'w', to: { place: 'hill', door: 'to-market' } },
    { id: 'to-works', x: 41, z: 16, wide: 2, side: 'e', to: { place: 'works', door: 'to-market' } },
    { id: 'to-river', x: 20, z: 24, wide: 2, side: 's', to: { place: 'river', door: 'to-market' } },
  ],
  spots: [
    { id: 'bakery', x: 34, z: 7, faces: 'front' }, { id: 'bakery-2', x: 39, z: 7, faces: 'left' },
    { id: 'tram-stop', x: 6, z: 13, faces: 'front' }, { id: 'tram-stop-2', x: 10, z: 13, faces: 'left' },
    { id: 'market-lane', x: 25, z: 11, faces: 'right' }, { id: 'market-lane-2', x: 17, z: 9, faces: 'left' },
    { id: 'about', x: 18, z: 14, faces: 'right' }, { id: 'about-2', x: 32, z: 18, faces: 'left' },
  ],
  start: { x: 8, z: 9, faces: 'front' },
}

/** Three terraces, one above the other. */
const hill: PlaceDesign = {
  id: 'hill', kit: 'hill', around: 'grass', ground: GROUND, light: OUT,
  cells: lay(38, 26, 'p', [
    ['t', 12, 6, 14, 2], ['g', 0, 6, 3, 4], ['g', 22, 10, 16, 8], ['p', 22, 13, 16, 2], ['f', 2, 14, 11, 3], ['g', 0, 18, 15, 2], ['g', 23, 18, 15, 2], ['r', 0, 21, 38, 2], ['g', 0, 24, 38, 2],
    ['N', 17, 8, 3, 2], ['N', 17, 16, 3, 2],
  ]),
  heights: lay(38, 26, '0', [['4', 0, 0, 38, 10], ['2', 0, 10, 38, 8], ['3', 17, 8, 3, 1], ['2', 17, 9, 3, 1], ['1', 17, 16, 3, 1], ['0', 17, 17, 3, 1]]),
  buildings: [
    { id: 'terraces', x: 0, z: 0, w: 10, d: 6, storeys: 2 }, { id: 'observatory', x: 13, z: 0, w: 10, d: 6, storeys: 1, door: 2, style: 'hall' }, { id: 'reading-room', x: 27, z: 0, w: 8, d: 6, storeys: 2, door: 1, style: 'hall' },
    { id: 'tea', x: 2, z: 10, w: 6, d: 4, storeys: 1, door: 1, style: 'shop' },
    { id: 'far-hill', x: 2, z: -12, w: 12, d: 6, storeys: 4 }, { id: 'far-hill-2', x: 20, z: -11, w: 14, d: 6, storeys: 3 },
  ],
  props: [
    one('dome', 18, 3, { y: 3.4, solid: false }), one('telescope', 25, 7.6),
    ...table(4.5, 15.5), ...table(9, 15.5), one('cart', 34.5, 19.6, { solid: { w: 3, d: 2 } }),
    ...[1, 3, 5, 7, 9, 11, 13, 15].map((x) => one('rail', x + 0.5, 9.9, { solid: { w: 2, d: 1 } })), ...[22, 24, 26, 28, 30, 32, 34, 36].map((x) => one('rail', x, 9.9, { solid: { w: 2, d: 1 } })),
    ...[1, 14.5, 22, 24, 26, 28, 30, 32, 34, 36].map((x) => one('rail', x, 17.9, { solid: { w: 2, d: 1 } })),
    ...each('lamp', [[11, 7], [25, 8], [15, 12], [21, 15], [15, 20], [22, 20], [4, 20]]),
    ...each('tree', [[24, 11], [35, 11], [30, 16], [2, 19], [9, 18], [27, 18]]), ...each('pine', [[1, 7], [37, 6], [36, 16], [12, 24], [30, 24]]), ...each('bush', [[27, 11], [32, 12], [25, 16], [6, 19], [18, 24]]),
    ...each('flowers', [[28, 15], [33, 15], [23, 12], [12, 19], [24, 18]], OVER), one('bench', 28, 12.5, WIDE), one('shelter', 11, 20.4, { solid: { w: 4, d: 1 } }), one('tram', 30, 22, { solid: { w: 7, d: 2 } }), one('sign', 21.5, 19.5),
  ],
  doors: [
    { id: 'tram', x: 13, z: 21, wide: 2, side: 's', to: page('map') }, { id: 'cart', x: 32, z: 20, side: 'e', to: page('farm') },
    { id: 'to-market', x: 37, z: 23, side: 'e', to: { place: 'market', door: 'to-hill' } },
  ],
  spots: [
    { id: 'observatory', x: 15, z: 6, faces: 'front' }, { id: 'observatory-2', x: 23, z: 7, faces: 'right' },
    { id: 'steps', x: 16, z: 11, faces: 'right' }, { id: 'steps-2', x: 21, z: 12, faces: 'left' },
    { id: 'reading-room', x: 28, z: 7, faces: 'front' }, { id: 'reading-room-2', x: 32, z: 7, faces: 'left' },
    { id: 'tea', x: 6, z: 16, faces: 'front' }, { id: 'tea-2', x: 11, z: 14, faces: 'left' },
    { id: 'about', x: 30, z: 13, faces: 'front' }, { id: 'about-2', x: 20, z: 19, faces: 'left' },
  ],
  start: { x: 18, z: 20, faces: 'back' },
}

/** The station, and the water. */
const river: PlaceDesign = {
  id: 'river', kit: 'river', around: 'water', ground: GROUND, light: OUT,
  cells: lay(46, 25, 'p', [['t', 5, 6, 16, 3], ['r', 0, 10, 46, 2], ['u', 0, 16, 46, 9], ['f', 28, 16, 3, 6], ['f', 31, 19, 4, 3], ['g', 12, 13, 5, 2], ['g', 36, 13, 6, 2]]),
  buildings: [
    { id: 'station', x: 4, z: -2, w: 18, d: 8, storeys: 2, door: 4, style: 'hall' }, { id: 'noodles', x: 27, z: 0, w: 6, d: 6, storeys: 1, door: 1, style: 'shop' }, { id: 'river-row', x: 35, z: 0, w: 10, d: 6, storeys: 3, style: 'hall' },
    { id: 'far-bank', x: -6, z: -12, w: 14, d: 6, storeys: 3 }, { id: 'far-bank-2', x: 26, z: -11, w: 16, d: 6, storeys: 4 }, { id: 'left-row', x: -9, z: 1, w: 6, d: 6, storeys: 2 },
  ],
  props: [
    one('clock', 9, 8, { scale: 0.7, solid: { w: 2, d: 2 } }), one('shelter', 21, 9.2, { solid: { w: 4, d: 1 } }), one('tram', 38, 11, { solid: { w: 7, d: 2 } }), one('cart', 4.5, 13.6, { solid: { w: 3, d: 2 } }),
    ...Array.from({ length: 13 }, (_, i) => 1 + i * 2).filter((x) => x !== 27).map((x) => one('rail', x, 15.8, { solid: { w: 2, d: 1 } })), ...Array.from({ length: 7 }, (_, i) => 33 + i * 2).map((x) => one('rail', x, 15.8, { solid: { w: 2, d: 1 } })),
    one('boat', 24.6, 18.6, { turn: 82, solid: false }), one('boat', 36.8, 19.8, { turn: 96, solid: false }), one('boat', 11, 20.5, { turn: 8, scale: 1.25, solid: false }), ...each('barrel', [[34, 19]]), ...each('crate', [[31, 21]]),
    ...table(31.5, 7.5), one('bench', 15, 14.4, WIDE), one('bench', 39, 14.4, WIDE), ...each('lamp', [[3, 7], [23, 7], [34, 8], [8, 14], [22, 14], [34, 14], [43, 14]]),
    ...each('tree', [[12, 13], [16, 13], [36, 13], [41, 13], [44, 8]]), ...each('flowers', [[13, 14], [40, 13], [37, 14]], OVER), ...each('planter', [[7, 7], [18, 7]], WIDE), one('sign', 20.5, 7.5),
  ],
  doors: [
    { id: 'station', x: 12, z: 6, wide: 2, side: 'n', to: { place: 'station', door: 'street' } },
    { id: 'tram', x: 20, z: 10, wide: 2, side: 's', to: page('map') }, { id: 'cart', x: 6, z: 13, side: 'w', to: page('farm') },
    { id: 'to-market', x: 24, z: 0, wide: 2, side: 'n', to: { place: 'market', door: 'to-river' } },
    { id: 'to-shore', x: 45, z: 12, side: 'e', to: { place: 'shore', door: 'to-river' } },
  ],
  spots: [
    { id: 'boats', x: 29, z: 17, faces: 'front' }, { id: 'boats-2', x: 32, z: 20, faces: 'right' },
    { id: 'noodles', x: 29, z: 7, faces: 'front' }, { id: 'noodles-2', x: 32, z: 8, faces: 'left' },
    { id: 'walk', x: 19, z: 14, faces: 'front' }, { id: 'walk-2', x: 10, z: 14, faces: 'right' },
    { id: 'about', x: 41, z: 8, faces: 'left' }, { id: 'about-2', x: 6, z: 8, faces: 'right' },
  ],
  start: { x: 24, z: 8, faces: 'front' },
}

/** Furnaces along one side, and a green in the middle. */
const works: PlaceDesign = {
  id: 'works', kit: 'works', around: 'path', ground: GROUND, light: OUT,
  cells: lay(42, 25, 'p', [['r', 0, 10, 42, 2], ['g', 8, 14, 26, 9], ['t', 17, 15, 8, 5], ['f', 18, 20, 6, 2]]),
  buildings: [
    { id: 'forge', x: 1, z: 0, w: 12, d: 6, storeys: 1, door: 1, style: 'hall' }, { id: 'paint', x: 16, z: 0, w: 8, d: 6, storeys: 2, door: 1, style: 'shop' }, { id: 'canteen', x: 28, z: 0, w: 10, d: 6, storeys: 1, door: 2, style: 'shop' },
    { id: 'far-works', x: -2, z: -12, w: 16, d: 6, storeys: 2 }, { id: 'far-works-2', x: 22, z: -12, w: 16, d: 6, storeys: 3 }, { id: 'right-row', x: 46, z: 8, w: 6, d: 10, storeys: 2 }, { id: 'left-row', x: -9, z: 14, w: 6, d: 8, storeys: 2 },
  ],
  props: [
    ...[3, 7, 11].map((x) => one('chimney', x, 2.5, { y: 3, solid: false })), one('furnace', 6.5, 7.2, { solid: { w: 3, d: 2 } }), one('furnace', 11.5, 7.2, { solid: { w: 3, d: 2 } }),
    ...each('crate', [[14, 6], [14, 7], [25, 7], [26, 6], [3, 13], [4, 13]]), ...each('barrel', [[1, 8], [26, 7], [2, 14]]), ...each('pots', [[17, 7], [22, 7]], OVER), ...table(31, 8), ...table(36, 8),
    one('shelter', 29, 13.2, { solid: { w: 4, d: 1 } }), one('tram', 13, 11, { solid: { w: 7, d: 2 } }), one('cart', 38.5, 13.6, { solid: { w: 3, d: 2 } }),
    one('arch', 21, 14.4, { solid: false }), ...each('banner', [[16, 14], [25, 14], [16, 20], [25, 20]]), one('stall', 11.5, 17, { solid: { w: 3, d: 2 } }), one('stall', 30.5, 17, { solid: { w: 3, d: 2 } }),
    ...each('bench', [[19, 18], [22, 18]], WIDE), ...each('lamp', [[15, 9], [27, 9], [7, 13], [35, 13], [18, 23], [24, 23]]), ...each('tree', [[9, 21], [13, 22], [32, 21], [28, 22]]), ...each('bush', [[8, 18], [33, 19]]), ...each('flowers', [[14, 20], [28, 19], [10, 15], [32, 15]], OVER), one('sign', 6.5, 13.5),
  ],
  doors: [
    { id: 'tram', x: 28, z: 12, wide: 2, side: 'n', to: page('map') }, { id: 'cart', x: 36, z: 14, side: 'e', to: page('farm') },
    { id: 'to-market', x: 0, z: 10, wide: 2, side: 'w', to: { place: 'market', door: 'to-works' } },
  ],
  spots: [
    { id: 'forge', x: 9, z: 7, faces: 'left' }, { id: 'forge-2', x: 3, z: 8, faces: 'right' },
    { id: 'paint', x: 20, z: 6, faces: 'front' }, { id: 'paint-2', x: 23, z: 8, faces: 'left' },
    { id: 'green', x: 20, z: 16, faces: 'front' }, { id: 'green-2', x: 27, z: 16, faces: 'left' },
    { id: 'canteen', x: 33, z: 7, faces: 'front' }, { id: 'canteen-2', x: 33, z: 9, faces: 'left' },
    { id: 'about', x: 13, z: 13, faces: 'right' }, { id: 'about-2', x: 38, z: 9, faces: 'left' },
  ],
  start: { x: 21, z: 13, faces: 'back' },
}

/** A road, some sand, and a pier. */
const shore: PlaceDesign = {
  id: 'shore', kit: 'shore', around: 'water', ground: GROUND, light: OUT,
  cells: lay(46, 27, 'p', [['u', 0, 19, 46, 8], ['s', 0, 11, 46, 8], ['r', 0, 8, 46, 2], ['f', 20, 10, 6, 17], ['g', 38, 6, 8, 2]]),
  buildings: [
    { id: 'supper', x: 4, z: 0, w: 8, d: 6, storeys: 1, door: 1, style: 'shop' }, { id: 'arcade', x: 17, z: 0, w: 12, d: 6, storeys: 1, door: 3, style: 'shop' }, { id: 'boathouse', x: 34, z: 0, w: 8, d: 6, storeys: 2, door: 1, style: 'hall' },
    { id: 'far-front', x: 0, z: -11, w: 14, d: 6, storeys: 3 }, { id: 'far-front-2', x: 28, z: -11, w: 14, d: 6, storeys: 3 }, { id: 'left-row', x: -9, z: 0, w: 6, d: 6, storeys: 2 },
  ],
  props: [
    one('lighthouse', 50, 9, { solid: false }), one('arch', 23, 10.6, { solid: false }), ...[12, 14, 16, 18, 20, 22, 24].flatMap((z) => [one('rail', 20.1, z, { turn: 90, solid: false }), one('rail', 25.9, z, { turn: 90, solid: false })]), one('rail', 23, 26.8, { solid: false }),
    ...each('banner', [[16, 6], [29, 6]]), one('stall', 24.5, 20, { solid: { w: 2, d: 2 }, turn: -90 }), ...each('parasol', [[5, 13], [11, 14], [31, 13], [37, 14]]), ...each('towel', [[6, 14], [12, 15], [32, 14], [38, 15]], OVER),
    one('boat', 42.5, 15.2, { turn: 66, solid: { w: 3, d: 3 } }), one('boat', 9, 22.5, { turn: 12, solid: false }), one('boat', 35, 23, { turn: 170, solid: false }), one('shelter', 14, 7.4, { solid: { w: 4, d: 1 } }), one('tram', 33.5, 9, { solid: { w: 7, d: 2 } }), one('cart', 41.5, 11.6, { solid: { w: 3, d: 2 } }),
    ...table(6.5, 7), ...each('lamp', [[2, 10], [15, 10], [30, 10], [44, 10], [21, 18], [24, 25]]), ...each('bench', [[4, 10], [32, 10]], WIDE), ...each('barrel', [[33, 6], [27, 7]]), ...each('crate', [[43, 6], [26, 23]]), one('sign', 11.5, 10.5), ...each('flowers', [[39, 7], [45, 7]], OVER),
  ],
  doors: [
    { id: 'tram', x: 13, z: 8, wide: 2, side: 'n', to: page('map') }, { id: 'cart', x: 39, z: 11, side: 'e', to: page('farm') },
    { id: 'to-river', x: 0, z: 8, wide: 2, side: 'w', to: { place: 'river', door: 'to-shore' } },
  ],
  spots: [
    { id: 'arcade', x: 20, z: 7, faces: 'front' }, { id: 'arcade-2', x: 23, z: 17, faces: 'front' },
    { id: 'beach', x: 8, z: 14, faces: 'front' }, { id: 'beach-2', x: 34, z: 15, faces: 'left' },
    { id: 'supper', x: 9, z: 7, faces: 'left' }, { id: 'supper-2', x: 4, z: 6, faces: 'right' },
    { id: 'boathouse', x: 36, z: 6, faces: 'front' }, { id: 'boathouse-2', x: 40, z: 13, faces: 'right' },
    { id: 'about', x: 14, z: 13, faces: 'right' }, { id: 'about-2', x: 28, z: 10, faces: 'right' },
  ],
  start: { x: 18, z: 9, faces: 'back' },
}

export const QUARTER_PLACES = { market, hill, river, works, shore } as const
