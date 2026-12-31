// A quarter's map for its defence (docs/defence.md, "Maps"), drawn from the quarter's own layout: its heart is where you arrive,
// its lanes are the ways in from its neighbours and from the breach, walked on the quarter's own ground, and its pads are its
// street lamps and the open ground beside the lanes. Nothing here is drawn by hand: a quarter's layout changes, its map follows.
import { canStep, placeGrid, type PlaceDesign, type Side, type Tile } from '@luismlorenzana/uma-stage/formats'
import { QUARTER_PLACES } from '../world/quarters'
import { QUARTERS, type Quarter } from '../world/index'

export interface Point { x: number; z: number }
/** A lane: the points a shadow walks through, from where it comes in to the heart, and its length in metres. */
export interface Lane { id: string; points: Point[]; length: number }
/** A pad: a street lamp (where your five stand, and a lamp lights), or a site beside a lane (where a tower stands). */
export interface Pad extends Point { id: string; kind: 'lamp' | 'site' }
export interface DefenceMap { quarter: Quarter; w: number; d: number; heart: Point; lanes: Lane[]; pads: Pad[] }

/** How many site pads a map has at most, and how far apart pads stand. */
export const PADS = { sites: 8, apart: 3.5, beside: 2 } as const
/** A way in nearer the heart than this is barred for the fight: it would leave no time to answer it. */
export const SHORTEST = 16
const SIDES: readonly Side[] = ['n', 'e', 's', 'w']
const STEP: Record<Side, Tile> = { n: { x: 0, z: -1 }, e: { x: 1, z: 0 }, s: { x: 0, z: 1 }, w: { x: -1, z: 0 } }
const key = (t: Tile) => `${t.x},${t.z}`
const ON_PATH = new Set(['p', 'r', 't', 's', 'N', 'E', 'S', 'W'])

const OPPOSITE: Record<Side, Side> = { n: 's', e: 'w', s: 'n', w: 'e' }
/** Every tile's cheapest walk to the heart, worked out once from the heart outward: paths and roads cost 1 a step, other ground 3.
 * `next` is the tile to step to from each. */
function field(design: PlaceDesign, grid: ReturnType<typeof placeGrid>, heart: Tile): Map<string, { cost: number; next?: Tile }> {
  const cost = (t: Tile) => (ON_PATH.has(design.cells[t.z]?.[t.x] ?? '') ? 1 : 3)
  const seen = new Map<string, { cost: number; next?: Tile }>([[key(heart), { cost: 0 }]]), buckets: Tile[][] = [[heart]]
  for (let c = 0; c < buckets.length; c++) for (const t of buckets[c] ?? []) {
    if ((seen.get(key(t))?.cost ?? Infinity) < c) continue
    for (const side of SIDES) {
      const from = { x: t.x + STEP[side].x, z: t.z + STEP[side].z }
      if (!grid.walkable(from.x, from.z) || !canStep(grid, from, OPPOSITE[side])) continue
      const n = c + cost(t)
      if (n < (seen.get(key(from))?.cost ?? Infinity)) { seen.set(key(from), { cost: n, next: t }); (buckets[n] ??= []).push(from) }
    }
  }
  return seen
}
/** The tiles from `from` to the heart along the field, or null when there's no way. */
function walk(ways: ReturnType<typeof field>, from: Tile): Tile[] | null {
  if (!ways.has(key(from))) return null
  const tiles = [from]
  for (let at = ways.get(key(from))!.next; at; at = ways.get(key(at))?.next) tiles.push(at)
  return tiles
}
/** A walk's tiles as the corners a shadow heads for, each tile's middle. */
function corners(tiles: readonly Tile[]): Point[] {
  const mid = (t: Tile): Point => ({ x: t.x + 0.5, z: t.z + 0.5 })
  return tiles.filter((t, i) => i === 0 || i === tiles.length - 1 || (tiles[i - 1]!.x - t.x) !== (t.x - tiles[i + 1]!.x) || (tiles[i - 1]!.z - t.z) !== (t.z - tiles[i + 1]!.z)).map(mid)
}
const lengthOf = (points: readonly Point[]) => points.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - points[i]!.x, p.z - points[i]!.z), 0)
const onEdge = (t: Tile, w: number, d: number) => t.x === 0 || t.z === 0 || t.x === w - 1 || t.z === d - 1

/** Where a shadow walking `lane` is after `at` metres. */
export function pointAt(lane: Lane, at: number): Point {
  let left = Math.max(0, at)
  for (let i = 1; i < lane.points.length; i++) {
    const a = lane.points[i - 1]!, b = lane.points[i]!, run = Math.hypot(b.x - a.x, b.z - a.z)
    if (left <= run) return { x: a.x + ((b.x - a.x) * left) / (run || 1), z: a.z + ((b.z - a.z) * left) / (run || 1) }
    left -= run
  }
  return lane.points.at(-1)!
}

/** A quarter's map: its heart (where you arrive), a lane from each way in on its edge and one from the breach (the walkable edge
 * farthest from the heart), its street lamps as lamp pads, and up to eight sites two metres off a lane, nearest the heart first. */
export function mapOf(quarter: Quarter): DefenceMap {
  const design = QUARTER_PLACES[quarter] as PlaceDesign, grid = placeGrid(design), w = grid.w, d = grid.d
  const heartTile = { x: Math.floor(design.start.x), z: Math.floor(design.start.z) }
  const ins = design.doors.flatMap((door) => {
    const t = { x: Math.min(w - 1, Math.max(0, Math.floor(door.x))), z: Math.min(d - 1, Math.max(0, Math.floor(door.z))) }
    return onEdge(t, w, d) && grid.walkable(t.x, t.z) ? [{ id: door.id, t }] : []
  })
  // The breach: the walkable edge tile whose walk to the heart is longest, unless a way in is already within six metres of it.
  const edge: Tile[] = []
  for (let x = 0; x < w; x++) for (const z of [0, d - 1]) if (grid.walkable(x, z)) edge.push({ x, z })
  for (let z = 1; z < d - 1; z++) for (const x of [0, w - 1]) if (grid.walkable(x, z)) edge.push({ x, z })
  const toHeart = field(design, grid, heartTile)
  const far = edge.filter((t) => toHeart.has(key(t))).sort((a, b) => toHeart.get(key(b))!.cost - toHeart.get(key(a))!.cost || a.z - b.z || a.x - b.x).map((t) => ({ t }))[0]
  const entries = far && !ins.some((one) => Math.hypot(one.t.x - far.t.x, one.t.z - far.t.z) < 6) ? [...ins, { id: 'breach', t: far.t }] : ins
  const lanes = entries.flatMap(({ id, t }) => { const tiles = walk(toHeart, t); if (!tiles) return []; const points = corners(tiles); return lengthOf(points) < SHORTEST ? [] : [{ id, points, length: lengthOf(points), tiles }] })
  const laneTiles = new Set(lanes.flatMap((lane) => lane.tiles.map(key)))
  const lamps: Pad[] = design.props.filter((one) => one.piece === 'lamp' && one.x >= 0 && one.z >= 0 && one.x < w && one.z < d).map((one, i) => ({ id: `lamp-${i}`, kind: 'lamp', x: one.x, z: one.z }))
  const heart = { x: heartTile.x + 0.5, z: heartTile.z + 0.5 }, sites: Pad[] = []
  const candidates: Tile[] = []
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
    if (!grid.walkable(x, z) || laneTiles.has(`${x},${z}`)) continue
    let near = Infinity
    for (const tile of laneTiles) { const [lx, lz] = tile.split(',').map(Number) as [number, number]; near = Math.min(near, Math.max(Math.abs(lx - x), Math.abs(lz - z))) }
    if (near === PADS.beside) candidates.push({ x, z })
  }
  candidates.sort((a, b) => Math.hypot(a.x - heartTile.x, a.z - heartTile.z) - Math.hypot(b.x - heartTile.x, b.z - heartTile.z) || a.z - b.z || a.x - b.x)
  for (const t of candidates) {
    const p = { x: t.x + 0.5, z: t.z + 0.5 }
    if (sites.length >= PADS.sites) break
    if ([...lamps, ...sites].some((one) => Math.hypot(one.x - p.x, one.z - p.z) < PADS.apart)) continue
    sites.push({ id: `site-${sites.length}`, kind: 'site', ...p })
  }
  return { quarter, w, d, heart, lanes: lanes.map(({ id, points, length }) => ({ id, points, length })), pads: [...lamps, ...sites] }
}
/** Every quarter's map, made once. More open as the city's neighbourhoods do: one for each of `QUARTERS`. */
let made: Record<Quarter, DefenceMap> | undefined
export const MAPS_OF = (): Record<Quarter, DefenceMap> => (made ??= Object.fromEntries(QUARTERS.map((quarter) => [quarter, mapOf(quarter)])) as Record<Quarter, DefenceMap>)
