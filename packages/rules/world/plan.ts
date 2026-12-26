// How a place of the city is written down: patches of floor laid over each other, and its things by name and where they stand. One tile
// is a metre, x goes right and z comes toward you.
import type { PlaceDesign, PlaceProp } from '@luismlorenzana/uma-stage/formats'

/** Floors, by letter. `u` is under water, so nobody walks there. */
export const GROUND: PlaceDesign['ground'] = {
  p: { floor: 'path' }, r: { floor: 'road' }, g: { floor: 'grass' }, f: { floor: 'floor' }, t: { floor: 'tiles' }, c: { floor: 'rug' }, s: { floor: 'sand' }, u: { floor: 'water', blocks: true },
}
/** A patch: its letter, its back left tile, and its size. Later ones lie on top. `#` is a wall, `_` nothing, and N E S W are steps. */
export type Patch = readonly [letter: string, x: number, z: number, w: number, d: number]
export function lay(w: number, d: number, under: string, patches: readonly Patch[]): string[] {
  const rows = Array.from({ length: d }, () => under.repeat(w).split(''))
  for (const [letter, x, z, wide, deep] of patches) for (let j = z; j < z + deep; j++) for (let i = x; i < x + wide; i++) if (rows[j]?.[i] !== undefined) rows[j]![i] = letter
  return rows.map((row) => row.join(''))
}
type Spot = readonly [x: number, z: number]
type How = Omit<PlaceProp, 'piece' | 'x' | 'z'>
/** The same thing in several spots, each at its tile's middle. */
export const each = (piece: string, spots: readonly Spot[], how: How = {}): PlaceProp[] => spots.map(([x, z]) => ({ piece, x: x + 0.5, z: z + 0.5, ...how }))
/** One thing, by its own middle, in metres. */
export const one = (piece: string, x: number, z: number, how: How = {}): PlaceProp => ({ piece, x, z, ...how })
/** Something you walk over or under. */
export const OVER = { solid: false } as const
export const WIDE = { solid: { w: 2, d: 1 } } as const
/** A table with a lantern on it, and a chair on either side. */
export const table = (x: number, z: number): PlaceProp[] => [one('table', x, z, WIDE), one('lantern', x, z, { y: 0.8, solid: false }), one('chair', x - 1.05, z + 0.1, { turn: 90, solid: false }), one('chair', x + 1.05, z + 0.1, { turn: -90, solid: false })]

/** Outdoors the light is the hour's, and indoors it's on or it isn't. The names on the left are Life's parts of the day. */
export const OUT = { first: 'morning', second: 'day', evening: 'dusk' } as const
export const IN = { first: 'indoor', second: 'indoor', evening: 'indoor-night' } as const
