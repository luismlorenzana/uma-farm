// The shapes the Hollow shares with the other tracks. A refusal is uma-engine's own, so the save says why in the rules' words.
// The bond is still a copy: the shared contract is uma-platform #283's, and #277 takes it once it's released.
export { Refusal, refuse } from '@luismlorenzana/uma-engine'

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
