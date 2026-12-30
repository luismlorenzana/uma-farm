// A street of the Hollow, and how a lost thing walks about in it, notices you, chases you and gives up. The regions themselves,
// three streets and a heart each, are in regions.ts. No drawing here: the stage draws what this says.
import { NUMBERS } from './numbers'

const N = NUMBERS.streets
/** Along the street, and across it. The shops are at the back, where z is low. */
export type Spot = readonly [x: number, z: number]
/** What stands in a street, and the circles you can't walk through. The last six are the regions' landmarks, one in each heart. */
export const SOLID = {
  crates: [[0, 0, 1.05]], planter: [[0, 0, 0.8]], stall: [[-0.8, 0, 1.05], [0.8, 0, 1.05]], table: [[0, 0, 0.95]], postbox: [[0, 0, 0.6]],
  tram: [[-3, 0, 1.35], [-1, 0, 1.35], [1, 0, 1.35], [3, 0, 1.35]], fountain: [[0, 0, 2.5]],
  strongbox: [[0, 0, 0.9]], bollard: [[0, 0, 0.55]], machine: [[0, 0, 0.75]], drift: [[-0.5, 0, 0.9], [0.5, 0, 0.9]], hedge: [[-1, 0, 0.8], [0, 0, 0.8], [1, 0, 0.8]], shelf: [[-0.8, 0, 0.7], [0.8, 0, 0.7]],
  vault: [[0, 0, 2.4]], stage: [[-1.5, 0, 1.8], [1.5, 0, 1.8]], flue: [[0, 0, 1.6]], stair: [[0, 0, 2.2]], rotunda: [[0, 0, 2.6]], bell: [[0, 0, 2.4]],
  /** Thorn's roots, across a lane in its half (docs/night.md, "The covens' halves"). */
  bramble: [[0, 0, 0.75]],
} as const satisfies Record<string, readonly (readonly [number, number, number])[]>
export type PropKind = keyof typeof SOLID
export interface Prop { kind: PropKind; at: Spot }
/** A lost thing's beat: it walks between two spots and looks where it's going. */
export interface Beat { id: string; from: Spot; to: Spot }
/** The one that's too shy to fight, the tram that only needs its bell rung, and a table somebody laid for six. */
export type Stop = 'shy' | 'tram' | 'table'
export interface StreetPlan {
  /** Its own in its region: the stage dresses it by this. */
  id: string
  /** You come in at 0 and leave at this end. */
  length: number
  props: readonly Prop[]
  /** More beats than there are lost things, so they aren't always in the same place. */
  beats: readonly Beat[]
  /** How many are out tonight, and which fights they can be. */
  out: number
  fights: readonly string[]
  /** Where something might be lying. One is, tonight. You only see it by a raised lantern. */
  finds: readonly Spot[]
  /** A pane of glass set in the wall. */
  glass?: Spot
  /** Where a hidden way round might be, in the back wall. One is, tonight, and only a raised lantern finds it (HR1). */
  doors?: readonly Spot[]
  /** Something to do here that isn't a fight. */
  stop?: { kind: Stop; at: Spot }
  lamp?: Spot
}
/** The three things on tonight's list, one a street, wherever you go down. */
export const LOST = ['key', 'watch', 'letter'] as const
export type Lost = (typeof LOST)[number]

// ── walking about ──
/** You, as the lost things see you: where the lantern is, which way it's going, and whether it's up. */
export interface Walker { x: number; z: number; dx: number; dz: number; raised: boolean }
/** A lost thing out for a walk. `asleep` counts down after a fight or a reload, so nobody jumps on you the moment you're back. */
export interface Prowler { x: number; z: number; dx: number; dz: number; mood: 'stroll' | 'look' | 'alert' | 'chase' | 'lost'; t: number; leg: 0 | 1 }
export const startBeat = ({ from, to }: Beat): Prowler => { const size = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1; return { x: from[0], z: from[1], dx: (to[0] - from[0]) / size, dz: (to[1] - from[1]) / size, mood: 'stroll', t: 0, leg: 1 } }

const solids = (plan: StreetPlan) => plan.props.flatMap(({ kind, at: [x, z] }) => SOLID[kind].map(([dx, dz, r]) => [x + dx, z + dz, r] as const))
/** Where you end up when you try to go somewhere: the street's things push back, and there's no leaving it. */
export function push(plan: StreetPlan, x: number, z: number, body: number = N.body): Spot {
  let px = Math.min(plan.length - 0.6, Math.max(0.6, x)), pz = Math.min(N.front, Math.max(N.back, z))
  for (const [ox, oz, r] of solids(plan)) {
    const dx = px - ox, dz = pz - oz, away = Math.hypot(dx, dz), room = r + body
    if (away < room) { const k = room / (away || 1); px = ox + (away ? dx : 1) * k; pz = Math.min(N.front, Math.max(N.back, oz + dz * k)) }
  }
  return [px, pz]
}
/** Whether something solid stands between two spots. Nothing sees through a tram. */
export function hidden(plan: StreetPlan, a: Spot, b: Spot): boolean {
  const lx = b[0] - a[0], lz = b[1] - a[1], long = lx * lx + lz * lz || 1
  return solids(plan).some(([ox, oz, r]) => { const k = Math.min(1, Math.max(0, ((ox - a[0]) * lx + (oz - a[1]) * lz) / long)); return Math.hypot(a[0] + lx * k - ox, a[1] + lz * k - oz) < r * 0.8 })
}
/** How far off it would notice you, the way you're standing now. Behind its back, only if you're almost on top of it. */
export const noticeFrom = (raised: boolean) => (raised ? N.notice.raised : N.notice.lowered)
/** `more` is how much further than usual they notice you: Flame's street heating up (docs/night.md, "The covens' halves"). */
export function sees(plan: StreetPlan, one: Prowler, you: Walker, more = 0): boolean {
  const x = you.x - one.x, z = you.z - one.z, away = Math.hypot(x, z)
  if (away > noticeFrom(you.raised) + more) return false
  return (away < 0.01 || (x * one.dx + z * one.dz) / away > N.cone) && !hidden(plan, [one.x, one.z], [you.x, you.z])
}
/** One moment of a lost thing's walk. */
export function prowl(plan: StreetPlan, { from, to }: Beat, one: Prowler, you: Walker, dt: number, more = 0): Prowler {
  const next = { ...one, t: one.t + dt }, away = Math.hypot(you.x - one.x, you.z - one.z)
  const go = (x: number, z: number, speed: number) => {
    const size = Math.hypot(x - one.x, z - one.z), step = Math.min(size, speed * dt)
    if (size > 0.01) { next.dx = (x - one.x) / size; next.dz = (z - one.z) / size; [next.x, next.z] = push(plan, one.x + next.dx * step, one.z + next.dz * step, 0.35) }
    return size
  }
  const turn = (mood: Prowler['mood']) => { next.mood = mood; next.t = 0 }
  if (one.mood === 'stroll' || one.mood === 'look') {
    if (sees(plan, one, you, more)) { turn('alert'); return next }
    if (one.mood === 'look') { if (next.t > N.rest) { next.leg = one.leg ? 0 : 1; turn('stroll') } return next }
    if (go(...(one.leg ? to : from), N.stroll) < 0.15 || one.t > 12) turn('look')
  } else if (one.mood === 'alert') {
    if (away > 0.01) { next.dx = (you.x - one.x) / away; next.dz = (you.z - one.z) / away }
    if (next.t > N.alert) turn('chase')
  } else if (one.mood === 'chase') {
    go(you.x, you.z, N.chase)
    // It gives up when you're far off, or when your light's down and there's something between you.
    if (away > N.giveUp || (!you.raised && away > N.notice.lowered && hidden(plan, [one.x, one.z], [you.x, you.z]))) turn('lost')
  } else if (next.t > N.lost) { next.leg = 0; turn('stroll') }
  return next
}
/** Whether you've reached the lamp: beside it, or anywhere at its end of the street, so nobody walks past it. */
export const atLamp = ({ lamp }: StreetPlan, x: number, z: number): boolean => !!lamp && (x >= lamp[0] - 0.3 || Math.hypot(lamp[0] - x, lamp[1] - z) < N.lamp)
/** The street as it is now: once its bell's been rung, the tram has gone. */
export const planNow = (plan: StreetPlan, done: readonly Stop[]): StreetPlan => (done.includes('tram') ? { ...plan, props: plan.props.filter(prop => prop.kind !== 'tram') } : plan)
/** The shy one, from hiding at 0 to beside you at 1. It ducks from a raised lantern, and comes out if you put it down near by
 * and stand still. */
export function coax(out: number, from: Spot, you: Walker, dt: number): number {
  const away = Math.hypot(from[0] - you.x, from[1] - you.z)
  if (you.raised && away < N.notice.raised) return Math.max(0, out - dt * 3)
  if (away > N.shy || Math.hypot(you.dx, you.dz) > 0.1) return Math.max(0, out - dt * 0.6)
  return Math.min(1, out + dt / N.coax)
}
/** A bell. Everything that isn't already after you turns to look. */
export function hear(one: Prowler, from: Spot): Prowler {
  const x = from[0] - one.x, z = from[1] - one.z, away = Math.hypot(x, z)
  return away > N.bell || one.mood === 'chase' || one.mood === 'alert' ? one : { ...one, mood: 'look', t: -1.6, dx: x / (away || 1), dz: z / (away || 1) }
}
/** Whether it's caught you, and how: from behind if you were running from it, or face to face (HR3). */
export function touched(one: Prowler, you: Walker): 'caught' | 'met' | null {
  const x = you.x - one.x, z = you.z - one.z, away = Math.hypot(x, z), going = Math.hypot(you.dx, you.dz)
  if (away > N.touch) return null
  return one.mood === 'chase' && going > 0.1 && (x * you.dx + z * you.dz) / ((away || 1) * going) > 0.2 ? 'caught' : 'met'
}
/** Whether a flash of the lantern would startle it: close, and it hasn't seen you. */
export const canFlash = (plan: StreetPlan, one: Prowler, you: Walker): boolean =>
  (one.mood === 'stroll' || one.mood === 'look' || one.mood === 'lost') && Math.hypot(you.x - one.x, you.z - one.z) < N.flash && !hidden(plan, [one.x, one.z], [you.x, you.z])
