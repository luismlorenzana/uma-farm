// What a fight is made of, and the small questions everything else asks of it. The rules that change one are in hits.ts (what
// a Heroine does to a foe), foes.ts (what they do back) and battle.ts (whose turn it is, and what she may do).
import type { BattleOrder, Moment, PerkName } from './contracts'
import { LIFTS, OPPOSITE, UNDOES, type Answer, type Drop, type Element, type Flourish, type Habit, type Keepsake, type Lift, type Mood, type Part, type Petal, type State, type Style, type Trouble } from './elements'
import type { Lead } from './covens'
import type { FoeSpec } from './encounters'
import { elementOf, type Pane } from './glass'
import { NUMBERS as N, type Difficulty } from './numbers'
import type { RegionId } from './regions'

export interface HeroSpec { id: string; element: Element; style: Style; part: Part; habit: Habit; health: number; power: number; pace: number; breath: number; flourish?: Flourish; petals?: Petal[]; keepsakes?: Keepsake[] }
/** The lifts and drops on somebody, and how many of her own turns each has left. */
export type States = Partial<Record<State, number>>
export interface Hero extends HeroSpec {
  most: { health: number; breath: number }
  /** Knocked down by her opposite: until her own turn she can't take the light or stand in front of anyone (HR14). */
  dazzled: boolean
  /** Who she stands in front of until her next turn: herself, a friend, the lantern. */
  guards: string[]
  /** How hard she hits back when she does. 0 when she doesn't. */
  answers: number
  states: States
  /** A little health on top of her own. It goes first. */
  shield: number
  /** Her Colour, 0 to 100. */
  ring: number
  /** Her bond's perks that are lit tonight. Life says which. */
  perks: Record<PerkName, boolean>
  /** What she has already done for a friend: her extra hit this round, her rescue and her strike with you this fight. */
  did: { follow: boolean; save: boolean; duo: boolean }
  /** Her own rules that work once a fight, and have. */
  once: string[]
  /** What she did last, and whether it froze her: Frost only. */
  last: Move['do'] | null
  frozen: boolean
  /** By a Dream woman's pane: the next blow finds one of her that isn't her. */
  double: boolean
}
export interface Foe extends FoeSpec {
  most: number
  /** Knocked down: she loses her next move. */
  dazzled: boolean
  /** Just back up: until she has moved, nothing can knock her down. */
  wary: boolean
  /** Caught in a flash of the lantern: the first hit counts as her weakness, whatever it is. */
  startled: boolean
  /** Swung back at the lantern: the blow lands on her next move. */
  swinging: boolean
  /** Who she's looking at: `lantern`, or a Heroine. */
  aim: string
  /** What she's like to talk to. A coven woman does the asking herself. */
  mood: Mood
  /** Which mask she's wearing. */
  mask: number
  /** Storm only: whether lightning is what comes next. */
  bolt: boolean
  /** Moves behind this mask, how hot she is (Flame only), and whether she'll keep her feet once. */
  moves: number
  heat: number
  footing: boolean
  /** Whether she'll look past whoever's in front, once. */
  sly: boolean
  /** Who a lost thing that calls has called, and keeps on at. */
  called?: string | null
  /** Who a shelter stands in front of. */
  covers: string | null
  states: States
  /** What's stuck to her, who left it, and how many moves it has left. */
  trouble: Trouble | null
  by: string | null
  troubled: number
  /** Whose shot a friend can follow, and who left the drop that stings. */
  spotted: string | null
  stung: boolean
}

/** Her four skills: her colour, her part's two, and her colour the other way. */
export const SKILLS = ['colour', 'part', 'second', 'other'] as const
export type Skill = (typeof SKILLS)[number]
export type Move =
  | { do: 'strike' | Skill | 'duo' | 'guard' | 'pass' | 'rekindle'; at: string }
  | { do: 'shine'; pane: Pane }
  /** Buys a Heroine's colour back from a Steel woman. */
  | { do: 'buy'; at: string }
  | { do: 'draw' | 'bloom' | 'hold' | 'take' | 'refuse' | 'know' }
  | { do: 'ask'; at: string }
  | { do: 'answer'; how: Answer }
  | { do: 'thanks'; pick: 'glass' | 'light' }
export type Blow = 'strike' | Skill | 'answer' | 'follow' | 'through' | 'encore' | 'duo'
export type FightEvent =
  | { is: 'round'; n: number }
  | { is: 'turn'; who: string }
  | { is: 'hit'; by: string; at: string; how: Blow; element: Element | null; amount: number; weak: boolean; left: number }
  | { is: 'opened'; who: string; trouble: Trouble }
  | { is: 'trouble'; who: string; trouble: Trouble }
  | { is: 'dazzled'; who: string; stopped: boolean }
  | { is: 'again'; who: string }
  | { is: 'offer' }
  | { is: 'bloom'; by: string; amount: number; left: Record<string, number> }
  | { is: 'pass'; by: string; to: string; count: number }
  | { is: 'guard'; who: string; guards: string[]; answers: boolean }
  | { is: 'heal'; by: string; at: string; amount: number; left: number }
  /** A lift or a drop lands on somebody, or meets its opposite and both go. */
  | { is: 'state'; by: string; at: string; state: State; turns: number }
  | { is: 'shine'; pane: Pane; who: string; left: number }
  /** A ward turns an attack away. */
  | { is: 'ward'; by: string; element: Element }
  /** A freed woman's pane at work, and a blow that found nobody because of one. */
  | { is: 'hers'; pane: Pane; who: string }
  | { is: 'nobody'; by: string; at: string }
  | { is: 'rekindle'; who: string; health: number; left: number }
  | { is: 'draw' }
  | { is: 'home'; who: string }
  /** Back up: braced, or `bare` when something startled her. */
  | { is: 'rise'; who: string; bare?: true }
  | { is: 'open'; who: string }
  | { is: 'doze'; who: string }
  /** Hurt by what's on her at the start of her move: her cracks, or a Blaster's sting. */
  | { is: 'crack'; who: string; amount: number; left: number }
  | { is: 'nip'; by: string; at: string; on: string; amount: number; left: number }
  | { is: 'swing'; by: string }
  | { is: 'bolt'; by: string; at: string; on: string; amount: number; left: number }
  | { is: 'mask'; who: string; mask: number; element: Element; amount: number; left: number }
  | { is: 'offered'; who: string; mask: number }
  | { is: 'answered'; how: 'take' | 'refuse' | 'know'; mask: number }
  /** Her own rule at work, or her keepsake's, so you can see whose doing it was. */
  | { is: 'flourish'; who: string; which: Flourish; whom?: string }
  | { is: 'keepsake'; who: string; which: Keepsake }
  /** Everybody standing gets some health back at once. */
  | { is: 'warm'; by: string; left: Record<string, number> }
  | { is: 'asked'; who: string }
  | { is: 'spoke'; who: string; how: Answer; well: boolean; mood: Mood }
  | { is: 'thanks'; who: string; pick: 'glass' | 'light'; element: Element; left: number }
  | { is: 'full-colour'; who: string }
  | { is: 'duo'; who: string }
  | { is: 'saved'; who: string; by: string }
  /** Every foe who wasn't winding up looks at her now. */
  | { is: 'decoy'; who: string }
  /** Her coven's rule at work. */
  | { is: 'tide'; low: boolean }
  | { is: 'locked'; who: string; by: string }
  | { is: 'unlocked'; who: string[] }
  | { is: 'faces'; who: string; count: number }
  /** One of her that wasn't her. */
  | { is: 'popped'; who: string }
  | { is: 'heat'; who: string; heat: number }
  | { is: 'spotlight'; who: string; by: string }
  | { is: 'frozen'; who: string; slow: boolean }
  | { is: 'thaw'; who: string }
  | { is: 'gust'; who: string }
  | { is: 'root'; who: string; by: string }
  /** A foe gets some back: her roots, or a mender. */
  | { is: 'mended'; who: string; amount: number; left: number }
  /** She kept her feet, this once. */
  | { is: 'footing'; who: string }
  | { is: 'spite'; who: string }
  | { is: 'sly'; who: string; at: string }
  | { is: 'sapped'; who: string; amount: number }
  | { is: 'shelter'; who: string; whom: string }
  | { is: 'blow'; by: string; on: string; amount: number; left: number }
  | { is: 'floored'; who: string }
  | { is: 'foe-again'; who: string }
  | { is: 'dark'; amount: number; left: number }
  /** A lost thing's habit (docs/foes.md, "The kinds"): it took Light from the lantern, or it called one of them. */
  | { is: 'drain'; by: string; amount: number; left: number }
  | { is: 'called'; who: string; at: string }
  | { is: 'guttered'; who: string }
  | { is: 'won' }
  | { is: 'lost'; why: 'lantern' | 'guttered' }

export interface Fight {
  encounter: string
  gentle: boolean
  /** Your lantern's rank, and how much stronger or weaker than it this place is. */
  rank: number
  gap: number
  seed: number
  rolls: number
  round: number
  light: { now: number; most: number }
  /** The lantern this round: whether you've used it, whether it's drawn in, and whether the next pane is free. */
  lantern: { used: boolean; drawn: boolean; free: boolean }
  /** The glass it holds. */
  panes: Pane[]
  /** The pane shining on whoever's turn it is, the wide one shining on everybody this round, and the ward that's up. */
  tint: Pane | null
  /** A Flame or Radiance woman's pane on her (docs/foes.md, "The pane she gives you"): it heats every hit she makes this turn. */
  heat?: { who: string; coven: 'flame' | 'radiance' } | null
  /** A pane she shone and then only struck with: a Strike has no colour for it, so it waits for her next skill (HR17). */
  kept?: { who: string; pane: Pane } | null
  wash: Element | null
  ward: Element | null
  /** By a Shade woman's pane: nobody can find the lantern until the round ends. */
  unlit: boolean
  heroes: Hero[]
  foes: Foe[]
  /** Who still moves this round, after whoever's turn it is. */
  line: string[]
  /** The Heroine who's choosing. */
  turn: string | null
  /** She has just knocked somebody down, so she goes again or passes the light. */
  again: boolean
  /** They're all down: strike together, or carry on. */
  offer: boolean
  /** You're talking to one of them: what she'll do next is up to your answer, and then she wants to thank you. Once a fight. */
  asking: { foe: string; step: 'talk' | 'thanks' } | null
  asked: boolean
  /** She's waiting for an answer: which mask just cracked, and whose. */
  deal: number | null
  dealer: string | null
  /** You noticed what she lost, by day. */
  noticed: boolean
  /** Who last held the light. Storm women look for her. */
  marked: string | null
  /** What the coven women have done to the round: whose colour is bought, who's in the light, and whether the line runs backwards.
   * And what the last Heroine did, for Frost. */
  locked: string[]
  spot: string | null
  ebb: boolean
  lastDid: { who: string; what: Move['do'] } | null
  /** How often the light has been passed in this chain, and who has held it. */
  chain: { count: number; held: string[] }
  over: 'won' | 'lost' | null
  /** What a loss was about, for her hint. */
  tally: { colours: number; blows: number; wasted: number; passes: number; shines: number; bolts: number }
  moments: Moment[]
  /** What the last step did, in order. */
  events: FightEvent[]
}
/** What she brings into a fight from the one before. */
export interface Carried { health: number; breath: number; ring: number }
/** How one foe of a taught fight is set up: multiples of her health, her power and her pace. */
export interface Tune { health?: number; power?: number; pace?: number; /** She's winding up at the lantern as the fight begins. */ swinging?: boolean }
export interface Order extends BattleOrder {
  heroes: HeroSpec[]; panes?: Pane[]; noticed?: boolean; difficulty?: Difficulty
  /** The coven women in it, whoever leads first. Without any, the encounter's name says who's there. */
  leads?: Lead[]
  /** Your lantern's rank, and the rank of the place you're in. Left out, they're the same. */
  rank?: number; depth?: number
  /** The region of the Hollow it's in, whose kinds of lost thing walk its streets. Left out, the home crossing's. */
  region?: RegionId
  /** How it started, out on the street: you startled them, or they caught you from behind (HR3). Otherwise pace decides. */
  start?: 'flash' | 'caught'
  /** A taught fight's own set-up (the battle spec, HR32): each seat's health, power and pace, as multiples of the fight's own. */
  tune?: Readonly<Record<string, Tune>>
  /** A foe asleep as the fight begins: the third night's, so troubles and openings are met through her (the battle spec, HR32). */
  dozing?: string
  /** The lantern's Light and everybody's health, when the night began before this fight. */
  light?: { now: number; most: number }
  carried?: Record<string, Carried>
}

/** mulberry32: the same seed and count give the same roll on every device. */
export function roll(fight: Fight): number {
  let a = (fight.seed + Math.imul(++fight.rolls, 0x9e3779b9)) >>> 0
  a = Math.imul(a ^ (a >>> 15), 1 | a)
  a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296
}
export const pick = <T>(fight: Fight, list: readonly T[]): T => list[Math.floor(roll(fight) * list.length)]!
export const standing = <T extends { health: number }>(list: readonly T[]): T[] => list.filter(one => one.health > 0)
export const holder = (fight: Fight): Hero | undefined => fight.heroes.find(one => one.id === fight.turn)

export const has = (hero: Hero, petal: Petal) => !!hero.petals?.includes(petal)
export const keeps = (hero: Hero, keepsake: Keepsake) => !!hero.keepsakes?.includes(keepsake)
/** Her own rule at work. True when she has it. */
export function flair(fight: Fight, hero: Hero, which: Flourish, whom?: Hero | Foe): boolean {
  if (hero.flourish !== which) return false
  fight.events.push({ is: 'flourish', who: hero.id, which, ...(whom && { whom: whom.id }) })
  return true
}
/** Her keepsake at work, for the ones that work once a fight. */
export function spend(fight: Fight, hero: Hero, which: Keepsake): boolean {
  if (!keeps(hero, which) || hero.once.includes(which)) return false
  hero.once.push(which); fight.events.push({ is: 'keepsake', who: hero.id, which })
  return true
}

/** Puts a lift or a drop on somebody. It doesn't stack: the same one starts over, and one that meets its opposite clears it. */
export function put(fight: Fight, by: string, at: Hero | Foe, state: State, turns: number = N.states.turns): void {
  const against = UNDOES[state]
  if (at.states[against]) { const { [against]: _, ...rest } = at.states; at.states = rest } else at.states = { ...at.states, [state]: Math.max(turns, at.states[state] ?? 0) }
  fight.events.push({ is: 'state', by, at: at.id, state, turns: at.states[state] ?? 0 })
  // Up or down the line at once, if she's still to move this round.
  if (at.states.swift && state === 'swift' && fight.line.includes(at.id)) fight.line = [at.id, ...fight.line.filter(id => id !== at.id)]
  if (at.states.slow && state === 'slow' && fight.line.includes(at.id)) fight.line = [...fight.line.filter(id => id !== at.id), at.id]
}
/** One of her own turns has gone by. */
export function tick(one: Hero | Foe): void { one.states = Object.fromEntries(Object.entries(one.states).flatMap(([state, left]) => (left > 1 ? [[state, left - 1]] : []))) }
export const isLift = (state: State): state is Lift => state in LIFTS
export const liftsOf = (one: Hero | Foe) => (Object.keys(one.states) as State[]).filter(isLift)
export const dropsOf = (one: Hero | Foe) => (Object.keys(one.states) as State[]).filter((state): state is Drop => !isLift(state))
/** How hard somebody hits, and how much she takes, with what's on her. */
export const hitting = (one: Hero | Foe) => (one.states.bright ? 1 + N.states.hit : one.states.dim ? 1 - N.states.hit : 1)
export const taking = (one: Hero | Foe) => (one.states.bare ? 1 + N.states.take : one.states.veiled ? 1 - N.states.take : 1)
export const paceOf = (one: Hero | Foe) => ('trouble' in one && one.trouble === 'snared' ? 0 : one.pace + (one.states.swift ? N.states.pace : one.states.slow ? -N.states.pace : 0))

/** The whole round's line, quickest first. Whoever moves twice is in it twice. */
export const byPace = (fight: Fight) => [...standing<Hero | Foe>(fight.heroes), ...standing<Hero | Foe>(fight.foes)]
  .flatMap(one => ('turns' in one && one.turns ? [{ id: one.id, pace: paceOf(one) }, { id: one.id, pace: paceOf(one) - 5 }] : [{ id: one.id, pace: paceOf(one) }])).sort((a, b) => b.pace - a.pace).map(one => one.id)

export const fits = (element: Element, foe: { element: Element }) => OPPOSITE[foe.element] === element
export const isOpen = (foe: Foe) => !foe.dazzled && !foe.wary && foe.plan !== 'double'
/** Whether this colour would knock her down: it's her opposite, or she's startled and anything would. */
export const drops = (element: Element, foe: Foe) => foe.startled || fits(element, foe)
/** The colour of what she does now: the pane on her, the wide one on everybody, or her own. */
export const colourNow = (fight: Fight, hero: Hero): Element => (fight.turn === hero.id && fight.tint ? elementOf(fight.tint) : fight.wash ?? hero.element)
export const powerOf = (hero: Hero) => hero.power * hitting(hero)
export const together = (fight: Fight) => Math.round(standing(fight.heroes).reduce((sum, one) => sum + powerOf(one), 0))

/** Her Colour is full and she'll use it on her next skill, unless she's keeping it to strike with you. */
export const canDuo = (hero: Hero) => hero.ring >= 100 && hero.perks.trueLove && !hero.did.duo
export const inFullColour = (hero: Hero) => hero.ring >= 100 && !canDuo(hero)
