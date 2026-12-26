// Paper figures: how fighters are drawn until they have pictures of their own, in code from joints, so one drawing gives every pose
// and the moves in between. When the real sprite sets land, stage/figure.ts plays those instead and this file goes.

/** Every figure's cell, and where its feet are in it. */
export const CELL = { width: 512, height: 372, x: 256, y: 348 } as const
export type Joint = readonly [number, number]
/** A Heroine's pose: where her joints are, with her feet at (128, 300), facing right. She's a grown woman, six heads tall. */
export interface Pose { hip: Joint; neck: Joint; head: Joint; near: readonly [Joint, Joint]; far: readonly [Joint, Joint]; nearLeg: readonly [Joint, Joint]; farLeg: readonly [Joint, Joint]; tail: readonly [Joint, Joint]; skirt: number; ears: number; blade: number; eyes: number }

const base: Pose = { hip: [122, 172], neck: [127, 98], head: [131, 68], near: [[106, 136], [134, 154]], far: [[148, 132], [172, 146]], nearLeg: [[117, 234], [110, 296]], farLeg: [[138, 232], [148, 294]], tail: [[80, 168], [64, 236]], skirt: 0, ears: 0, blade: -0.5, eyes: 1 }
const pose = (change: Partial<Pose>): Pose => ({ ...base, ...change })
export const POSES = {
  stand: pose({ near: [[101, 136], [104, 176]], far: [[146, 136], [149, 174]] }),
  ready: base,
  breathe: pose({ neck: [127, 101], head: [131, 71], near: [[105, 139], [134, 158]], far: [[148, 135], [172, 150]], tail: [[78, 172], [58, 232]], skirt: 0.2, ears: 0.1 }),
  run: pose({ hip: [124, 174], neck: [150, 108], head: [164, 80], near: [[113, 134], [90, 160]], far: [[182, 130], [206, 112]], nearLeg: [[158, 220], [130, 276]], farLeg: [[98, 226], [50, 250]], tail: [[72, 146], [22, 144]], skirt: -0.9, ears: -0.7, blade: -2.6 }),
  wind: pose({ hip: [113, 178], neck: [107, 106], head: [111, 76], near: [[73, 100], [54, 64]], far: [[134, 131], [158, 118]], nearLeg: [[94, 242], [77, 297]], farLeg: [[146, 234], [170, 295]], tail: [[72, 176], [48, 240]], skirt: 0.5, blade: -2.3 }),
  strike: pose({ hip: [138, 184], neck: [166, 116], head: [181, 88], near: [[198, 130], [234, 148]], far: [[137, 148], [109, 166]], nearLeg: [[176, 234], [199, 297]], farLeg: [[99, 238], [54, 294]], tail: [[86, 160], [34, 160]], skirt: -1, ears: -0.6, blade: 0.35 }),
  hurt: pose({ hip: [118, 182], neck: [100, 114], head: [92, 85], near: [[84, 154], [112, 174]], far: [[126, 156], [152, 178]], nearLeg: [[105, 243], [92, 297]], farLeg: [[137, 238], [156, 295]], tail: [[84, 188], [76, 250]], skirt: 0.8, ears: 0.9, blade: 0.8, eyes: 0 }),
  kneel: pose({ hip: [117, 234], neck: [127, 162], head: [137, 135], near: [[110, 200], [138, 226]], far: [[151, 196], [164, 230]], nearLeg: [[160, 234], [153, 297]], farLeg: [[98, 292], [52, 297]], tail: [[78, 248], [44, 288]], skirt: 0.3, ears: 1, blade: 1.2, eyes: 0 }),
  guard: pose({ hip: [118, 182], neck: [121, 110], head: [127, 81], near: [[140, 132], [156, 112]], far: [[150, 150], [170, 130]], nearLeg: [[96, 242], [84, 297]], farLeg: [[142, 236], [166, 295]], tail: [[78, 178], [60, 238]], skirt: 0.4, ears: -0.3, blade: -1.35 }),
  offer: pose({ hip: [120, 171], neck: [130, 97], head: [137, 68], near: [[99, 132], [88, 160]], far: [[164, 134], [208, 122]], blade: -0.95 }),
  win: pose({ neck: [125, 96], head: [129, 66], near: [[87, 86], [94, 42]], far: [[152, 136], [149, 172]], tail: [[80, 152], [44, 174]], ears: -0.2, blade: -1.7 }),
  bloom: pose({ hip: [126, 168], neck: [127, 94], head: [129, 64], near: [[81, 74], [58, 28]], far: [[173, 74], [197, 28]], nearLeg: [[118, 228], [98, 288]], farLeg: [[144, 226], [166, 280]], tail: [[76, 148], [20, 142]], skirt: -0.7, ears: -0.4, blade: -1.6 }),
} satisfies Record<string, Pose>
export type PoseName = keyof typeof POSES

const mix = (a: number, b: number, t: number) => a + (b - a) * t
/** Every number of one pose moved towards another's. */
export function between<T>(a: T, b: T, t: number): T {
  if (typeof a === 'number') return mix(a, b as number, t) as T
  if (Array.isArray(a)) return a.map((value, i) => between(value as unknown, (b as unknown[])[i], t)) as T
  return Object.fromEntries(Object.entries(a as object).map(([key, value]) => [key, between(value as unknown, (b as Record<string, unknown>)[key], t)])) as T
}

export interface Look { hair: string; hairDark: string; eyes: string; dress: string; dressDark: string; trim: string; cut?: keyof typeof BACKS; holds?: 'sword' | 'bow' | 'staff'
  /** A coven woman: no Uma's ears or tail, a long gown, and the mask she's wearing (2 is the last one, half gone). */
  masked?: { mask: number; hue: string } }
const HEAD = 0.53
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
    if (!look.masked) line(g, [[hx - 4, hy - 8], p.tail[0], p.tail[1]], w(15), c(look.hair))
    line(g, [[nx + 11, ny + 14], ...p.far], w(9), c(SKIN_SHADE))
    line(g, [[hx + 9, hy + 6], ...p.farLeg], w(12.5), c(SKIN_SHADE))
    line(g, [between(p.farLeg[0], p.farLeg[1], 0.35), p.farLeg[1]], w(13), c(dark))
    line(g, [[hx - 4, hy + 6], ...p.nearLeg], w(13.5), c(SKIN))
    line(g, [between(p.nearLeg[0], p.nearLeg[1], 0.3), p.nearLeg[1]], w(14), c(trim))
    // Boots with a heel and a toe.
    for (const [[x, y], colour] of [[p.farLeg[1], dark], [p.nearLeg[1], trim]] as const) { line(g, [[x + 1, y - 1], [x + 14, y + 3]], w(8), c(colour)); line(g, [[x - 5, y - 3], [x - 5, y + 4]], w(5), c(colour)) }
  })
  // Hair behind.
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(HEAD, HEAD)
  const back = BACKS[look.cut ?? 'long']
  inked(g, ink => { if (ink) { g.lineWidth = 7; g.strokeStyle = INK; g.stroke(new Path2D(back)) } fill(g, back, look.hairDark) })
  g.restore()
  // Body and skirt.
  const flare = p.skirt * 15
  const bust = [nx + 21 + (hx - nx) * 0.3, ny + 28] as const, waist = [nx + (hx - nx) * 0.66, ny + (hy - ny) * 0.6] as const
  const body = `M${nx - 17} ${ny + 6}Q${nx} ${ny + 1} ${nx + 16} ${ny + 6}Q${bust[0] + 6} ${bust[1] - 6} ${bust[0] + 1} ${bust[1] + 5}Q${waist[0] + 13} ${waist[1] - 8} ${waist[0] + 11} ${waist[1]}Q${hx + 22} ${hy - 14} ${hx + 24} ${hy}L${hx + 37 - flare} ${hy + 29 - Math.abs(flare) * 0.4}Q${hx + 18} ${hy + 39} ${hx - 2} ${hy + 35}Q${hx - 24} ${hy + 40} ${hx - 37 - flare} ${hy + 27}L${hx - 23} ${hy}Q${hx - 21} ${hy - 14} ${waist[0] - 12} ${waist[1]}Q${nx - 19} ${ny + 28} ${nx - 17} ${ny + 6}z`
  g.lineWidth = 7; g.strokeStyle = INK; g.lineJoin = 'round'
  if (look.masked) {
    // The gown falls to the ground and trails behind her.
    const gown = `M${hx - 22} ${hy - 8}Q${hx - 52 - flare} ${hy + 70} ${hx - 86 - flare * 1.6} 298Q${hx - 20} 312 ${hx + 40 - flare} 299Q${hx + 40} ${hy + 70} ${hx + 23} ${hy - 8}z`
    g.stroke(new Path2D(gown)); fill(g, gown, dress); fill(g, `M${hx + 6} ${hy}Q${hx + 14} ${hy + 80} ${hx + 2} 304L${hx + 40 - flare} 299Q${hx + 40} ${hy + 70} ${hx + 23} ${hy - 8}z`, dark)
    line(g, [[hx - 80 - flare * 1.6, 293], [hx - 20, 304], [hx + 36 - flare, 294]], 6, trim); line(g, [[hx - 12, hy + 4], [hx - 24, hy + 60], [hx - 44, 290]], 3, trim)
  }
  g.stroke(new Path2D(body)); fill(g, body, dress)
  g.save(); g.clip(new Path2D(body))
  fill(g, `M${hx + 4} ${ny}L${hx + 80} ${ny}V${hy + 60}H${hx + 18}L${waist[0] + 3} ${waist[1]}z`, dark)
  if (!plain) { line(g, [[hx - 60, hy + 24], [hx, hy + 35], [hx + 60, hy + 24]], 5, trim); fill(g, `M${waist[0] - 20} ${waist[1] - 3}h40v7h-40z`, trim) }
  g.restore()
  fill(g, plain ? `M${nx - 13} ${ny + 5}l14 16 13-15z` : `M${nx + 2} ${ny + 15}l-17-9 3 18zM${nx + 2} ${ny + 15}l17-9-3 18z`, plain ? '#f6f3ec' : trim)
  // Neck and head.
  line(g, [[nx + 1, ny + 8], [cx - 2, cy + 14]], 15, INK); line(g, [[nx + 1, ny + 8], [cx - 2, cy + 14]], 9, SKIN_SHADE)
  g.save(); g.translate(cx, cy); g.rotate(tilt); g.scale(HEAD, HEAD)
  for (const [x, turn] of look.masked ? [] : [[-15, -0.28], [15, 0.2]] as const) {
    g.save(); g.translate(x, -30); g.rotate(turn + p.ears * (x < 0 ? -0.5 : 0.5))
    const ear = 'M-9 6Q-11-20 1-34Q12-18 9 6z'
    g.lineWidth = 7; g.stroke(new Path2D(ear)); fill(g, ear, look.hair); fill(g, 'M-4 2Q-5-14 1-24Q6-12 5 2z', plain ? '#e5b7a4' : dress)
    g.restore()
  }
  g.lineWidth = 7; g.stroke(new Path2D(FACE)); fill(g, FACE, SKIN)
  fill(g, 'M-28 10Q-18 34 3 43Q-8 28-13 6z', SKIN_SHADE)
  if (p.eyes > 0.5) {
    for (const x of [-4, 19]) {
      fill(g, `M${x - 8} 1Q${x - 1}-7 ${x + 8}-1Q${x + 7} 7 ${x} 8Q${x - 6} 7 ${x - 8} 1z`, '#fff'); fill(g, `M${x - 4}-3h8v7q-4 5-8 0z`, look.eyes); fill(g, `M${x - 2}-2h4v5h-4z`, INK)
      line(g, [[x - 9, 1], [x - 1, -7], [x + 9, -2]], 3.5, INK); line(g, [[x - 7, -13], [x + 1, -16], [x + 8, -13]], 2.5, look.hairDark)
    }
  } else for (const x of [-4, 19]) line(g, [[x - 7, 1], [x, 6], [x + 8, 1]], 3.5, INK)
  line(g, [[9, 11], [11, 14], [8, 15]], 1.8, '#b98a72'); line(g, [[3, 24], [9, 27], [15, 23]], 3, '#b04a4e')
  g.lineWidth = 7; g.strokeStyle = INK; g.stroke(new Path2D(FRONT)); fill(g, FRONT, look.hair)
  fill(g, 'M-22-24Q-4-42 20-30Q0-32-16-14z', 'rgba(255,255,255,.28)')
  if (look.masked) drawMask(g, look.masked.mask, look.masked.hue)
  else if (!plain) { fill(g, 'M-28-16l-13-9 2 17 11-3 6 12 4-15z', trim); fill(g, 'M-30-14l5-5 6 5-5 6z', '#fff') }
  g.restore()
  // Near arm and what she holds.
  if (!plain) {
    g.save(); g.translate(...p.near[1]); g.rotate(p.blade)
    g.lineWidth = 7; g.strokeStyle = INK
    if (look.holds === 'bow') {
      g.rotate(0.5); line(g, [[-6, -56], [44, 0], [-6, 56]], 13, INK); line(g, [[-6, -56], [44, 0], [-6, 56]], 6, dress); line(g, [[-6, -56], [-6, 56]], 2, '#fff'); line(g, [[12, -14], [20, 0], [12, 14]], 8, trim)
    } else if (look.holds === 'staff') {
      g.rotate(-0.75); line(g, [[-40, 0], [78, 0]], 13, INK); line(g, [[-40, 0], [78, 0]], 6, trim)
      const gem = 'M78-14L98 0L78 14L66 0z'; g.lineWidth = 8; g.strokeStyle = INK; g.stroke(new Path2D(gem)); fill(g, gem, dress); fill(g, 'M78-14L98 0L78 0z', '#fff')
    } else {
      const blade = 'M-6-4L70-7Q92-2 96 3Q80 9 68 8L-6 5z'
      g.stroke(new Path2D(blade)); fill(g, blade, '#fff'); fill(g, 'M4 1L94 3Q80 9 68 8L4 5z', dress); fill(g, 'M-3-11h6v23h-6z', trim)
    }
    g.restore()
  }
  inked(g, ink => { line(g, [[nx - 11, ny + 14], ...p.near], ink ? 16 : 10, ink ? INK : SKIN) })
  fill(g, `M${nx - 18} ${ny + 8}q8-6 15 0l-2 12q-9 3-15-3z`, dress)
  g.restore()
}
/** Over her eyes: a charming one, then the pact's in her coven's colour, then what's left of it. */
function drawMask(g: Draw, mask: number, hue: string) {
  const whole = 'M-32-16Q-30-29 0-26Q33-30 35-13Q33 14 15 12Q7 11 6 4Q2 12-10 13Q-31 13-32-16z', half = 'M-32-16Q-30-29-4-26L2-18L-5-10L4-2L-3 6Q-4 12-10 13Q-31 13-32-16z', shape = mask === 2 ? half : whole
  g.lineWidth = 6; g.strokeStyle = INK
  if (mask === 1) for (const horn of ['M-24-24L-34-56L-10-27z', 'M14-27L34-58L30-22z']) { g.stroke(new Path2D(horn)); fill(g, horn, hue) }
  g.stroke(new Path2D(shape)); fill(g, shape, mask === 0 ? '#f6f3ec' : hue)
  if (mask === 1) fill(g, 'M2-27Q33-30 35-13Q33 14 15 12Q7 11 6 4z', 'rgba(23,22,26,.25)')
  for (const eye of mask === 2 ? ['M-22-6Q-14-14-6-5Q-14 1-22-6z'] : ['M-22-6Q-14-14-6-5Q-14 1-22-6z', 'M11-5Q19-14 27-6Q19 1 11-5z']) fill(g, eye, INK)
  if (mask === 0) { fill(g, 'M-29 0q6 8 13 7l-1 4q-10 0-12-11z', '#c2255a'); line(g, [[-12, -20], [-4, -23]], 3, '#ffd98f') }
  if (mask === 2) fill(g, 'M26 6q6 10 0 15-7-5 0-15z', '#a7dcf5')
}
const FACE = 'M-29-10Q-30-36 2-37Q31-36 30-6Q30 18 18 32Q9 43 2 43Q-7 42-16 31Q-29 16-29-10z'
const BACK = 'M-2-46Q42-46 40-2Q44 40 38 82Q24 72 17 30L-18 30Q-22 86-52 108Q-38 70-42 18Q-50-44-2-46z'
/** How she wears it: loose and long, cut to the jaw, tied up high, or in a wave over one shoulder. */
const BACKS = {
  long: BACK,
  short: 'M-2-46Q42-46 40-2Q42 22 34 40Q24 38 17 26L-18 28Q-26 46-42 44Q-48 20-44-4Q-46-44-2-46z',
  high: 'M-2-46Q42-46 38-2Q38 14 30 26L-20 26Q-34 20-38 2Q-60 14-66 60Q-68 104-50 126Q-92 104-90 48Q-88-6-44-28Q-28-46-2-46z',
  wave: 'M-2-46Q42-46 40-2Q42 20 30 34L-14 30Q-10 62-30 80Q-14 104-34 132Q-66 116-54 84Q-72 58-50 34Q-44 20-42 0Q-46-44-2-46z',
}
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
export function drawThing(g: Draw, thing: 'umbrella' | 'suitcase' | 'clock' | 'root', hue: string, shape: string, p: ThingPose, warm = 0): void {
  const grey = (a: string, b: string) => mixHex(a, b, warm)
  g.save(); g.translate(CELL.x, CELL.y - Math.abs(Math.sin(p.lean)) * (thing === 'suitcase' ? 80 : thing === 'clock' ? 34 : 16)); g.rotate(-p.lean); g.scale(1 + p.squash, 1 - p.squash)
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
  } else if (thing === 'root') {
    // A Thorn woman's root, up through the paving.
    for (const [from, bend, to] of [[-52, -70, -14], [46, 74, 10], [-16, -8, -2]] as const) { line(g, [[from, 0], [bend, -70], [to, -112]], 23, INK); line(g, [[from, 0], [bend, -70], [to, -112]], 14, grey('#5b5860', '#5f7d43')) }
    face(g, 0, -92, 1.05, hue, shape, p)
  } else if (thing === 'clock') {
    // A station clock on its post. Its hands spread when it's about to go for somebody.
    part('M-8-112h16V-8H-8z', grey('#5a5760', '#3f6b57')); part('M-40-12h80v12h-80z', grey('#4b4850', '#2f5244')); part('M-14-226h28v16h-28z', grey('#5a5760', '#3f6b57'))
    const round = (r: number, colour: string) => { g.beginPath(); g.arc(0, -156, r, 0, Math.PI * 2); g.lineWidth = 8; g.strokeStyle = INK; g.stroke(); g.fillStyle = colour; g.fill() }
    round(58, grey('#77747b', '#4f8f74')); round(43, grey('#d2d0cd', '#fff7dc'))
    for (let n = 0; n < 12; n++) { const a = n * Math.PI / 6; line(g, [[Math.sin(a) * 34, -156 + Math.cos(a) * 34], [Math.sin(a) * 39, -156 + Math.cos(a) * 39]], 3, INK) }
    for (const [turn, long] of [[-0.5 - p.open * 1.4, 30], [0.4 + p.open * 1.2, 22]] as const) line(g, [[0, -156], [Math.sin(turn) * long, -156 - Math.cos(turn) * long]], 6, INK)
    face(g, 2, -84, 0.92, hue, shape, p)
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
