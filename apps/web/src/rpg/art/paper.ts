// Paper figures: stand-ins for the fighters, drawn in code from joints, so one drawing gives every pose and the moves in
// between. When the stand-in or real sprite sets land, stage/figure.ts plays those instead and this file goes.

/** Every figure's cell, and where its feet are in it. */
export const CELL = { width: 512, height: 372, x: 256, y: 348 } as const
export type Joint = readonly [number, number]
/** A Heroine's pose: where her joints are, with her feet at (128, 300), facing right. She's a grown woman: about six heads tall. */
export interface Pose { hip: Joint; neck: Joint; head: Joint; near: readonly [Joint, Joint]; far: readonly [Joint, Joint]; nearLeg: readonly [Joint, Joint]; farLeg: readonly [Joint, Joint]; tail: readonly [Joint, Joint]; skirt: number; ears: number; blade: number; eyes: number }

const base: Pose = { hip: [122, 184], neck: [127, 112], head: [131, 76], near: [[109, 146], [134, 164]], far: [[146, 142], [168, 156]], nearLeg: [[117, 240], [110, 296]], farLeg: [[137, 238], [147, 294]], tail: [[82, 176], [66, 240]], skirt: 0, ears: 0, blade: -0.5, eyes: 1 }
const pose = (change: Partial<Pose>): Pose => ({ ...base, ...change })
export const POSES = {
  stand: pose({ near: [[104, 146], [106, 184]], far: [[143, 146], [147, 182]] }),
  ready: base,
  breathe: pose({ neck: [127, 115], head: [131, 80], near: [[108, 149], [134, 168]], far: [[146, 145], [168, 160]], tail: [[80, 180], [60, 236]], skirt: 0.2, ears: 0.1 }),
  run: pose({ hip: [124, 184], neck: [148, 120], head: [161, 86], near: [[114, 146], [92, 170]], far: [[178, 142], [200, 126]], nearLeg: [[156, 228], [128, 278]], farLeg: [[100, 232], [56, 254]], tail: [[74, 154], [26, 152]], skirt: -0.9, ears: -0.7, blade: -2.6 }),
  wind: pose({ hip: [114, 188], neck: [109, 118], head: [113, 82], near: [[78, 112], [60, 78]], far: [[134, 142], [156, 130]], nearLeg: [[96, 246], [80, 297]], farLeg: [[144, 240], [166, 295]], tail: [[74, 184], [52, 244]], skirt: 0.5, blade: -2.3 }),
  strike: pose({ hip: [138, 194], neck: [164, 128], head: [177, 95], near: [[194, 142], [228, 160]], far: [[138, 160], [112, 178]], nearLeg: [[174, 240], [194, 297]], farLeg: [[102, 244], [60, 294]], tail: [[88, 168], [38, 168]], skirt: -1, ears: -0.6, blade: 0.35 }),
  hurt: pose({ hip: [118, 192], neck: [102, 126], head: [95, 92], near: [[88, 164], [114, 184]], far: [[126, 166], [150, 188]], nearLeg: [[106, 248], [94, 297]], farLeg: [[136, 244], [154, 295]], tail: [[86, 196], [78, 254]], skirt: 0.8, ears: 0.9, blade: 0.8, eyes: 0 }),
  kneel: pose({ hip: [118, 240], neck: [127, 172], head: [136, 140], near: [[113, 208], [138, 232]], far: [[149, 204], [162, 236]], nearLeg: [[158, 240], [152, 297]], farLeg: [[100, 292], [58, 297]], tail: [[80, 252], [48, 288]], skirt: 0.3, ears: 1, blade: 1.2, eyes: 0 }),
  win: pose({ neck: [125, 110], head: [129, 74], near: [[90, 100], [96, 58]], far: [[150, 146], [147, 180]], tail: [[82, 160], [48, 180]], ears: -0.2, blade: -1.7 }),
  bloom: pose({ hip: [126, 178], neck: [127, 106], head: [129, 70], near: [[84, 86], [62, 42]], far: [[170, 86], [192, 42]], nearLeg: [[118, 234], [100, 288]], farLeg: [[142, 232], [162, 280]], tail: [[78, 156], [24, 150]], skirt: -0.7, ears: -0.4, blade: -1.6 }),
} satisfies Record<string, Pose>
export type PoseName = keyof typeof POSES

const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Every number of one pose moved towards another's. */
export function between<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number') return mix(a, b as number, t) as T
  if (Array.isArray(a)) return a.map((value, i) => between(value as unknown, (b as unknown[])[i], t)) as T
  return Object.fromEntries(Object.entries(a as object).map(([key, value]) => [key, between(value as unknown, (b as Record<string, unknown>)[key], t)])) as T
}

export interface Look { hair: string; hairDark: string; eyes: string; dress: string; dressDark: string; trim: string }
const HEAD = 0.72
const INK = '#17161a', SKIN = '#f4d6c1', SKIN_SHADE = '#dfae95'

type Draw = CanvasRenderingContext2D
const line = (g: Draw, points: readonly Joint[], width: number, colour: string) => {
  g.beginPath(); g.moveTo(...points[0]!)
  if (points.length === 3) g.quadraticCurveTo(points[1]![0], points[1]![1], points[2]![0], points[2]![1])
  else for (const point of points.slice(1)) g.lineTo(...point)
  g.lineWidth = width; g.strokeStyle = colour; g.lineCap = g.lineJoin = 'round'; g.stroke()
}
const fill = (g: Draw, path: string, colour: string) => { g.fillStyle = colour; g.fill(new Path2D(path)) }
/** An outline under everything, by drawing the shape once in ink, fatter. */
function inked(g: Draw, draw: (ink: boolean) => void) { draw(true); draw(false) }

/** Draws her. `plain` is her own clothes; otherwise she's in Bloom, in her colour. */
export function drawHeroine(g: Draw, look: Look, p: Pose, plain = false): void {
  g.save(); g.translate(CELL.x - 128, CELL.y - 300)
  const dress = plain ? '#cfc3b2' : look.dress, trim = plain ? '#8d7f72' : look.trim, dark = plain ? '#a5988a' : look.dressDark
  const [nx, ny] = p.neck, [hx, hy] = p.hip, [cx, cy] = p.head, tilt = (cx - nx) / 80
  inked(g, ink => {
    const c = (colour: string) => (ink ? INK : colour), w = (width: number) => (ink ? width + 7 : width)
    // Tail, far limbs, near leg.
    line(g, [[hx - 4, hy - 8], p.tail[0], p.tail[1]], w(17), c(look.hair))
    line(g, [[nx + 9, ny + 14], ...p.far], w(9.5), c(SKIN_SHADE))
    line(g, [[hx + 9, hy + 6], ...p.farLeg], w(14), c(SKIN_SHADE))
    line(g, [between(p.farLeg[0], p.farLeg[1], 0.35), p.farLeg[1]], w(15), c(dark))
    line(g, [[hx - 4, hy + 6], ...p.nearLeg], w(15), c(SKIN))
    line(g, [between(p.nearLeg[0], p.nearLeg[1], 0.3), p.nearLeg[1]], w(16), c(trim))
    if (!ink) line(g, [p.nearLeg[1], [p.nearLeg[1][0] + 10, p.nearLeg[1][1] + 1]], 10, trim)
  })
  // Hair behind.
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(HEAD, HEAD)
  inked(g, ink => { if (ink) { g.lineWidth = 7; g.strokeStyle = INK; g.stroke(new Path2D(BACK)) } fill(g, BACK, look.hairDark) })
  g.restore()
  // Body and skirt.
  const flare = p.skirt * 15
const bust = [nx + 19 + (hx - nx) * 0.3, ny + 26] as const, waist = [nx + (hx - nx) * 0.72, ny + (hy - ny) * 0.62] as const
  const body = `M${nx - 14} ${ny + 6}Q${nx} ${ny + 1} ${nx + 14} ${ny + 6}Q${bust[0] + 5} ${bust[1] - 4} ${bust[0]} ${bust[1] + 5}Q${waist[0] + 13} ${waist[1] - 8} ${waist[0] + 12} ${waist[1]}L${hx + 21} ${hy - 6}L${hx + 41 - flare} ${hy + 30 - Math.abs(flare) * 0.4}Q${hx + 20} ${hy + 42} ${hx - 2} ${hy + 37}Q${hx - 26} ${hy + 43} ${hx - 41 - flare} ${hy + 28}L${hx - 20} ${hy - 6}L${waist[0] - 13} ${waist[1]}Q${nx - 17} ${ny + 26} ${nx - 14} ${ny + 6}z`
  g.lineWidth = 7; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(new Path2D(body)); fill(g, body, dress)
  g.save(); g.clip(new Path2D(body))
  fill(g, `M${hx + 4} ${ny}L${hx + 80} ${ny}V${hy + 60}H${hx + 18}L${waist[0] + 3} ${waist[1]}z`, dark)
  if (!plain) { line(g, [[hx - 60, hy + 25], [hx, hy + 36], [hx + 60, hy + 25]], 6, trim); fill(g, `M${waist[0] - 20} ${waist[1] - 3}h40v9h-40z`, trim) }
  g.restore()
  fill(g, plain ? `M${nx - 13} ${ny + 5}l14 16 13-15z` : `M${nx + 2} ${ny + 15}l-17-9 3 18zM${nx + 2} ${ny + 15}l17-9-3 18z`, plain ? '#f6f3ec' : trim)
  // Neck and head.
  line(g, [[nx + 1, ny + 8], [cx - 2, cy + 14]], 17, INK); line(g, [[nx + 1, ny + 8], [cx - 2, cy + 14]], 11, SKIN_SHADE)
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(HEAD, HEAD)
  for (const [x, turn] of [[-15, -0.28], [15, 0.2]] as const) {
    g.save(); g.translate(x, -30); g.rotate(turn + p.ears * (x < 0 ? -0.5 : 0.5))
    const ear = 'M-9 6Q-11-20 1-34Q12-18 9 6z'
    g.lineWidth = 7; g.stroke(new Path2D(ear)); fill(g, ear, look.hair); fill(g, 'M-4 2Q-5-14 1-24Q6-12 5 2z', plain ? '#e5b7a4' : dress)
    g.restore()
  }
  g.lineWidth = 7; g.stroke(new Path2D(FACE)); fill(g, FACE, SKIN)
  fill(g, 'M-30 12Q-20 32 8 34Q-8 26-14 6z', SKIN_SHADE)
  if (p.eyes > 0.5) {
    for (const x of [-3, 20]) { fill(g, `M${x - 6} 0q6-7 12 0v9q-6 7-12 0z`, INK); fill(g, `M${x - 4} 3h8v5q-4 4-8 0z`, look.eyes); fill(g, `M${x - 4} 0h4v4h-4z`, '#fff') }
  } else for (const x of [-4, 19]) line(g, [[x - 5, 4], [x, 8], [x + 6, 4]], 3.5, INK)
  line(g, [[7, 19], [11, 21], [15, 19]], 2.5, '#a85a50')
  g.lineWidth = 7; g.stroke(new Path2D(FRONT)); fill(g, FRONT, look.hair)
  fill(g, 'M-22-24Q-4-42 20-30Q0-32-16-14z', 'rgba(255,255,255,.28)')
  if (!plain) { fill(g, 'M-28-16l-13-9 2 17 11-3 6 12 4-15z', trim); fill(g, 'M-30-14l5-5 6 5-5 6z', '#fff') }
  g.restore()
  // Near arm and what she holds.
  if (!plain) {
    g.save(); g.translate(...p.near[1]); g.rotate(p.blade)
    const blade = 'M-6-4L70-7Q92-2 96 3Q80 9 68 8L-6 5z'
    g.lineWidth = 7; g.strokeStyle = INK; g.stroke(new Path2D(blade)); fill(g, blade, '#fff'); fill(g, 'M4 1L94 3Q80 9 68 8L4 5z', dress); fill(g, 'M-3-11h6v23h-6z', trim)
    g.restore()
  }
  inked(g, ink => { line(g, [[nx - 9, ny + 14], ...p.near], ink ? 17 : 10.5, ink ? INK : SKIN) })
  fill(g, `M${nx - 16} ${ny + 8}q8-6 15 0l-2 12q-9 3-15-3z`, dress)
  g.restore()
}
const FACE = 'M-31-8Q-32-34 2-35Q33-34 32-4Q31 22 10 33Q3 37-6 32Q-29 22-31-8z'
const BACK = 'M-2-44Q42-44 40-2Q42 26 36 46Q22 40 16 24L-18 26Q-24 56-46 64Q-36 44-41 18Q-50-42-2-44z'
const FRONT = 'M-36 4Q-44-46 2-46Q44-46 38 2Q34-10 27-15Q18-6 9-17Q-2-4-13-16Q-19-2-27-8Q-33 6-30 24Q-37 16-36 4z'

/** A lost thing's pose. `lean` turns it, `open` opens an umbrella or a suitcase's mouth, `shut` closes its pane. */
export interface ThingPose { lean: number; open: number; squash: number; eye: number; shut: number }
export const THING_POSES = {
  ready: { lean: 0, open: 0.55, squash: 0, eye: 1, shut: 0 }, breathe: { lean: 0.03, open: 0.65, squash: 0.04, eye: 1, shut: 0 },
  wind: { lean: -0.36, open: 1, squash: -0.06, eye: 1.3, shut: 0 }, hit: { lean: 0.5, open: 0.2, squash: 0.12, eye: 1.2, shut: 0 },
  hurt: { lean: -0.24, open: 0.1, squash: 0.14, eye: 0.3, shut: 0 }, down: { lean: -1.05, open: 0.05, squash: 0.1, eye: 0.1, shut: 0 },
  home: { lean: -0.1, open: 0.8, squash: -0.05, eye: 1, shut: 0 },
} satisfies Record<string, ThingPose>

/** Draws a lost thing with its foot at the origin of its cell, facing left. Grey, with one pane of its colour. */
export function drawThing(g: Draw, thing: 'umbrella' | 'suitcase', hue: string, shape: string, p: ThingPose, warm = 0): void {
  const grey = (a: string, b: string) => mixHex(a, b, warm)
  g.save(); g.translate(CELL.x, CELL.y - Math.abs(Math.sin(p.lean)) * (thing === 'suitcase' ? 80 : 16)); g.rotate(-p.lean); g.scale(1 + p.squash, 1 - p.squash)
  g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = 'round'
  const part = (path: string, colour: string) => { g.stroke(new Path2D(path)); fill(g, path, colour) }
  if (thing === 'umbrella') {
    const wide = 46 + p.open * 44, drop = -128 + (1 - p.open) * 62
    line(g, [[0, -190], [0, -22]], 15, INK); line(g, [[0, -190], [0, -22]], 7, '#8b888f')
    g.beginPath(); g.arc(-13, -20, 13, 0, Math.PI); g.lineWidth = 15; g.strokeStyle = INK; g.stroke(); g.lineWidth = 7; g.strokeStyle = grey('#6d6a71', '#a35b3c'); g.stroke()
    g.lineWidth = 8; g.strokeStyle = INK
    const scallop = [-1, -0.5, 0, 0.5, 1].map(x => x * wide)
    const canopy = `M0-214Q${-wide * 0.9}-206 ${-wide} ${drop}` + scallop.slice(1).map((x, i) => `Q${(x + scallop[i]!) / 2} ${drop - 18} ${x} ${drop}`).join('') + `Q${wide * 0.9}-206 0-214z`
    part(canopy, grey('#6b6870', '#c8433f'))
    g.save(); g.clip(new Path2D(canopy)); fill(g, `M0-220H120V0H${wide * 0.35}Q${wide * 0.5}-150 0-214z`, grey('#4f4c54', '#96282f')); fill(g, `M0-214Q${-wide * 0.4}-150 ${-wide * 0.5} 0H${-wide * 0.42}Q${-wide * 0.3}-150 0-214z`, INK); g.restore()
    part('M-4-224h8v14h-8z', '#8b888f')
    face(g, -wide * 0.3, -158, 1, hue, shape, p)
  } else {
    part('M-30-196v-14q0-14 14-14h32q14 0 14 14v14h-13v-10h-34v10z', '#4b4850')
    part('M-84-190h168q12 0 12 12V-22q0 12-12 12H-84q-12 0-12-12v-156q0-12 12-12z', grey('#77747b', '#a8683c'))
    fill(g, 'M34-187h50q10 0 10 10V-24q0 10-10 10H34z', grey('#57545c', '#7e4728'))
    for (const x of [-66, 50]) part(`M${x}-190h15V-10h-15z`, grey('#3f3c44', '#4f2c1d'))
    const gape = 8 + p.open * 34
    part(`M-94-84L-72-${76 + 6}L-52-86L-30-${82}L-8-87L14-${82}L36-87L58-${82}L78-86L94-84V${-84 + gape}L78 ${-90 + gape}L58 ${-82 + gape}L36 ${-90 + gape}L14 ${-82 + gape}L-8 ${-90 + gape}L-30 ${-82 + gape}L-52 ${-90 + gape}L-72 ${-82 + gape}L-94 ${-84 + gape}z`, '#2a282e')
    for (const x of [-76, 70]) part(`M${x}-10h16v10h-16z`, '#2a282e')
    face(g, -26, -140, 1.35, hue, shape, p)
  }
  g.restore()
}
/** Its one pane: an eye with the element's shape for a pupil, and lead round it. Shut when it's Wary. */
function face(g: Draw, x: number, y: number, scale: number, hue: string, shape: string, p: ThingPose) {
  g.save(); g.translate(x, y); g.scale(scale, scale)
  const pane = 'M-19-22h34l8 42h-34z'
  g.lineWidth = 7; g.strokeStyle = INK; g.stroke(new Path2D(pane)); fill(g, pane, mixHex(hue, '#2c2b30', p.shut))
  g.save(); g.clip(new Path2D(pane))
  g.save(); g.translate(-1, -1); g.scale(1.1, 1.1 * Math.max(0.15, p.eye)); g.translate(-12, -12); fill(g, shape, mixHex(INK, '#605e65', p.shut)); g.restore()
  if (p.shut > 0.5) for (const at of [-11, 0, 11]) line(g, [[-24, at], [28, at]], 3, '#605e65')
  fill(g, 'M-19-22h12l6 42h-12z', 'rgba(255,255,255,.28)')
  g.restore(); g.restore()
}
export function mixHex(a: string, b: string, t: number): string {
  const at = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map(i => Math.round(mix(at(a, i), at(b, i), t)).toString(16).padStart(2, '0')).join('')
}
