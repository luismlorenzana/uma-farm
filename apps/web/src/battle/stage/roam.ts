// Walking the streets: your lantern, the five who follow it, and the lost things on their beats. The rules in @farm/rules/battle
// say who notices whom; this moves the paper and tells the screen what happened.
import * as rpg from '@farm/rules/battle'
import { AdditiveBlending, CircleGeometry, Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Texture, Vector3 } from 'three'
import { drawHeroine, drawThing, POSES, THING_POSES, type Pose, type ThingPose } from '../art/paper'
import { rivalLook, type Fighter } from '../cast'
import { AMBER, DANGER, GLASS, PAPER } from '../theme'
import { Figure } from './figure'

const N = rpg.NUMBERS.streets
const SHY = { hid: { lean: 0.12, open: 0.02, squash: 0.14, eye: 0.15, shut: 1 }, peek: { lean: 0.05, open: 0.4, squash: 0.04, eye: 0.7, shut: 0 }, out: { lean: -0.05, open: 1, squash: -0.05, eye: 1.3, shut: 0 } } satisfies Record<string, ThingPose>
/** What the street tells the screen. */
export interface RoamEvents {
  /** You and a lost thing have run into each other. */
  met(foe: string, how: rpg.Meeting): void
  /** You're standing on something, or by a way round. */
  found(what: 'lost' | 'glass' | 'door'): void
  lamp(near: boolean): void
  /** You're beside something you could stop for, or you've walked on. */
  stop(near: rpg.Stop | null): void
  /** The shy one: there's too much light on it, you won't keep still, or it's come out. */
  shy(how: 'bright' | 'moving' | 'out'): void
  /** One of them has seen you, or lost you. */
  noticed(foe: string, mood: 'alert' | 'lost'): void
  /** The coven whose half this is has just done something to you, by its rule (docs/night.md, "The covens' halves"). */
  half(coven: rpg.Element): void
  /** Storm's lightning, on a lantern held up too long. */
  struck(): void
  /** A raised lantern has withered one of Thorn's roots. */
  withered(root: number): void
}
/** A lost thing on its beat. In Dream's half two of every three are only its reflections. */
interface Out { out: rpg.Out; state: rpg.Prowler; figure: Figure<ThingPose>; cone: Mesh<CircleGeometry, MeshBasicMaterial>; phase: number; reflection?: true }
interface Friend { who: Fighter; figure: Figure<Pose>; stride: boolean }

export class Roam {
  readonly root = new Group()
  readonly walker = new Vector3()
  /** Which way your thumb's pushing, and whether the lantern's up. */
  readonly input = { x: 0, y: 0, raised: false }
  paused = true
  private readonly outs: Out[] = []
  private readonly friends: Friend[] = []
  /** Where you've been, for them to follow. */
  private path: { x: number; z: number }[] = []
  private clock = 0
  private calm = 0
  private flashed = 0
  private near = false
  private readonly dir = { x: 1, z: 0 }
  private readonly burst: Mesh<PlaneGeometry, MeshBasicMaterial>
  private readonly boss: Figure<Pose> | null
  private shy: { figure: Figure<ThingPose>; ring: Mesh<CircleGeometry, MeshBasicMaterial>; out: number; look: 'hid' | 'peek' | 'out'; gone: number } | null = null
  private beside: rpg.Stop | null = null
  private hint: 'bright' | 'moving' | null = null
  /** Where whoever holds the heart waits. */
  private readonly holder: rpg.Spot
  /** The coven whose half this street is, and the clocks its rule keeps (docs/night.md, "The covens' halves"): how long you've
   * been in the street, since a lamp cooled it, with the lantern up, and standing still; how long you're frozen; the gusts and the
   * tide so far; and Thorn's roots. */
  readonly half: rpg.Element | null
  private inStreet = 0
  private cooled = 0
  private raisedFor = 0
  private stillFor = 0
  private frozenFor = 0
  private gusted = 0
  private turned = false
  private heat = 0
  private readonly spotlight: Mesh<CircleGeometry, MeshBasicMaterial> | null = null
  private readonly roots: rpg.Spot[]

  constructor(public plan: rpg.StreetPlan, private night: rpg.Night, team: readonly Fighter[], soft: Texture, glow: Texture, private readonly on: RoamEvents) {
    const tonight = rpg.tonightHere(night), region = rpg.regionOf(night)
    this.half = rpg.halfOf(night); this.roots = rpg.rootsOf(rpg.streetsOf(night)[night.street]!)
    this.walker.set(night.at[0], 0, night.at[1])
    for (const out of tonight.out) {
      if (night.clear.includes(night.street + ':' + out.id)) continue
      const first = rpg.encounter(out.fight, { heroes: night.order.heroes, panes: night.panes }, [], { region: night.region ?? 'well', seed: out.seed }).foes.at(-1)!, thing = first.thing as 'umbrella', glass = GLASS[first.element]
      const walker = (state: rpg.Prowler, reflection = false, id = out.id) => {
        const figure = new Figure((g: CanvasRenderingContext2D, pose: ThingPose) => drawThing(g, thing, glass.hue, glass.shape, pose), [THING_POSES.ready, THING_POSES.ready], soft, 1.95, first.thing === 'suitcase' ? 1.15 : 0.95)
        const wide = Math.acos(N.cone), cone = new Mesh(new CircleGeometry(1, 28, -wide, wide * 2), new MeshBasicMaterial({ color: PAPER, transparent: true, opacity: 0, depthWrite: false }))
        cone.rotation.order = 'YXZ'; cone.rotation.x = -Math.PI / 2; cone.position.y = 0.05
        this.root.add(figure.root, cone); this.outs.push({ out: { ...out, id }, state, figure, cone, phase: Math.random() * 6, ...(reflection && { reflection: true as const }) })
      }
      walker(rpg.startBeat(out.beat))
      // Dream: two of every three walking it are only its reflections, spread along the same beat.
      if (this.half === 'dream') for (let k = 1; k <= rpg.HALVES.dream.reflections; k++) {
        const along = k / (rpg.HALVES.dream.reflections + 1), { from, to } = out.beat
        walker({ ...rpg.startBeat(out.beat), x: from[0] + (to[0] - from[0]) * along, z: from[1] + (to[1] - from[1]) * along }, true, `${out.id}~reflection-${k}`)
      }
    }
    // Radiance: a spotlight sweeping the street.
    if (this.half === 'radiance') { this.spotlight = new Mesh(new CircleGeometry(rpg.HALVES.radiance.wide, 32), new MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.22, depthWrite: false, blending: AdditiveBlending })); this.spotlight.rotation.x = -Math.PI / 2; this.spotlight.position.y = 0.06; this.root.add(this.spotlight) }
    team.forEach(who => { const figure = new Figure((g: CanvasRenderingContext2D, pose: Pose) => drawHeroine(g, who.look, pose), [POSES.stand, POSES.stand], soft, 2.45, 0.86); this.root.add(figure.root); this.friends.push({ who, figure, stride: false }) })
    this.holder = region.holder
    // Whoever holds the heart tonight, in her coven's colour: nobody, once a city's are all freed (docs/foes.md, "Who meets whom").
    const holder = night.holder, masks = holder ? (holder.rank === 'lieutenant' ? 2 : 3) : 3
    this.boss = night.street === region.streets.length - 1 && !night.over && holder !== null ? new Figure((g: CanvasRenderingContext2D, pose: Pose) => drawHeroine(g, rivalLook(undefined, holder?.coven ?? 'storm', 0, masks), pose), [POSES.stand, POSES.stand], soft, 2.45, holder?.rank === 'lieutenant' ? 1.08 : 1.16) : null
    if (this.boss) { this.boss.card.scale.x = -1; this.boss.root.position.set(region.holder[0], 0, region.holder[1]); this.root.add(this.boss.root) }
    if (plan.stop?.kind === 'shy' && !(night.stops ?? []).includes('shy')) {
      const pane = GLASS.dream, figure = new Figure((g: CanvasRenderingContext2D, pose: ThingPose) => drawThing(g, 'umbrella', pane.hue, pane.shape, pose, 0.35), [SHY.hid, SHY.hid], soft, 1.95, 0.8)
      const ring = new Mesh(new CircleGeometry(1, 28), new MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0, depthWrite: false }))
      figure.root.position.set(plan.stop.at[0], 0, plan.stop.at[1]); ring.rotation.x = -Math.PI / 2; ring.position.set(plan.stop.at[0], 0.05, plan.stop.at[1])
      this.root.add(figure.root, ring); this.shy = { figure, ring, out: 0, look: 'hid', gone: 0 }
    }
    this.burst = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: glow, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending })); this.root.add(this.burst)
    this.resume(night)
  }
  /** Back on the street after a fight, or from a save. Nobody notices you for a moment. */
  resume(night: rpg.Night) {
    this.night = night; this.walker.set(night.at[0], 0, night.at[1]); this.calm = 1.6; this.near = false
    if (this.boss) this.boss.root.visible = !night.over
    // They're strung out behind you, the way you came.
    this.path = Array.from({ length: 40 }, (_, i) => ({ x: night.at[0] - i * 0.2, z: night.at[1] + Math.sin(i * 0.5) * 0.25 }))
    for (const one of [...this.outs]) if (night.clear.includes(night.street + ':' + one.out.id.split('~')[0])) { this.drop(one); this.outs.splice(this.outs.indexOf(one), 1) } else if (one.state.mood !== 'stroll') one.state = rpg.startBeat(one.out.beat)
    this.place(0)
  }
  private drop({ figure, cone }: Out) { figure.root.removeFromParent(); figure.dispose(); cone.removeFromParent(); cone.geometry.dispose(); cone.material.dispose() }
  get you(): rpg.Walker { const { x, y } = this.input, go = Math.hypot(x, y) > 0.12; return { x: this.walker.x, z: this.walker.z, dx: go ? x : 0, dz: go ? y : 0, raised: this.input.raised } }
  /** Whoever a flash would startle right now. Frozen, nobody. */
  get flashable(): string | null { return this.calm > 0 || this.frozenFor > 0 ? null : this.outs.find(one => rpg.canFlash(this.plan, one.state, this.you))?.out.id ?? null }
  /** Whether that's only one of Dream's reflections: a flash on it is wasted. */
  isReflection(id: string): boolean { return !!this.outs.find(one => one.out.id === id)?.reflection }
  /** A reflection a flash has shown up for what it is: gone. */
  vanish(id: string) { const one = this.outs.find(other => other.out.id === id && other.reflection); if (one) { this.drop(one); this.outs.splice(this.outs.indexOf(one), 1) } }
  /** Whether the tide's turned in Tide's half, for its mark. */
  get tide(): boolean { return this.turned }
  /** Whether you can still find something here, and how clearly it shows: only by a raised lantern. */
  private seen(at: rpg.Spot | null, gone: boolean) { return !at || gone || !this.input.raised ? 0 : Math.min(1, Math.max(0, (rpg.reachHere(this.half, N.reach.raised) - Math.hypot(at[0] - this.walker.x, (at[1] - this.walker.z) * 0.8)) / 1.2)) }
  shown() {
    const { find, glass, door } = rpg.tonightHere(this.night), known = !!this.night.doors?.includes(this.night.street)
    // A side door you've found stays where you can see it.
    return { lost: this.seen(find?.at ?? null, !!find && this.night.found.includes(find.id)), glass: this.seen(glass, this.night.panes.includes(rpg.wallGlass(this.night))), door: known ? 1 : this.seen(door, false) }
  }
  /** What you've picked up since. */
  know(night: rpg.Night) { this.night = night }

  /** One of them comes up beside you. */
  beckon(id: string) { this.friends.sort((a, b) => Number(b.who.id === id) - Number(a.who.id === id)) }
  /** The bell: the tram's gone from the road, and they all look round. */
  bell(plan: rpg.StreetPlan) { const from = this.plan.stop!.at; this.plan = plan; for (const one of this.outs) one.state = rpg.hear(one.state, from) }
  /** The lantern flares at one of them. */
  flash() { this.flashed = 1; this.burst.material.color.set(AMBER) }
  update(ms: number, face: number) {
    const dt = ms / 1000
    this.clock += dt
    if (!this.paused) this.step(dt)
    this.place(dt)
    for (const { figure } of [...this.outs, ...this.friends]) figure.update(ms, face)
    this.boss?.update(ms, face)
    if (this.shy) this.hide(this.shy, ms, face)
    this.flashed = Math.max(0, this.flashed - dt * 2.4)
    this.burst.material.opacity = this.flashed; this.burst.scale.setScalar(4 + (1 - this.flashed) * 9); this.burst.position.set(this.walker.x + 0.6, 1.6, this.walker.z + 0.2); this.burst.rotation.y = face
  }
  private step(dt: number) {
    const { x, y } = this.input, size = Math.hypot(x, y), { walker } = this
    this.calm = Math.max(0, this.calm - dt)
    const stuck = this.coven(dt, size > 0.12)
    if (size > 0.12 && !stuck) {
      const much = Math.min(1, size) * N.speed * (this.input.raised ? 0.9 : 1) * (this.half === 'gale' ? rpg.intoTheWind(x) : 1) * dt / size, [px, pz] = rpg.push(this.plan, walker.x + x * much, walker.z + y * much * 0.85)
      walker.x = px; walker.z = pz; this.dir.x = x / size; this.dir.z = y / size
      const last = this.path[0]!
      if (Math.hypot(px - last.x, pz - last.z) > 0.2) { this.path.unshift({ x: px, z: pz }); this.path.length = Math.min(this.path.length, 48) }
    }
    const { you } = this, { find, glass, door } = rpg.tonightHere(this.night), by = (at: rpg.Spot, room: number) => Math.hypot(at[0] - walker.x, at[1] - walker.z) < room
    if (this.input.raised && find && !this.night.found.includes(find.id) && by(find.at, N.pick)) this.on.found('lost')
    if (this.input.raised && glass && !this.night.panes.includes(rpg.wallGlass(this.night)) && by(glass, N.pick + 0.3)) this.on.found('glass')
    if (this.input.raised && door && !this.night.doors?.includes(this.night.street) && by(door, N.pick + 0.3)) this.on.found('door')
    const near = rpg.atLamp(this.plan, walker.x, walker.z)
    // A lamp cools Flame's street.
    if (near !== this.near) { this.near = near; if (near) { this.cooled = this.inStreet; this.heat = 0 } this.on.lamp(near) }
    const { stop } = this.plan, done = !stop || (this.night.stops ?? []).includes(stop.kind), beside = !done && stop.kind !== 'shy' && by(stop.at, N.lamp) ? stop.kind : null
    if (beside !== this.beside) { this.beside = beside; this.on.stop(beside) }
    if (this.shy && !this.shy.gone && stop) {
      const was = this.shy.out, away = Math.hypot(stop.at[0] - walker.x, stop.at[1] - walker.z), hint = away > (you.raised ? 5 : N.shy) ? null : you.raised ? 'bright' : size > 0.12 ? 'moving' : null
      this.shy.out = rpg.coax(was, stop.at, you, dt)
      if (hint && hint !== this.hint) { this.hint = hint; this.on.shy(hint) }
      if (this.shy.out >= 1) { this.shy.gone = 0.001; this.on.shy('out') }
    }
    if (this.boss && by(this.holder, N.herald)) { this.on.met('herald', 'met'); return }
    for (const one of this.outs) {
      const was = one.state.mood, { from, to } = one.out.beat, beat = this.turned ? { ...one.out.beat, from: to, to: from } : one.out.beat
      // While it's calm, they walk and don't look. In Tide's half the tide sends them the other way; in Flame's they see further.
      one.state = this.calm > 0 ? rpg.prowl(this.plan, beat, one.state, { ...you, x: -99 }, dt) : rpg.prowl(this.plan, beat, one.state, you, dt, this.heat)
      if (one.state.mood !== was && (one.state.mood === 'alert' || one.state.mood === 'lost')) this.on.noticed(one.out.id, one.state.mood)
      // One of Dream's reflections walks through you, and nothing comes of it.
      const how = this.calm > 0 || one.reflection ? null : rpg.touched(one.state, you)
      if (how) { this.on.met(one.out.id, how); return }
    }
  }
  /** What this half's coven does to walking here, by its rule (docs/night.md, "The covens' halves"). True while you can't move. */
  private coven(dt: number, moving: boolean): boolean {
    const { half, walker } = this
    if (!half) return false
    this.inStreet += dt
    switch (half) {
      case 'storm':
        this.raisedFor = this.input.raised ? this.raisedFor + dt : 0
        if (rpg.struck(this.raisedFor)) { this.raisedFor = 0; this.flash(); for (const one of this.outs) one.state = rpg.hear(one.state, [walker.x, walker.z]); this.on.struck(); this.on.half('storm') }
        return false
      case 'tide': { const turned = rpg.tideTurned(this.inStreet); if (turned !== this.turned) { this.turned = turned; this.on.half('tide') } return false }
      case 'flame': { const heat = rpg.heatHere(this.inStreet - this.cooled); if (heat > this.heat) this.on.half('flame'); this.heat = heat; return false }
      case 'radiance': {
        const at = rpg.spotlightAt(this.inStreet, this.plan.length)
        if (this.spotlight) this.spotlight.position.set(at, 0.06, walker.z)
        if (this.calm <= 0 && rpg.inSpotlight(walker.x, this.inStreet, this.plan.length)) {
          let seen = false
          for (const one of this.outs) if ((one.state.mood === 'stroll' || one.state.mood === 'look') && !rpg.hidden(this.plan, [one.state.x, one.state.z], [walker.x, walker.z])) { one.state = { ...one.state, mood: 'alert', t: 0 }; seen = true }
          if (seen) this.on.half('radiance')
        }
        return false
      }
      case 'frost':
        if (this.frozenFor > 0) { this.frozenFor = Math.max(0, this.frozenFor - dt); return true }
        this.stillFor = moving ? 0 : this.stillFor + dt
        if (rpg.frozen(this.stillFor)) { this.stillFor = 0; this.frozenFor = rpg.HALVES.frost.frozen; this.on.half('frost'); return true }
        return false
      case 'gale': {
        const gusts = rpg.gusts(this.inStreet)
        if (gusts > this.gusted) { this.gusted = gusts; [walker.x, walker.z] = rpg.push(this.plan, walker.x + rpg.HALVES.gale.push, walker.z); this.on.half('gale') }
        return false
      }
      case 'thorn': {
        if (!this.input.raised) return false
        const root = this.roots.findIndex((at, i) => !this.night.withered?.includes(`${this.night.street}:${i}`) && rpg.withers(at, [walker.x, walker.z]))
        if (root >= 0) { this.on.withered(root); this.on.half('thorn') }
        return false
      }
      default: return false
    }
  }
  /** The shy one: folded up tight, then an eye, then all of it. Then it goes home by itself. */
  private hide(shy: NonNullable<Roam['shy']>, ms: number, face: number) {
    const { figure, ring } = shy, look = shy.out < 0.15 ? 'hid' : shy.out < 0.85 ? 'peek' : 'out', at = this.plan.stop!.at
    if (look !== shy.look) { shy.look = look; figure.pose(SHY[look], 180) }
    if (shy.gone) shy.gone += ms / 1000
    figure.root.position.y = Math.max(0, shy.gone - 0.5) ** 2 * 2.2; figure.card.material.opacity = Math.max(0, 1 - Math.max(0, shy.gone - 0.9) / 0.9)
    figure.card.position.y = look === 'out' ? Math.abs(Math.sin(this.clock * 6)) * 0.18 : 0
    // It shakes while there's a light on it.
    figure.root.position.x = at[0] + (look === 'hid' && this.input.raised ? Math.sin(this.clock * 48) * 0.03 : 0); figure.card.scale.x = this.walker.x > at[0] ? -1 : 1
    ring.scale.setScalar(0.35 + shy.out * 1.1); ring.material.opacity = shy.gone ? Math.max(0, 0.5 - shy.gone) : shy.out * 0.5
    figure.update(ms, face)
    if (shy.gone > 2) { figure.root.removeFromParent(); figure.dispose(); ring.removeFromParent(); ring.geometry.dispose(); ring.material.dispose(); this.shy = null }
  }
  /** Puts the paper where the rules say. Everybody hops along, a little out of step. */
  private place(dt: number) {
    const { walker, clock } = this
    for (const { state, figure, cone, phase, reflection } of this.outs) {
      const moving = state.mood === 'stroll' || state.mood === 'chase', quick = state.mood === 'chase' ? 15 : 7, away = Math.hypot(state.x - walker.x, state.z - walker.z), hot = state.mood === 'alert' || state.mood === 'chase'
      figure.root.position.set(state.x, 0, state.z)
      figure.card.scale.x = state.dx > 0.05 ? -1 : 1
      figure.card.position.y = state.mood === 'alert' ? Math.max(0, Math.sin(Math.min(1, state.t / 0.35) * Math.PI)) * 0.55 : moving ? Math.abs(Math.sin(clock * quick * 0.5 + phase)) * 0.16 : 0
      figure.card.rotation.z = moving ? Math.sin(clock * quick * 0.5 + phase) * 0.07 : 0
      // Far from the lantern they're only shapes in the grey, but you can always see which way they're looking.
      // In Dream's half only a raised lantern shows which one has colour: its reflections go grey in it.
      const shown = reflection && this.input.raised && away < rpg.NUMBERS.streets.reach.raised
      figure.card.material.color.setScalar(shown ? 0.4 : Math.min(1, Math.max(0.5, 1.25 - away / 16))); figure.card.material.opacity = shown ? 0.55 : 1
      cone.position.x = state.x; cone.position.z = state.z; cone.rotation.y = Math.atan2(-state.dz, state.dx)
      const reach = rpg.noticeFrom(this.input.raised) + this.heat; cone.scale.setScalar(cone.scale.x + (reach - cone.scale.x) * Math.min(1, dt * 9 || 1))
      cone.material.color.set(hot ? DANGER : PAPER); cone.material.opacity = state.mood === 'lost' ? 0 : (hot ? 0.36 : 0.3) * Math.min(1, Math.max(0, (13 - away) / 3))
    }
    const moving = !this.paused && Math.hypot(this.input.x, this.input.y) > 0.12
    this.friends.forEach(({ figure }, i) => {
      const at = this.path[Math.min(this.path.length - 1, 5 + i * 6)]!, one = this.friends[i]!, side = (i % 2 ? 0.42 : -0.3), was = figure.root.position.x
      const x = was + (at.x - was) * Math.min(1, dt * 11 || 1), z = figure.root.position.z + (at.z + side - figure.root.position.z) * Math.min(1, dt * 11 || 1)
      if (Math.abs(x - was) > 0.004) figure.card.scale.x = x > was ? 1 : -1
      figure.root.position.set(x, 0, z)
      // Two poses and a hop: a paper puppet running, without redrawing her every frame.
      const beat = clock * 9 + i * 1.3, stride = moving && Math.sin(beat) > 0
      if (moving !== one.stride) { one.stride = moving; figure.pose(moving ? POSES.run : POSES.stand, 90) }
      figure.card.position.y = moving ? Math.abs(Math.sin(beat / 1)) * 0.17 : 0; figure.card.rotation.z = moving ? (stride ? 0.05 : -0.05) : 0
    })
  }
  /** Where to draw a mark over one of them, in the world. */
  over(id: string): Vector3 | null { const one = this.outs.find(other => other.out.id === id); return id === 'herald' && this.boss ? this.boss.root.position.clone().setY(this.boss.height + 0.2) : one ? one.figure.root.position.clone().setY(one.figure.height + 0.35 + one.figure.card.position.y) : null }
  get ids() { return this.outs.map(one => ({ id: one.out.id, mood: one.state.mood })) }
  /** For the tests that walk it: where each lost thing is, and which way it's facing. */
  get around() { return this.outs.map(({ out, state }) => ({ id: out.id, ...state })) }
  dispose() {
    for (const one of this.outs) this.drop(one)
    for (const { figure } of this.friends) figure.dispose()
    this.boss?.dispose(); this.shy?.figure.dispose(); this.shy?.ring.geometry.dispose(); this.shy?.ring.material.dispose(); this.burst.geometry.dispose(); this.burst.material.dispose(); this.spotlight?.geometry.dispose(); this.spotlight?.material.dispose(); this.root.removeFromParent()
  }
}
