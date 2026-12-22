// The Hollow's battle (docs/rpg/definition.md): pure, seeded and replayable. A state and a move give the next state and the
// events that led there, in order, which is all a screen needs to play it.
import { refuse, type BattleOrder, type BattleReport, type Moment } from './contracts'
import { OPPOSITE, type Element } from './elements'
import { encounter, type FoeSpec } from './encounters'
import { DIFFICULTY, NUMBERS as N, type Difficulty } from './numbers'

export interface HeroSpec { id: string; element: Element; health: number; power: number; pace: number; breath: number }
export interface Hero extends HeroSpec { most: { health: number; breath: number } }
export interface Foe extends FoeSpec {
  most: number
  /** Knocked down: she loses her next move. */
  dazzled: boolean
  /** Just back up: until she has moved, a weakness hurts and can't knock her down. */
  wary: boolean
  /** Swung back at the lantern: the blow lands on her next move. */
  swinging: boolean
}

export type Move = { do: 'strike' | 'colour'; at: string }
export type FightEvent =
  | { is: 'round'; n: number }
  | { is: 'turn'; who: string }
  | { is: 'hit'; by: string; at: string; how: Move['do']; amount: number; weak: boolean; left: number }
  | { is: 'dazzled'; who: string; stopped: boolean }
  | { is: 'again'; who: string }
  | { is: 'home'; who: string }
  | { is: 'rise'; who: string }
  | { is: 'open'; who: string }
  | { is: 'nip'; by: string; at: string; amount: number; left: number }
  | { is: 'swing'; by: string }
  | { is: 'blow'; by: string; amount: number; left: number }
  | { is: 'guttered'; who: string }
  | { is: 'won' }
  | { is: 'lost'; why: 'lantern' | 'guttered' }

export interface Fight {
  encounter: string
  seed: number
  rolls: number
  round: number
  light: { now: number; most: number }
  heroes: Hero[]
  foes: Foe[]
  /** Who still moves this round, after whoever's turn it is. */
  line: string[]
  /** The Heroine who's choosing. */
  turn: string | null
  over: 'won' | 'lost' | null
  /** What a loss was about, for her hint. */
  tally: { colours: number; blows: number; wasted: number }
  moments: Moment[]
  /** What the last step did, in order. */
  events: FightEvent[]
}

export interface Order extends BattleOrder { heroes: HeroSpec[]; difficulty?: Difficulty }

/** mulberry32: the same seed and count give the same roll on every device. */
function roll(fight: Fight): number {
  let a = (fight.seed + Math.imul(++fight.rolls, 0x9e3779b9)) >>> 0
  a = Math.imul(a ^ (a >>> 15), 1 | a)
  a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296
}

const standing = <T extends { health: number }>(list: T[]) => list.filter(one => one.health > 0)
const byPace = (fight: Fight) => [...standing(fight.heroes), ...standing(fight.foes)].sort((a, b) => b.pace - a.pace).map(one => one.id)

export function prepare(order: Order): Fight {
  const lead = order.heroes[0]
  if (!lead || order.heroes.length > 5) return refuse('One to five Heroines go down together.')
  const { light, foes, id } = encounter(order.encounter, lead.element), scale = DIFFICULTY[order.difficulty ?? 'normal']
  const fight: Fight = {
    encounter: id, seed: order.seed, rolls: 0, round: 0, light: { now: Math.round(light * scale.light), most: Math.round(light * scale.light) },
    heroes: order.heroes.map(hero => ({ ...hero, most: { health: hero.health, breath: hero.breath } })),
    foes: foes.map(foe => {
      const health = Math.round(foe.health * scale.foeHealth)
      return { ...foe, health, most: health, power: Math.round(foe.power * scale.foePower), dazzled: false, wary: false, swinging: false }
    }),
    line: [], turn: null, over: null, tally: { colours: 0, blows: 0, wasted: 0 }, moments: [], events: [],
  }
  runOn(fight)
  return fight
}

/** The next state. The one before it is never changed. */
export function step(before: Fight, move: Move): Fight {
  if (before.over) return refuse('This fight is over.')
  const fight: Fight = {
    ...before, light: { ...before.light }, line: [...before.line], tally: { ...before.tally }, moments: [...before.moments], events: [],
    heroes: before.heroes.map(one => ({ ...one })), foes: before.foes.map(one => ({ ...one })),
  }
  const hero = fight.heroes.find(one => one.id === fight.turn), foe = standing(fight.foes).find(one => one.id === move.at)
  if (!hero) return refuse('It isn\'t her turn.')
  if (!foe) return refuse('Pick somebody who\'s still standing.')
  if (move.do !== 'strike' && move.do !== 'colour') return refuse('She doesn\'t know how to do that.')
  if (move.do === 'colour' && hero.breath < N.colourCost) return refuse('She\'s out of Breath. A Strike gets some back.')
  const again = hit(fight, hero, foe, move.do)
  if (settle(fight)) return fight
  if (again) fight.events.push({ is: 'again', who: hero.id })
  else { fight.turn = null; runOn(fight) }
  return fight
}

/** Lands a hit. True when it knocked somebody down, so she goes again. */
function hit(fight: Fight, hero: Hero, foe: Foe, how: Move['do']): boolean {
  const colour = how === 'colour', weak = colour && OPPOSITE[foe.element] === hero.element
  const base = hero.power * (colour ? N.colour * (weak ? N.weakness : foe.element === hero.element ? N.ownColour : 1) : 1)
  const amount = Math.round(base * (foe.dazzled ? N.dazzledTarget : 1) * (1 - N.spread + roll(fight) * N.spread * 2))
  hero.breath = colour ? hero.breath - N.colourCost : Math.min(hero.most.breath, hero.breath + N.strikeBreath)
  if (colour) fight.tally.colours++
  if (weak && (foe.dazzled || foe.wary)) fight.tally.wasted++
  foe.health = Math.max(0, foe.health - amount)
  fight.events.push({ is: 'hit', by: hero.id, at: foe.id, how, amount, weak, left: foe.health })
  const down = weak && !foe.dazzled && !foe.wary
  if (down && foe.health > 0) {
    foe.dazzled = true
    fight.events.push({ is: 'dazzled', who: foe.id, stopped: foe.swinging })
    if (foe.swinging) fight.moments.push({ kind: 'saved-lantern', by: hero.id, foe: foe.thing })
    foe.swinging = false
  }
  if (foe.health === 0) fight.events.push({ is: 'home', who: foe.id })
  return down
}

/** Ends the fight if it's over. */
function settle(fight: Fight): boolean {
  if (!standing(fight.foes).length) { fight.over = 'won'; fight.events.push({ is: 'won' }) }
  else if (fight.light.now <= 0) { fight.over = 'lost'; fight.events.push({ is: 'lost', why: 'lantern' }) }
  else if (!standing(fight.heroes).length) { fight.over = 'lost'; fight.events.push({ is: 'lost', why: 'guttered' }) }
  if (fight.over) { fight.turn = null; fight.line = [] }
  return fight.over !== null
}

/** Plays the foes' moves until a Heroine has to choose. */
function runOn(fight: Fight): void {
  while (!fight.over) {
    if (!fight.line.length) { fight.line = byPace(fight); fight.events.push({ is: 'round', n: ++fight.round }) }
    const id = fight.line.shift()!
    if (standing(fight.heroes).some(hero => hero.id === id)) { fight.turn = id; fight.events.push({ is: 'turn', who: id }); return }
    const foe = standing(fight.foes).find(one => one.id === id)
    if (foe) { act(fight, foe); settle(fight) }
  }
}

function act(fight: Fight, foe: Foe): void {
  if (foe.dazzled) { foe.dazzled = false; foe.wary = true; fight.events.push({ is: 'rise', who: foe.id }); return }
  if (foe.wary) { foe.wary = false; fight.events.push({ is: 'open', who: foe.id }) }
  if (foe.plan === 'swing') {
    foe.swinging = !foe.swinging
    if (foe.swinging) { fight.events.push({ is: 'swing', by: foe.id }); return }
    fight.light.now = Math.max(0, fight.light.now - foe.power)
    fight.tally.blows++
    fight.events.push({ is: 'blow', by: foe.id, amount: foe.power, left: fight.light.now })
    return
  }
  const targets = standing(fight.heroes), pick = roll(fight), hero = pick < 0.5 ? undefined : targets[Math.floor((pick - 0.5) * 2 * targets.length)]
  if (hero) hero.health = Math.max(0, hero.health - foe.power)
  else fight.light.now = Math.max(0, fight.light.now - foe.power)
  fight.events.push({ is: 'nip', by: foe.id, at: hero?.id ?? 'lantern', amount: foe.power, left: hero?.health ?? fight.light.now })
  if (hero?.health === 0) fight.events.push({ is: 'guttered', who: hero.id })
}

/** Who moves next, soonest first, as if nobody falls. */
export function nextUp(fight: Fight, count: number): string[] {
  const line = [...(fight.turn ? [fight.turn] : []), ...fight.line], round = byPace(fight)
  while (round.length && line.length < count) line.push(...round)
  return line.slice(0, count)
}

/** Whether her colour would knock this foe down right now. */
export const wouldDazzle = (hero: Pick<Hero, 'element' | 'breath'>, foe: Foe) =>
  hero.breath >= N.colourCost && OPPOSITE[foe.element] === hero.element && !foe.dazzled && !foe.wary

/** What went wrong, for her hint after a loss. */
export function whatHappened(fight: Fight): 'no-colour' | 'let-it-swing' | 'hit-the-same-one' | 'nearly' {
  const { colours, blows, wasted } = fight.tally
  return colours < 2 ? 'no-colour' : blows > 0 ? 'let-it-swing' : wasted > 1 ? 'hit-the-same-one' : 'nearly'
}

export function result(fight: Fight): BattleReport | null {
  if (!fight.over) return null
  const fought = fight.heroes.map(hero => hero.id)
  return { encounter: fight.encounter, won: fight.over === 'won', fought, moments: fight.moments,
    barSpent: Object.fromEntries(fought.map(id => [id, N.spark.fight])) }
}
