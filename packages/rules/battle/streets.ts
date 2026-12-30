// The region you explore: three streets and a heart, made by hand (HR1). What's in them changes each night, from a seed. And
// how a lost thing walks about, notices you, chases you and gives up. No drawing here: the stage draws what this says.
import { NUMBERS } from './numbers'

const N = NUMBERS.streets
/** Along the street, and across it. The shops are at the back, where z is low. */
export type Spot = readonly [x: number, z: number]
/** What stands in a street, and the circles you can't walk through. */
export const SOLID = {
  crates: [[0, 0, 1.05]], planter: [[0, 0, 0.8]], stall: [[-0.8, 0, 1.05], [0.8, 0, 1.05]], table: [[0, 0, 0.95]], postbox: [[0, 0, 0.6]],
  tram: [[-3, 0, 1.35], [-1, 0, 1.35], [1, 0, 1.35], [3, 0, 1.35]], fountain: [[0, 0, 2.5]],
} as const satisfies Record<string, readonly (readonly [number, number, number])[]>
export type PropKind = keyof typeof SOLID
export interface Prop { kind: PropKind; at: Spot }
/** A lost thing's beat: it walks between two spots and looks where it's going. */
export interface Beat { id: string; from: Spot; to: Spot }
/** The one that's too shy to fight, the tram that only needs its bell rung, and a table somebody laid for six. */
export type Stop = 'shy' | 'tram' | 'table'
export interface StreetPlan {
  id: 'row' | 'bend' | 'steps' | 'square'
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
const at = (kind: PropKind, x: number, z: number): Prop => ({ kind, at: [x, z] })
const beat = (id: string, from: Spot, to: Spot): Beat => ({ id, from, to })

export const REGION: readonly StreetPlan[] = [
  { id: 'row', length: 46, out: 2, fights: ['chain', 'quick'],
    props: [at('crates', 7, 2.4), at('stall', 12, -1.6), at('planter', 17, 1.2), at('stall', 22.5, 2.2), at('crates', 27, -1.9), at('table', 31.5, 1.4), at('stall', 36.5, -1.4), at('planter', 40.5, 2.6)],
    beats: [beat('a', [14.5, 1.6], [20, -1.6]), beat('b', [25, 0.2], [30, -0.4]), beat('c', [33.5, 2.8], [39, 0.6])],
    finds: [[9.5, 3.6], [24, -2.8], [34, -2.8]], doors: [[15.5, -3], [20, -3], [30.5, -3]], stop: { kind: 'shy', at: [9, -2.7] }, lamp: [43.5, -0.4] },
  { id: 'bend', length: 50, out: 2, fights: ['glass', 'hunt'],
    props: [at('planter', 6, -1.8), at('postbox', 9.5, 2.6), at('tram', 17, 0.4), at('crates', 24.5, 2.6), at('table', 28.5, -1.4), at('table', 31.6, 1.8), at('planter', 36, -2), at('crates', 40, 1)],
    beats: [beat('a', [8.4, -2.9], [12.6, -2.1]), beat('b', [25.8, 0.2], [34, 0.2]), beat('c', [38, -0.6], [42.6, -2])],
    finds: [[17.5, 3.4], [30, 3.6], [38.2, 3.4]], doors: [[22, -3], [33, -3], [42.5, -3]], glass: [17, -2.9], stop: { kind: 'tram', at: [13.4, 2.4] }, lamp: [47.5, 0.2] },
  { id: 'steps', length: 48, out: 2, fights: ['chain', 'glass', 'hunt'],
    props: [at('stall', 7.5, 0.6), at('planter', 13, 2.8), at('planter', 13, -2.2), at('crates', 18.6, 0.4), at('table', 20.6, -2.2), at('table', 26, 2.2), at('postbox', 30.4, -0.2), at('stall', 35.5, 1.8), at('planter', 39.5, -1.8)],
    beats: [beat('a', [10.6, -1.4], [16, 0.4]), beat('b', [21.4, 0.3], [28, 0.1]), beat('c', [32.4, -1.4], [38, -0.4])],
    finds: [[15.6, 3.6], [22, 3.4], [33.4, -2.9]], doors: [[10, -3], [24, -3], [37, -3]], stop: { kind: 'table', at: [26, 3.7] }, lamp: [45.5, 0] },
  { id: 'square', length: 26, out: 0, fights: [], beats: [], finds: [],
    props: [at('planter', 5.5, -2.2), at('planter', 5.5, 3), at('fountain', 21.5, -1.6)] },
]
/** Where the coven woman waits, in the heart. */
export const HERALD_AT: Spot = [16.4, 0.4]
/** The three things on tonight's list, one a street. */
export const LOST = ['key', 'watch', 'letter'] as const
export type Lost = (typeof LOST)[number]
/** The pane in the wall. */
export const WALL_GLASS = 'flame' as const

export interface Out { id: string; beat: Beat; fight: string; seed: number }
export interface Tonight { out: Out[]; find: { id: Lost; at: Spot } | null; glass: Spot | null; door: Spot | null }

const mixed = (seed: number, salt: number) => { let a = (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0; a = Math.imul(a ^ (a >>> 15), 1 | a); a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a; return ((a ^ (a >>> 14)) >>> 0) / 4294967296 }
/** What's in one street tonight. The same seed always gives the same night. */
export function tonight(seed: number, street: number): Tonight {
  const plan = REGION[street]!, salt = street * 100, roll = (n: number) => mixed(seed, salt + n)
  const beats = plan.beats.map((one, i) => ({ one, r: roll(i) })).sort((a, b) => a.r - b.r).slice(0, plan.out).map(({ one }) => one).sort((a, b) => a.from[0] - b.from[0])
  const first = Math.floor(roll(20) * plan.fights.length)
  return {
    out: beats.map((one, i) => ({ id: one.id, beat: one, fight: plan.fights[(first + i) % plan.fights.length]!, seed: 1 + Math.floor(roll(30 + i) * 2 ** 30) })),
    find: plan.finds.length ? { id: LOST[street]!, at: plan.finds[Math.floor(roll(40) * plan.finds.length)]! } : null,
    glass: plan.glass ?? null,
    door: plan.doors?.length ? plan.doors[Math.floor(roll(50) * plan.doors.length)]! : null,
  }
}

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
export function sees(plan: StreetPlan, one: Prowler, you: Walker): boolean {
  const x = you.x - one.x, z = you.z - one.z, away = Math.hypot(x, z)
  if (away > noticeFrom(you.raised)) return false
  return (away < 0.01 || (x * one.dx + z * one.dz) / away > N.cone) && !hidden(plan, [one.x, one.z], [you.x, you.z])
}
/** One moment of a lost thing's walk. */
export function prowl(plan: StreetPlan, { from, to }: Beat, one: Prowler, you: Walker, dt: number): Prowler {
  const next = { ...one, t: one.t + dt }, away = Math.hypot(you.x - one.x, you.z - one.z)
  const go = (x: number, z: number, speed: number) => {
    const size = Math.hypot(x - one.x, z - one.z), step = Math.min(size, speed * dt)
    if (size > 0.01) { next.dx = (x - one.x) / size; next.dz = (z - one.z) / size; [next.x, next.z] = push(plan, one.x + next.dx * step, one.z + next.dz * step, 0.35) }
    return size
  }
  const turn = (mood: Prowler['mood']) => { next.mood = mood; next.t = 0 }
  if (one.mood === 'stroll' || one.mood === 'look') {
    if (sees(plan, one, you)) { turn('alert'); return next }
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
