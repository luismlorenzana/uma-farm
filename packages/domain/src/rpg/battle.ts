// The Hollow's battle (docs/rpg/definition.md): pure, seeded and replayable. A state and a move give the next state and the
// events that led there, in order, which is all a screen needs to play it.
import { refuse, type BattleOrder, type BattleReport, type Moment, type PerkName } from './contracts'
import { MOODS, OPPOSITE, TROUBLES, troubleOf, type Answer, type Element, type Flourish, type Habit, type Mood, type Part, type Petal, type Style, type Trouble } from './elements'
import { encounter, type FoeSpec } from './encounters'
import { DIFFICULTY, NUMBERS as N, type Difficulty } from './numbers'

export interface HeroSpec { id: string; element: Element; style: Style; part: Part; habit: Habit; health: number; power: number; pace: number; breath: number; flourish?: Flourish; petals?: Petal[] }
export interface Hero extends HeroSpec {
  most: { health: number; breath: number }
  /** Knocked down by her opposite: until her own turn she can't take the light or stand in front of anyone (HR14). */
  dazzled: boolean
  /** Who she stands in front of until her next turn: herself, a friend, the lantern. */
  guards: string[]
  /** She hits back when she does. */
  answers: boolean
  /** Turns left of hitting harder. */
  bright: number
  /** Her Colour, 0 to 100. */
  ring: number
  /** Her bond's perks that are lit tonight. Life says which. */
  perks: Record<PerkName, boolean>
  /** What she has already done for a friend: her extra hit this round, her rescue and her strike with you this fight. */
  did: { follow: boolean; save: boolean; duo: boolean }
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
  trouble: Trouble | null
  /** Moves until it wears off. */
  troubled: number
}

export type Move =
  | { do: 'strike' | 'colour' | 'part' | 'duo' | 'guard' | 'pass' | 'rekindle'; at: string }
  | { do: 'shine'; pane: Element }
  | { do: 'draw' | 'bloom' | 'hold' | 'take' | 'refuse' | 'know' }
  | { do: 'ask'; at: string }
  | { do: 'answer'; how: Answer }
  | { do: 'thanks'; pick: 'glass' | 'light' }
type Blow = 'strike' | 'colour' | 'part' | 'answer' | 'follow' | 'through' | 'duo'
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
  | { is: 'bright'; by: string; at: string }
  | { is: 'shine'; pane: Element; who: string; left: number }
  | { is: 'rekindle'; who: string; health: number; left: number }
  | { is: 'draw' }
  | { is: 'home'; who: string }
  /** Back up: braced, or `bare` when something startled her. */
  | { is: 'rise'; who: string; bare?: true }
  | { is: 'open'; who: string }
  | { is: 'doze'; who: string }
  | { is: 'crack'; who: string; amount: number; left: number }
  | { is: 'nip'; by: string; at: string; on: string; amount: number; left: number }
  | { is: 'swing'; by: string }
  | { is: 'bolt'; by: string; at: string; on: string; amount: number; left: number }
  | { is: 'mask'; who: string; mask: number; element: Element; amount: number; left: number }
  | { is: 'offered'; who: string; mask: number }
  | { is: 'answered'; how: 'take' | 'refuse' | 'know'; mask: number }
  /** Her own rule at work, so you can see whose doing it was. */
  | { is: 'flourish'; who: string; which: Flourish; whom?: string }
  /** Everybody standing gets some health back at once. */
  | { is: 'warm'; by: string; left: Record<string, number> }
  | { is: 'asked'; who: string }
  | { is: 'spoke'; who: string; how: Answer; well: boolean; mood: Mood }
  | { is: 'thanks'; who: string; pick: 'glass' | 'light'; element: Element; left: number }
  | { is: 'full-colour'; who: string }
  | { is: 'duo'; who: string }
  | { is: 'saved'; who: string; by: string }
  | { is: 'blow'; by: string; on: string; amount: number; left: number }
  | { is: 'floored'; who: string }
  | { is: 'foe-again'; who: string }
  | { is: 'dark'; amount: number; left: number }
  | { is: 'guttered'; who: string }
  | { is: 'won' }
  | { is: 'lost'; why: 'lantern' | 'guttered' }

export interface Fight {
  encounter: string
  gentle: boolean
  seed: number
  rolls: number
  round: number
  light: { now: number; most: number }
  /** The lantern this round: whether you've used it, and whether it's drawn in. */
  lantern: { used: boolean; drawn: boolean }
  /** The glass it holds. */
  panes: Element[]
  /** The pane shining on whoever's turn it is. */
  tint: Element | null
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
  /** She's waiting for an answer: which mask just cracked. */
  deal: number | null
  /** You noticed what she lost, by day. */
  noticed: boolean
  /** Who last held the light. Storm women look for her. */
  marked: string | null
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
export interface Order extends BattleOrder {
  heroes: HeroSpec[]; panes?: Element[]; noticed?: boolean; difficulty?: Difficulty
  /** How it started, out on the street: you startled them, or they caught you from behind (HR3). Otherwise pace decides. */
  start?: 'flash' | 'caught'
  /** The lantern's Light and everybody's health, when the night began before this fight. */
  light?: { now: number; most: number }
  carried?: Record<string, Carried>
}

/** mulberry32: the same seed and count give the same roll on every device. */
function roll(fight: Fight): number {
  let a = (fight.seed + Math.imul(++fight.rolls, 0x9e3779b9)) >>> 0
  a = Math.imul(a ^ (a >>> 15), 1 | a)
  a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a
  return ((a ^ (a >>> 14)) >>> 0) / 4294967296
}
const pick = <T>(fight: Fight, list: readonly T[]): T => list[Math.floor(roll(fight) * list.length)]!
export const standing = <T extends { health: number }>(list: readonly T[]): T[] => list.filter(one => one.health > 0)
const paceOf = (one: Hero | Foe) => ('trouble' in one && one.trouble === 'snared' ? 0 : one.pace)
const byPace = (fight: Fight) => [...standing<Hero | Foe>(fight.heroes), ...standing<Hero | Foe>(fight.foes)]
  .flatMap(one => ('turns' in one && one.turns ? [{ id: one.id, pace: paceOf(one) }, { id: one.id, pace: paceOf(one) - 5 }] : [{ id: one.id, pace: paceOf(one) }])).sort((a, b) => b.pace - a.pace).map(one => one.id)
const fits = (element: Element, foe: Pick<Foe, 'element'>) => OPPOSITE[foe.element] === element
const isOpen = (foe: Foe) => !foe.dazzled && !foe.wary
/** Whether this colour would knock her down: it's her opposite, or she's startled and anything would. */
const drops = (element: Element, foe: Foe) => foe.startled || fits(element, foe)
export const holder = (fight: Fight): Hero | undefined => fight.heroes.find(one => one.id === fight.turn)

/** From the seed, and not from the fight's own dice, so what she's like never changes what happens. */
const moodOf = (seed: number, seat: number): Mood => (Object.keys(MOODS) as Mood[])[Math.floor((Math.imul((seed ^ (seat * 0x5bd1e995)) >>> 0, 0x9e3779b1) >>> 0) / 4294967296 * 4)]!
/** Everybody in their places, before anyone has moved. */
export function lineUp(order: Order): Fight {
  const lead = order.heroes[0]
  if (!lead || order.heroes.length > 5) return refuse('One to five Heroines go down together.')
  const { light, foes, id, gentle = false } = encounter(order.encounter, lead.element), scale = DIFFICULTY[order.difficulty ?? 'normal'], most = Math.round(light * scale.light)
  const fight: Fight = {
    encounter: id, gentle, seed: order.seed, rolls: 0, round: 0, light: order.light ? { ...order.light } : { now: most, most }, lantern: { used: false, drawn: false }, panes: order.panes ?? [], tint: null,
    heroes: order.heroes.map(hero => {
      const perks = order.bonds.find(bond => bond.heroine === hero.id)?.perks ?? { friend: false, trusted: false, dating: false, trueLove: false }, more = perks.dating ? N.bonds.radiant : 1, health = Math.round(hero.health * more)
      return { ...hero, ...(gentle && { style: 'blade' as const }), health, power: hero.power * more, most: { health, breath: hero.breath }, dazzled: false, guards: [], answers: false, bright: 0, ring: 0, ...order.carried?.[hero.id], perks, did: { follow: false, save: false, duo: false } }
    }),
    foes: foes.map((foe, i) => {
      const strong = (power: number) => Math.round(power * scale.foePower), health = Math.round(foe.health * scale.foeHealth)
      const masks = foe.masks?.map(mask => ({ ...mask, health: Math.round(mask.health * scale.foeHealth), power: strong(mask.power), bolt: strong(mask.bolt) }))
      return { ...foe, health, most: health, power: strong(foe.power), ...(masks && { masks }), dazzled: false, wary: false, startled: order.start === 'flash', swinging: false, aim: 'lantern', mood: moodOf(order.seed, i), mask: 0, bolt: true, trouble: null, troubled: 0 }
    }),
    line: [], turn: null, again: false, offer: false, asking: null, asked: false, deal: null, noticed: order.noticed ?? false, marked: null, chain: { count: 0, held: [] }, over: null, tally: { colours: 0, blows: 0, wasted: 0, passes: 0, shines: 0, bolts: 0 }, moments: [], events: [],
  }
  return fight
}
export function prepare(order: Order): Fight {
  const fight = lineUp(order)
  for (const foe of fight.foes) foe.aim = look(fight, foe)
  if (order.start) {
    // Whoever did the surprising goes first, for the first round.
    const line = byPace(fight), ours = (id: string) => fight.heroes.some(one => one.id === id), first = line.filter(id => ours(id) === (order.start === 'flash'))
    fight.line = [...first, ...line.filter(id => !first.includes(id))]; fight.events.push({ is: 'round', n: ++fight.round })
  }
  runOn(fight)
  return fight
}

/** Her Colour is full and she'll use it on her next skill, unless she's keeping it to strike with you. */
export const inFullColour = (hero: Hero) => hero.ring >= 100 && !canDuo(hero)
export const canDuo = (hero: Hero) => hero.ring >= 100 && hero.perks.trueLove && !hero.did.duo
/** What her skills cost right now. After four passes, or in full colour, they're free. */
export const costOf = (fight: Fight, how: 'colour' | 'part') => { const hero = holder(fight); return fight.chain.count >= N.pass.free || (hero && inFullColour(hero)) ? 0 : how === 'colour' ? N.colourCost - (hero && has(hero, 'thrift') ? N.petal.thrift : 0) : N.partCost }
/** Whether her part's skill is for a friend and not for a foe. */
export const helps = (part: Part) => part === 'shield' || part === 'healer' || part === 'muse'

/** Why a move can't be made now, in plain words, or null when it can. */
export function whyNot(fight: Fight, move: Move): string | null {
  if (fight.over) return 'This fight is over.'
  const hero = holder(fight), friend = 'at' in move ? fight.heroes.find(one => one.id === move.at) : undefined
  if (!hero) return 'It isn\'t her turn.'
  if (move.do === 'take' || move.do === 'refuse' || move.do === 'know') return fight.deal === null ? 'Nobody has offered you anything.' : move.do === 'know' && !fight.noticed ? 'You don\'t know what she lost.' : null
  if (fight.deal !== null) return 'She\'s waiting for an answer.'
  if (move.do === 'answer') return fight.asking?.step === 'talk' ? null : 'Nobody has asked you anything.'
  if (move.do === 'thanks') return fight.asking?.step !== 'thanks' ? 'Nobody\'s thanking you.' : move.pick === 'glass' && !hasGlass(fight) ? 'Your lantern has that one already.' : null
  if (fight.asking) return 'She\'s waiting for an answer.'
  switch (move.do) {
    case 'strike': case 'colour': case 'part':
      if (move.do !== 'strike' && hero.breath < costOf(fight, move.do)) return 'She\'s out of Breath. A Strike gets some back.'
      if (move.do === 'part' && helps(hero.part)) return friend?.health || (hero.part === 'shield' && move.at === 'lantern') ? null : 'Pick somebody who\'s still standing.'
      return standing(fight.foes).some(one => one.id === move.at) ? null : 'Pick somebody who\'s still standing.'
    case 'duo': return !canDuo(hero) ? 'Not yet. Her Colour isn\'t full.' : standing(fight.foes).some(one => one.id === move.at) ? null : 'Pick somebody who\'s still standing.'
    case 'guard': return move.at === 'lantern' || friend?.health ? null : 'Pick somebody who\'s still standing.'
    case 'pass':
      if (!fight.again) return 'She can pass the light once she\'s knocked somebody down.'
      if (!friend?.health || friend === hero) return 'Pass it to a friend who\'s still standing.'
      if (friend.dazzled) return 'She\'s on the floor. She can\'t take it.'
      return fight.chain.held.includes(friend.id) ? 'She\'s already held it in this chain.' : null
    case 'shine': case 'draw': case 'rekindle': {
      if (fight.lantern.used) return 'The lantern has done its one thing this round.'
      const cost = move.do === 'shine' ? N.shine : move.do === 'rekindle' ? N.rekindle : 0
      if (move.do === 'shine' && !fight.panes.includes(move.pane)) return 'You haven\'t got that glass.'
      if (move.do === 'rekindle' && (!friend || friend.health > 0)) return 'She\'s still standing.'
      return fight.light.now > cost ? null : 'There isn\'t enough Light left for that.'
    }
    case 'ask': return !fight.offer ? 'They aren\'t all down.' : !canAsk(fight) ? 'You\'ve had your talk.' : standing(fight.foes).some(one => one.id === move.at) ? null : 'Pick somebody who\'s still here.'
    case 'bloom': case 'hold': return fight.offer ? null : 'They aren\'t all down.'
    default: return 'She doesn\'t know how to do that.'
  }
}

/** The next state. The one before it is never changed. */
export function step(before: Fight, move: Move): Fight {
  const why = whyNot(before, move)
  if (why) return refuse(why)
  const fight: Fight = {
    ...before, light: { ...before.light }, lantern: { ...before.lantern }, line: [...before.line], chain: { count: before.chain.count, held: [...before.chain.held] }, tally: { ...before.tally }, moments: [...before.moments], events: [],
    heroes: before.heroes.map(one => ({ ...one, did: { ...one.did } })), foes: before.foes.map(one => ({ ...one })),
  }
  const hero = holder(fight)!, friend = 'at' in move ? fight.heroes.find(one => one.id === move.at) : undefined, foe = 'at' in move ? fight.foes.find(one => one.id === move.at) : undefined
  // In full colour her skill is free and hits half as hard again.
  const full = (move.do === 'colour' || move.do === 'part') && inFullColour(hero) ? N.ring.more : 1
  if (full > 1) { fight.events.push({ is: 'full-colour', who: hero.id }) }
  switch (move.do) {
    case 'strike': hero.breath = Math.min(hero.most.breath, hero.breath + N.strikeBreath); return after(fight, hero, land(fight, hero, foe!, 1, 'strike', null))
    case 'colour': {
      hero.breath -= costOf(fight, 'colour'); fight.tally.colours++; if (full > 1) hero.ring = 0
      const element = fight.tint ?? hero.element, other = standing(fight.foes).find(one => one !== foe && isOpen(one) && drops(element, one)) ?? standing(fight.foes).find(one => one !== foe)
      const hits = hero.style === 'spell' ? standing(fight.foes) : hero.style === 'shot' ? [foe!, (has(hero, 'split') && other) || foe!] : [foe!], times = has(hero, 'focus') && hits.length === 1 ? N.petal.focus : N.colour[hero.style]
      let down = false
      for (const one of hits) if (one.health > 0) down = land(fight, hero, one, times * full, 'colour', element) || down
      if (has(hero, 'through') && other && other.health > 0) land(fight, hero, other, N.petal.through * full, 'through', null)
      if (has(hero, 'warm')) warm(fight, hero, N.petal.warm)
      return after(fight, hero, down)
    }
    case 'part': {
      const element = fight.tint ?? hero.element
      hero.breath -= costOf(fight, 'part'); if (full > 1) hero.ring = 0
      switch (hero.part) {
        case 'star': return after(fight, hero, land(fight, hero, foe!, (has(hero, 'steady') ? N.petal.steady : N.star.hit + (has(hero, 'long') ? N.petal.long : N.star.chain) * fight.chain.count) * full, 'part', element))
        case 'trickster': {
          const down = land(fight, hero, foe!, N.trouble * full, 'part', element), trouble = troubleOf(element), up = standing(fight.foes)
          // Drenched runs off onto whoever's beside her.
          for (const one of has(hero, 'spread') ? [foe!, ...up.filter(one => one !== foe)].slice(0, 2) : trouble === 'drenched' ? up.slice(Math.max(0, up.indexOf(foe!)), up.indexOf(foe!) + 2) : [foe!]) if (one.health > 0) { one.trouble = trouble; one.troubled = has(hero, 'deep') ? N.petal.deep : 2; fight.events.push({ is: 'trouble', who: one.id, trouble }) }
          return after(fight, hero, down)
        }
        case 'shield': return has(hero, 'wall') ? stand(fight, hero, [hero.id, ...standing(fight.heroes).filter(one => one !== hero).map(one => one.id), 'lantern'], false) : stand(fight, hero, [...new Set([hero.id, move.at, 'lantern'])], true)
        case 'healer': {
          fill(hero, 'heal')
          const dim = flair(fight, hero, 'lowlight') ? 1 + N.flourish.lowlight * (1 - fight.light.now / fight.light.most) : 1, much = N.heal * full * dim
          if (has(hero, 'all')) { for (const one of fight.heroes) one.dazzled = false; warm(fight, hero, Math.round(much * N.petal.all)); return end(fight, hero) }
          const amount = Math.min(Math.round(much), friend!.most.health - friend!.health)
          if (has(hero, 'lift')) friend!.bright = Math.max(friend!.bright, N.petal.lift)
          friend!.health += amount; friend!.dazzled = false; fight.events.push({ is: 'heal', by: hero.id, at: friend!.id, amount, left: friend!.health })
          return end(fight, hero)
        }
        case 'muse':
          fill(hero, 'lift')
          for (const one of new Set(has(hero, 'two') ? [friend!, hero] : [friend!])) { one.bright = N.bright.turns + (one === hero ? 1 : 0); fight.events.push({ is: 'bright', by: hero.id, at: one.id }) }
          // Whoever she lifts goes next, if she's still to move.
          if (has(hero, 'swift') && fight.line.includes(friend!.id)) fight.line = [friend!.id, ...fight.line.filter(id => id !== friend!.id)]
          return end(fight, hero)
      }
      break
    }
    case 'duo':
      hero.ring = 0; hero.did.duo = true; fight.events.push({ is: 'duo', who: hero.id }); fight.moments.push({ kind: 'duo-bloom', by: hero.id })
      return after(fight, hero, land(fight, hero, foe!, N.bonds.duo, 'duo', OPPOSITE[foe!.element]))
    case 'take': case 'refuse': case 'know': return answer(fight, hero, move.do)
    case 'guard': hero.breath = Math.min(hero.most.breath, hero.breath + N.guardBreath); return stand(fight, hero, [...new Set([hero.id, move.at])], false)
    case 'pass':
      fight.chain.count += hero.perks.trusted || friend!.perks.trusted ? N.bonds.trusted : 1; fight.chain.held.push(friend!.id); fight.marked = friend!.id; fill(friend!, 'held'); fight.tally.passes++; fight.turn = friend!.id; fight.again = fight.offer = false; fight.tint = null
      friend!.breath = Math.min(friend!.most.breath, friend!.breath + N.pass.breath); if (hero.bright) hero.bright--
      if (hero.flourish === 'lends') friend!.bright = Math.max(friend!.bright, 1)
      fight.events.push({ is: 'pass', by: hero.id, to: friend!.id, count: fight.chain.count })
      flair(fight, hero, 'lends')
      if (fight.chain.held.length === 5) fight.moments.push({ kind: 'perfect-chain', by: friend!.id })
      return fight
    case 'shine': fight.lantern.used = true; fight.light.now -= N.shine; fight.tint = move.pane; fight.tally.shines++; fight.events.push({ is: 'shine', pane: move.pane, who: hero.id, left: fight.light.now }); return fight
    case 'draw': fight.lantern = { used: true, drawn: true }; fight.events.push({ is: 'draw' }); return fight
    case 'rekindle':
      fight.lantern.used = true; fight.light.now -= N.rekindle; friend!.health = Math.ceil(friend!.most.health / 2); friend!.dazzled = false
      fight.events.push({ is: 'rekindle', who: friend!.id, health: friend!.health, left: fight.light.now }); fight.moments.push({ kind: 'rekindled', by: hero.id, whom: friend!.id })
      return fight
    case 'hold': fight.offer = false; return fight
    case 'ask': fight.offer = false; fight.asked = true; fight.asking = { foe: foe!.id, step: 'talk' }; fight.events.push({ is: 'asked', who: foe!.id }); return fight
    case 'answer': case 'thanks': return talk(fight, hero, move)
    case 'bloom': {
      const amount = Math.round(standing(fight.heroes).reduce((sum, one) => sum + powerOf(one), 0))
      for (const one of standing(fight.foes)) { one.health = Math.max(0, one.health - amount); one.dazzled = one.swinging = false; one.trouble = null; one.wary = one.health > 0 }
      fight.events.push({ is: 'bloom', by: hero.id, amount, left: Object.fromEntries(fight.foes.map(one => [one.id, one.health])) })
      for (const one of fight.foes) if (before.foes.find(old => old.id === one.id)!.health > 0) fight.events.push(one.health ? { is: 'rise', who: one.id } : { is: 'home', who: one.id })
      fight.moments.push({ kind: 'full-bloom', by: hero.id })
      return settle(fight) ? fight : end(fight, hero)
    }
  }
  return fight
}

const has = (hero: Hero, petal: Petal) => !!hero.petals?.includes(petal)
/** Whether her part's skill is for everybody, so there's nobody to choose. */
export const forAll = (hero: Hero) => (hero.part === 'shield' && has(hero, 'wall')) || (hero.part === 'healer' && has(hero, 'all'))
const flair = (fight: Fight, hero: Hero, which: Flourish, whom?: Hero): boolean => { if (hero.flourish !== which) return false; fight.events.push({ is: 'flourish', who: hero.id, which, ...(whom && { whom: whom.id }) }); return true }
function warm(fight: Fight, hero: Hero, amount: number): void {
  for (const one of standing(fight.heroes)) one.health = Math.min(one.most.health, one.health + amount)
  fight.events.push({ is: 'warm', by: hero.id, left: Object.fromEntries(fight.heroes.map(one => [one.id, one.health])) })
}
const powerOf = (hero: Hero) => hero.power * (hero.bright ? 1 + N.bright.more : 1)
/** Lands one hit. True when it knocked her down, through her weakness or through a trouble this way of fighting opens. */
function land(fight: Fight, hero: Hero, foe: Foe, times: number, how: Blow, element: Element | null): boolean {
  const weak = (element !== null && fits(element, foe)) || (foe.startled && isOpen(foe)), extra = how === 'answer' || how === 'follow' || how === 'through', opens = foe.trouble && !extra ? TROUBLES[foe.trouble].opens : null
  const opened = opens !== null && (opens === 'any' || opens === hero.style) && isOpen(foe)
  const base = powerOf(hero) * times * (weak ? N.weakness : element === foe.element ? N.ownColour : 1) * (1 + N.pass.step * fight.chain.count)
  const amount = Math.round(base * (foe.dazzled ? N.dazzledTarget : 1) * (1 - N.spread + roll(fight) * N.spread * 2)), down = (weak || opened) && isOpen(foe)
  if (weak && !isOpen(foe)) fight.tally.wasted++
  foe.health = Math.max(0, foe.health - amount); foe.startled = false
  fight.events.push({ is: 'hit', by: hero.id, at: foe.id, how, element, amount, weak, left: foe.health })
  if (opened) { fight.events.push({ is: 'opened', who: foe.id, trouble: foe.trouble! }); foe.trouble = null }
  if (down && foe.health > 0) {
    foe.dazzled = true
    fight.events.push({ is: 'dazzled', who: foe.id, stopped: foe.swinging })
    if (foe.swinging) fight.moments.push({ kind: 'saved-lantern', by: hero.id, foe: foe.thing })
    foe.swinging = false
  }
  if (down && !extra) {
    fill(hero, 'weak')
    // A friend who's quick to join in adds a hit, once a round.
    const friend = foe.health > 0 && fight.heroes.find(one => one !== hero && one.health > 0 && !one.dazzled && one.perks.friend && !one.did.follow && (one.part === 'star' || one.part === 'trickster'))
    if (friend) { friend.did.follow = true; fight.moments.push({ kind: 'followed-up', by: friend.id, whom: hero.id }); land(fight, friend, foe, N.bonds.follow, 'follow', null) }
  }
  if (foe.health === 0 && !fight.events.some(event => event.is === 'home' && event.who === foe.id)) fell(fight, foe)
  // Sending one home is as good as knocking one down, for her.
  return down || (!extra && foe.health === 0 && !foe.masks && standing(fight.foes).length > 0 && flair(fight, hero, 'finisher'))
}
/** Her Colour fills when she's being herself. Alone in her opening, there's only one thing to learn. */
function fill(hero: Hero, habit: Habit): void { if (hero.habit === habit) hero.ring = Math.min(100, hero.ring + N.ring.step) }
/** Nothing left. A mask cracks, everybody strikes into the next one, and she makes you an offer; or she goes home. */
function fell(fight: Fight, foe: Foe): void {
  const next = foe.masks?.[foe.mask + 1]
  if (!next && foe.trouble) {
    const heir = standing(fight.foes).find(one => !one.trouble), hers = standing(fight.heroes).find(one => one.flourish === 'jumps')
    if (heir && hers) { flair(fight, hers, 'jumps'); heir.trouble = foe.trouble; heir.troubled = 2; fight.events.push({ is: 'trouble', who: heir.id, trouble: foe.trouble }) }
  }
  if (!next) { fight.events.push({ is: 'home', who: foe.id }); if (foe.masks) fight.moments.push({ kind: 'freed', by: fight.turn ?? fight.heroes[0]!.id, foe: foe.thing }); return }
  const amount = Math.round(standing(fight.heroes).reduce((sum, one) => sum + powerOf(one), 0))
  Object.assign(foe, { mask: foe.mask + 1, element: next.element, most: next.health, health: next.health - amount, power: next.power, dazzled: false, wary: true, trouble: null, bolt: true })
  fight.events.push({ is: 'mask', who: foe.id, mask: foe.mask, element: foe.element, amount, left: foe.health })
  if (fight.turn) fight.deal = foe.mask
}
/** Whether there's anybody to talk to: not alone in her opening, not a coven woman, and once a fight. */
export const canAsk = (fight: Fight): boolean => !fight.asked && !fight.gentle && fight.foes.every(foe => !foe.masks && foe.mood)
/** Whether her pane would be a new one. */
export const hasGlass = (fight: Fight): boolean => { const foe = fight.foes.find(one => one.id === fight.asking?.foe); return !!foe && fight.panes.length < N.ask.panes && !fight.panes.includes(foe.element) }
/** The answer a friend would try, if the one who's holding the light is a friend. */
export const whisper = (fight: Fight): Answer | null => { const hero = holder(fight), foe = fight.foes.find(one => one.id === fight.asking?.foe); return fight.asking?.step === 'talk' && hero?.perks.friend && foe ? MOODS[foe.mood] : null }
/** Asking (HR20). Answer her well and she goes home and leaves you something, and the others get up. Badly, and she startles
 * them all: they're up, and they all act at once. */
function talk(fight: Fight, hero: Hero, move: { do: 'answer'; how: Answer } | { do: 'thanks'; pick: 'glass' | 'light' }): Fight {
  const foe = fight.foes.find(one => one.id === fight.asking!.foe)!
  const rise = (bare: boolean) => { for (const one of standing(fight.foes)) { one.dazzled = false; one.trouble = null; one.wary = !bare; fight.events.push({ is: 'rise', who: one.id, ...(bare && { bare: true as const }) }) } }
  if (move.do === 'answer') {
    const well = MOODS[foe.mood] === move.how
    fight.events.push({ is: 'spoke', who: foe.id, how: move.how, well, mood: foe.mood })
    if (well) { if (hero.perks.friend) fight.moments.push({ kind: 'talked-down', by: hero.id, foe: foe.thing }); fight.asking = { foe: foe.id, step: 'thanks' }; return fight }
    fight.asking = null; rise(true)
    let over = false
    for (const one of standing(fight.foes)) if (!over) { act(fight, one); over = settle(fight) }
    return over ? fight : end(fight, hero)
  }
  fight.asking = null
  if (move.pick === 'glass') fight.panes = [...fight.panes, foe.element]
  else fight.light.now = Math.min(fight.light.most, fight.light.now + N.ask.light)
  fight.events.push({ is: 'thanks', who: foe.id, pick: move.pick, element: foe.element, left: fight.light.now })
  foe.health = 0; foe.dazzled = false; fight.events.push({ is: 'home', who: foe.id })
  rise(false)
  return settle(fight) ? fight : end(fight, hero)
}
/** Her offer: your glass for Light, then their Breath for their health. Or you say what she lost, and it floors her. */
function answer(fight: Fight, hero: Hero, how: 'take' | 'refuse' | 'know'): Fight {
  const mask = fight.deal!, foe = fight.foes.find(one => one.masks)!
  fight.deal = null; fight.events.push({ is: 'answered', how, mask })
  if (how === 'know') { fight.noticed = false; foe.health = Math.min(foe.health, Math.round(foe.most * N.offer.known)); foe.dazzled = true; foe.wary = false; fight.moments.push({ kind: 'saw-through-her', by: hero.id, foe: foe.thing }) }
  else if (how === 'take' && mask === 1) { fight.light.now = Math.min(fight.light.most, fight.light.now + N.offer.light); fight.panes = [] }
  else if (how === 'take') for (const one of fight.heroes) { one.health = Math.max(one.health, Math.round(one.most.health * N.offer.health)); one.breath = Math.min(one.breath, N.offer.breath); one.dazzled = false }
  return end(fight, hero)
}
/** After her hit: she goes again if somebody fell over, and they strike together if everybody did. */
function after(fight: Fight, hero: Hero, down: boolean): Fight {
  fight.tint = null
  if (settle(fight)) return fight
  if (fight.deal !== null) { fight.events.push({ is: 'offered', who: fight.foes.find(foe => foe.masks)!.id, mask: fight.deal }); return fight }
  if (!down) return end(fight, hero)
  fight.again = true; fight.events.push({ is: 'again', who: hero.id })
  if (standing(fight.heroes).length > 1 && standing(fight.foes).every(foe => foe.dazzled && !foe.masks)) { fight.offer = true; fight.events.push({ is: 'offer' }) }
  return fight
}
function stand(fight: Fight, hero: Hero, guards: string[], answers: boolean): Fight {
  hero.guards = guards; hero.answers = answers; fight.events.push({ is: 'guard', who: hero.id, guards, answers })
  return end(fight, hero)
}
function end(fight: Fight, hero: Hero): Fight {
  if (hero.bright) hero.bright--
  fight.turn = fight.tint = null; fight.again = fight.offer = false; fight.chain = { count: 0, held: [] }
  runOn(fight)
  return fight
}

/** Ends the fight if it's over. */
function settle(fight: Fight): boolean {
  if (!standing(fight.foes).length) { fight.over = 'won'; fight.events.push({ is: 'won' }) }
  else if (fight.light.now <= 0) { fight.over = 'lost'; fight.events.push({ is: 'lost', why: 'lantern' }) }
  else if (!standing(fight.heroes).length) { fight.over = 'lost'; fight.events.push({ is: 'lost', why: 'guttered' }) }
  if (fight.over) { fight.turn = null; fight.line = []; fight.again = fight.offer = false }
  return fight.over !== null
}

/** Plays the foes' moves until a Heroine has to choose. */
function runOn(fight: Fight): void {
  while (!fight.over) {
    if (!fight.line.length) { fight.line = byPace(fight); fight.lantern = { used: false, drawn: false }; for (const one of fight.heroes) one.did.follow = false; fight.events.push({ is: 'round', n: ++fight.round }) }
    const id = fight.line.shift()!, hero = standing(fight.heroes).find(one => one.id === id)
    if (hero) {
      hero.dazzled = hero.answers = false; hero.guards = []
      fight.turn = fight.marked = id; fight.chain = { count: 0, held: [id] }; fight.events.push({ is: 'turn', who: id })
      return
    }
    const foe = standing(fight.foes).find(one => one.id === id)
    if (foe) { act(fight, foe); settle(fight) }
  }
}

/** Who she'll go for next: the lantern, the Heroine her colour hurts most, or anybody. Never `not`, if she has a choice. */
function look(fight: Fight, foe: Foe, not?: string): string {
  if (foe.plan === 'swing' || roll(fight) < foe.greed) return 'lantern'
  const up = standing(fight.heroes).filter(hero => hero.id !== not), prey = up.find(hero => fits(foe.element, hero))
  return prey && !fight.gentle && roll(fight) < 0.5 ? prey.id : up.length ? pick(fight, up).id : 'lantern'
}
function act(fight: Fight, foe: Foe): void {
  foe.startled = false
  if (foe.dazzled) { foe.dazzled = false; foe.wary = true; fight.events.push({ is: 'rise', who: foe.id }); return }
  if (foe.wary) { foe.wary = false; fight.events.push({ is: 'open', who: foe.id }) }
  if (foe.trouble === 'dozing') { foe.trouble = null; fight.events.push({ is: 'doze', who: foe.id }); return }
  if (foe.trouble === 'cracked') {
    foe.health = Math.max(0, foe.health - N.crack); fight.events.push({ is: 'crack', who: foe.id, amount: N.crack, left: foe.health })
    if (!foe.health) { fell(fight, foe); return }
  }
  if (foe.trouble === 'blinded' && foe.plan !== 'swing') foe.aim = pick(fight, ['lantern', ...standing(fight.heroes).map(hero => hero.id)])
  if (foe.plan === 'swing') {
    foe.swinging = !foe.swinging
    if (foe.swinging) fight.events.push({ is: 'swing', by: foe.id })
    else { fight.tally.blows++; reach(fight, foe, 'blow') }
  } else if (foe.plan === 'storm' && foe.bolt) {
    // Lightning for whoever last held the light. Behind her last mask it's wild, and finds somebody else too.
    const first = standing(fight.heroes).find(hero => hero.id === fight.marked) ?? pick(fight, standing(fight.heroes)), others = standing(fight.heroes).filter(hero => hero !== first)
    for (const at of foe.mask === 2 && others.length ? [first, pick(fight, others)] : [first]) if (at.health > 0 && foe.health > 0) { foe.aim = at.id; reach(fight, foe, 'bolt') }
  } else if (reach(fight, foe, 'nip') && fight.light.now > 0 && standing(fight.heroes).length && foe.health > 0) {
    // She knocked somebody down through her weakness, so she goes again too, for somebody else.
    fight.events.push({ is: 'foe-again', who: foe.id }); foe.aim = look(fight, foe, foe.aim); reach(fight, foe, 'nip')
  }
  if (foe.plan === 'storm') foe.bolt = !foe.bolt
  if (foe.trouble && --foe.troubled <= 0) foe.trouble = null
  foe.aim = look(fight, foe)
}
/** One attack: whoever stands in front takes half. True when it knocked a Heroine down. */
function reach(fight: Fight, foe: Foe, is: 'nip' | 'blow' | 'bolt'): boolean {
  const up = standing(fight.heroes), power = is === 'bolt' ? foe.masks![foe.mask]!.bolt : foe.power
  if (foe.aim !== 'lantern' && !up.some(hero => hero.id === foe.aim)) foe.aim = 'lantern'
  const at = foe.aim, aimed = up.find(one => one.id === at), guard = aimed?.guards.includes(at) ? aimed : up.find(hero => hero.guards.includes(at))
  const tell = (on: string, amount: number, left: number) => fight.events.push(is === 'blow' ? { is, by: foe.id, on, amount, left } : { is, by: foe.id, at, on, amount, left })
  if (!guard && !aimed) {
    const amount = Math.round(power * (fight.lantern.drawn ? N.drawn : 1))
    fight.light.now = Math.max(0, fight.light.now - amount); tell('lantern', amount, fight.light.now)
    return false
  }
  const weak = !guard && !fight.gentle && fits(foe.element, aimed!), full = Math.round(power * (weak ? N.weakness : 1))
  // Somebody who loves her won't watch her go out: once a fight she takes the blow herself.
  const saver = !guard && full >= aimed!.health ? up.find(one => one !== aimed && !one.dazzled && one.perks.friend && !one.did.save && helps(one.part)) : undefined
  if (saver) { saver.did.save = true; fight.events.push({ is: 'saved', who: at, by: saver.id }); fight.moments.push({ kind: 'saved-her', by: saver.id, whom: at }) }
  const hero = guard ?? saver ?? aimed!, floors = weak && !saver, amount = guard || saver ? Math.round(power * N.guard) : full
  let floored = false
  hero.health = Math.max(0, hero.health - amount); tell(hero.id, amount, hero.health)
  if (is === 'bolt' && !guard) fight.tally.bolts++
  if (guard && aimed && aimed !== guard && flair(fight, guard, 'feeds', aimed)) aimed.breath = Math.min(aimed.most.breath, aimed.breath + N.flourish.feeds)
  if (guard) { fill(guard, 'cover'); if (at !== guard.id) fight.moments.push(at === 'lantern' ? { kind: 'covered', by: guard.id, foe: foe.thing } : { kind: 'covered', by: guard.id, whom: at }) }
  if (!hero.health) { hero.guards = []; hero.dazzled = false; hero.bright = 0; fight.events.push({ is: 'guttered', who: hero.id }); fight.moments.push({ kind: 'guttered', by: hero.id }); for (const one of standing(fight.foes)) if (one.aim === hero.id) one.aim = look(fight, one) }
  else if (floors && !hero.dazzled) { hero.dazzled = floored = true; hero.guards = []; fight.events.push({ is: 'floored', who: hero.id }) }
  if (guard?.answers && guard.health > 0) land(fight, guard, foe, has(guard, 'thorns') ? N.petal.thorns : 1, 'answer', null)
  const left = standing(fight.heroes)
  if (floored && left.length > 1 && left.every(one => one.dazzled)) { fight.light.now = Math.max(0, fight.light.now - N.dark); fight.events.push({ is: 'dark', amount: N.dark, left: fight.light.now }) }
  return floored
}

/** Who moves next, soonest first, as if nobody falls. */
export function nextUp(fight: Fight, count: number): string[] {
  const line = [...(fight.turn ? [fight.turn] : []), ...fight.line], round = byPace(fight)
  while (round.length && line.length < count) line.push(...round)
  return line.slice(0, count)
}
/** Whether her colour, or the glass on her, would knock this foe down right now. */
export const wouldDazzle = (fight: Fight, hero: Hero, foe: Foe) => isOpen(foe) && drops((fight.turn === hero.id && fight.tint) || hero.element, foe)
/** Friends who could take the light now and knock somebody else down with it. */
export const helpers = (fight: Fight): Hero[] => fight.heroes.filter(hero => whyNot(fight, { do: 'pass', at: hero.id }) === null && (hero.breath + N.pass.breath >= N.colourCost) && standing(fight.foes).some(foe => isOpen(foe) && drops(hero.element, foe)))
/** A pane that would knock somebody down when nobody's own colour can. */
export const missing = (fight: Fight): Element | undefined => {
  const open = standing(fight.foes).filter(isOpen)
  return open.length && !open.some(foe => standing(fight.heroes).some(hero => drops(hero.element, foe))) ? fight.panes.find(pane => open.some(foe => fits(pane, foe))) : undefined
}

/** What went wrong, for a hint after a loss. */
export function whatHappened(fight: Fight): 'no-colour' | 'let-it-swing' | 'hit-the-same-one' | 'no-pass' | 'no-glass' | 'lightning' | 'nearly' {
  const { colours, blows, wasted, passes, shines, bolts } = fight.tally
  if (colours < 2) return 'no-colour'
  if (fight.foes.some(foe => foe.masks) && bolts > 2) return 'lightning'
  if (fight.heroes.length > 1) return !passes ? 'no-pass' : !shines && fight.panes.length ? 'no-glass' : blows > 1 ? 'let-it-swing' : 'nearly'
  return blows > 0 ? 'let-it-swing' : wasted > 1 ? 'hit-the-same-one' : 'nearly'
}

/** Where her latest mask cracked, exactly as it was, by playing the same moves again. Nothing, before one has. If the numbers
 * have changed since and a move no longer fits, it stops at the last one that did. */
export function lastMask(order: Order, moves: readonly Move[]): { now: Fight; moves: Move[] } | null {
  let now = prepare(order), found: { now: Fight; moves: Move[] } | null = null
  for (const [i, move] of moves.entries()) {
    if (now.over || whyNot(now, move)) break
    now = step(now, move)
    if (now.events.some(event => event.is === 'mask')) found = { now, moves: moves.slice(0, i + 1) }
  }
  return found
}

export function result(fight: Fight): BattleReport | null {
  if (!fight.over) return null
  const fought = fight.heroes.map(hero => hero.id), cost = fight.foes.some(foe => foe.masks) ? N.spark.boss : N.spark.fight
  return { encounter: fight.encounter, won: fight.over === 'won', fought, moments: fight.moments, barSpent: Object.fromEntries(fight.heroes.map(hero => [hero.id, cost + (hero.did.duo ? N.spark.duo : 0)])) }
}
