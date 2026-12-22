// One figure on the stage: a paper drawing on an upright card, with a soft shadow. It moves between poses and hops about by
// tweens, so a stand-in still feels alive. A sprite set can take its place behind the same few methods.
import { CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, type Texture } from 'three'
import { between, CELL } from '../art/paper'

const SCALE = 0.0088
export type Mood = 'wind' | 'hit' | 'hurt' | 'down' | 'home' | 'offer'
/** A foe's poses by what's happening to her, so a suitcase and a woman play the same scene. */
export interface Moods<P> { rest: readonly [P, P]; shut: readonly [P, P]; when: Record<Exclude<Mood, 'offer'>, P> & { offer?: P } }
export class Figure<P> {
  readonly root = new Group()
  readonly card: Mesh<PlaneGeometry, MeshBasicMaterial>
  private readonly shadow: Mesh<PlaneGeometry, MeshBasicMaterial>
  private readonly canvas = document.createElement('canvas')
  private readonly texture: CanvasTexture
  private from: P
  private to: P
  private now: P
  private t = 1
  private length = 1
  private since = 0
  private idle: readonly [P, P] | null
  private clock = Math.random() * 4

  constructor(private draw: (g: CanvasRenderingContext2D, pose: P) => void, idle: readonly [P, P], soft: Texture, readonly tall: number, scale = 1, private readonly moods?: Moods<P>) {
    this.canvas.width = CELL.width; this.canvas.height = CELL.height
    this.texture = new CanvasTexture(this.canvas); this.texture.colorSpace = SRGBColorSpace; this.texture.anisotropy = 4
    const w = CELL.width * SCALE, h = CELL.height * SCALE, plane = new PlaneGeometry(w, h)
    plane.translate((0.5 - CELL.x / CELL.width) * w, (CELL.y / CELL.height - 0.5) * h, 0)
    this.card = new Mesh(plane, new MeshBasicMaterial({ map: this.texture, transparent: true, alphaTest: 0.04 }))
    this.shadow = new Mesh(new PlaneGeometry(1.9, 0.9), new MeshBasicMaterial({ map: soft, color: new Color('#000'), transparent: true, opacity: 0.42, depthWrite: false }))
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = 0.02
    this.root.add(this.shadow, this.card); this.root.scale.setScalar(scale)
    this.idle = idle; this.from = this.to = this.now = idle[0]
    this.paint()
  }
  /** Where the top of it is, in the world. */
  get height() { return this.tall * this.root.scale.y }
  redraw(draw: (g: CanvasRenderingContext2D, pose: P) => void) { this.draw = draw; this.paint() }
  /** Moves to a pose over `ms`, and stays there until told otherwise. */
  pose(to: P, ms = 120) { this.idle = null; this.from = this.now; this.to = to; this.t = 0; this.length = Math.max(1, ms) }
  mood(name: Mood, ms = 120) { const to = this.moods?.when[name]; if (to) this.pose(to, ms) }
  /** On her feet: open, or braced with her pane shut. */
  relax(shut = false, ms = 220) { if (this.moods) this.rest(shut ? this.moods.shut : this.moods.rest, ms) }
  /** Goes back to breathing between two poses. */
  rest(idle: readonly [P, P], ms = 220) { this.pose(idle[0], ms); this.idle = idle }
  update(ms: number, face: number) {
    this.card.rotation.y = face
    this.shadow.material.opacity = 0.42 / (1 + Math.max(0, this.card.position.y) * 1.5)
    this.since += ms; this.clock += ms / 1000
    const moving = this.t < 1
    if (moving) this.t = Math.min(1, this.t + ms / this.length)
    // Drawn on twos, like animation on paper: about 24 a second while it moves, 9 while it breathes.
    if (this.since < (moving ? 38 : 110)) return
    this.since = 0
    if (moving || !this.idle) { if (!moving && this.now === this.to) return; const e = 1 - (1 - this.t) ** 3; this.now = this.t >= 1 ? this.to : between(this.from, this.to, e) }
    else this.now = between(this.idle[0], this.idle[1], 0.5 - Math.cos(this.clock * 2.4) / 2)
    this.paint()
  }
  private paint() {
    const g = this.canvas.getContext('2d')!
    g.clearRect(0, 0, CELL.width, CELL.height)
    this.draw(g, this.now)
    this.texture.needsUpdate = true
  }
  dispose() { this.texture.dispose(); this.card.geometry.dispose(); this.card.material.dispose(); this.shadow.geometry.dispose(); this.shadow.material.dispose() }
}
