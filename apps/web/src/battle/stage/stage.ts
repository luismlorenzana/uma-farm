// What the fight's screen asks of a stage. `Arena` is the street in 3D. `Flat` is the same fight drawn on paper, for a phone that
// can't open the other, and for the tests.
import type * as rpg from '@farm/rules/battle'
import type { Fighter, Rival } from '../cast'

export type Shot = 'choose' | 'team' | 'wide' | 'charge' | 'won' | 'lost'
export interface OnScreen { x: number; y: number; top: number }
export interface FightStage {
  /** Calmer: no shakes, no tilts, no drift. */
  still: boolean
  /** Twice as fast, while somebody's in a hurry. */
  hurry: boolean
  /** Every frame, once the camera has moved: the interface follows the figures with it. */
  onFrame: (() => void) | null
  /** Puts everybody where the fight has them. */
  set(team: readonly { who: Fighter; hero: rpg.Hero }[], fight: rpg.Fight, rival: (slot: string | undefined) => Rival | undefined): void
  /** The lantern in its place, with this much of the street in colour round it. */
  hang(reach: number): void
  /** The whole street gets its colour back, or loses it. */
  flood(to: number, ms?: number): Promise<void>
  jump(shot: Shot): void
  wait(ms: number): Promise<void>
  /** Shows one thing the rules said. `land` is called at the moment of contact, for the number and the sound. */
  play(event: rpg.FightEvent, now: rpg.Fight, land: () => void): Promise<void>
  /** Everybody's back in their places, except whoever's standing in front of somebody. */
  settle(guarding?: readonly string[]): Promise<void>
  /** Which foes lie down, which stand, and which you can see aren't really there. */
  pose(fight: rpg.Fight): void
  /** Somebody's talking to you: she leans in, or it steps out in front. */
  lean(id: string): void
  won(): Promise<void>
  lost(): Promise<void>
  /** Where somebody is on the screen, in CSS px: `lantern`, a Heroine or a foe, by id. */
  where(id: string): OnScreen
  start(): void
  stop(): void
  resize(): void
  /** Fewer effects, the same picture. */
  lighter(): void
  /** The fight is in this region of the Hollow: the street behind it, where the stage draws one. */
  dress?(region: rpg.RegionId): void
  /** Foes whose own published picture stands where they are, so the stage doesn't draw its paper one (docs/foes.md, "Their
   * pictures"). Everybody else is drawn as before. */
  unseen?(ids: ReadonlySet<string>): void
  dispose(): void
}
