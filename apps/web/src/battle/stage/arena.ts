// The Hollow on the stage: the street, whoever's in it, the lantern and the camera. The rules decide what happens; this shows it.
// `play` takes one event from the rules and resolves when it has been seen.
import * as rpg from '@farm/rules/battle'
import { SceneStage } from '@luismlorenzana/uma-stage/look'
import {
  AdditiveBlending, CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, NoToneMapping, Object3D, PlaneGeometry,
  RingGeometry, Shape, ShapeGeometry, Vector3,
} from 'three'
import { drawHeroine, drawThing, POSES, THING_POSES, type Pose, type ThingPose } from '../art/paper'
import { rivalLook, type Fighter, type Rival } from '../cast'
import { AMBER, DANGER, GLASS, HIT } from '../theme'
import { Figure, type Moods } from './figure'
import { foeSpots, heroSpots, LANTERN, type Spot } from './spots'
import { Roam, type RoamEvents } from './roam'
import type { FightStage, OnScreen } from './stage'
import { buildStreet, colourReach, glowTexture, LIGHT, newReveal, streetScene, type Street, type Tonight } from './street'

type Ease = (t: number) => number
const EASE = { out: t => 1 - (1 - t) ** 3, in: t => t ** 3, both: t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 } satisfies Record<string, Ease>
interface Tween { t: number; ms: number; ease: Ease; step: (k: number) => void; done: () => void }
/** Where the camera looks from. It glides to a new shot, quickly or slowly. */
interface Shot { x: number; y: number; z: number; elevation: number; azimuth: number; distance: number; fov: number; roll: number }
const SHOTS = {
  choose: { x: 0.7, y: 1.75, z: 0, elevation: 9, azimuth: -13, distance: 13.4, fov: 31, roll: 0 },
  wide: { x: 0.4, y: 2.2, z: 0, elevation: 13, azimuth: 0, distance: 15.5, fov: 33, roll: 0 },
  won: { x: -1.3, y: 1.9, z: 0, elevation: 8, azimuth: 10, distance: 12.5, fov: 31, roll: 0 },
  /** All five and all of them, kept clear of the commands on the right and the five along the bottom. */
  team: { x: 0.95, y: 1.05, z: 0, elevation: 12, azimuth: -8, distance: 14.6, fov: 32, roll: 0 },
  charge: { x: 0.6, y: 1.5, z: 0, elevation: 5, azimuth: 4, distance: 12, fov: 38, roll: -5 },
  lost: { x: -1.1, y: 1.2, z: 0.6, elevation: 14, azimuth: -14, distance: 9, fov: 32, roll: -3 },
} satisfies Record<string, Shot>

interface FoeOnStage { figure: Figure<ThingPose> | Figure<Pose>; spec: rpg.Foe; warm: number; home: Spot; paint: () => void }

/** How much faster a rushed fight plays: double. */
export const RUSH = 2

export class Arena implements FightStage {
  private readonly stage: SceneStage
  private readonly reveal = newReveal()
  private street: Street
  private readonly soft = softShadow()
  private readonly light = new Group()
  private readonly halo: Mesh<PlaneGeometry, MeshBasicMaterial>
  private readonly paper: MeshBasicMaterial
  private readonly shards: InstancedMesh<ShapeGeometry, MeshBasicMaterial>
  private readonly bits: { at: Vector3; go: Vector3; spin: number; life: number; size: number }[] = []
  private readonly ring: Mesh<RingGeometry, MeshBasicMaterial>
  private readonly slash: Mesh<PlaneGeometry, MeshBasicMaterial>
  private readonly tweens = new Set<Tween>()
  private readonly made: { dispose(): void }[] = []
  private readonly foes = new Map<string, FoeOnStage>()
  private readonly heroes = new Map<string, { figure: Figure<Pose>; who: Fighter; home: Spot; down: boolean }>()
  private lamp: Spot = LANTERN.alone
  private rival: (slot: string | undefined) => Rival | undefined = () => undefined
  /** Whose turn it is, for the ring at her feet. */
  private turn: string | null = null
  private readonly spot: Mesh<RingGeometry, MeshBasicMaterial>
  private readonly spark: Mesh<PlaneGeometry, MeshBasicMaterial>
  private readonly sky: Mesh<PlaneGeometry, MeshBasicMaterial>
  private shot: Shot = { ...SHOTS.wide }
  private aim: Shot = { ...SHOTS.wide }
  private pace = 5
  private frozen = 0
  private shake = 0
  private reach = 3
  private clock = 0
  /** Calmer: no shakes, no tilts. */
  still = false
  /** Twice as fast, while somebody's in a hurry. */
  hurry = false
  /** Every frame, once the camera has moved: the interface follows the figures with it. */
  onFrame: (() => void) | null = null
  /** A night out: whoever's on the street, and you walking it (docs/night.md). Null in a story's fight. */
  roam: Roam | null = null
  /** Resting by a lamp, or at the end of the night: the camera comes in a little. */
  resting = false
  private walking = false
  /** How far along the street a fight is, so the street moves under it and the fight stays where it always is. */
  private base = 0
  private pools: readonly (readonly [number, number, number])[] = []
  private readonly walker = new Vector3()
  private readonly shineMap: CanvasTexture

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.stage = new SceneStage({ canvas })
    // Paper and glass keep the colours they're drawn in.
    this.stage.renderer.toneMapping = NoToneMapping
    this.street = buildStreet(this.reveal)
    const root = new Group()
    root.add(this.street.root)

    const paper = lanternTexture(), glow = glowTexture()
    this.shineMap = glow
    this.made.push(paper, glow, this.soft)
    this.paper = new MeshBasicMaterial({ map: paper, transparent: true, alphaTest: 0.05 })
    const body = new Mesh(new PlaneGeometry(0.62, 0.8), this.paper)
    this.halo = new Mesh(new PlaneGeometry(3.4, 3.4), new MeshBasicMaterial({ map: glow, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0.8 }))
    this.halo.position.z = -0.05
    this.light.add(this.halo, body); root.add(this.light)

    const shard = new Shape(); shard.moveTo(-0.13, -0.1); shard.lineTo(0.14, -0.05); shard.lineTo(0.02, 0.16); shard.closePath()
    this.shards = new InstancedMesh(new ShapeGeometry(shard), new MeshBasicMaterial({ side: DoubleSide, transparent: true }), 72)
    this.shards.frustumCulled = false
    for (let i = 0; i < 72; i++) { this.bits.push({ at: new Vector3(), go: new Vector3(), spin: 0, life: 0, size: 1 }); this.shards.setMatrixAt(i, new Matrix4().makeScale(0, 0, 0)); this.shards.setColorAt(i, new Color('#fff')) }
    this.ring = new Mesh(new RingGeometry(0.72, 1, 28), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }))
    const arc = slashTexture()
    this.slash = new Mesh(new PlaneGeometry(4.4, 2.6), new MeshBasicMaterial({ map: arc, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }))
    this.made.push(arc)
    this.spot = new Mesh(new RingGeometry(0.62, 0.74, 32), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }))
    this.spot.rotation.x = -Math.PI / 2
    this.spark = new Mesh(new PlaneGeometry(1.5, 1.5), new MeshBasicMaterial({ map: glow, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }))
    const jag = boltTexture(); this.made.push(jag)
    this.sky = new Mesh(new PlaneGeometry(1.9, 6.4), new MeshBasicMaterial({ map: jag, transparent: true, opacity: 0, depthWrite: false, side: DoubleSide }))
    root.add(this.shards, this.ring, this.slash, this.spot, this.spark, this.sky)
    for (const mesh of [this.sky, body, this.halo, this.shards, this.ring, this.slash, this.spot, this.spark]) this.made.push(mesh.geometry, mesh.material)

    const scene = streetScene(root, (_t, dt) => this.frame(dt), () => undefined)
    this.stage.mount(scene, { tier: 'medium', life: { sway: false, shadowMap: 1024 } })
    this.stage.presetCamera = false
    this.jump('wide')
  }

  set(team: readonly { who: Fighter; hero: rpg.Hero }[], fight: rpg.Fight, rival: (slot: string | undefined) => Rival | undefined) {
    this.clear(); this.rival = rival
    const root = this.stage.current!.root, many = team.length > 1, places = heroSpots(team.map(({ hero }) => hero))
    this.lamp = many ? LANTERN.team : LANTERN.alone
    team.forEach(({ who, hero }, i) => {
      const home = places.get(hero.id)!, down = hero.health === 0
      const figure = new Figure((g: CanvasRenderingContext2D, pose: Pose) => drawHeroine(g, who.look, pose), READY, this.soft, 2.45)
      figure.root.position.set(home[0], 0, home[1]); root.add(figure.root)
      if (down || hero.dazzled) figure.pose(down ? POSES.kneel : POSES.hurt, 1)
      this.heroes.set(who.id, { figure, who, home, down }); if (!i) this.lead = who.id
    })
    const spots = foeSpots(fight.foes, !many)
    for (const foe of fight.foes) this.enter(foe, spots.get(foe.id)!)
  }
  /** Somebody new on their side. */
  private enter(foe: rpg.Foe, home: Spot): FoeOnStage {
    this.leaves(foe.id)
    const many = this.heroes.size > 1, big = foe.plan === 'swing', root = foe.plan === 'root', entry = { spec: { ...foe }, warm: 0, home } as FoeOnStage
    if (foe.thing === 'herald' && !root) {
      // One of her that isn't her looks just like her, so nothing here can give it away.
      const rival = this.rival(foe.slot ?? this.foes.get(foe.id.split('~')[0]!)?.spec.slot), masks = foe.masks?.length ?? this.foes.get(foe.id.split('~')[0]!)?.spec.masks?.length ?? 3
      const draw = (g: CanvasRenderingContext2D, pose: Pose) => drawHeroine(g, rivalLook(rival, entry.spec.element, entry.spec.mask, masks), pose), tall = foe.masks?.length === 4 ? 1.44 : foe.masks?.length === 1 ? 1.12 : 1.3
      const figure = new Figure(draw, HERS, this.soft, 2.45, tall, HER_MOODS)
      figure.card.scale.x = -1; entry.figure = figure; entry.paint = () => figure.redraw(draw)
    } else {
      const thing = root ? 'root' : foe.thing as 'umbrella', draw = (g: CanvasRenderingContext2D, pose: ThingPose) => drawThing(g, thing, GLASS[foe.element].hue, GLASS[foe.element].shape, pose, entry.warm)
      const figure = new Figure(draw, REST, this.soft, root ? 1.2 : 1.95, big ? many ? 1.5 : 1.62 : root ? 0.8 : foe.thing === 'clock' ? 1.12 : 0.92, THING_MOODS)
      entry.figure = figure; entry.paint = () => figure.redraw(draw)
    }
    entry.figure.root.position.set(home[0], 0, home[1])
    if (foe.health <= 0) entry.figure.root.visible = false
    else if (foe.dazzled) entry.figure.mood('down', 1)
    else if (foe.swinging) entry.figure.mood('wind', 1)
    else if (foe.wary) entry.figure.relax(true, 1)
    // Somebody who comes on later keeps her own picture too, if she has one.
    entry.figure.card.visible = !this.hidden.has(foe.id)
    this.stage.current!.root.add(entry.figure.root); this.foes.set(foe.id, entry)
    return entry
  }
  private leaves(id: string) { const gone = this.foes.get(id); if (gone) { gone.figure.root.removeFromParent(); gone.figure.dispose(); this.foes.delete(id) } }
  private lead = ''
  /** Who's braced for a hit right now. */
  private readonly guarding = new Set<string>()
  get many() { return this.heroes.size > 1 }
  private hero(id: string) { return this.heroes.get(id) ?? this.heroes.get(this.lead)! }
  private clear() {
    for (const { figure } of [...this.heroes.values(), ...this.foes.values()]) { figure.root.removeFromParent(); figure.dispose() }
    this.heroes.clear(); this.foes.clear(); this.turn = null
  }

  // ── the clock ──
  private frame(dt: number) {
    // Rush, or a tap while they move: twice as fast (the battle spec, "Rush").
    let ms = dt * 1000 * (this.hurry ? RUSH : 1)
    if (this.frozen > 0) { this.frozen -= dt * 1000; ms = 0 }
    this.clock += ms / 1000
    for (const tween of [...this.tweens]) {
      tween.t = Math.min(1, tween.t + ms / tween.ms)
      tween.step(tween.ease(tween.t))
      if (tween.t >= 1) { this.tweens.delete(tween); tween.done() }
    }
    const { shot, aim } = this, k = 1 - Math.exp(-this.pace * dt)
    for (const key of Object.keys(shot) as (keyof Shot)[]) shot[key] += (aim[key] - shot[key]) * k
    this.shake *= Math.exp(-9 * dt)
    const face = shot.azimuth * Math.PI / 180, e = shot.elevation * Math.PI / 180, { camera } = this.stage
    const jolt = this.still ? 0 : this.shake, drift = this.still ? 0 : 1
    const x = shot.x + Math.sin(this.clock * 0.5) * 0.09 * drift + (Math.random() - 0.5) * jolt, y = shot.y + Math.sin(this.clock * 0.7) * 0.05 * drift + (Math.random() - 0.5) * jolt
    camera.position.set(x + shot.distance * Math.cos(e) * Math.sin(face), y + shot.distance * Math.sin(e), shot.z + shot.distance * Math.cos(e) * Math.cos(face))
    camera.lookAt(x, y, shot.z); if (!this.still) camera.rotateZ(shot.roll * Math.PI / 180)
    if (Math.abs(camera.fov - shot.fov) > 0.01) { camera.fov = shot.fov; camera.updateProjectionMatrix() }
    this.stage.post.focus(shot.distance)

    this.street.animate(this.clock)
    if (this.roam) { this.roam.update(ms, face); if (this.walking) this.follow() }
    const bob = Math.sin(this.clock * 2) * 0.07
    this.light.position.y += (1.7 + bob - this.light.position.y) * k
    this.light.rotation.y = face; this.light.rotation.z = Math.sin(this.clock * 1.6) * 0.06
    this.reveal.at.value.set(this.light.position.x, 0.6, this.light.position.z)
    this.reveal.radius.value += (this.reach - this.reveal.radius.value) * (1 - Math.exp(-7 * dt))
    for (const { figure } of [...this.heroes.values(), ...this.foes.values()]) figure.update(ms, face)
    this.ring.rotation.y = this.slash.rotation.y = this.spark.rotation.y = this.sky.rotation.y = face
    const now = this.turn && this.many ? this.heroes.get(this.turn) : undefined
    if (now) { this.spot.position.copy(now.figure.root.position).setY(0.04); this.spot.material.color.set(now.who.look.dress) }
    this.spot.material.opacity = now ? 0.75 + Math.sin(this.clock * 5) * 0.2 : 0
    this.bits.forEach((bit, i) => {
      if (bit.life <= 0) return
      bit.life -= ms / 1000; bit.go.y -= 9 * ms / 1000; bit.at.addScaledVector(bit.go, ms / 1000)
      if (bit.at.y < 0.05) { bit.at.y = 0.05; bit.go.multiplyScalar(0.4); bit.go.y = Math.abs(bit.go.y) }
      SPARE.position.copy(bit.at); SPARE.rotation.set(bit.spin * bit.life, face + bit.spin * bit.life * 2, bit.spin); SPARE.scale.setScalar(bit.life > 0 ? bit.size * Math.min(1, bit.life * 3) : 0)
      SPARE.updateMatrix(); this.shards.setMatrixAt(i, SPARE.matrix)
    })
    this.shards.instanceMatrix.needsUpdate = true
    this.onFrame?.()
  }
  start() { this.stage.resize(); this.stage.start() }
  stop() { this.stage.stop() }
  resize() { this.stage.resize() }
  /** For slow phones: fewer effects, the same picture. */
  lighter() { this.stage.useTier('saver'); this.stage.life.sway = false; this.stage.apply(); this.stage.presetCamera = false }
  dispose() {
    this.stage.stop(); this.onFrame = null
    for (const tween of this.tweens) tween.done()
    this.tweens.clear(); this.clear(); this.roam?.dispose(); this.roam = null
    this.street.dispose(); for (const one of this.made) one.dispose(); this.shards.dispose()
    this.stage.dispose()
  }

  private tween(ms: number, step: (k: number) => void, ease: Ease = EASE.out): Promise<void> {
    return new Promise(done => { this.tweens.add({ t: 0, ms, ease, step, done }) })
  }
  wait(ms: number) { return this.tween(ms, () => undefined) }
  private hold(kind: keyof typeof HIT) { this.frozen = HIT[kind].hold; this.shake = Math.max(this.shake, HIT[kind].shake * 0.03) }

  // ── the camera and the lantern ──
  camera(name: keyof typeof SHOTS, pace = 5) { this.aim = { ...SHOTS[name] }; this.pace = pace }
  jump(name: keyof typeof SHOTS) { this.camera(name); this.shot = { ...this.aim } }
  /** Somebody's talking to you, on the right, with room on the left for what's said. A coven woman leans in. A lost thing comes
   * out in front of the others. */
  lean(id: string) {
    const { figure: foe, spec } = this.foes.get(id)!, at = foe.root.position
    if (spec.masks) foe.mood('offer', 260)
    else { foe.relax(false, 260); if (Math.hypot(at.x - TALK.x, at.z - TALK.z) > 0.1) void this.hop(foe, TALK.x, TALK.z, 260, 0.5) }
    this.close(spec.masks ? at : TALK, { x: (spec.masks ? at.x : TALK.x) - 2.4, y: spec.masks ? 2 : 1.6, distance: 8.5, azimuth: -10, roll: 0 }); this.pace = 4
  }
  private close(at: Vector3, more: Partial<Shot> = {}) { this.aim = { x: at.x - 0.9, y: 1.6, z: at.z, elevation: 6, azimuth: 8, distance: 8.6, fov: 32, roll: -3.5, ...more }; this.pace = 11 }
  /** The whole street gets its colour back, or loses it. */
  flood(to: number, ms = 1400) {
    const from = this.reveal.flood.value, { stage } = this
    return this.tween(ms, k => {
      const now = this.reveal.flood.value = from + (to - from) * k
      stage.key.intensity = LIGHT.key.intensity + now * 1.15; stage.hemi.intensity = LIGHT.hemi.intensity + now * 0.7
      SKY.lerpColors(GREY_SKY, DAY_SKY, now); (stage.scene.background as Color).copy(SKY); stage.scene.fog?.color.copy(SKY)
    }, EASE.both)
  }
  hang(reach: number) { this.reach = reach; this.glow(1); this.light.position.set(this.lamp[0], 1.7, this.lamp[1]) }
  /** How brightly the lantern burns: 0 is out. */
  private glow(much: number) { this.halo.material.opacity = 0.8 * much; this.paper.color.setScalar(0.28 + 0.72 * much) }
  // ── what the interface asks ──
  /** Where somebody is on the screen, in CSS px: `lantern`, a Heroine or a foe, by id. */
  where(id: string): OnScreen {
    const { camera } = this.stage, w = this.canvas.clientWidth, h = this.canvas.clientHeight
    const figure = this.heroes.get(id)?.figure ?? this.foes.get(id)?.figure, at = id === 'lantern' || !figure ? this.light.position : figure.root.position
    const foot = PROBE.copy(at).setY(figure ? figure.card.position.y : at.y).project(camera), x = (foot.x + 1) / 2 * w, y = (1 - foot.y) / 2 * h
    const head = PROBE.copy(at).setY(figure ? figure.height : at.y + 0.5).project(camera), top = (1 - head.y) / 2 * h
    return { x, y, top }
  }
  private at(id: string) { return this.foes.get(id)!.figure }
  private chest(figure: Figure<ThingPose> | Figure<Pose>) { return figure.root.position.clone().setY(figure.height * 0.5) }

  private burst(at: Vector3, hue: string, count: number, force = 1) {
    const colours = [hue, '#ffffff', hue, AMBER].map(one => new Color(one))
    for (let n = 0; n < count; n++) {
      const i = this.bits.reduce((best, bit, k) => (bit.life < this.bits[best]!.life ? k : best), 0), bit = this.bits[i]!, a = Math.random() * 7
      bit.at.copy(at); bit.go.set(Math.cos(a) * (2 + Math.random() * 3.5) * force, 1.5 + Math.random() * 4.5 * force, Math.sin(a) * 2); bit.spin = Math.random() * 12 - 6; bit.life = 0.5 + Math.random() * 0.6; bit.size = 0.7 + Math.random() * 1.1
      this.shards.setColorAt(i, colours[n % 4]!)
    }
    this.shards.instanceColor!.needsUpdate = true
    const { ring } = this
    ring.position.copy(at); ring.material.color.set(hue)
    void this.tween(320, k => { ring.scale.setScalar(0.3 + k * 2.1 * force); ring.material.opacity = (1 - k) * 0.9 })
  }
  private async hop(figure: { root: Group; card: Object3D }, x: number, z: number, ms: number, high: number, ease: Ease = EASE.out) {
    const from = figure.root.position.clone()
    await this.tween(ms, k => { figure.root.position.set(from.x + (x - from.x) * k, 0, from.z + (z - from.z) * k); figure.card.position.y = Math.sin(k * Math.PI) * high }, ease)
  }

  /** Something bright, from one place to another. */
  private async fly(from: Vector3, to: Vector3, hue: string, ms: number, high = 0.6, size = 1) {
    const { spark } = this
    spark.material.color.set(hue); spark.scale.setScalar(size)
    await this.tween(ms, k => { spark.position.lerpVectors(from, to, k); spark.position.y += Math.sin(k * Math.PI) * high; spark.material.opacity = 1 }, EASE.both)
    spark.material.opacity = 0
  }
  private rest(id: string) { const one = this.heroes.get(id); if (one && !one.down) one.figure.rest(READY) }
  private choose(pace: number) {
    if (!this.many) return this.camera('choose', pace)
    this.camera('team', pace); const now = this.turn && this.heroes.get(this.turn)
    if (now) this.aim.x += (now.home[0] + 3.6) * 0.1
  }

  async play(event: rpg.FightEvent, now: rpg.Fight, land: () => void): Promise<void> {
    switch (event.is) {
      case 'turn': this.guarding.delete(event.who); this.turn = event.who; this.choose(4); this.rest(event.who); land(); return this.wait(120)
      case 'pass': {
        const from = this.hero(event.by), to = this.hero(event.to)
        void this.back(event.by); this.turn = event.to; this.choose(6); from.figure.pose(POSES.strike, 90)
        await this.fly(this.chest(from.figure), this.chest(to.figure), AMBER, 260, 1.1, 1.3)
        to.figure.pose(POSES.win, 90); land(); this.burst(this.chest(to.figure), to.who.look.dress, 12, 0.7); await this.wait(190); this.rest(event.to); this.rest(event.by)
        return
      }
      case 'shine': {
        const hue = GLASS[rpg.elementOf(event.pane)].hue, cut = rpg.cutOf(event.pane)
        // A wide pane lights everybody. A ward stays with the lantern.
        if (cut === 'wide' || cut === 'ward') { land(); for (const { figure, down } of cut === 'wide' ? this.heroes.values() : []) if (!down) this.burst(this.chest(figure), hue, 9, 0.6); this.burst(this.light.position.clone(), hue, 20, 1); return this.wait(300) }
        const { figure } = this.hero(event.who)
        await this.fly(this.light.position.clone(), this.chest(figure), hue, 280, 0.9, 1.8); land(); this.burst(this.chest(figure), hue, 16, 0.8)
        return this.wait(160)
      }
      case 'hit': return this.strike(event, land)
      case 'dazzled': {
        const foe = this.at(event.who)
        this.close(foe.root.position, { distance: 7.6, roll: 5, azimuth: -6 })
        foe.mood('down', 230); await this.wait(150)
        land(); this.hold('dazzle'); this.burst(foe.root.position.clone().setY(0.5), AMBER, 14, 0.9)
        return this.wait(this.many ? 230 : 330)
      }
      case 'again': this.choose(6); land(); await this.back(event.who, 0.7); return
      case 'offer': this.camera('wide', 5); land(); return this.wait(260)
      case 'bloom': {
        // Everybody at once. The window of glass has just gone; this is what's behind it.
        this.camera('charge', 9)
        const up = [...this.heroes.values()].filter(one => !one.down), hit = [...this.foes.values()].filter(foe => foe.figure.root.visible)
        up.forEach((one, i) => { one.figure.pose(POSES.run, 40); const foe = hit[i % hit.length]!; void this.hop(one.figure, foe.home[0] - 1.6 - (i % 3) * 0.25, foe.home[1] + 0.5 - (i % 2) * 0.9, 210, 0.6, EASE.in).then(() => one.figure.pose(POSES.strike, 40)) })
        await this.wait(230); land(); this.hold('blow')
        for (const { figure } of hit) { figure.mood('hurt', 40); for (const one of up) this.burst(this.chest(figure), one.who.look.dress, 5, 1.4) }
        await this.wait(420)
        await Promise.all(up.map(one => this.back(one.who.id))); this.camera('team', 5)
        return
      }
      case 'guard': {
        const one = this.hero(event.who), friend = event.guards.find(id => id !== event.who && this.heroes.has(id)), to = friend ? this.hero(friend).home : event.guards.includes('lantern') ? this.lamp : one.home
        one.figure.pose(POSES.run, 60); this.choose(5)
        await this.hop(one.figure, to[0] + (to === one.home ? 0 : 1), to[1] + (to === one.home ? 0 : 0.35), 240, 0.5)
        one.figure.pose(POSES.guard, 90); this.guarding.add(event.who); land(); this.burst(this.chest(one.figure), one.who.look.dress, 6, 0.4)
        return this.wait(170)
      }
      case 'heal': {
        const by = this.hero(event.by), to = this.hero(event.at)
        this.choose(5); by.figure.pose(POSES.wind, 110); await this.wait(110); by.figure.pose(POSES.strike, 80)
        await this.fly(this.chest(by.figure), this.chest(to.figure), by.who.look.dress, 260, 0.9, 1.3); land()
        this.burst(this.chest(to.figure), '#d9ffe9', 14, 0.6); to.figure.pose(POSES.win, 110); await this.wait(260); this.rest(event.by); this.rest(event.at)
        return
      }
      case 'state': {
        // A lift or a drop, on either side.
        const lift = rpg.isLift(event.state), by = this.heroes.get(event.by), to = this.heroes.get(event.at), foe = this.foes.get(event.at), at = to ? this.chest(to.figure) : foe ? this.chest(foe.figure) : this.light.position.clone()
        if (by && to && by !== to && lift) { by.figure.pose(POSES.strike, 80); await this.fly(this.chest(by.figure), at, by.who.look.dress, 200, 0.8, 1.1) }
        land(); this.burst(at, lift ? AMBER : '#c9c7cc', 9, lift ? 0.6 : 0.35); await this.wait(150); if (by) this.rest(event.by)
        return
      }
      case 'ward': { land(); this.burst(this.light.position.clone(), GLASS[event.element].hue, 24, 1.2); return this.wait(300) }
      case 'nobody': { const foe = this.at(event.by); foe.mood('hit', 120); land(); await this.wait(280); foe.relax(); return }
      case 'hers': { const { figure } = this.hero(event.who); land(); this.burst(this.chest(figure), GLASS[rpg.elementOf(event.pane)].hue, 26, 1.1); return this.wait(260) }
      case 'decoy': { const { figure, who } = this.hero(event.who); figure.pose(POSES.win, 110); land(); this.burst(this.chest(figure), who.look.dress, 14, 0.8); await this.wait(260); return this.rest(event.who) }
      case 'faces': {
        // They all step back into the grey, and nobody saw who came out where.
        const spots = foeSpots(now.foes, false), her = this.foes.get(event.who), mine = now.foes.filter(foe => foe.id === event.who || foe.id.startsWith(`${event.who}~`))
        if (!her) return land()
        for (const foe of mine) if (foe.id !== event.who) this.enter({ ...foe, health: 1, masks: undefined, element: her.spec.element, mask: her.spec.mask } as rpg.Foe, her.home)
        for (const id of [...this.foes.keys()]) if (id.startsWith(`${event.who}~`) && !mine.some(foe => foe.id === id)) this.leaves(id)
        const shown = [...this.foes].filter(([id]) => id === event.who || id.startsWith(`${event.who}~`))
        land(); await Promise.all(shown.map(async ([id, one]) => { one.home = spots.get(id) ?? one.home; one.figure.card.material.opacity = 1; await this.hop(one.figure, one.home[0], one.home[1], 260, 0.4) }))
        return
      }
      case 'popped': { const foe = this.at(event.who); land(); this.burst(this.chest(foe), '#c9c7cc', 18, 1); foe.root.visible = false; return this.wait(200) }
      case 'root': { const foe = now.foes.find(one => one.id === event.who); if (foe) { const one = this.enter({ ...foe, health: foe.most, dazzled: false, wary: false }, foeSpots(now.foes, false).get(foe.id) ?? [2.6, 2]); land(); this.burst(this.chest(one.figure), GLASS.thorn.hue, 12, 0.6) } else land(); return this.wait(220) }
      case 'drain': { land(); this.burst(this.light.position.clone(), '#8b888f', 10, 0.6); return this.wait(180) }
      case 'called': { const { figure } = this.hero(event.at); land(); this.burst(this.chest(figure), DANGER, 10, 0.6); return this.wait(200) }
      case 'heat': case 'mended': case 'footing': case 'spite': case 'gust': case 'sly': case 'shelter': {
        const foe = this.at(event.who); land(); this.burst(this.chest(foe), event.is === 'heat' ? GLASS.flame.hue : event.is === 'mended' ? '#d9ffe9' : '#c9c7cc', 10, 0.6)
        return this.wait(200)
      }
      case 'spotlight': case 'frozen': case 'thaw': case 'locked': case 'sapped': case 'keepsake': {
        const { figure, who } = this.hero(event.who); land(); this.burst(this.chest(figure), { spotlight: GLASS.radiance.hue, frozen: GLASS.frost.hue, thaw: GLASS.frost.hue, locked: GLASS.steel.hue, sapped: '#8b888f', keepsake: who.look.dress }[event.is], 14, 0.7)
        return this.wait(220)
      }
      case 'tide': case 'unlocked': land(); return this.wait(260)
      case 'rekindle': {
        const one = this.hero(event.who); await this.fly(this.light.position.clone(), this.chest(one.figure), AMBER, 340, 1.2, 2.2)
        one.down = false; land(); this.burst(this.chest(one.figure), one.who.look.dress, 24, 1); one.figure.pose(POSES.win, 160); await this.wait(300); this.rest(event.who)
        return
      }
      case 'draw': this.reach = 1.9; land(); return this.wait(260)
      case 'round': this.reach = 3.4; return land()
      case 'opened': case 'trouble': case 'crack': case 'doze': { const foe = this.at(event.who); land(); this.burst(this.chest(foe), event.is === 'opened' ? AMBER : '#c9c7cc', 9, 0.5); return this.wait(event.is === 'opened' ? 60 : 200) }
      case 'home': {
        // It remembers what it was, gets its colours back, and goes. So does whatever only stood because she did.
        const entry = this.foes.get(event.who)!, foe = entry.figure
        this.choose(5); foe.mood('home', 240)
        await this.tween(this.many ? 260 : 420, k => { if (entry.warm < k - 0.12 || k === 1) { entry.warm = k; entry.paint() } })
        land(); this.burst(this.chest(foe), AMBER, 16, 0.8)
        const size = foe.root.scale.x
        await this.tween(this.many ? 420 : 620, k => { foe.card.position.y = k * 5; foe.root.scale.setScalar(size * (1 - k * 0.72)); foe.card.material.opacity = 1 - k * k }, EASE.in)
        foe.root.visible = false
        for (const id of [...this.foes.keys()]) if (id.startsWith(`${event.who}~`)) this.leaves(id)
        return
      }
      case 'rise': { const foe = this.at(event.who); land(); foe.relax(!event.bare, 260); return this.wait(this.many ? 180 : 260) }
      case 'open': { const foe = this.at(event.who); land(); foe.relax(false, 160); return this.wait(140) }
      case 'swing': {
        const foe = this.at(event.by), at = foe.root.position
        this.close(at, { azimuth: -24, distance: 10.5, roll: 2, y: 1.9 }); this.pace = 5
        foe.mood('wind', 420); land()
        const x = at.x
        await this.tween(480, k => { at.x = x + k * 0.55 }, EASE.both)
        this.choose(3)
        return
      }
      case 'blow': case 'nip': {
        const blow = event.is === 'blow', foe = this.at(event.by), entry = this.foes.get(event.by)!, on = this.heroes.get(event.on), guarded = event.is === 'blow' ? !!on : event.at !== event.on
        const target = on ? on.figure.root.position : new Vector3(this.lamp[0], 0, this.lamp[1])
        this.aim = { x: -1.6, y: 1.7, z: 0.4, elevation: 8, azimuth: 16, distance: blow ? 10.5 : this.many ? 12.5 : 11.5, fov: 32, roll: blow ? 4 : 0 }; this.pace = 8
        foe.mood(blow ? 'wind' : 'home', 110); await this.wait(blow ? 160 : 90)
        foe.mood('hit', 150)
        await this.hop(foe, target.x + (blow ? 1.7 : 0.9), target.z + 0.1, blow ? 300 : 240, blow ? 2 : 1, EASE.in)
        land(); this.hold(blow ? 'blow' : 'plain')
        this.burst(on ? this.chest(on.figure) : this.light.position.clone(), on ? guarded ? on.who.look.dress : '#ffffff' : AMBER, blow ? 26 : 8, blow ? 1.3 : 0.6)
        if (on && !guarded) on.figure.pose(POSES.hurt, 60)
        else if (!on) { const { halo } = this; void this.tween(500, k => { halo.material.opacity = 0.8 * (blow ? 0.15 + k * 0.85 : 0.5 + k * 0.5); this.light.rotation.z = Math.sin(k * 20) * (1 - k) * (blow ? 0.9 : 0.35) }) }
        await this.wait(blow ? 260 : 110)
        await this.hop(foe, entry.home[0], entry.home[1], 260, 0.7)
        foe.relax()
        if (on && !guarded) this.rest(event.on)
        this.choose(4)
        return
      }
      case 'floored': { const { figure } = this.hero(event.who); figure.pose(POSES.kneel, 160); land(); this.shake = Math.max(this.shake, 0.12); return this.wait(300) }
      case 'guttered': { const one = this.hero(event.who); one.down = true; one.figure.pose(POSES.kneel, 260); land(); return this.wait(420) }
      case 'dark': this.reach = 1.2; land(); this.hold('blow'); await this.wait(420); this.reach = 3.4; return
      case 'foe-again': land(); return this.wait(200)
      case 'bolt': {
        // Out of the grey, onto whoever last held the light.
        const foe = this.at(event.by), { figure, who } = this.hero(event.on), at = figure.root.position, guarded = event.on !== event.at || this.guarding.has(event.on), { sky } = this
        this.aim = { ...SHOTS.team, x: at.x + 1.6, distance: 12.5, elevation: 7, roll: 4 }; this.pace = 8
        foe.mood('wind', 160); await this.wait(230); foe.mood('hit', 70)
        sky.position.set(at.x, 3.1, at.z + 0.1); sky.scale.x = Math.random() < 0.5 ? 1 : -1
        void this.tween(260, k => { sky.material.opacity = k < 0.25 || (k > 0.4 && k < 0.65) ? 1 : (1 - k) * 0.8 })
        land(); this.hold('blow'); this.burst(this.chest(figure), guarded ? who.look.dress : GLASS.storm.hue, 24, 1.2)
        if (!guarded) figure.pose(POSES.hurt, 50)
        await this.wait(330); foe.relax(); if (!guarded) this.rest(event.on); this.choose(4)
        return
      }
      case 'mask': {
        const entry = this.foes.get(event.who)!, foe = entry.figure, up = [...this.heroes.values()].filter(one => !one.down)
        this.camera('charge', 9); foe.mood('hurt', 60)
        up.forEach((one, i) => { one.figure.pose(POSES.run, 40); void this.hop(one.figure, entry.home[0] - 1.9 - (i % 3) * 0.3, entry.home[1] + 0.9 - i * 0.45, 210, 0.6, EASE.in).then(() => one.figure.pose(POSES.strike, 40)) })
        await this.wait(230); Object.assign(entry.spec, { mask: event.mask, element: event.element }); entry.paint(); for (const id of [...this.foes.keys()]) if (id.startsWith(`${event.who}~`)) this.leaves(id)
        land(); this.hold('blow')
        for (const one of up) this.burst(this.chest(foe), one.who.look.dress, 6, 1.4)
        await this.wait(420); await Promise.all(up.map(one => this.back(one.who.id))); foe.relax(true)
        return
      }
      case 'flourish': { const { figure, who } = this.hero(event.who); land(); this.burst(this.chest(figure), who.look.dress, 10, 0.6); return this.wait(140) }
      case 'warm': {
        const by = this.hero(event.by); this.choose(5); by.figure.pose(POSES.win, 110); land()
        for (const { figure, down } of this.heroes.values()) if (!down) this.burst(this.chest(figure), '#d9ffe9', 7, 0.5)
        await this.wait(260); return this.rest(event.by)
      }
      case 'asked': this.lean(event.who); this.pace = 6; land(); return this.wait(360)
      case 'spoke': {
        const foe = this.at(event.who)
        foe.mood(event.well ? 'home' : 'wind', 160); land()
        if (!event.well) { const [x, z] = this.foes.get(event.who)!.home; this.shake = 0.2; await this.wait(1000); this.choose(6); return this.hop(foe, x, z, 260, 0.6) }
        this.burst(this.chest(foe), AMBER, 14, 0.7); return this.wait(260)
      }
      case 'thanks': { const foe = this.at(event.who); foe.mood('home', 160); await this.fly(this.chest(foe), this.light.position.clone(), event.pick === 'glass' ? GLASS[event.element].hue : AMBER, 420, 1.4, 2); land(); this.choose(5); return this.wait(160) }
      case 'offered': this.lean(event.who); land(); return this.wait(320)
      case 'answered': {
        const foe = [...this.foes.values()].find(one => one.spec.masks)!.figure
        land()
        if (event.how === 'know') { foe.mood('hurt', 90); this.shake = 0.2; this.burst(this.chest(foe), AMBER, 22, 1.2); await this.wait(1150) } else { foe.mood('home', 200); await this.wait(1000) }
        this.choose(5); return
      }
      case 'full-colour': { const { figure, who } = this.hero(event.who); land(); this.burst(this.chest(figure), who.look.dress, 20, 0.9); return this.wait(200) }
      case 'duo': { const { figure } = this.hero(event.who); await this.fly(this.light.position.clone(), this.chest(figure), AMBER, 220, 1, 2.6); land(); return }
      case 'saved': { const by = this.hero(event.by), to = this.hero(event.who); by.figure.pose(POSES.run, 40); await this.hop(by.figure, to.home[0] + 0.8, to.home[1] + 0.3, 200, 0.7); by.figure.pose(POSES.guard, 60); land(); this.guarding.add(event.by); return this.wait(340) }
      case 'won': case 'lost': return land()
    }
  }

  /** Her hit: a sword goes to them, a bow or a staff strikes from where she stands. */
  private async strike(event: Extract<rpg.FightEvent, { is: 'hit' }>, land: () => void) {
    const { figure: hero, who, home } = this.hero(event.by), foe = this.at(event.at), target = foe.root.position, weak = event.weak, plain = event.how === 'strike' || event.how === 'answer' || event.how === 'follow', quick = event.how === 'answer' || event.how === 'follow', heavy = event.how === 'part' || event.how === 'duo', hue = event.element ? GLASS[event.element].hue : '#ffffff'
    const near = who.sheet.style === 'blade' && !quick, { slash } = this
    if (near) {
      this.close(target, { azimuth: plain ? 6 : 14, ...(heavy && { distance: 7.6, roll: -6 }) })
      if (Math.abs(hero.root.position.x - target.x) > 3.4 || Math.abs(hero.root.position.x - home[0]) < 0.1) {
        hero.pose(POSES.wind, 90); await this.wait(heavy ? 170 : 70); hero.pose(POSES.run, 60)
        await this.hop(hero, target.x - foe.height * 0.4 - 0.95, target.z + 0.55, 190, 0.45, EASE.in)
      }
      hero.pose(POSES.strike, 45)
      slash.position.copy(this.chest(foe)).add(new Vector3(-0.35, 0.1, 0.3)); slash.material.color.set(hue)
      const wide = event.how === 'duo' ? 2.4 : heavy ? 1.5 : plain ? 1 : 1.4
      void this.tween(260, k => { slash.material.opacity = (1 - k) * 0.95; slash.scale.set(0.5 + k * (wide - 0.5), plain ? 0.6 : wide * 0.72, 1); slash.rotation.z = -0.5 + k * 0.5 })
      await this.wait(45)
    } else {
      if (!quick) { this.aim = { ...SHOTS[this.many ? 'team' : 'choose'], x: target.x * 0.35, distance: 13 }; this.pace = 7; hero.pose(POSES.wind, 80); await this.wait(80); hero.pose(POSES.strike, 50) }
      await this.fly(this.chest(hero), this.chest(foe), hue, quick ? 110 : 170, who.sheet.style === 'spell' ? 1.2 : 0.15, plain ? 0.9 : 1.5)
    }
    land()
    this.burst(this.chest(foe), hue, event.how === 'duo' ? 40 : weak ? 22 : plain ? 7 : 12, event.how === 'duo' ? 1.8 : weak ? 1.15 : 0.7)
    if (event.left > 0) foe.mood('hurt', 50)
    this.hold(event.how === 'duo' ? 'blow' : weak ? 'weak' : 'plain')
    const x = target.x
    await this.tween(this.many ? 130 : 170, k => { foe.root.position.x = x + Math.sin(k * Math.PI) * (weak ? 0.55 : 0.28) })
    foe.root.position.x = x
  }

  /** Back to her own place. */
  private async back(id: string, high = 0.6) {
    const one = this.heroes.get(id)
    if (!one || one.down) return
    const at = one.figure.root.position
    if (Math.abs(at.x - one.home[0]) + Math.abs(at.z - one.home[1]) > 0.05) { one.figure.pose(POSES.run, 60); await this.hop(one.figure, one.home[0], one.home[1], 250, high) }
    one.figure.rest(READY)
  }
  async settle(guarding: readonly string[] = []) {
    this.turn = null; this.choose(5)
    await Promise.all([...this.heroes.keys()].filter(id => !guarding.includes(id)).map(id => { this.guarding.delete(id); return this.back(id) }))
  }
  pose(fight: rpg.Fight) {
    const { which } = rpg.unsure(fight)
    for (const foe of fight.foes) {
      const figure = this.foes.get(foe.id)?.figure
      if (!figure || foe.health <= 0) continue
      const like = rpg.looksLike(fight, foe)
      figure.card.material.opacity = foe.plan === 'double' && !which ? 0.38 : 1
      if (like.dazzled) figure.mood('down', 120); else if (like.swinging) figure.mood('wind', 160); else figure.relax(like.wary)
    }
  }
  /** Foes whose own picture stands in their place: their paper card goes, and their shadow and their spot stay. */
  private hidden: ReadonlySet<string> = new Set()
  unseen(ids: ReadonlySet<string>) { this.hidden = ids; for (const [id, one] of this.foes) one.figure.card.visible = !ids.has(id) }
  /** A story's fight in a city's mirror: the street behind it is dressed as that region (docs/night.md, "The regions"). */
  dress(region: rpg.RegionId) {
    if (this.roam || this.dressed === region) return
    const parent = this.street.root.parent
    this.street.root.removeFromParent(); this.street.dispose()
    this.street = buildStreet(this.reveal, undefined, undefined, region); this.dressed = region
    parent?.add(this.street.root)
  }
  private dressed: rpg.RegionId = 'well'

  // ── a night out (docs/night.md) ──
  /** One of Thorn's roots has withered: it's gone from the street, and from the way. */
  wither(at: rpg.Spot, plan: rpg.StreetPlan) { this.street.drop(at); if (this.roam) this.roam.plan = plan }
  /** Builds a street and puts you in it. */
  openStreet(plan: rpg.StreetPlan, tonight: Tonight, night: rpg.Night, team: readonly Fighter[], on: RoamEvents) {
    this.clear(); this.roam?.dispose(); this.street.root.removeFromParent(); this.street.dispose()
    this.street = buildStreet(this.reveal, plan, tonight); this.roam = new Roam(plan, night, team, this.soft, this.shineMap, on)
    const { root } = this.stage.current!
    root.add(this.street.root, this.roam.root); this.stroll()
  }
  /** On foot, with the fight put away. */
  stroll() {
    this.clear(); this.shift(0); this.street.clear(null); this.walking = true; this.glow(1)
    if (this.roam) { this.roam.root.visible = true; this.look(true) }
  }
  /** Clears a space for a fight where you met, with the lantern where it was. */
  stand() {
    const { roam } = this
    if (!roam) return
    this.walking = false; roam.paused = true; roam.root.visible = false
    const base = roam.walker.x + 6.3; this.shift(base); this.street.clear(base); this.key(0)
  }
  private shift(base: number) { this.base = base; this.street.root.position.x = -base; this.keep(this.pools) }
  /** The spots that keep their colour: lamps you've lit and places you've won. */
  keep(pools: readonly (readonly [number, number, number])[]) {
    this.pools = pools
    this.reveal.pools.value.forEach((pool, i) => { const one = pools[pools.length - 1 - i]; if (one) pool.set(one[0] - this.base, one[1], one[2], 0); else pool.set(0, 0, 0, 0) })
  }
  /** Somebody's rung the tram's bell. It rolls off the way you came. */
  sendTram(plan: rpg.StreetPlan) { this.roam?.bell(plan); this.shake = 0.12; void this.tween(2600, k => this.street.leave(k), t => t) }
  lightLamp(on: boolean) { this.street.light(on) }
  private key(x: number) { const { key } = this.stage, [fx, fy, fz] = LIGHT.key.from; key.position.set(fx + x, fy, fz); key.target.position.set(x, 0, 0) }
  /** The camera walks with you, and steps back when the lantern's up, because there's more to see. */
  private look(now = false) {
    const { walker, input } = this.roam!, up = input.raised
    // Resting by a lamp: a little closer, with the lamp and the five on the left and room to talk on the right.
    if (this.resting) { this.aim = { x: walker.x + (this.canvas.clientWidth < this.canvas.clientHeight * 1.95 ? 2.3 : 2.7), y: 2.1, z: walker.z * 0.4, elevation: 10, azimuth: -6, distance: 11.5, fov: 33, roll: 0 }; this.pace = 3; return }
    this.aim = { x: walker.x + (up ? 2.6 : 1.9), y: 1.7, z: walker.z * 0.45, elevation: up ? 17 : 13, azimuth: 4, distance: up ? 15.4 : 12, fov: 33, roll: 0 }; this.pace = 3.6
    if (now) this.shot = { ...this.aim }
  }
  /** Every frame on foot: the lantern goes where you go, and shows as far as it's raised. */
  private follow() {
    const roam = this.roam!, { lost, glass, door } = roam.shown()
    this.walker.copy(roam.walker); this.light.position.x = this.walker.x + 0.5; this.light.position.z = this.walker.z + 0.2
    // Lowered you see in grey, raised in colour (HR3); in Shade's half it only reaches half as far (docs/night.md, "The covens' halves").
    this.reach = colourReach(roam.half, roam.input.raised)
    this.look(); this.key(roam.walker.x); this.street.show(lost, glass, door)
  }
  /** Where a mark over somebody in the street goes on the screen, in CSS px. */
  over(id: string): { x: number; y: number } | null {
    const at = this.roam?.over(id)
    if (!at) return null
    at.project(this.stage.camera)
    return { x: (at.x + 1) / 2 * this.canvas.clientWidth, y: (1 - at.y) / 2 * this.canvas.clientHeight }
  }

  async won() { for (const { figure, down } of this.heroes.values()) if (!down) figure.pose(POSES.win, 240); this.camera('won', 2.2); if (this.many) Object.assign(this.aim, { x: 0.3, azimuth: -5, distance: 14.5 }); await this.flood(1) }
  async lost() { this.camera('lost', 2); if (this.many) Object.assign(this.aim, { x: -2, distance: 12 }); this.reach = 0.3; void this.tween(700, k => this.glow(1 - k)); for (const { figure } of this.heroes.values()) figure.pose(POSES.kneel, 400); await this.wait(700) }
}
/** Where a lost thing stands to talk to you: in front of everybody. */
const TALK = new Vector3(2.5, 0, 2.4)
const SPARE = new Object3D(), PROBE = new Vector3(), SKY = new Color(), GREY_SKY = new Color('#85838a'), DAY_SKY = new Color('#a9d3e2')
const READY: readonly [Pose, Pose] = [POSES.ready, POSES.breathe], REST: readonly [ThingPose, ThingPose] = [THING_POSES.ready, THING_POSES.breathe]
const THING_MOODS: Moods<ThingPose> = { rest: REST, shut: [{ ...THING_POSES.ready, shut: 1, eye: 0.6 }, { ...THING_POSES.breathe, shut: 1, eye: 0.6 }], when: THING_POSES }
// The Herald holds her staff out in front, clear of her mask.
const HERS: readonly [Pose, Pose] = [{ ...POSES.ready, near: [[114, 138], [152, 150]], blade: -0.3 }, { ...POSES.breathe, near: [[113, 141], [152, 154]], blade: -0.3 }]
const BRACED: Pose = { ...POSES.guard, near: [[142, 136], [160, 130]], blade: 0.4 }
const HER_MOODS: Moods<Pose> = { rest: HERS, shut: [BRACED, BRACED], when: { wind: POSES.wind, hit: POSES.strike, hurt: POSES.hurt, down: POSES.kneel, home: { ...POSES.stand, near: [[101, 136], [94, 172]], blade: -0.95 }, offer: POSES.offer } }

const drawn = (width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = width; c.height = height; draw(c.getContext('2d')!)
  const texture = new CanvasTexture(c); texture.colorSpace = 'srgb'; return texture
}
const softShadow = () => drawn(128, 64, g => { g.scale(1, 0.5); const fade = g.createRadialGradient(64, 64, 4, 64, 64, 62); fade.addColorStop(0, 'rgba(255,255,255,1)'); fade.addColorStop(0.6, 'rgba(255,255,255,.6)'); fade.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fade; g.fillRect(0, 0, 128, 128) })
/** A paper lantern with lead lines, lit from inside. */
const lanternTexture = () => drawn(124, 160, g => {
  g.lineJoin = 'round'; g.fillStyle = '#17161a'; g.fillRect(40, 6, 44, 14); g.fillRect(44, 140, 36, 12)
  const body = new Path2D('M36 18h52q26 26 26 61t-26 61H36q-26-26-26-61t26-61z')
  const fade = g.createRadialGradient(62, 84, 6, 62, 80, 70); fade.addColorStop(0, '#fffbe9'); fade.addColorStop(0.5, '#ffdf9e'); fade.addColorStop(1, '#ffb352')
  g.fillStyle = fade; g.fill(body); g.lineWidth = 6; g.strokeStyle = '#17161a'; g.stroke(body)
  g.lineWidth = 4; g.beginPath(); for (const y of [54, 104]) { g.moveTo(14, y); g.lineTo(110, y) } for (const x of [40, 84]) { g.moveTo(x, 20); g.lineTo(x, 138) } g.stroke()
})
const slashTexture = () => drawn(256, 150, g => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(6, 130); g.quadraticCurveTo(110, -36, 252, 40); g.quadraticCurveTo(120, 14, 6, 130); g.fill(); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(40, 142); g.quadraticCurveTo(140, 16, 244, 66); g.quadraticCurveTo(140, 44, 40, 142); g.fill() })
const boltTexture = () => drawn(128, 432, g => { const path = new Path2D('M76 0L30 170L66 176L22 300L58 304L40 432L108 262L72 258L112 140L78 136L112 0z'); g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#17161a'; g.stroke(path); g.fillStyle = '#7ea2ff'; g.fill(path); g.fillStyle = '#fff'; g.fill(new Path2D('M82 10L50 160L82 166L44 288L74 292L56 372L96 270L62 266L100 148L68 144L98 10z')) })
