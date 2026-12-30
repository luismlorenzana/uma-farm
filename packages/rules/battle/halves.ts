// Each coven's half of its city's mirror (the battle spec's HR4; docs/night.md, "The covens' halves"): whose half a street is,
// and what each coven's rule does to walking there. Each is its fight rule carried over to the street, and each number is one
// knob in HALVES. Only the timing lives here; the walk keeps the clock.
import type { Lead } from './covens'
import type { Element } from './elements'
import { HALVES } from './numbers'
import { REGIONS, type RegionId } from './regions'
import type { Spot, StreetPlan } from './streets'

/** Whose half a street is: the first street the outer coven's, the second the inner's, and the third whoever holds the heart
 * tonight, so the last street leads into her own ground (the inner coven's, when nobody does). Only a city's mirror has halves,
 * and its heart has none. */
export function halfOf(night: { region?: RegionId | undefined; street: number; holder?: Lead | null | undefined }): Element | null {
  const covens = REGIONS[night.region ?? 'well'].covens
  if (!covens || night.street > 2) return null
  return night.street === 2 ? night.holder?.coven ?? covens[1] : covens[night.street]!
}

/** Storm: a lantern held up this long draws the lightning. */
export const struck = (raisedFor: number): boolean => raisedFor >= HALVES.storm.hold
/** Shade: how far the lantern reaches here, against what it would. */
export const reachHere = (half: Element | null, reach: number): number => (half === 'shade' ? reach * HALVES.shade.reach : reach)
/** Steel: the Light a find or a lamp costs here. */
export const priceHere = (half: Element | null): number => (half === 'steel' ? HALVES.steel.price : 0)
/** Tide: whether the tide's turned, after this long in the street, so every beat runs the other way. */
export const tideTurned = (t: number): boolean => Math.floor(t / HALVES.tide.every) % 2 === 1
/** Flame: how much further they notice you, after this long since you came in or last lit a lamp. */
export const heatHere = (t: number): number => Math.floor(t / HALVES.flame.every) * HALVES.flame.step
/** Radiance: where along the street the spotlight is, sweeping there and back. */
export function spotlightAt(t: number, length: number): number {
  const leg = (t / HALVES.radiance.sweep) % 2
  return (leg < 1 ? leg : 2 - leg) * length
}
export const inSpotlight = (x: number, t: number, length: number): boolean => Math.abs(x - spotlightAt(t, length)) < HALVES.radiance.wide
/** Frost: whether standing still this long has frozen you. */
export const frozen = (stillFor: number): boolean => stillFor >= HALVES.frost.still
/** Gale: how many gusts have come after this long, and how fast walking back into the wind goes. */
export const gusts = (t: number): number => Math.floor(t / HALVES.gale.every)
export const intoTheWind = (dx: number): number => (dx < 0 ? HALVES.gale.against : 1)
/** Thorn: where its roots grow across the street, one in each lost thing's lane, and whether a raised lantern here withers one. */
export const rootsOf = (plan: StreetPlan): Spot[] => plan.beats.map(({ from, to }) => [Math.round((from[0] + to[0]) * 5) / 10, Math.round((from[1] + to[1]) * 5) / 10] as const)
export const withers = (root: Spot, at: Spot): boolean => Math.hypot(root[0] - at[0], root[1] - at[1]) < HALVES.thorn.wither
