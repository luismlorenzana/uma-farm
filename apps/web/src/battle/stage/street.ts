// The Hollow's street, drawn in code: the grey mirror of a market street, with the real city hanging upside down above it.
// Everything has its true colours all along. The shader takes them away except inside the lantern's circle, so the colour
// follows the light, and a won street floods with it.
import type { LookScene, SceneLight } from '@luismlorenzana/uma-stage/look'
import * as rpg from '@farm/rules/battle'
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3, Vector4, type BufferGeometry, type Texture,
} from 'three'

/** Where the lantern is, how far its colour reaches, how much of the whole street has its colour back, and the places that
 * keep theirs: lamps you've lit and spots you've won, as x, z and how wide. */
export interface Reveal { at: { value: Vector3 }; radius: { value: number }; flood: { value: number }; pools: { value: Vector4[] } }
const POOLS = 5
export const newReveal = (): Reveal => ({ at: { value: new Vector3() }, radius: { value: 3 }, flood: { value: 0 }, pools: { value: Array.from({ length: POOLS }, () => new Vector4()) } })

/** How far the lantern's colour reaches on the street (HR3): lowered you see in grey, raised in colour, half as far in Shade's half. */
export const colourReach = (half: rpg.Element | null, raised: boolean): number => (raised ? rpg.reachHere(half, rpg.NUMBERS.streets.reach.raised) : 0)
/** Takes a material's colour away except where the lantern reaches. */
export function inTheHollow<M extends MeshStandardMaterial | MeshBasicMaterial>(material: M, reveal: Reveal): M {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uLamp: reveal.at, uReach: reveal.radius, uFlood: reveal.flood, uPools: reveal.pools })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHollow;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 hollowAt = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          hollowAt = instanceMatrix * hollowAt;
        #endif
        vHollow = (modelMatrix * hollowAt).xyz;`)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHollow; uniform vec3 uLamp; uniform float uReach, uFlood; uniform vec4 uPools[' + POOLS + ']; float hollowLit, hollowEdge;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float away = distance(vHollow * vec3(1.0, 0.62, 0.74), uLamp * vec3(1.0, 0.62, 0.74));
        hollowLit = max(uFlood, 1.0 - smoothstep(uReach - 0.12, uReach, away));
        hollowEdge = (1.0 - uFlood) * smoothstep(uReach - 0.16, uReach - 0.05, away) * (1.0 - smoothstep(uReach - 0.05, uReach + 0.03, away));
        for (int i = 0; i < ${POOLS}; i++) if (uPools[i].z > 0.0) {
          float far = distance(vec3(vHollow.x, vHollow.y * 0.62, vHollow.z * 0.74), vec3(uPools[i].x, 0.6, uPools[i].y * 0.74));
          hollowLit = max(hollowLit, 1.0 - smoothstep(uPools[i].z - 0.12, uPools[i].z, far));
        }
        float grey = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
        diffuseColor.rgb = mix(vec3(mix(grey, 0.2, 0.4)) * vec3(0.97, 0.96, 1.02), diffuseColor.rgb, hollowLit);`)
      .replace('#include <opaque_fragment>', 'outgoingLight += hollowEdge * vec3(1.0, 0.72, 0.36);\n#include <opaque_fragment>')
  }
  return material
}

const canvas = (width: number, height: number, draw: (g: CanvasRenderingContext2D) => void): CanvasTexture => {
  const c = document.createElement('canvas')
  c.width = width; c.height = height
  draw(c.getContext('2d')!)
  const texture = new CanvasTexture(c)
  texture.colorSpace = SRGBColorSpace; texture.anisotropy = 4
  return texture
}
const seeded = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
const INK = '#2a272d'

type Shop = { wall: string; roof: string; shop: string; stripes: string }
const SHOPS: readonly Shop[] = [
  { wall: '#e9c9a0', roof: '#a5563f', shop: '#2f7f78', stripes: '#f6f3ec' }, { wall: '#d98f6c', roof: '#5b4a5e', shop: '#c8433f', stripes: '#ffe3ae' },
  { wall: '#f0dfb8', roof: '#7c8a55', shop: '#7a4f8f', stripes: '#f3c6dd' }, { wall: '#9fb8b0', roof: '#4c5f74', shop: '#e08a34', stripes: '#fff3d6' },
  { wall: '#e7b7a4', roof: '#8a4b52', shop: '#3f6fb0', stripes: '#f6f3ec' }, { wall: '#cdbf95', roof: '#6b5a45', shop: '#4f8f57', stripes: '#f7e08c' },
]
/** How each region of the Hollow is dressed (docs/night.md, "The regions"): its fronts, its bunting and a tint on its paving. All
 * drawn here, in code, and all grey until the lantern reaches it. The home crossing's is the market street it always was. */
interface Look { shops: readonly Shop[]; flags: readonly string[]; ground: string }
const LOOKS: Record<rpg.RegionId, Look> = {
  well: { shops: SHOPS, flags: ['#f0649b', '#fff0b8', '#8f7bf0', '#ff8f2e', '#e33f49', '#ffd24a'], ground: '#ffffff' },
  'storm-steel': { shops: [{ wall: '#c9c6c0', roof: '#3e4a63', shop: '#2c3e66', stripes: '#e9d48a' }, { wall: '#a9b2bf', roof: '#4b5bd6', shop: '#6f7f95', stripes: '#e4ecf5' }, { wall: '#d8d2c4', roof: '#2f3442', shop: '#8a6d2f', stripes: '#ffe26a' }], flags: ['#4b5bd6', '#ffe26a', '#e4ecf5', '#6f7f95'], ground: '#dfe3ea' },
  'tide-dream': { shops: [{ wall: '#9fc7c9', roof: '#2f5d73', shop: '#8e63c9', stripes: '#f6c9ec' }, { wall: '#d7e6df', roof: '#1f7f9e', shop: '#1f4f66', stripes: '#a8f0ea' }, { wall: '#b9b3d8', roof: '#4b3f6e', shop: '#2f8f8a', stripes: '#fdf3e0' }], flags: ['#1f7f9e', '#a8f0ea', '#8e63c9', '#f6c9ec'], ground: '#d3e6e4' },
  'flame-radiance': { shops: [{ wall: '#e8c48f', roof: '#9c3b23', shop: '#d6a126', stripes: '#fff4c4' }, { wall: '#f0d9b0', roof: '#6b2f1e', shop: '#cf4322', stripes: '#ffb13d' }, { wall: '#d9a878', roof: '#3f2a26', shop: '#8f2f56', stripes: '#ffd98f' }], flags: ['#cf4322', '#ffb13d', '#d6a126', '#fff4c4'], ground: '#f2e2c8' },
  'shade-frost': { shops: [{ wall: '#e6eef2', roof: '#3b3f5c', shop: '#43376f', stripes: '#b9e6f5' }, { wall: '#cfd9e2', roof: '#2a2f45', shop: '#6fb4d8', stripes: '#eefcff' }, { wall: '#dcd6e8', roof: '#4a3f63', shop: '#3b5f7a', stripes: '#b69cf2' }], flags: ['#6fb4d8', '#eefcff', '#43376f', '#b69cf2'], ground: '#eef4fa' },
  'gale-thorn': { shops: [{ wall: '#cfe0b4', roof: '#3f6b45', shop: '#8f2f56', stripes: '#d6f7c8' }, { wall: '#e9dcb4', roof: '#5a7d3a', shop: '#3fa57c', stripes: '#f1a7c4' }, { wall: '#d6c7d9', roof: '#4b5f2f', shop: '#7fc25a', stripes: '#fff0b8' }], flags: ['#3fa57c', '#d6f7c8', '#8f2f56', '#7fc25a', '#f1a7c4'], ground: '#dfead0' },
  deep: { shops: [{ wall: '#a9a39a', roof: '#4a4450', shop: '#6a5f7a', stripes: '#d9c9a3' }, { wall: '#bdb6aa', roof: '#3a3640', shop: '#7a6a4f', stripes: '#c9c3d8' }], flags: ['#d9c9a3', '#c9c3d8', '#8f8aa3'], ground: '#d6d0cc' },
}
/** One shopfront: windows with lead crosses, an awning and a door. */
const front = (shop: Shop, floors: number, seed: number) => canvas(512, 256 + floors * 128, g => {
  const random = seeded(seed), h = 256 + floors * 128
  g.fillStyle = shop.wall; g.fillRect(0, 0, 512, h)
  g.fillStyle = 'rgba(60,40,50,.12)'; for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 * 32; x < 512; x += 64) if (random() < 0.4) g.fillRect(x, y, 60, 28)
  g.fillStyle = shop.roof; g.fillRect(0, 0, 512, 26); g.fillStyle = INK; g.fillRect(0, 26, 512, 7)
  for (let floor = 0; floor < floors; floor++) for (let i = 0; i < 3; i++) {
    const x = 46 + i * 152, y = 56 + floor * 128, lit = random() < 0.45
    g.fillStyle = INK; g.fillRect(x - 7, y - 7, 114, 98)
    g.fillStyle = lit ? '#ffd98f' : '#7f9db0'; g.fillRect(x, y, 100, 84)
    g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(x, y + 84); g.lineTo(x + 60, y); g.lineTo(x + 84, y); g.lineTo(x + 24, y + 84); g.fill()
    g.fillStyle = INK; g.fillRect(x + 47, y, 6, 84); g.fillRect(x, y + 38, 100, 6)
    if (random() < 0.5) { g.fillStyle = '#7a4f38'; g.fillRect(x - 8, y + 84, 116, 16); for (let k = 0; k < 9; k++) { g.fillStyle = ['#e0476a', '#ffd75e', '#f39ad0', '#ff8a4d'][Math.floor(random() * 4)]!; g.beginPath(); g.arc(x + k * 13, y + 82 - random() * 8, 8, 0, 7); g.fill() } }
  }
  const y = h - 218
  g.fillStyle = shop.shop; g.fillRect(16, y, 480, 218); g.fillStyle = INK
  g.fillRect(34, y + 70, 262, 118); g.fillRect(330, y + 62, 128, 156)
  g.fillStyle = '#ffdf9e'; g.fillRect(42, y + 78, 246, 102); g.fillStyle = '#b9cfd4'; g.fillRect(340, y + 72, 108, 92)
  for (let k = 0; k < 6; k++) { g.fillStyle = ['#e08a34', '#c8433f', '#4f8f57', '#7ea2ff'][k % 4]!; g.fillRect(52 + k * 39, y + 128 + (k % 2) * 12, 30, 52 - (k % 2) * 12) }
  g.fillStyle = INK; g.fillRect(162, y + 78, 6, 102); g.fillRect(340, y + 160, 108, 6)
  for (let k = 0; k < 12; k++) { g.fillStyle = k % 2 ? shop.stripes : shop.shop; g.beginPath(); g.moveTo(8 + k * 41.5, y - 14); g.lineTo(49.5 + k * 41.5, y - 14); g.lineTo(49.5 + k * 41.5, y + 44); g.arc(28.7 + k * 41.5, y + 44, 20.7, 0, Math.PI); g.fill() }
  g.fillStyle = INK; g.fillRect(4, y - 20, 504, 8)
})
/** The road: paving, a kerb and the tram's rails, 12 units along and 24 across. */
const road = () => canvas(768, 1536, g => {
  const random = seeded(5), u = 64
  g.fillStyle = '#c9b28e'; g.fillRect(0, 0, 768, 1536)
  for (let y = 0; y < 24; y++) for (let x = 0; x < 6; x++) { g.fillStyle = ['#d6c09b', '#c4ab86', '#cdb792', '#bda37e'][Math.floor(random() * 4)]!; g.fillRect(x * 128 + (y % 2) * 64 + 2, y * u + 2, 124, u - 4); if (y % 2) g.fillRect(-64 + 2, y * u + 2, 124, u - 4) }
  g.fillStyle = '#8b7f86'; g.fillRect(0, 10 * u, 768, 6.2 * u)
  for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { g.fillStyle = ['#948893', '#867b84', '#8d818b'][Math.floor(random() * 3)]!; g.fillRect(x * 64 + (y % 2) * 32, 10 * u + y * 33 + 2, 60, 29) }
  for (const y of [11.3, 14.3]) { g.fillStyle = '#4a4450'; g.fillRect(0, y * u, 768, 15); g.fillStyle = '#d9d4cc'; g.fillRect(0, y * u + 4, 768, 4) }
  g.fillStyle = '#efe4cc'; for (const y of [9.8, 16.1]) g.fillRect(0, y * u, 768, 14)
  g.fillStyle = INK; for (const y of [10.05, 16.05]) g.fillRect(0, y * u, 768, 4)
})
/** The real city, the right way up in its own world, so upside down in this one. Its lights are still on. */
const above = () => canvas(2048, 512, g => {
  const random = seeded(11)
  for (const [tone, low, high] of [['rgba(94,92,100,.55)', 300, 500], ['rgba(74,72,80,.85)', 190, 400]] as const) for (let x = -20; x < 2048;) {
    const w = 50 + random() * 90, h = low + random() * (high - low)
    g.fillStyle = tone; g.fillRect(x, 0, w - 4, h)
    for (let wy = 14; wy < h - 20; wy += 26) for (let wx = 10; wx < w - 18; wx += 20) if (random() < 0.3) { g.fillStyle = random() < 0.8 ? 'rgba(255,206,122,.95)' : 'rgba(255,150,110,.9)'; g.fillRect(x + wx, wy, 9, 13) }
    x += w
  }
})
const striped = (hue: string) => canvas(128, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff7e6' : hue; g.fillRect(i * 16, 0, 16, 64) } })
const tramSide = () => canvas(1024, 312, g => {
  g.fillStyle = '#d8403c'; g.fillRect(0, 0, 1024, 312); g.fillStyle = '#f3e3c0'; g.fillRect(0, 26, 1024, 150); g.fillStyle = INK; g.fillRect(0, 20, 1024, 7); g.fillRect(0, 176, 1024, 7)
  for (let i = 0; i < 7; i++) { const x = 34 + i * 140; g.fillStyle = INK; g.fillRect(x - 6, 40, 122, 124); g.fillStyle = i % 3 ? '#9fc0cc' : '#ffdf9e'; g.fillRect(x, 46, 110, 112); g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.moveTo(x, 158); g.lineTo(x + 60, 46); g.lineTo(x + 86, 46); g.lineTo(x + 26, 158); g.fill() }
  g.fillStyle = '#ffd98f'; g.fillRect(380, 208, 264, 56); g.fillStyle = INK; for (const x of [40, 470, 900]) g.fillRect(x, 276, 90, 36)
})
/** The three things on tonight's list, as paper cut-outs. */
const lostThing = (what: rpg.Lost) => canvas(128, 128, g => {
  const path = { key: 'M42 24a22 22 0 1 0 6 42l36 38 14-14-8-8 8-9-10-10-8 8-14-15a22 22 0 0 0-24-32zm-2 14a8 8 0 1 1 0 16 8 8 0 0 1 0-16z', watch: 'M54 14h20v12h-20zM64 28a40 40 0 1 1 0 80 40 40 0 0 1 0-80zm0 12a28 28 0 1 0 0 56 28 28 0 0 0 0-56zm-4 8h8v18l12 8-5 7-15-10z', letter: 'M14 34h100v64H14zM22 42l42 30 42-30z' }[what]
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 12; g.stroke(new Path2D(path)); g.fillStyle = { key: '#ffd24a', watch: '#ffe3ae', letter: '#fff7e6' }[what]; g.fill(new Path2D(path), 'evenodd')
})
/** A side door: a gap in the wall with warm light through it, and a step (docs/night.md, "The night's extras"). */
const sideDoor = () => canvas(192, 320, g => {
  g.fillStyle = INK; g.fillRect(10, 10, 172, 300)
  const warm = g.createLinearGradient(0, 30, 0, 300); warm.addColorStop(0, '#ffe3ae'); warm.addColorStop(1, '#ffb352')
  g.fillStyle = warm; g.fillRect(30, 30, 132, 262)
  g.fillStyle = INK; g.fillRect(30, 292, 132, 12); g.fillRect(118, 150, 14, 14)
})
const wallGlass = (hue: string) => canvas(256, 376, g => {
  g.fillStyle = INK; g.beginPath(); g.moveTo(8, 368); g.lineTo(8, 130); g.quadraticCurveTo(8, 8, 128, 8); g.quadraticCurveTo(248, 8, 248, 130); g.lineTo(248, 368); g.fill()
  g.save(); g.clip(); const random = seeded(9)
  for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { const j = () => random() * 22 - 11; g.fillStyle = random() < 0.6 ? hue : ['#ffd98f', '#fff0d0', '#ffb08a'][Math.floor(random() * 3)]!; g.beginPath(); g.moveTo(22 + x * 72 + j(), 20 + y * 70); g.lineTo(84 + x * 72, 24 + y * 70 + j()); g.lineTo(80 + x * 72 + j(), 82 + y * 70); g.lineTo(26 + x * 72, 78 + y * 70 + j()); g.fill() }
  g.restore()
})
const glow = () => canvas(128, 128, g => { const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64); fade.addColorStop(0, 'rgba(255,214,140,.95)'); fade.addColorStop(0.35, 'rgba(255,190,100,.35)'); fade.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = fade; g.fillRect(0, 0, 128, 128) })
export const glowTexture = glow

export const LIGHT: SceneLight = {
  key: { colour: '#fff4e2', intensity: 1.7, from: [-9, 15, 13], to: [0, 0, 0], box: 16 },
  hemi: { sky: '#d9dbe6', ground: '#8a8288', intensity: 1.5 },
  sky: ['#85838a'], fog: { colour: '#918f96', density: 0.017 }, exposure: 1,
  post: { ao: false, contrast: 1.06, saturation: 1.06, split: 0, vignette: 0.3, aberration: 0.0012, bloomStrength: 0.32, bloomThreshold: 0.86, bloomRadius: 0.5, aperture: 0.0011, maxblur: 0.006 },
  rim: { strength: 0, dir: [1, 1], colour: '#ffffff' },
}

/** Things that stop you walking: x, z and how wide. */
export const OBSTACLES: readonly (readonly [number, number, number])[] = [[-18.6, 0.3, 1.1], [-14.2, 2.1, 1], [-13.8, -1.5, 0.8], [-9.3, 0.2, 1.2], [-7.4, -2.2, 0.9]]

export interface Street {
  root: Group
  animate(t: number): void
  /** Moves whatever's standing here out of the way of a fight, or puts it all back. */
  clear(x: number | null): void
  /** Sends the tram on its way, 0 to 1. */
  leave(k: number): void
  /** Takes away whatever stands here: one of Thorn's roots, withered. */
  drop(at: rpg.Spot): void
  /** Lights the lamp at the end. */
  light(on: boolean): void
  /** What only a raised lantern finds, 0 hidden to 1 shown: the thing on the ground and the glass in the wall. */
  show(lost: number, glass: number, door?: number): void
  dispose(): void
}
/** What's in this street tonight, for the stage. */
export interface Tonight { find: rpg.Spot | null; lost: rpg.Lost | null; glass: rpg.Spot | null; hue: string; lit: boolean; door?: rpg.Spot | null; region?: rpg.RegionId }
/** Which of its region's four a street is, from 1, so each looks a little different from the last. */
const turnOf = (plan: rpg.StreetPlan, region: rpg.RegionId) => rpg.REGIONS[region].streets.findIndex(one => one.id === plan.id) + 1
/** A street to walk (`plan`), or the one behind a story's fight, dressed as its region. */
export function buildStreet(reveal: Reveal, plan?: rpg.StreetPlan, tonight?: Tonight, region: rpg.RegionId = tonight?.region ?? 'well'): Street {
  const root = new Group(), made: { dispose(): void }[] = [], textures: Texture[] = [], props: { group: Group; x: number }[] = [], look = LOOKS[region], shift = rpg.REGION_IDS.indexOf(region) * 3
  // The first street runs behind the fight. A region's streets run from where you come in to the lamp.
  const [start, end, turn] = plan ? [-16, plan.length + 18, turnOf(plan, region)] : [-50, 22, 0], middle = plan ? plan.length / 2 : -14
  let into = root
  /** Something that can step aside. */
  const prop = (px: number, pz: number, build: () => void) => { into = new Group(); into.position.set(px, 0, pz); build(); root.add(into); props.push({ group: into, x: px }); into = root }
  const solid = (colour: string) => { const m = inTheHollow(new MeshStandardMaterial({ color: colour, roughness: 0.95 }), reveal); made.push(m); return m }
  const painted = (map: Texture, more = {}) => { textures.push(map); const m = inTheHollow(new MeshStandardMaterial({ map, roughness: 0.95, ...more }), reveal); made.push(m); return m }
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, x: number, y: number, z: number, turn = 0) => {
    const mesh = new Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.y = turn; mesh.castShadow = mesh.receiveShadow = true; made.push(geometry); into.add(mesh); return mesh
  }
  const paving = road(), wide = plan ? Math.ceil((plan.length + 60) / 12) * 12 : 96
  paving.wrapS = paving.wrapT = RepeatWrapping; paving.repeat.set(wide / 12, 1)
  const ground = add(new PlaneGeometry(wide, 24), painted(paving, { color: look.ground }), middle, 0, 0)
  ground.rotation.x = -Math.PI / 2; ground.castShadow = false

  // The row of shops behind, and a gap where a side street goes off.
  const plaster = solid('#b9a48c')
  let x: number = start
  for (let n = 0; x < end; n++) {
    const i = n + turn * 7 + shift, shop = look.shops[(i * 5 + 2) % look.shops.length]!, floors = 1 + (i * 7) % 3, w = 5.2 + (i % 3) * 0.5, h = (256 + floors * 128) / 512 * w
    const face = painted(front(shop, floors, i + 3)), top = solid(shop.roof), back = -8.6 - (i % 2) * 0.3
    add(new BoxGeometry(w, h, 4), plaster, x + w / 2, h / 2, back)
    add(new PlaneGeometry(w, h), face, x + w / 2, h / 2, back + 2.01).castShadow = false
    const roof = add(new CylinderGeometry(0, w * 0.72, 1.7, 4), top, x + w / 2, h + 0.85, -8.8)
    roof.rotation.y = Math.PI / 4; roof.scale.z = 0.7
    x += w + (i % 4 === 3 ? 1.7 : 0.08)
  }
  // Street things, in bright colours nobody can see until the light reaches them.
  const wood = solid('#a9713f'), iron = solid('#3d3a44'), red = solid('#d8403c'), leaf = solid('#5f9a4e'), cream = solid('#f3e3c0')
  const fruit = [solid('#ff8f2e'), solid('#e33f49'), solid('#ffd24a')], bloom = [solid('#f0649b'), solid('#fff0b8'), solid('#8f7bf0')]
  const lampGlass = new MeshBasicMaterial({ color: '#c9c7cc' }); made.push(inTheHollow(lampGlass, reveal))
  const crate = (px: number, pz: number, kind: number) => prop(px, pz, () => {
    add(new BoxGeometry(1.3, 0.62, 0.9), wood, 0, 0.31, 0, 0.15 * (kind - 1))
    const balls = new InstancedMesh(new IcosahedronGeometry(0.15, 1), fruit[kind]!, 18), at = new Matrix4(); made.push(balls.geometry)
    for (let k = 0; k < 18; k++) balls.setMatrixAt(k, at.makeTranslation(-0.48 + (k % 6) * 0.19, 0.68 + (k % 2) * 0.07, -0.26 + Math.floor(k / 6) * 0.25))
    balls.castShadow = true; balls.frustumCulled = false; into.add(balls)
  })
  const planter = (px: number, pz: number, k: number) => prop(px, pz, () => {
    add(new CylinderGeometry(0.62, 0.46, 0.72, 8), cream, 0, 0.36, 0)
    add(new IcosahedronGeometry(0.68, 1), leaf, 0, 1.02, 0)
    const petals = new InstancedMesh(new IcosahedronGeometry(0.13, 0), bloom[k]!, 14), at = new Object3D(); made.push(petals.geometry)
    for (let n = 0; n < 14; n++) { const a = n * 2.4, r = 0.66; at.position.set(Math.cos(a) * r * 0.9, 1.05 + Math.sin(n * 1.7) * 0.42, Math.sin(a) * r * 0.9); at.updateMatrix(); petals.setMatrixAt(n, at.matrix) }
    petals.frustumCulled = false; into.add(petals)
  })
  const postbox = (px: number, pz: number) => prop(px, pz, () => { add(new CylinderGeometry(0.34, 0.34, 1.35, 12), red, 0, 0.7, 0); add(new CylinderGeometry(0.42, 0.42, 0.16, 12), red, 0, 1.42, 0) })
  const cloths = ['#e0476a', '#4f8f57', '#3f6fb0', '#e08a34'].map(hue => painted(striped(hue)))
  /** A market stall: a counter of fruit under a striped awning. */
  const stall = (px: number, pz: number, k: number) => prop(px, pz, () => {
    add(new BoxGeometry(3, 0.9, 1.2), wood, 0, 0.45, 0); add(new BoxGeometry(3.1, 0.08, 1.3), cream, 0, 0.94, 0)
    for (const lx of [-1.45, 1.45]) add(new CylinderGeometry(0.05, 0.05, 2.5, 6), iron, lx, 1.25, -0.55)
    const awning = add(new BoxGeometry(3.5, 0.07, 1.9), cloths[k % cloths.length]!, 0, 2.42, -0.05); awning.rotation.x = 0.24
    for (const [n, tone] of fruit.entries()) {
      const heap = new InstancedMesh(new IcosahedronGeometry(0.14, 1), tone, 12), at = new Matrix4(); made.push(heap.geometry)
      for (let b = 0; b < 12; b++) heap.setMatrixAt(b, at.makeTranslation(-1.2 + n * 0.98 + (b % 4) * 0.2, 1.08 + (b > 7 ? 0.14 : 0), -0.3 + (b % 3) * 0.24))
      heap.castShadow = true; heap.frustumCulled = false; into.add(heap)
    }
  })
  /** A café table under a parasol, with its chairs pushed back. */
  const table = (px: number, pz: number, k: number) => prop(px, pz, () => {
    add(new CylinderGeometry(0.62, 0.62, 0.07, 14), cream, 0, 0.8, 0); add(new CylinderGeometry(0.05, 0.05, 2.7, 6), iron, 0, 1.35, 0); add(new CylinderGeometry(0.04, 1.35, 0.55, 8), cloths[k % cloths.length]!, 0, 2.72, 0)
    for (const [cx, cz, a] of [[-0.95, 0.2, 0.3], [0.85, -0.4, 2.6]] as const) { add(new BoxGeometry(0.44, 0.07, 0.44), wood, cx, 0.5, cz, a); add(new BoxGeometry(0.44, 0.5, 0.06), wood, cx + Math.sin(a) * -0.2, 0.78, cz + Math.cos(a) * -0.2, a); add(new BoxGeometry(0.34, 0.5, 0.34), iron, cx, 0.24, cz, a) }
  })
  const candle = new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.55 }), flame6 = glow(); textures.push(flame6); candle.map = flame6; made.push(candle)
  /** A tram that stopped here, with nobody in it. */
  let car: { group: Group; from: number } | null = null
  const tram = (px: number, pz: number) => { prop(px, pz, () => {
    const side = painted(tramSide())
    add(new BoxGeometry(8.2, 2.5, 2.1), red, 0, 1.62, 0); add(new PlaneGeometry(8.2, 2.5), side, 0, 1.62, 1.06).castShadow = false
    add(new BoxGeometry(7.7, 0.24, 1.8), cream, 0, 2.98, 0); add(new BoxGeometry(7, 0.36, 1.7), iron, 0, 0.24, 0); add(new BoxGeometry(2.2, 0.08, 0.1), iron, 0.6, 3.5, 0); add(new BoxGeometry(0.08, 0.5, 0.08), iron, 0.6, 3.3, 0)
  }); car = { group: props.at(-1)!.group, from: px } }
  /** Laid for six, with the candles lit. */
  const laid = (px: number, pz: number) => prop(px, pz, () => {
    add(new CylinderGeometry(1.02, 1.02, 0.05, 18), cloths[0]!, 0, 0.84, 0)
    for (let n = 0; n < 6; n++) { const a = n * Math.PI / 3; add(new CylinderGeometry(0.17, 0.15, 0.03, 12), cream, Math.cos(a) * 0.72, 0.89, Math.sin(a) * 0.72) }
    for (const [cx, cz] of [[-0.16, 0.05], [0.18, -0.08]] as const) { add(new CylinderGeometry(0.04, 0.04, 0.34, 6), cream, cx, 1.05, cz); const flicker = new Mesh(new PlaneGeometry(1.5, 1.5), candle); flicker.position.set(cx, 1.28, cz + 0.05); made.push(flicker.geometry); into.add(flicker) }
  })
  const fountain = (px: number, pz: number) => prop(px, pz, () => {
    const water = solid('#6fc3d8')
    add(new CylinderGeometry(2.3, 2.45, 0.62, 20), cream, 0, 0.31, 0); add(new CylinderGeometry(2.02, 2.02, 0.05, 20), water, 0, 0.64, 0); add(new CylinderGeometry(0.3, 0.42, 1.7, 10), cream, 0, 1.1, 0)
    add(new CylinderGeometry(1.05, 0.5, 0.36, 16), cream, 0, 1.95, 0); add(new CylinderGeometry(0.9, 0.9, 0.05, 16), water, 0, 2.14, 0); add(new IcosahedronGeometry(0.34, 1), bloom[0]!, 0, 2.5, 0)
  })
  // What stands in the other regions' streets, and each one's landmark (docs/night.md, "The regions"): plain shapes, coloured
  // for the light.
  const INK_SOLID = solid(INK), brass = solid('#c9a43a'), stone = solid('#bdb6aa'), snow = solid('#f4f7fa'), steel = solid('#6f7f95'), sea = solid('#3f8f9e'), velvet = solid('#8f2f56')
  /** A strongbox, banded in brass. */
  const strongbox = (px: number, pz: number, k: number) => prop(px, pz, () => { add(new BoxGeometry(1.4, 1.05, 1.1), steel, 0, 0.53, 0, 0.2 * (k - 1)); add(new BoxGeometry(1.44, 0.14, 1.14), brass, 0, 0.62, 0, 0.2 * (k - 1)); add(new CylinderGeometry(0.12, 0.12, 0.08, 10), brass, 0.3, 0.8, 0.56) })
  /** A pier's bollard, with its rope. */
  const bollard = (px: number, pz: number) => prop(px, pz, () => { add(new CylinderGeometry(0.38, 0.46, 0.9, 10), iron, 0, 0.45, 0); add(new CylinderGeometry(0.5, 0.5, 0.14, 10), iron, 0, 0.95, 0); add(new CylinderGeometry(0.48, 0.48, 0.12, 12), cream, 0, 0.6, 0) })
  /** A machine with its panel still lit. */
  const machine = (px: number, pz: number, k: number) => prop(px, pz, () => { add(new BoxGeometry(0.95, 1.85, 0.75), [red, velvet, steel][k]!, 0, 0.93, 0); add(new BoxGeometry(0.7, 0.5, 0.06), cream, 0, 1.3, 0.39); add(new IcosahedronGeometry(0.16, 1), brass, 0, 1.98, 0) })
  /** A bank of snow. */
  const drift = (px: number, pz: number) => prop(px, pz, () => { for (const [dx, s] of [[-0.5, 1], [0.55, 0.85]] as const) { const heap = add(new IcosahedronGeometry(0.95 * s, 1), snow, dx, 0.25, 0); heap.scale.y = 0.55 } })
  /** A hedge in flower. */
  const hedge = (px: number, pz: number, k: number) => prop(px, pz, () => {
    add(new BoxGeometry(2.7, 1.25, 1.1), leaf, 0, 0.63, 0)
    const petals = new InstancedMesh(new IcosahedronGeometry(0.12, 0), bloom[k]!, 12), at = new Object3D(); made.push(petals.geometry)
    for (let n = 0; n < 12; n++) { at.position.set(-1.2 + (n % 6) * 0.48, 1.05 + (n % 2) * 0.2, n < 6 ? 0.5 : -0.5); at.updateMatrix(); petals.setMatrixAt(n, at.matrix) }
    petals.frustumCulled = false; into.add(petals)
  })
  /** A shelf of boxes. */
  const shelf = (px: number, pz: number, k: number) => prop(px, pz, () => {
    add(new BoxGeometry(2.3, 1.9, 0.55), wood, 0, 0.95, 0)
    for (let n = 0; n < 6; n++) add(new BoxGeometry(0.42, 0.34, 0.4), [cream, brass, stone, red][(n + k) % 4]!, -0.7 + (n % 3) * 0.7, 0.55 + Math.floor(n / 3) * 0.7, 0.12)
  })
  const vault = (px: number, pz: number) => prop(px, pz, () => { const door = add(new CylinderGeometry(2.1, 2.1, 0.5, 24), steel, 0, 2.2, 0); door.rotation.x = Math.PI / 2; const rim = add(new CylinderGeometry(2.35, 2.35, 0.3, 24), brass, 0, 2.2, -0.3); rim.rotation.x = Math.PI / 2; add(new BoxGeometry(1.6, 0.16, 0.16), brass, 0, 2.2, 0.32); add(new BoxGeometry(0.16, 1.6, 0.16), brass, 0, 2.2, 0.32) })
  const stage = (px: number, pz: number) => prop(px, pz, () => { add(new BoxGeometry(5, 0.8, 2.8), wood, 0, 0.4, 0); for (const sx of [-2.3, 2.3]) add(new CylinderGeometry(0.14, 0.14, 3.4, 8), iron, sx, 2.1, -1.2); add(new BoxGeometry(4.8, 2.4, 0.1), velvet, 0, 2.2, -1.3); add(new BoxGeometry(5.2, 0.06, 3), sea, 0, 0.1, 0) })
  const flue = (px: number, pz: number) => prop(px, pz, () => { add(new CylinderGeometry(1.15, 1.45, 7.2, 14), stone, 0, 3.6, 0); add(new CylinderGeometry(1.35, 1.2, 0.5, 14), iron, 0, 7.4, 0); add(new BoxGeometry(0.9, 1.1, 0.2), INK_SOLID, 0, 0.6, 1.3) })
  const stair = (px: number, pz: number) => prop(px, pz, () => { for (let n = 0; n < 5; n++) add(new BoxGeometry(3.2 - n * 0.3, 0.5, 1.2), n % 2 ? snow : stone, 0, 0.25 + n * 0.5, 1 - n * 0.55) })
  const rotunda = (px: number, pz: number) => prop(px, pz, () => {
    for (let n = 0; n < 6; n++) { const a = n * Math.PI / 3; add(new CylinderGeometry(0.16, 0.18, 3.2, 8), cream, Math.cos(a) * 2.1, 1.6, Math.sin(a) * 2.1) }
    add(new CylinderGeometry(0.2, 2.6, 1.3, 12), leaf, 0, 3.85, 0); add(new CylinderGeometry(2.3, 2.3, 0.14, 18), stone, 0, 0.07, 0)
  })
  /** Thorn's roots across a lane: a low tangle of dark canes. */
  const bramble = (px: number, pz: number) => prop(px, pz, () => {
    const cane = solid('#3f5a2f')
    for (let n = 0; n < 5; n++) { const one = add(new CylinderGeometry(0.06, 0.09, 1.7, 5), cane, 0, 0.45, 0, n * 0.7); one.rotation.z = 1.1 + (n % 2) * 0.5 }
    add(new IcosahedronGeometry(0.45, 0), cane, 0, 0.3, 0)
  })
  const bell = (px: number, pz: number) => prop(px, pz, () => { add(new CylinderGeometry(1.1, 2.3, 3.4, 20), brass, 0, 2.1, 0); add(new CylinderGeometry(0.3, 0.3, 0.6, 10), iron, 0, 4.1, 0); add(new CylinderGeometry(2.35, 2.35, 0.2, 20), stone, 0, 0.3, 0) })
  const post = (lx: number) => {
    add(new CylinderGeometry(0.06, 0.09, 4.1, 6), iron, lx, 2.05, -4.5); add(new BoxGeometry(0.5, 0.1, 0.5), iron, lx, 4.75, -4.5)
    const glass = new Mesh(new BoxGeometry(0.36, 0.56, 0.36), lampGlass); glass.position.set(lx, 4.4, -4.5); made.push(glass.geometry); root.add(glass)
  }
  const bench = (bx: number) => { add(new BoxGeometry(2.2, 0.11, 0.6), wood, bx, 0.56, -4.7); add(new BoxGeometry(2.2, 0.55, 0.09), wood, bx, 1, -4.98) }
  const strings: number[] = []
  if (!plan) {
    crate(-18.6, 0.3, 0); crate(-18, -0.5, 1); crate(-14.2, 2.1, 2); crate(-9.6, 0.5, 1); crate(-8.9, -0.3, 0); crate(8.6, -3.8, 0); crate(9.8, -3.4, 2)
    for (const [px, pz, k] of [[-13.8, -1.5, 0], [-7.4, -2.2, 1], [-22, -3.4, 2], [6.2, -4.3, 0], [-1.5, -4.7, 2]] as const) planter(px, pz, k)
    for (const lx of [-29, -21.5, -14, -6.5, 3.6, 11]) post(lx)
    postbox(7.6, -4.9); bench(-10.8); strings.push(-24, -15.5, -7, 1.5)
  } else {
    plan.props.forEach(({ kind, at: [px, pz] }, i) => {
      if (kind === 'crates') { crate(px - 0.35, pz + 0.2, i % 3); crate(px + 0.45, pz - 0.45, (i + 1) % 3) }
      else ({ planter, stall, table, postbox, tram, fountain, strongbox, bollard, machine, drift, hedge, shelf, vault, stage, flue, stair, rotunda, bell, bramble })[kind](px, pz, i % 3)
    })
    if (plan.stop?.kind === 'table') { const [sx, sz] = plan.stop.at, near = plan.props.filter(one => one.kind === 'table').sort((a, b) => Math.hypot(a.at[0] - sx, a.at[1] - sz) - Math.hypot(b.at[0] - sx, b.at[1] - sz))[0]!; laid(...near.at) }
    for (let lx = -11; lx < plan.length + 14; lx += 7.6) if (!plan.lamp || Math.abs(lx - plan.lamp[0]) > 2) post(lx)
    for (let bx = 4; bx < plan.length; bx += 15) bench(bx + turn)
    for (let sx = -8 + turn; sx < plan.length + 8; sx += 9.5) strings.push(sx)
  }
  // Bunting across the street, for a festival on the other side.
  const hues = look.flags, cloth = inTheHollow(new MeshStandardMaterial({ roughness: 0.95 }), reveal), count = strings.length * 15
  const flags = new InstancedMesh(new CylinderGeometry(0, 0.26, 0.48, 3), cloth, count), pin = new Object3D(); made.push(flags.geometry, cloth)
  for (let n = 0; n < count; n++) {
    const t = (n % 15) / 14; pin.position.set(strings[Math.floor(n / 15)]! + t * 7, 5.3 - Math.sin(t * Math.PI) * 0.9, -4.4 + t * 0.6)
    pin.rotation.x = Math.PI; pin.scale.set(1, 1, 0.25); pin.updateMatrix(); flags.setMatrixAt(n, pin.matrix); flags.setColorAt(n, new Color(hues[n % hues.length]))
  }
  flags.frustumCulled = false; root.add(flags)
  // The near kerb, out of focus: bollards the camera looks past.
  for (const bx of plan ? Array.from({ length: Math.ceil((plan.length + 12) / 7) }, (_, i) => -5 + i * 7) : [-26, -19, -12, -4.8, 7.8]) add(new CylinderGeometry(0.13, 0.16, 0.9, 8), iron, bx, 0.45, 6.3)

  // The lamp you rest at, on this side of the road, and what's hidden in the street tonight.
  const flame = new MeshBasicMaterial({ color: '#4a4850' }), warm = new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 }), foundMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0, side: DoubleSide }), glassMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0 }), sparkle = new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0 })
  const glints: Mesh[] = []
  const doorMaterial = new MeshBasicMaterial({ transparent: true, opacity: 0 })
  made.push(flame, warm, foundMaterial, glassMaterial, sparkle, doorMaterial)
  const shine = glow(); textures.push(shine); warm.map = sparkle.map = shine
  const flat = (geometry: BufferGeometry, material: MeshBasicMaterial, fx: number, fy: number, fz: number) => { const mesh = new Mesh(geometry, material); mesh.position.set(fx, fy, fz); made.push(geometry); root.add(mesh); return mesh }
  if (plan?.lamp) {
    const [lx, lz] = plan.lamp
    add(new CylinderGeometry(0.1, 0.17, 3.1, 8), iron, lx, 1.55, lz - 0.9); add(new CylinderGeometry(0.34, 0.42, 0.24, 8), iron, lx, 0.12, lz - 0.9); add(new CylinderGeometry(0.02, 0.44, 0.36, 6), iron, lx, 4.1, lz - 0.9)
    flat(new CylinderGeometry(0.34, 0.24, 0.72, 6), flame, lx, 3.52, lz - 0.9); flat(new PlaneGeometry(5, 5), warm, lx, 3.5, lz - 0.7)
  }
  if (tonight?.find && tonight.lost) {
    const map = lostThing(tonight.lost); textures.push(map); foundMaterial.map = map
    const [fx, fz] = tonight.find
    glints.push(flat(new PlaneGeometry(0.95, 0.95), foundMaterial, fx, 0.62, fz), flat(new PlaneGeometry(2.4, 2.4), sparkle, fx, 0.62, fz - 0.05))
  }
  if (tonight?.glass) {
    const map = wallGlass(tonight.hue); textures.push(map); glassMaterial.map = map
    flat(new PlaneGeometry(1.7, 2.5), glassMaterial, tonight.glass[0], 2.35, -6.42); flat(new PlaneGeometry(4.6, 5), sparkle, tonight.glass[0], 2.35, -6.4)
  }
  if (tonight?.door) {
    const map = sideDoor(); textures.push(map); doorMaterial.map = map
    flat(new PlaneGeometry(1.4, 2.35), doorMaterial, tonight.door[0], 1.18, -6.43)
  }

  const map = above(); textures.push(map)
  const skyline = new Mesh(new PlaneGeometry(104, 26), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }))
  skyline.position.set(middle, 22.5, -20); made.push(skyline.geometry, skyline.material); root.add(skyline)
  const dustMap = glow(); textures.push(dustMap)
  const dust = new InstancedMesh(new PlaneGeometry(0.12, 0.12), new MeshBasicMaterial({ map: dustMap, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, opacity: 0.7 }), 70)
  made.push(dust.geometry, dust.material as MeshBasicMaterial); dust.frustumCulled = false; root.add(dust)
  const random = seeded(21), motes = Array.from({ length: 70 }, () => [(plan ? 0 : -26) + random() * (plan ? plan.length + 4 : 38), random() * 5, -4 + random() * 9, random() * 6] as const), at = new Matrix4()

  const light = (on: boolean) => { flame.color.set(on ? '#ffd98f' : '#4a4850'); warm.opacity = on ? 0.9 : 0 }
  light(tonight?.lit ?? false)
  return {
    root, light,
    animate(t) {
      motes.forEach(([mx, my, mz, phase], i) => dust.setMatrixAt(i, at.makeTranslation(mx + Math.sin(t * 0.3 + phase) * 0.8, (my + t * 0.12) % 5, mz)))
      dust.instanceMatrix.needsUpdate = true
      skyline.position.x = middle + Math.sin(t * 0.05) * 0.4
      for (const one of glints) one.position.y = 0.66 + Math.sin(t * 2.4) * 0.08
    },
    clear(fight) { for (const { group, x } of props) group.visible = !group.userData['gone'] && (fight === null || Math.abs(x - fight) > 8.4 || group.position.z < -3.4) },
    leave(k) { if (car) { car.group.position.x = car.from - k * k * 44; car.group.visible = k < 1 } },
    drop([dx, dz]) { const near = props.find(({ group }) => Math.hypot(group.position.x - dx, group.position.z - dz) < 0.3); if (near) { near.group.visible = false; near.group.userData['gone'] = true } },
    show(lost, glass, door = 0) { foundMaterial.opacity = lost; glassMaterial.opacity = glass; doorMaterial.opacity = door; sparkle.opacity = Math.max(lost, glass) * 0.55 },
    dispose() { for (const one of [...made, ...textures]) one.dispose(); root.traverse(one => { if (one instanceof InstancedMesh) one.dispose() }) },
  }
}

/** The street as a scene for uma-stage's look path. The arena moves the camera, so the presets are only a start. */
export function streetScene(root: Group, update: LookScene['update'], dispose: () => void): LookScene {
  const view = { label: 'Street', target: [0, 1.8, 0], elevation: 12, azimuth: 0, distance: 14, fov: 32 } as const
  return { id: 'hollow-street', title: 'The Hollow', root, figures: [], light: LIGHT, cameras: { front: view, tactics: view, high: view }, layers: {}, update, dispose }
}
