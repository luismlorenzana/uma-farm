// The shapes the Hollow shares with the other tracks, copied from uma-engine's contracts (version 1 and 0.2.0). When the
// engine's package lands in this repo, this file becomes its import.
export type HeroineId = string
export type PerkName = 'friend' | 'trusted' | 'dating' | 'trueLove'
export type Tier = 'met' | 'friend' | 'trusted' | 'dating' | 'true-love'

export interface BondView { heroine: HeroineId; tier: Tier; bar: number; perks: Record<PerkName, boolean> }
export interface BattleOrder { party: HeroineId[]; bonds: BondView[]; encounter: string; seed: number }
/** Who did what for whom. The words are the story's. */
export interface Moment { kind: string; by: HeroineId; whom?: HeroineId; foe?: string }
export interface BattleReport {
  encounter: string
  won: boolean
  fought: HeroineId[]
  barSpent: Record<HeroineId, number>
  moments: Moment[]
  found?: { id: string; count: number }[]
}

export class Refusal extends Error {
  constructor(message: string) { super(message); this.name = 'Refusal' }
}
/** Ends a rule with a reason in plain words. Nothing changes. */
export function refuse(message: string): never { throw new Refusal(message) }
