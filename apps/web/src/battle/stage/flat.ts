// The fight drawn on paper, for a phone that can't open the street in 3D. The same figures, places and moments, with no camera.
// It's also what the tests play on: with nothing to draw with, everything lands at once.
import * as rpg from '@farm/rules/battle'
import { CELL, drawHeroine, drawThing, POSES, THING_POSES, type Pose, type ThingPose } from '../art/paper'
import { rivalLook, type Fighter, type Rival } from '../cast'
import { GLASS } from '../theme'
import { foeSpots, heroSpots, LANTERN, type Spot } from './spots'
import type { FightStage, OnScreen, Shot } from './stage'

interface Standing { spot: Spot; draw: (g: CanvasRenderingContext2D) => void; tall: number }
export class Flat implements FightStage {
  still = false
  hurry = false
  onFrame: (() => void) | null = null
  private readonly g: CanvasRenderingContext2D | null
  private readonly on = new Map<string, Standing>()
  private team: readonly { who: Fighter; hero: rpg.Hero }[] = []
  private rival: (slot: string | undefined) => Rival | undefined = () => undefined
  private fight: rpg.Fight | null = null
  private colour = 0
  private lamp: Spot = LANTERN.team
  private raf = 0
  private readonly poses = new Map<string, Pose>()

  constructor(private readonly canvas: HTMLCanvasElement) { this.g = canvas.getContext('2d') }
  private get tall() { return this.canvas.clientHeight || 390 }
  /** The street from the front: across as it is, and nearer is lower and larger. */
  private place([x, z]: Spot): { x: number; y: number; size: number } {
    const w = this.canvas.clientWidth || 844, size = this.tall / 390 * (0.5 + z * 0.02)
    return { x: w * 0.47 + x * 49 * size * 2, y: this.tall * 0.66 + z * 13, size }
  }

  set(team: readonly { who: Fighter; hero: rpg.Hero }[], fight: rpg.Fight, rival: (slot: string | undefined) => Rival | undefined) {
    this.team = team; this.rival = rival; this.lamp = team.length > 1 ? LANTERN.team : LANTERN.alone; this.pose(fight)
  }
  pose(fight: rpg.Fight) {
    this.fight = fight; this.on.clear()
    const homes = heroSpots(this.team.map(({ hero }) => hero)), foes = foeSpots(fight.foes, this.team.length === 1), { which } = rpg.unsure(fight)
    for (const { who } of this.team) {
      const hero = fight.heroes.find((one) => one.id === who.id)!, pose = this.poses.get(who.id) ?? (hero.health <= 0 || hero.dazzled ? POSES.kneel : hero.guards.length ? POSES.guard : POSES.ready)
      this.on.set(who.id, { spot: homes.get(who.id)!, tall: 2.4, draw: (g) => drawHeroine(g, who.look, pose) })
    }
    for (const foe of fight.foes) {
      if (foe.health <= 0) continue
      const like = rpg.looksLike(fight, foe), down = like.dazzled ? 'down' : like.swinging ? 'wind' : 'ready', masks = like.masks?.length ?? 3
      const pose: ThingPose = like.wary ? { ...THING_POSES.ready, shut: 1 } : THING_POSES[down]
      this.on.set(foe.id, {
        spot: foes.get(foe.id)!, tall: foe.plan === 'root' ? 1.2 : foe.thing === 'herald' ? 2.75 : 2.3,
        draw: (g) => {
          if (foe.plan === 'double' && !which) g.globalAlpha = 0.38
          if (foe.thing === 'herald' && foe.plan !== 'root') { g.translate(CELL.x * 2, 0); g.scale(-1, 1); drawHeroine(g, rivalLook(this.rival(like.slot), like.element, like.mask, masks), like.dazzled ? POSES.kneel : like.swinging ? POSES.wind : POSES.ready) }
          else drawThing(g, foe.plan === 'root' ? 'root' : foe.thing as 'umbrella', GLASS[foe.element].hue, GLASS[foe.element].shape, pose)
          g.globalAlpha = 1
        },
      })
    }
    this.paint()
  }
  private paint() {
    const { g, canvas } = this
    if (!g) return
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight
    if (canvas.width !== Math.round(w * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio) }
    g.setTransform(ratio, 0, 0, ratio, 0, 0)
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, this.colour ? '#a9d3e2' : '#8f8d94'); sky.addColorStop(0.55, this.colour ? '#ead9b5' : '#6d6b72'); sky.addColorStop(0.56, this.colour ? '#c9b28e' : '#5c5a61'); sky.addColorStop(1, this.colour ? '#a98f68' : '#3d3b42')
    g.fillStyle = sky; g.fillRect(0, 0, w, h)
    const lamp = this.place(this.lamp), glow = g.createRadialGradient(lamp.x, lamp.y - 60, 4, lamp.x, lamp.y - 60, h * 0.55)
    glow.addColorStop(0, 'rgba(255,214,140,.55)'); glow.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = glow; g.fillRect(0, 0, w, h)
    for (const [id, { spot, draw }] of [...this.on.entries()].sort(([, a], [, b]) => a.spot[1] - b.spot[1])) {
      if (this.hidden.has(id)) continue
      const at = this.place(spot); g.save(); g.translate(at.x - CELL.x * at.size * 1.15, at.y - CELL.y * at.size * 1.15); g.scale(at.size * 1.15, at.size * 1.15); draw(g); g.restore()
    }
  }
  /** Foes whose own picture stands in their place: the page draws those, not this. */
  private hidden: ReadonlySet<string> = new Set()
  unseen(ids: ReadonlySet<string>) { this.hidden = ids; this.paint() }
  where(id: string): OnScreen {
    const one = this.on.get(id), { x, y, size } = this.place(one?.spot ?? this.lamp)
    return { x, y: one ? y : y - 60, top: one ? y - one.tall * 118 * size : y - 90 }
  }
  async play(event: rpg.FightEvent, _now: rpg.Fight, land: () => void) {
    // Whoever's doing something steps into it. The rest catch up when the step's over.
    const by = 'by' in event && this.team.some(({ who }) => who.id === event.by) ? event.by : null
    if (by && this.fight) { this.poses.set(by, POSES.strike); this.pose(this.fight) }
    land()
    await this.wait(['round', 'turn', 'open', 'again', 'state'].includes(event.is) ? 90 : 380)
    if (by && this.fight) { this.poses.delete(by); this.pose(this.fight) }
  }
  wait(ms: number): Promise<void> { return this.g ? new Promise((done) => setTimeout(done, this.hurry ? ms / 2.2 : ms)) : Promise.resolve() }
  async flood(to: number) { this.colour = to; this.paint() }
  async settle() { if (this.fight) this.pose(this.fight) }
  async won() { this.colour = 1; for (const { who } of this.team) this.poses.set(who.id, POSES.win); if (this.fight) this.pose(this.fight); this.poses.clear(); await this.wait(600) }
  async lost() { await this.wait(500) }
  hang(_reach: number) { this.paint() }
  jump(_shot: Shot) { this.paint() }
  lean(_id: string) { this.paint() }
  start() { if (!this.raf) { const tick = () => { this.raf = requestAnimationFrame(tick); this.onFrame?.() }; this.raf = requestAnimationFrame(tick) } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0 }
  resize() { this.paint() }
  lighter() { /* There's nothing to take away. */ }
  dispose() { this.stop(); this.onFrame = null }
}
