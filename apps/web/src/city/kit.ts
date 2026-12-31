// What the city is built from: uma-stage's drawn city, painted a little differently in each quarter, and the Farm's own things on top of
// it. They're made of the same few materials, so a street costs no more to draw for having a tram in it.
import { drawnKit, type Lamp, type PlaceFigure, type PlaceKit } from '@luismlorenzana/uma-stage/place'
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, CircleGeometry, ConeGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter, PointLight, RepeatWrapping, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry,
  type BufferGeometry, type Object3D,
} from 'three'

/** Each quarter's walls and roofs. */
export const PAINT = {
  market: { front: '#fff0dc', roof: '#e09a78' }, hill: { front: '#d3dbea', roof: '#93a6c4' }, river: { front: '#cfe3e2', roof: '#86a9b2' }, works: { front: '#eca78a', roof: '#a87462' }, shore: { front: '#fff8ee', roof: '#86bccb' },
} as const
const SAND = ['#dcc79a', '#e4d1a6', '#d3bc8c', '#ead9b2']

type Stuff = Record<'wood' | 'metal' | 'stone' | 'accent' | 'sheet' | 'plain' | 'cloth' | 'leaf' | 'petals' | 'bulb' | 'shine', MeshStandardMaterial>
/** The drawn kit's own materials, by which of its pieces is made of them. */
const MADE_OF: Record<keyof Stuff, string> = { wood: 'crate', metal: 'lamp', stone: 'arch', accent: 'arch', sheet: 'sign', plain: 'stool', cloth: 'banner', leaf: 'bush', petals: 'flowers', bulb: 'lamp', shine: 'screen' }

const mesh = (shape: BufferGeometry, of: MeshStandardMaterial, x = 0, y = 0, z = 0): Mesh => { const m = new Mesh(shape, of); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; m.userData.static = true; return m }
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d), tube = (top: number, foot: number, h: number, sides = 8) => new CylinderGeometry(top, foot, h, sides), ball = (r: number) => new SphereGeometry(r, 8, 6)
const turned = <T extends Object3D>(o: T, x = 0, y = 0, z = 0): T => { o.rotation.set(x, y, z); return o }
const lit = (o: Object3D, power: number, reach: number, colour = '#ffd08a'): Object3D => { o.userData.lamp = { colour, power, reach } satisfies Lamp; return o }
const all = (...parts: Object3D[]): Group => { const g = new Group(); g.add(...parts); return g }
const row = (n: number, from: number, step: number, make: (x: number, i: number) => Object3D) => Array.from({ length: n }, (_, i) => make(from + i * step, i))
const wheel = (s: Stuff, r: number, x: number, z: number) => turned(mesh(tube(r, r, 0.1, 12), s.metal, x, r, z), Math.PI / 2)

/** The Farm's own things, by name. The places in `@farm/rules/world` ask for them. */
export const OWN: Record<string, (s: Stuff) => Object3D> = {
  /** Red below, cream above, and warm windows. */
  tram: (s) => all(mesh(box(6.6, 1.05, 1.7), s.plain, 0, 0.95), mesh(box(6.6, 0.16, 1.74), s.accent, 0, 1.5), mesh(box(6.6, 1.25, 1.66), s.sheet, 0, 2.15), mesh(box(6.9, 0.12, 1.8), s.metal, 0, 2.82), mesh(box(6.5, 0.14, 1.5), s.plain, 0, 2.94),
    ...[0.84, -0.84].flatMap((z) => row(5, -2.5, 1.25, (x, i) => mesh(box(i === 2 ? 0.8 : 0.95, i === 2 ? 1.75 : 0.8, 0.03), s.shine, x, i === 2 ? 1.7 : 2.2, z))), ...[-3.31, 3.31].map((x) => mesh(box(0.03, 0.8, 1.2), s.shine, x, 2.2)), ...[-2.1, 2.1].flatMap((x) => [wheel(s, 0.32, x, 0.7), wheel(s, 0.32, x, -0.7)]),
    turned(mesh(tube(0.03, 0.03, 1.3, 5), s.metal, 0.4, 3.45), 0, 0, 0.5), lit(mesh(ball(0.11), s.bulb, 3.36, 0.95, 0.5), 7, 7)),
  shelter: (s) => all(...[-1.7, 1.7].map((x) => mesh(box(0.1, 2.3, 0.1), s.metal, x, 1.15, -0.3)), mesh(box(3.8, 0.1, 1.2), s.plain, 0, 2.35, 0), mesh(box(3.4, 1.2, 0.04), s.shine, 0, 1.35, -0.34), mesh(box(2.6, 0.08, 0.42), s.wood, 0, 0.5, 0), ...[-1.1, 1.1].map((x) => mesh(box(0.08, 0.5, 0.36), s.metal, x, 0.25)), mesh(box(1, 0.36, 0.07), s.accent, 0, 2.66, 0.3)),
  /** A tall post with two faces. */
  clock: (s) => all(mesh(tube(1.05, 1.3, 0.5, 10), s.stone, 0, 0.25), mesh(tube(0.26, 0.4, 3.1, 8), s.stone, 0, 2), mesh(box(1.2, 1.2, 0.7), s.wood, 0, 4), ...[0.37, -0.37].map((z) => turned(mesh(tube(0.46, 0.46, 0.05, 18), s.bulb, 0, 4, z), Math.PI / 2)), mesh(box(0.06, 0.36, 0.04), s.metal, 0, 4.14, 0.42), mesh(box(0.26, 0.06, 0.04), s.metal, 0.1, 4, 0.42),
    mesh(new ConeGeometry(0.95, 0.7, 4), s.metal, 0, 4.92), mesh(tube(0.03, 0.03, 1.5, 5), s.metal, 0.75, 3), mesh(box(1.5, 0.08, 0.08), s.metal, 0.2, 3.72), mesh(tube(0.2, 0.26, 0.5, 8), s.accent, 0.75, 2.1)),
  /** With whatever came in. */
  cart: (s) => all(mesh(box(2.5, 0.14, 1.3), s.wood, 0, 0.72), ...[0.6, -0.6].map((z) => mesh(box(2.5, 0.32, 0.08), s.wood, 0, 0.94, z)), ...[-0.75, 0.75].flatMap((x) => [wheel(s, 0.42, x, 0.72), wheel(s, 0.42, x, -0.72)]), ...[-1.1, 1.1].map((x) => mesh(box(0.08, 1.7, 0.08), s.wood, x, 1.6, -0.55)), turned(mesh(box(2.7, 0.06, 1.7), s.cloth, 0, 2.45, 0), 0.22),
    ...row(4, -0.85, 0.57, (x, i) => mesh(ball(0.27), i % 2 ? s.petals : s.leaf, x, 0.98, 0.18)), ...row(3, -0.7, 0.7, (x, i) => mesh(box(0.5, 0.34, 0.42), i === 1 ? s.sheet : s.accent, x, 1.02, -0.3)), mesh(tube(0.15, 0.17, 0.42, 8), s.metal, 1.5, 0.21, 0.4)),
  mast: (s) => all(...[[-0.5, -0.4], [0.5, -0.4], [0, 0.5]].map(([x, z]) => turned(mesh(tube(0.04, 0.06, 5.2, 5), s.metal, x! / 2, 2.6, z! / 2), z! * 0.09, 0, -x! * 0.09)), ...[1, 2.1, 3.2, 4.2].map((y) => turned(mesh(new TorusGeometry(0.42 - y * 0.07, 0.03, 4, 6), s.metal, 0, y), Math.PI / 2)), mesh(tube(0.03, 0.03, 1.4, 5), s.metal, 0, 5.8), lit(mesh(ball(0.14), s.bulb, 0, 6.5), 5, 6)),
  dome: (s) => all(mesh(tube(2.7, 2.8, 0.9, 16), s.stone, 0, 0.45), mesh(new SphereGeometry(2.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), s.sheet, 0, 0.9), turned(mesh(new TorusGeometry(2.62, 0.1, 5, 14, Math.PI), s.metal, 0, 0.9), 0, 0.5), turned(mesh(tube(0.3, 0.36, 2.6, 8), s.metal, 0.9, 3.2, 1.4), 0.9, 0, -0.3)),
  telescope: (s) => all(...[0, 2.1, 4.2].map((a) => turned(mesh(tube(0.03, 0.04, 1.3, 5), s.wood, Math.sin(a) * 0.25, 0.62, Math.cos(a) * 0.25), Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35)), turned(mesh(tube(0.13, 0.09, 1.3, 8), s.accent, 0.05, 1.42, 0.05), 0.3, 0, -0.9)),
  boat: (s) => all(mesh(box(2.4, 0.42, 1.05), s.wood, 0, 0.12), ...[-1, 1].map((k) => turned(mesh(new ConeGeometry(0.74, 0.9, 4), s.wood, k * 1.6, 0.12), 0, Math.PI / 4, -k * Math.PI / 2)), mesh(box(2.2, 0.06, 0.8), s.sheet, 0, 0.34), ...[-0.6, 0.5].map((x) => mesh(box(0.26, 0.1, 1), s.plain, x, 0.42)), turned(mesh(box(2, 0.05, 0.08), s.accent, 0.2, 0.52, 0.3), 0, 0.3)),
  chimney: (s) => all(mesh(tube(0.42, 0.62, 4.4, 10), s.stone, 0, 2.2), mesh(tube(0.52, 0.52, 0.24, 10), s.metal, 0, 4.3), mesh(tube(0.34, 0.34, 0.06, 10), s.bulb, 0, 4.44)),
  /** A furnace mouth, warm at any hour. */
  furnace: (s) => all(mesh(box(2.3, 1.7, 1.3), s.stone, 0, 0.85), mesh(box(2.5, 0.2, 1.5), s.metal, 0, 1.78), lit(mesh(box(0.95, 0.75, 0.06), s.bulb, 0, 0.72, 0.66), 12, 7, '#ff9a4a'), mesh(box(1.2, 0.12, 0.2), s.metal, 0, 0.3, 0.74), mesh(box(1.2, 0.12, 0.2), s.metal, 0, 1.18, 0.7), mesh(tube(0.24, 0.28, 0.9, 8), s.metal, 0.6, 2.3, -0.2)),
  pots: (s) => all(...([[0, 0, s.accent], [0.36, 0.14, s.plain], [-0.34, 0.1, s.leaf], [0.1, 0.4, s.sheet]] as const).map(([x, z, of]) => all(mesh(tube(0.15, 0.13, 0.28, 9), s.metal, x, 0.14, z), mesh(tube(0.13, 0.13, 0.03, 9), of, x, 0.29, z)))),
  lighthouse: (s) => all(mesh(tube(1.7, 2.2, 1, 12), s.stone, 0, 0.3), ...[0, 1, 2, 3].map((i) => mesh(tube(1.2 - i * 0.16, 1.36 - i * 0.16, 2, 12), i % 2 ? s.plain : s.sheet, 0, 1.8 + i * 2)), mesh(tube(1, 1, 0.14, 12), s.metal, 0, 8.9), lit(mesh(tube(0.5, 0.5, 0.9, 8), s.bulb, 0, 9.4), 18, 16), mesh(new ConeGeometry(0.8, 0.8, 10), s.plain, 0, 10.3)),
  parasol: (s) => all(mesh(tube(0.04, 0.04, 2.3, 6), s.wood, 0, 1.15), mesh(new ConeGeometry(1.35, 0.6, 8), s.cloth, 0, 2.3), mesh(ball(0.07), s.accent, 0, 2.64)),
  towel: (s) => all(mesh(box(0.8, 0.03, 1.6), s.plain, 0, 0.02), mesh(box(0.8, 0.035, 0.24), s.sheet, 0, 0.02, 0.5), mesh(box(0.5, 0.1, 0.3), s.sheet, 0, 0.07, -0.6)),
  radioset: (s) => all(mesh(box(0.72, 0.42, 0.28), s.wood, 0, 0.21), mesh(box(0.28, 0.16, 0.02), s.shine, 0.14, 0.27, 0.15), turned(mesh(tube(0.11, 0.11, 0.02, 10), s.sheet, -0.18, 0.23, 0.15), Math.PI / 2), mesh(box(0.05, 0.05, 0.05), s.accent, 0.07, 0.1, 0.16), mesh(box(0.05, 0.05, 0.05), s.accent, 0.22, 0.1, 0.16)),
  /** With a little roof, and a lamp hung over it. */
  well: (s) => all(mesh(new CylinderGeometry(1.3, 1.45, 0.85, 14, 1, true), s.stone, 0, 0.42), turned(mesh(new TorusGeometry(1.3, 0.16, 5, 14), s.stone, 0, 0.88), Math.PI / 2), mesh(tube(1.2, 1.2, 0.04, 14), s.metal, 0, 0.3), ...[-1.25, 1.25].map((x) => mesh(box(0.16, 2.6, 0.16), s.wood, x, 1.9)), mesh(box(2.9, 0.12, 0.12), s.wood, 0, 2.5), turned(mesh(box(3.2, 0.1, 1.2), s.wood, 0, 3.32, 0.46), 0.6), turned(mesh(box(3.2, 0.1, 1.2), s.wood, 0, 3.32, -0.46), -0.6),
    mesh(tube(0.025, 0.025, 0.9, 5), s.metal, 0, 2.05), lit(mesh(tube(0.13, 0.13, 0.28, 6), s.bulb, 0, 1.55), 9, 8)),
  train: (s) => all(mesh(box(5.6, 1.5, 2), s.sheet, 0, 1.6), mesh(box(5.6, 0.5, 2.04), s.plain, 0, 0.7), mesh(box(5.6, 0.24, 1.7), s.metal, 0, 2.45), ...row(4, -2, 1.33, (x) => mesh(box(0.95, 0.65, 0.04), s.shine, x, 1.8, 1.01)), mesh(box(5.6, 0.08, 0.04), s.accent, 0, 1.14, 1.03)),
}

function sand(): MeshStandardMaterial {
  const c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = c.height = 64
  for (let i = 0, n = 9; i < 64 * 64; i++) { n = (n * 1664525 + 1013904223) >>> 0; g.fillStyle = SAND[(n >>> 24) % 23 === 0 ? 3 : (n >>> 20) % 3]!; g.fillRect(i % 64, Math.floor(i / 64), 1, 1) }
  const map = new CanvasTexture(c); map.magFilter = map.minFilter = NearestFilter; map.generateMipmaps = false; map.colorSpace = SRGBColorSpace; map.wrapS = map.wrapT = RepeatWrapping
  const m = new MeshStandardMaterial({ map, roughness: 1 }); m.name = 'floor-sand'; m.userData.original = true
  return m
}

/** The kit a place asks for by its quarter's name. */
export function cityKit(quarter: string): PlaceKit {
  const drawn = drawnKit('city'), paint = PAINT[quarter as keyof typeof PAINT] ?? PAINT.market, stuff: Partial<Stuff> = {}
  let beach: MeshStandardMaterial | undefined
  const painted = <T extends Object3D>(o: T): T => { o.traverse((one) => { const m = (one as Mesh).material as MeshStandardMaterial | undefined; if (m?.name === 'front') m.color.set(paint.front); if (m?.name === 'roof') m.color.set(paint.roof) }); return o }
  const made = new Proxy(stuff, { get(have, name: keyof Stuff) {
    if (!have[name]) drawn.piece(MADE_OF[name]).traverse((o) => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m?.name === name) have[name] = m })
    return have[name]
  } }) as Stuff
  return {
    ...drawn, id: quarter, names: { floors: [...drawn.names.floors, 'sand'], pieces: [...drawn.names.pieces, ...Object.keys(OWN)] },
    floor: (name) => (name === 'sand' ? (beach ??= sand()) : drawn.floor(name)),
    piece: (name) => (Object.hasOwn(OWN, name) ? OWN[name]!(made) : drawn.piece(name)),
    building: (spec) => painted(drawn.building(spec)),
    dispose() { beach?.map?.dispose(); beach?.dispose(); drawn.dispose() },
  }
}

/** You. Nobody ever draws the Mayor, so what goes through the city is your lantern, at the height of the hand that has it. */
export function yourLantern(): PlaceFigure {
  const root = new Group(), hand = new Group(), hang = new Group(), brass = new MeshStandardMaterial({ color: '#c9923c', roughness: 0.35, metalness: 0.55, emissive: '#5a3408' }), flame = new MeshBasicMaterial({ color: '#ffe2a0' }), glass = new MeshStandardMaterial({ color: '#fff0c8', emissive: '#ffb84a', emissiveIntensity: 1.1, transparent: true, opacity: 0.5, depthWrite: false })
  const c = document.createElement('canvas'), g = c.getContext('2d')!
  c.width = c.height = 64
  const soft = g.createRadialGradient(32, 32, 2, 32, 32, 32); soft.addColorStop(0, 'rgba(255,214,130,.9)'); soft.addColorStop(0.4, 'rgba(255,190,90,.32)'); soft.addColorStop(1, 'rgba(255,170,70,0)')
  g.fillStyle = soft; g.fillRect(0, 0, 64, 64)
  const map = new CanvasTexture(c), halo = new Sprite(new SpriteMaterial({ map, blending: AdditiveBlending, depthWrite: false, transparent: true })), pool = new Mesh(new CircleGeometry(1.15, 24), new MeshBasicMaterial({ map, blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 })), light = new PointLight('#ffc46a', 2, 6, 2)
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.03; halo.scale.setScalar(1.7); halo.position.y = -0.42; light.position.y = -0.3
  const part = (shape: BufferGeometry, of: MeshStandardMaterial | MeshBasicMaterial, y: number) => { const m = new Mesh(shape, of); m.position.y = y; m.castShadow = of === brass; return m }
  hang.add(turned(part(new TorusGeometry(0.17, 0.022, 6, 14, Math.PI), brass, -0.08), 0, 0), part(new ConeGeometry(0.25, 0.17, 6), brass, -0.15), part(new CylinderGeometry(0.19, 0.19, 0.4, 6), glass, -0.42), part(new SphereGeometry(0.085, 8, 6), flame, -0.42), part(new CylinderGeometry(0.23, 0.25, 0.09, 6), brass, -0.66), halo, light)
  hand.add(hang); hand.position.y = 1.28; root.add(hand, pool)
  let clock = 0, swing = 0
  return {
    root, height: 1.3,
    update(seconds, _faces, moving) {
      clock += seconds
      swing += ((moving ? 1 : 0.18) - swing) * Math.min(1, seconds * 5)
      hang.rotation.z = Math.sin(clock * (moving ? 8 : 1.7)) * 0.24 * swing
      hand.position.y = 1.28 + (moving ? Math.abs(Math.sin(clock * 8)) * 0.05 : Math.sin(clock * 1.7) * 0.015)
      flame.color.setHSL(0.115, 1, 0.8 + Math.sin(clock * 11) * 0.04)
    },
    // Barely a glow at noon, and the warmest thing in the street once it's dark.
    lift(level) { light.intensity = 1 + level * 22; halo.material.opacity = 0.35 + level * 1.4; pool.material.opacity = 0.12 + level * 1.3 },
    dispose() { root.traverse((o) => { (o as Mesh).geometry?.dispose() }); for (const m of [brass, flame, glass, halo.material, pool.material]) m.dispose(); map.dispose(); light.dispose() },
  }
}
