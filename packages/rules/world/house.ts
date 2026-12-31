// Your own house, room by room, and the station.
import type { PlaceDesign } from '@luismlorenzana/uma-stage/formats'
import { each, GROUND, IN, lay, one, OUT, OVER, table, WIDE, type Patch } from './plan'

const page = (id: string, door = 'page') => ({ place: id, door })
const room = (w: number, d: number): Patch[] => [['#', 0, 0, w, 1], ['#', 0, d - 1, w, 1], ['#', 0, 0, 1, d], ['#', w - 1, 0, 1, d]]

const cafe: PlaceDesign = {
  id: 'cafe', kit: 'market', ground: GROUND, light: IN,
  cells: lay(20, 12, 'f', [...room(20, 12), ['c', 8, 5, 4, 3], ['f', 9, 11, 2, 1], ['f', 19, 4, 1, 2]]), buildings: [],
  props: [
    ...[3, 5, 7].map((x) => one('shelf', x, 1.4, WIDE)), ...[3, 5, 7].map((x) => one('counter', x, 3.5, WIDE)), one('lantern', 4.2, 3.5, { y: 1.03, solid: false }), one('lantern', 7.4, 3.5, { y: 1.03, solid: false }), ...each('stool', [[2, 4], [4, 4], [6, 4]], OVER),
    ...table(4, 8.5), ...table(15, 3), ...table(15, 8.5), one('board', 10.5, 1.4, WIDE), ...each('plant', [[1, 9], [18, 1], [18, 9], [12, 1]]),
  ],
  doors: [
    { id: 'street', x: 9, z: 11, wide: 2, side: 's', to: { place: 'market', door: 'house' } },
    { id: 'house', x: 19, z: 4, wide: 2, side: 'e', to: { place: 'house', door: 'cafe' } },
  ],
  spots: [{ id: 'cafe', x: 4, z: 2, faces: 'front' }, { id: 'cafe-2', x: 13, z: 5, faces: 'right' }, { id: 'about', x: 6, z: 9, faces: 'left' }, { id: 'about-2', x: 17, z: 9, faces: 'left' }],
  start: { x: 10, z: 9, faces: 'back' },
}

/** Behind the café: a long table, your desk, a workbench and a pantry. */
const house: PlaceDesign = {
  id: 'house', kit: 'market', ground: GROUND, light: IN,
  cells: lay(26, 14, 'f', [...room(26, 14), ['t', 1, 1, 12, 5], ['#', 13, 1, 1, 5], ['#', 19, 1, 1, 5], ['#', 14, 5, 2, 1], ['#', 18, 5, 1, 1], ['#', 20, 5, 2, 1], ['#', 24, 5, 1, 1], ['t', 20, 1, 5, 4], ['c', 5, 8, 8, 3], ['f', 0, 8, 1, 2], ['f', 11, 13, 2, 1], ['f', 24, 8, 2, 2]]), buildings: [],
  props: [
    ...[3, 5].map((x) => one('counter', x, 1.6, WIDE)), one('furnace', 7.6, 1.6, { scale: 0.6, solid: { w: 2, d: 1 } }), one('shelf', 10, 1.4, WIDE), one('radioset', 10, 1.5, { y: 2.02, solid: false }),
    // Room for five and you.
    one('table', 7.7, 9.5, WIDE), one('table', 9, 9.5, WIDE), one('table', 10.3, 9.5, WIDE), one('lantern', 9, 9.5, { y: 0.8, solid: false }), ...[7, 9, 11].flatMap((x) => [one('chair', x, 8.4, OVER), one('chair', x, 10.7, { turn: 180, solid: false })]), one('desk', 3, 8.4, WIDE), one('board', 3, 12.4, WIDE),
    one('desk', 15.5, 1.7, WIDE), one('shelf', 17.6, 1.4, { solid: { w: 2, d: 1 } }), one('lantern', 15.8, 1.7, { y: 0.84, solid: false }), one('lantern', 17.5, 3.5),
    one('shelf', 21.5, 1.4, WIDE), one('shelf', 23.6, 1.4, { solid: { w: 2, d: 1 } }), ...each('barrel', [[20, 3], [20, 4]]), ...each('crate', [[24, 3]]),
    ...each('plant', [[1, 12], [23, 12], [18, 6]]), one('shelf', 17, 12.6, { turn: 180, solid: { w: 2, d: 1 } }), one('bench', 21, 7, WIDE),
  ],
  doors: [
    { id: 'cafe', x: 0, z: 8, wide: 2, side: 'w', to: { place: 'cafe', door: 'house' } },
    { id: 'yard', x: 11, z: 13, wide: 2, side: 's', to: { place: 'yard', door: 'house' } },
    { id: 'stairs', x: 25, z: 8, wide: 2, side: 'e', to: { place: 'upstairs', door: 'stairs' } },
    { id: 'desk', x: 3, z: 9, side: 'n', to: page('desk') }, { id: 'radio', x: 10, z: 2, side: 'n', to: page('radio') }, { id: 'pantry', x: 22, z: 2, side: 'n', to: page('pantry') },
    // The workbench, where a keepsake is made (docs/night.md, "The night's extras").
    { id: 'bench', x: 15, z: 2, side: 'n', to: page('bench') },
    // Beside it, your lantern's glass: what you'll carry, and two melted into a third (docs/rpg/definition.md, HR18).
    { id: 'glass', x: 17, z: 2, side: 'n', to: page('glass') },
  ],
  // Your own rooms: whoever's here was asked in.
  spots: [{ id: 'table', x: 13, z: 8, faces: 'left' }, { id: 'table-2', x: 6, z: 7, faces: 'front' }, { id: 'workshop', x: 17, z: 4, faces: 'left' }],
  start: { x: 4, z: 11, faces: 'back' },
}

/** Your room, and one for whoever stays. */
const upstairs: PlaceDesign = {
  id: 'upstairs', kit: 'market', ground: GROUND, light: IN,
  cells: lay(22, 11, 'f', [...room(22, 11), ['#', 7, 1, 1, 4], ['#', 7, 5, 2, 1], ['#', 14, 1, 1, 4], ['#', 13, 5, 2, 1], ['#', 1, 5, 3, 1], ['#', 18, 5, 3, 1], ['c', 9, 6, 4, 3], ['c', 3, 2, 3, 2], ['c', 16, 2, 3, 2], ['f', 0, 7, 1, 2]]), buildings: [],
  props: [
    one('bed', 2, 2.2, { solid: { w: 2, d: 2 } }), one('shelf', 5.4, 1.4, WIDE), one('lantern', 3.5, 1.5), one('bed', 20, 2.2, { solid: { w: 2, d: 2 } }), one('shelf', 16.6, 1.4, WIDE), one('lantern', 18.5, 1.5), one('desk', 11, 1.7, WIDE), one('lantern', 11.3, 1.7, { y: 0.84, solid: false }),
    one('bench', 11, 9.4, WIDE), ...each('plant', [[8, 1], [13, 1], [20, 9], [1, 9]]), one('table', 17, 8, WIDE), one('chair', 15.9, 8, { turn: 90, solid: false }),
  ],
  // The rooms off the landing: one for each woman who moves in (docs/city.md, "Your house").
  doors: [{ id: 'stairs', x: 0, z: 7, wide: 2, side: 'w', to: { place: 'house', door: 'stairs' } }, { id: 'rooms', x: 11, z: 5, side: 'n', to: page('rooms') }],
  spots: [{ id: 'landing', x: 13, z: 7, faces: 'left' }],
  start: { x: 5, z: 7, faces: 'right' },
}

/** Out at the back. */
const yard: PlaceDesign = {
  id: 'yard', kit: 'market', around: 'path', ground: GROUND, light: OUT,
  cells: lay(24, 18, 'p', [['g', 0, 6, 3, 12], ['g', 21, 6, 3, 12], ['g', 0, 15, 24, 3], ['t', 8, 7, 8, 7], ['p', 11, 14, 2, 4]]),
  buildings: [{ id: 'house-back', x: 5, z: 0, w: 14, d: 6, storeys: 2, door: 3 }, { id: 'left-row', x: -8, z: 0, w: 8, d: 6, storeys: 2 }, { id: 'right-row', x: 24, z: 0, w: 8, d: 6, storeys: 3 }, { id: 'far-row', x: 3, z: -11, w: 18, d: 6, storeys: 3 }],
  props: [
    one('well', 12, 10.5, { solid: { w: 3, d: 3 } }), ...each('lamp', [[7, 7], [16, 7], [7, 14], [16, 14]]), one('bench', 5, 10.4, { turn: 90, solid: { w: 1, d: 2 } }), one('bench', 19, 10.4, { turn: -90, solid: { w: 1, d: 2 } }),
    ...each('tree', [[1, 8], [22, 9], [2, 15], [20, 16]]), ...each('bush', [[1, 12], [22, 13], [7, 16]]), ...each('planter', [[8, 6], [15, 6]], WIDE), ...each('flowers', [[2, 10], [21, 11], [16, 16], [5, 16]], OVER), ...each('barrel', [[4, 6]]), ...each('crate', [[19, 6]]),
  ],
  doors: [
    { id: 'house', x: 11, z: 6, wide: 2, side: 'n', to: { place: 'house', door: 'yard' } },
    { id: 'gate', x: 11, z: 17, wide: 2, side: 's', to: { place: 'market', door: 'yard' } },
    // The crossing: by night, the way down (docs/night.md).
    { id: 'well', x: 12, z: 12, side: 'n', to: page('well') },
  ],
  spots: [{ id: 'about', x: 9, z: 13, faces: 'right' }, { id: 'about-2', x: 17, z: 11, faces: 'left' }],
  start: { x: 12, z: 14, faces: 'back' },
}

/** The trains, one to each of the cities the story goes to. */
export const LINES = ['line-1', 'line-2', 'line-3', 'line-4', 'line-5'] as const
const station: PlaceDesign = {
  id: 'station', kit: 'river', ground: GROUND, light: IN,
  cells: lay(34, 17, 't', [...room(34, 17), ['_', 1, 0, 32, 1], ['u', 1, 1, 32, 3], ['p', 1, 4, 32, 2], ['c', 14, 10, 6, 6], ['t', 16, 16, 2, 1]]).map((row) => row.replaceAll('u', '_')), buildings: [],
  props: [
    ...LINES.map((_, i) => one('train', 4.5 + i * 6.25, 2.4, { solid: false })), ...LINES.map((_, i) => one('arch', 4.5 + i * 6.25, 6.4, { scale: 0.8, solid: false })), one('clock', 17, 8.5, { scale: 0.7, solid: { w: 2, d: 2 } }),
    ...[3, 5].map((x) => one('counter', x, 12.5, WIDE)), one('screen', 3.4, 14.6), one('board', 29, 14.4, WIDE), ...each('bench', [[9, 11], [12, 11], [21, 11], [24, 11]], WIDE), ...each('plant', [[1, 9], [32, 9], [13, 15], [20, 15]]), ...each('lamp', [[7, 8], [26, 8]]), ...each('crate', [[31, 11], [31, 12], [30, 11]]),
  ],
  doors: [
    { id: 'street', x: 16, z: 16, wide: 2, side: 's', to: { place: 'river', door: 'station' } },
    ...LINES.map((line, i) => ({ id: line, x: 4 + Math.round(i * 6.25), z: 5, side: 'n' as const, to: page('trains', line) })),
  ],
  spots: [{ id: 'station', x: 4, z: 11, faces: 'front' }, { id: 'station-2', x: 23, z: 13, faces: 'left' }, { id: 'about', x: 27, z: 10, faces: 'left' }, { id: 'about-2', x: 11, z: 14, faces: 'right' }],
  start: { x: 17, z: 13, faces: 'back' },
}

export const HOUSE_PLACES = { house, cafe, upstairs, yard, station } as const

/** A married woman's room: the side with the early light, or the side with the quiet afternoons (docs/city.md, "Your house"). */
export const SIDES = ['early', 'quiet'] as const
export type Side = (typeof SIDES)[number]
/** The part of the day she's in her room: the morning for the early light, the afternoon for the quiet side. */
export const homePart = (side: Side): 'first' | 'second' => (side === 'early' ? 'first' : 'second')
