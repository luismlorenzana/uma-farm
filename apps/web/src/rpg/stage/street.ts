// The Hollow's street, drawn in code: the grey mirror of a market street, with the real city hanging upside down above it.
// Everything has its true colours all along. The shader takes them away except inside the lantern's circle, so the colour
// follows the light, and a won street floods with it.
import type { LookScene, SceneLight } from '@luismlorenzana/uma-stage/look'
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Vector3, type BufferGeometry, type Texture,
} from 'three'

/** Where the lantern is, how far its colour reaches, and how much of the whole street has its colour back. */
export interface Reveal { at: { value: Vector3 }; radius: { value: number }; flood: { value: number } }
export const newReveal = (): Reveal => ({ at: { value: new Vector3() }, radius: { value: 3 }, flood: { value: 0 } })

/** Takes a material's colour away except where the lantern reaches. */
export function inTheHollow<M extends MeshStandardMaterial | MeshBasicMaterial>(material: M, reveal: Reveal): M {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { uLamp: reveal.at, uReach: reveal.radius, uFlood: reveal.flood })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHollow;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 hollowAt = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          hollowAt = instanceMatrix * hollowAt;
        #endif
        vHollow = (modelMatrix * hollowAt).xyz;`)
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHollow; uniform vec3 uLamp; uniform float uReach, uFlood; float hollowLit, hollowEdge;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float away = distance(vHollow * vec3(1.0, 0.62, 0.74), uLamp * vec3(1.0, 0.62, 0.74));
        hollowLit = max(uFlood, 1.0 - smoothstep(uReach - 0.12, uReach, away));
        hollowEdge = (1.0 - uFlood) * smoothstep(uReach - 0.16, uReach - 0.05, away) * (1.0 - smoothstep(uReach - 0.05, uReach + 0.03, away));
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

const SHOPS = [
  { wall: '#e9c9a0', roof: '#a5563f', shop: '#2f7f78', stripes: '#f6f3ec' }, { wall: '#d98f6c', roof: '#5b4a5e', shop: '#c8433f', stripes: '#ffe3ae' },
  { wall: '#f0dfb8', roof: '#7c8a55', shop: '#7a4f8f', stripes: '#f3c6dd' }, { wall: '#9fb8b0', roof: '#4c5f74', shop: '#e08a34', stripes: '#fff3d6' },
  { wall: '#e7b7a4', roof: '#8a4b52', shop: '#3f6fb0', stripes: '#f6f3ec' }, { wall: '#cdbf95', roof: '#6b5a45', shop: '#4f8f57', stripes: '#f7e08c' },
] as const
/** One shopfront: windows with lead crosses, an awning and a door. */
const front = (shop: (typeof SHOPS)[number], floors: number, seed: number) => canvas(512, 256 + floors * 128, g => {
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

export interface Street { root: Group; animate(t: number): void; dispose(): void }
export function buildStreet(reveal: Reveal): Street {
  const root = new Group(), made: { dispose(): void }[] = [], textures: Texture[] = []
  const solid = (colour: string) => { const m = inTheHollow(new MeshStandardMaterial({ color: colour, roughness: 0.95 }), reveal); made.push(m); return m }
  const painted = (map: Texture, more = {}) => { textures.push(map); const m = inTheHollow(new MeshStandardMaterial({ map, roughness: 0.95, ...more }), reveal); made.push(m); return m }
  const add = (geometry: BufferGeometry, material: MeshStandardMaterial, x: number, y: number, z: number, turn = 0) => {
    const mesh = new Mesh(geometry, material); mesh.position.set(x, y, z); mesh.rotation.y = turn; mesh.castShadow = mesh.receiveShadow = true; made.push(geometry); root.add(mesh); return mesh
  }
  const paving = road()
  paving.wrapS = paving.wrapT = RepeatWrapping; paving.repeat.set(8, 1)
  const ground = add(new PlaneGeometry(96, 24), painted(paving), -14, 0, 0)
  ground.rotation.x = -Math.PI / 2; ground.castShadow = false

  // The row of shops behind, and a gap where a side street goes off.
  const plaster = solid('#b9a48c')
  let x = -50
  for (let i = 0; x < 22; i++) {
    const shop = SHOPS[(i * 5 + 2) % SHOPS.length]!, floors = 1 + (i * 7) % 3, w = 5.2 + (i % 3) * 0.5, h = (256 + floors * 128) / 512 * w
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
  const crate = (cx: number, cz: number, kind: number) => {
    add(new BoxGeometry(1.3, 0.62, 0.9), wood, cx, 0.31, cz, 0.15 * (kind - 1))
    const balls = new InstancedMesh(new IcosahedronGeometry(0.15, 1), fruit[kind]!, 18), at = new Matrix4(); made.push(balls.geometry)
    for (let k = 0; k < 18; k++) balls.setMatrixAt(k, at.makeTranslation(cx - 0.48 + (k % 6) * 0.19, 0.68 + (k % 2) * 0.07, cz - 0.26 + Math.floor(k / 6) * 0.25))
    balls.castShadow = true; balls.frustumCulled = false; root.add(balls)
  }
  crate(-18.6, 0.3, 0); crate(-18, -0.5, 1); crate(-14.2, 2.1, 2); crate(-9.6, 0.5, 1); crate(-8.9, -0.3, 0); crate(8.6, -3.8, 0); crate(9.8, -3.4, 2)
  for (const [px, pz, k] of [[-13.8, -1.5, 0], [-7.4, -2.2, 1], [-22, -3.4, 2], [6.2, -4.3, 0], [-1.5, -4.7, 2]] as const) {
    add(new CylinderGeometry(0.62, 0.46, 0.72, 8), cream, px, 0.36, pz)
    add(new IcosahedronGeometry(0.68, 1), leaf, px, 1.02, pz)
    const petals = new InstancedMesh(new IcosahedronGeometry(0.13, 0), bloom[k]!, 14), at = new Object3D(); made.push(petals.geometry)
    for (let n = 0; n < 14; n++) { const a = n * 2.4, r = 0.66; at.position.set(px + Math.cos(a) * r * 0.9, 1.05 + Math.sin(n * 1.7) * 0.42, pz + Math.sin(a) * r * 0.9); at.updateMatrix(); petals.setMatrixAt(n, at.matrix) }
    petals.frustumCulled = false; root.add(petals)
  }
  for (const lx of [-29, -21.5, -14, -6.5, 3.6, 11]) {
    add(new CylinderGeometry(0.06, 0.09, 4.1, 6), iron, lx, 2.05, -4.5); add(new BoxGeometry(0.5, 0.1, 0.5), iron, lx, 4.75, -4.5)
    const glass = new Mesh(new BoxGeometry(0.36, 0.56, 0.36), lampGlass); glass.position.set(lx, 4.4, -4.5); made.push(glass.geometry); root.add(glass)
  }
  add(new CylinderGeometry(0.34, 0.34, 1.35, 12), red, 7.6, 0.7, -4.9); add(new CylinderGeometry(0.42, 0.42, 0.16, 12), red, 7.6, 1.42, -4.9)
  add(new BoxGeometry(2.2, 0.11, 0.6), wood, -10.8, 0.56, -4.7); add(new BoxGeometry(2.2, 0.55, 0.09), wood, -10.8, 1, -4.98)
  // Bunting across the street, for a festival on the other side.
  const hues = ['#f0649b', '#fff0b8', '#8f7bf0', '#ff8f2e', '#e33f49', '#ffd24a'], cloth = inTheHollow(new MeshStandardMaterial({ roughness: 0.95 }), reveal)
  const flags = new InstancedMesh(new CylinderGeometry(0, 0.26, 0.48, 3), cloth, 60), pin = new Object3D(); made.push(flags.geometry, cloth)
  for (let n = 0; n < 60; n++) {
    const t = (n % 15) / 14; pin.position.set([-24, -15.5, -7, 1.5][Math.floor(n / 15)]! + t * 7, 5.3 - Math.sin(t * Math.PI) * 0.9, -4.4 + t * 0.6)
    pin.rotation.x = Math.PI; pin.scale.set(1, 1, 0.25); pin.updateMatrix(); flags.setMatrixAt(n, pin.matrix); flags.setColorAt(n, new Color(hues[n % 6]))
  }
  flags.frustumCulled = false; root.add(flags)
  // The near kerb, out of focus: bollards the camera looks past.
  for (const bx of [-26, -19, -12, -4.8, 7.8]) add(new CylinderGeometry(0.13, 0.16, 0.9, 8), iron, bx, 0.45, 6.3)

  const map = above(); textures.push(map)
  const skyline = new Mesh(new PlaneGeometry(104, 26), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false }))
  skyline.position.set(-14, 22.5, -20); made.push(skyline.geometry, skyline.material); root.add(skyline)
  const dustMap = glow(); textures.push(dustMap)
  const dust = new InstancedMesh(new PlaneGeometry(0.12, 0.12), new MeshBasicMaterial({ map: dustMap, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, opacity: 0.7 }), 70)
  made.push(dust.geometry, dust.material as MeshBasicMaterial); dust.frustumCulled = false; root.add(dust)
  const random = seeded(21), motes = Array.from({ length: 70 }, () => [-26 + random() * 38, random() * 5, -4 + random() * 9, random() * 6] as const), at = new Matrix4()

  return {
    root,
    animate(t) {
      motes.forEach(([mx, my, mz, phase], i) => dust.setMatrixAt(i, at.makeTranslation(mx + Math.sin(t * 0.3 + phase) * 0.8, (my + t * 0.12) % 5, mz)))
      dust.instanceMatrix.needsUpdate = true
      skyline.position.x = -14 + Math.sin(t * 0.05) * 0.4
    },
    dispose() { for (const one of [...made, ...textures]) one.dispose(); root.traverse(one => { if (one instanceof InstancedMesh) one.dispose() }) },
  }
}

/** The street as a scene for uma-stage's look path. The arena moves the camera, so the presets are only a start. */
export function streetScene(root: Group, update: LookScene['update'], dispose: () => void): LookScene {
  const view = { label: 'Street', target: [0, 1.8, 0], elevation: 12, azimuth: 0, distance: 14, fov: 32 } as const
  return { id: 'hollow-street', title: 'The Hollow', root, figures: [], light: LIGHT, cameras: { front: view, tactics: view, high: view }, layers: {}, update, dispose }
}
