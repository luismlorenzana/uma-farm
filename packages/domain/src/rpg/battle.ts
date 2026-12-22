// The Hollow's battle (docs/rpg/definition.md): pure, seeded and replayable. A state and a move give the next state and the
// events that led there, in order, which is all a screen needs to play it.
import { refuse, type BattleOrder, type BattleReport, type Moment } from './contracts'
import { OPPOSITE, TROUBLES, troubleOf, type Element, type Part, type Style, type Trouble } from './elements'
import { encounter, type FoeSpec } from './encounters'
import { DIFFICULTY, NUMBERS as N, type Difficulty } from './numbers'

export interface HeroSpec { id: string; element: Element; style: Style; part: Part; health: number; power: number; pace: number; breath: number }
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
}
export interface Foe extends FoeSpec {
  most: number
  /** Knocked down: she loses her next move. */
  dazzled: boolean
  /** Just back up: until she has moved, nothing can knock her down. */
  wary: boolean
  /** Swung back at the lantern: the blow lands on her next move. */
  swinging: boolean
  /** Who she's looking at: `lantern`, or a Heroine. */
  aim: string
  trouble: Trouble | null
  /** Moves until it wears off. */
  troubled: number
}

export type Move =
  | { do: 'strike' | 'colour' | 'part' | 'guard' | 'pass' | 'rekindle'; at: string }
  | { do: 'shine'; pane: Element }
  | { do: 'draw' | 'bloom' | 'hold' }
export type FightEvent =
  | { is: 'round'; n: number }
  | { is: 'turn'; who: string }
  | { is: 'hit'; by: string; at: string; how: 'strike' | 'colour' | 'part' | 'answer'; element: Element | null; amount: number; weak: boolean; left: number }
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
  | { is: 'rise'; who: string }
  | { is: 'open'; who: string }
  | { is: 'doze'; who: string }
  | { is: 'crack'; who: string; amount: number; left: number }
  | { is: 'nip'; by: string; at: string; on: string; amount: number; left: number }
  | { is: 'swing'; by: string }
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
  /** How often the light has been passed in this chain, and who has held it. */
  chain: { count: number; held: string[] }
  over: 'won' | 'lost' | null
  /** What a loss was about, for her hint. */
  tally: { colours: number; blows: number; wasted: number; passes: number; shines: number }
  moments: Moment[]
  /** What the last step did, in order. */
  events: FightEvent[]
}
export interface Order extends BattleOrder { heroes: HeroSpec[]; panes?: Element[]; difficulty?: Difficulty }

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
const byPace = (fight: Fight) => [...standing<Hero | Foe>(fight.heroes), ...standing<Hero | Foe>(fight.foes)].sort((a, b) => paceOf(b) - paceOf(a)).map(one => one.id)
const fits = (element: Element, foe: Pick<Foe, 'element'>) => OPPOSITE[foe.element] === element
const isOpen = (foe: Foe) => !foe.dazzled && !foe.wary
export const holder = (fight: Fight): Hero | undefined => fight.heroes.find(one => one.id === fight.turn)

export function prepare(order: Order): Fight {
  const lead = order.heroes[0]
  if (!lead || order.heroes.length > 5) return refuse('One to five Heroines go down together.')
  const { light, foes, id, gentle = false } = encounter(order.encounter, lead.element), scale = DIFFICULTY[order.difficulty ?? 'normal'], most = Math.round(light * scale.light)
  const fight: Fight = {
    encounter: id, gentle, seed: order.seed, rolls: 0, round: 0, light: { now: most, most }, lantern: { used: false, drawn: false }, panes: order.panes ?? [], tint: null,
    heroes: order.heroes.map(hero => ({ ...hero, ...(gentle && { style: 'blade' as const }), most: { health: hero.health, breath: hero.breath }, dazzled: false, guards: [], answers: false, bright: 0 })),
    foes: foes.map(foe => {
      const health = Math.round(foe.health * scale.foeHealth)
      return { ...foe, health, most: health, power: Math.round(foe.power * scale.foePower), dazzled: false, wary: false, swinging: false, aim: 'lantern', trouble: null, troubled: 0 }
    }),
    line: [], turn: null, again: false, offer: false, chain: { count: 0, held: [] }, over: null, tally: { colours: 0, blows: 0, wasted: 0, passes: 0, shines: 0 }, moments: [], events: [],
  }
  for (const foe of fight.foes) foe.aim = look(fight, foe)
  runOn(fight)
  return fight
}

/** What her skills cost right now. After four passes they're free. */
export const costOf = (fight: Fight, how: 'colour' | 'part') => (fight.chain.count >= N.pass.free ? 0 : how === 'colour' ? N.colourCost : N.partCost)
/** Whether her part's skill is for a friend and not for a foe. */
export const helps = (part: Part) => part === 'shield' || part === 'healer' || part === 'muse'

/** Why a move can't be made now, in plain words, or null when it can. */
export function whyNot(fight: Fight, move: Move): string | null {
  if (fight.over) return 'This fight is over.'
  const hero = holder(fight), friend = 'at' in move ? fight.heroes.find(one => one.id === move.at) : undefined
  if (!hero) return 'It isn\'t her turn.'
  switch (move.do) {
    case 'strike': case 'colour': case 'part':
      if (move.do !== 'strike' && hero.breath < costOf(fight, move.do)) return 'She\'s out of Breath. A Strike gets some back.'
      if (move.do === 'part' && helps(hero.part)) return friend?.health || (hero.part === 'shield' && move.at === 'lantern') ? null : 'Pick somebody who\'s still standing.'
      return standing(fight.foes).some(one => one.id === move.at) ? null : 'Pick somebody who\'s still standing.'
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
    heroes: before.heroes.map(one => ({ ...one })), foes: before.foes.map(one => ({ ...one })),
  }
  const hero = holder(fight)!, friend = 'at' in move ? fight.heroes.find(one => one.id === move.at) : undefined, foe = 'at' in move ? fight.foes.find(one => one.id === move.at) : undefined
  switch (move.do) {
    case 'strike': hero.breath = Math.min(hero.most.breath, hero.breath + N.strikeBreath); return after(fight, hero, land(fight, hero, foe!, 1, 'strike', null))
    case 'colour': {
      hero.breath -= costOf(fight, 'colour'); fight.tally.colours++
      const element = fight.tint ?? hero.element, hits = hero.style === 'spell' ? standing(fight.foes) : hero.style === 'shot' ? [foe!, foe!] : [foe!]
      let down = false
      for (const one of hits) if (one.health > 0) down = land(fight, hero, one, N.colour[hero.style], 'colour', element) || down
      return after(fight, hero, down)
    }
    case 'part': {
      const element = fight.tint ?? hero.element
      hero.breath -= costOf(fight, 'part')
      switch (hero.part) {
        case 'star': return after(fight, hero, land(fight, hero, foe!, N.star.hit + N.star.chain * fight.chain.count, 'part', element))
        case 'trickster': {
          const down = land(fight, hero, foe!, N.trouble, 'part', element), trouble = troubleOf(element), up = standing(fight.foes)
          // Drenched runs off onto whoever's beside her.
          for (const one of trouble === 'drenched' ? up.slice(Math.max(0, up.indexOf(foe!)), up.indexOf(foe!) + 2) : [foe!]) if (one.health > 0) { one.trouble = trouble; one.troubled = 2; fight.events.push({ is: 'trouble', who: one.id, trouble }) }
          return after(fight, hero, down)
        }
        case 'shield': return stand(fight, hero, [...new Set([hero.id, move.at, 'lantern'])], true)
        case 'healer': {
          const amount = Math.min(N.heal, friend!.most.health - friend!.health)
          friend!.health += amount; friend!.dazzled = false; fight.events.push({ is: 'heal', by: hero.id, at: friend!.id, amount, left: friend!.health })
          return end(fight, hero)
        }
        case 'muse': friend!.bright = N.bright.turns + (friend === hero ? 1 : 0); fight.events.push({ is: 'bright', by: hero.id, at: friend!.id }); return end(fight, hero)
      }
      break
    }
    case 'guard': hero.breath = Math.min(hero.most.breath, hero.breath + N.guardBreath); return stand(fight, hero, [...new Set([hero.id, move.at])], false)
    case 'pass':
      fight.chain.count++; fight.chain.held.push(friend!.id); fight.tally.passes++; fight.turn = friend!.id; fight.again = fight.offer = false; fight.tint = null
      friend!.breath = Math.min(friend!.most.breath, friend!.breath + N.pass.breath); if (hero.bright) hero.bright--
      fight.events.push({ is: 'pass', by: hero.id, to: friend!.id, count: fight.chain.count })
      if (fight.chain.count === N.pass.free) fight.moments.push({ kind: 'perfect-chain', by: friend!.id })
      return fight
    case 'shine': fight.lantern.used = true; fight.light.now -= N.shine; fight.tint = move.pane; fight.tally.shines++; fight.events.push({ is: 'shine', pane: move.pane, who: hero.id, left: fight.light.now }); return fight
    case 'draw': fight.lantern = { used: true, drawn: true }; fight.events.push({ is: 'draw' }); return fight
    case 'rekindle':
      fight.lantern.used = true; fight.light.now -= N.rekindle; friend!.health = Math.ceil(friend!.most.health / 2); friend!.dazzled = false
      fight.events.push({ is: 'rekindle', who: friend!.id, health: friend!.health, left: fight.light.now }); fight.moments.push({ kind: 'rekindled', by: hero.id, whom: friend!.id })
      return fight
    case 'hold': fight.offer = false; return fight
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

const powerOf = (hero: Hero) => hero.power * (hero.bright ? 1 + N.bright.more : 1)
/** Lands one hit. True when it knocked her down, through her weakness or through a trouble this way of fighting opens. */
function land(fight: Fight, hero: Hero, foe: Foe, times: number, how: 'strike' | 'colour' | 'part' | 'answer', element: Element | null): boolean {
  const weak = element !== null && fits(element, foe), opens = foe.trouble && how !== 'answer' ? TROUBLES[foe.trouble].opens : null
  const opened = opens !== null && (opens === 'any' || opens === hero.style) && isOpen(foe)
  const base = powerOf(hero) * times * (weak ? N.weakness : element === foe.element ? N.ownColour : 1) * (1 + N.pass.step * fight.chain.count)
  const amount = Math.round(base * (foe.dazzled ? N.dazzledTarget : 1) * (1 - N.spread + roll(fight) * N.spread * 2)), down = (weak || opened) && isOpen(foe)
  if (weak && !isOpen(foe)) fight.tally.wasted++
  foe.health = Math.max(0, foe.health - amount)
  fight.events.push({ is: 'hit', by: hero.id, at: foe.id, how, element, amount, weak, left: foe.health })
  if (opened) { fight.events.push({ is: 'opened', who: foe.id, trouble: foe.trouble! }); foe.trouble = null }
  if (down && foe.health > 0) {
    foe.dazzled = true
    fight.events.push({ is: 'dazzled', who: foe.id, stopped: foe.swinging })
    if (foe.swinging) fight.moments.push({ kind: 'saved-lantern', by: hero.id, foe: foe.thing })
    foe.swinging = false
  }
  if (foe.health === 0) fight.events.push({ is: 'home', who: foe.id })
  return down
}
/** After her hit: she goes again if somebody fell over, and they strike together if everybody did. */
function after(fight: Fight, hero: Hero, down: boolean): Fight {
  fight.tint = null
  if (settle(fight)) return fight
  if (!down) return end(fight, hero)
  fight.again = true; fight.events.push({ is: 'again', who: hero.id })
  if (standing(fight.heroes).length > 1 && standing(fight.foes).every(foe => foe.dazzled)) { fight.offer = true; fight.events.push({ is: 'offer' }) }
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
    if (!fight.line.length) { fight.line = byPace(fight); fight.lantern = { used: false, drawn: false }; fight.events.push({ is: 'round', n: ++fight.round }) }
    const id = fight.line.shift()!, hero = standing(fight.heroes).find(one => one.id === id)
    if (hero) {
      hero.dazzled = hero.answers = false; hero.guards = []
      fight.turn = id; fight.chain = { count: 0, held: [id] }; fight.events.push({ is: 'turn', who: id })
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
  if (foe.dazzled) { foe.dazzled = false; foe.wary = true; fight.events.push({ is: 'rise', who: foe.id }); return }
  if (foe.wary) { foe.wary = false; fight.events.push({ is: 'open', who: foe.id }) }
  if (foe.trouble === 'dozing') { foe.trouble = null; fight.events.push({ is: 'doze', who: foe.id }); return }
  if (foe.trouble === 'cracked') {
    foe.health = Math.max(0, foe.health - N.crack); fight.events.push({ is: 'crack', who: foe.id, amount: N.crack, left: foe.health })
    if (!foe.health) { fight.events.push({ is: 'home', who: foe.id }); return }
  }
  if (foe.trouble === 'blinded' && foe.plan === 'nip') foe.aim = pick(fight, ['lantern', ...standing(fight.heroes).map(hero => hero.id)])
  if (foe.plan === 'swing') {
    foe.swinging = !foe.swinging
    if (foe.swinging) fight.events.push({ is: 'swing', by: foe.id })
    else { fight.tally.blows++; reach(fight, foe, 'blow') }
  } else if (reach(fight, foe, 'nip') && fight.light.now > 0 && standing(fight.heroes).length && foe.health > 0) {
    // She knocked somebody down through her weakness, so she goes again too, for somebody else.
    fight.events.push({ is: 'foe-again', who: foe.id }); foe.aim = look(fight, foe, foe.aim); reach(fight, foe, 'nip')
  }
  if (foe.trouble && --foe.troubled <= 0) foe.trouble = null
  foe.aim = look(fight, foe)
}
/** One attack: whoever stands in front takes half. True when it knocked a Heroine down. */
function reach(fight: Fight, foe: Foe, is: 'nip' | 'blow'): boolean {
  const up = standing(fight.heroes)
  if (foe.aim !== 'lantern' && !up.some(hero => hero.id === foe.aim)) foe.aim = 'lantern'
  const at = foe.aim, guard = up.find(hero => hero.guards.includes(at) && hero.id === at) ?? up.find(hero => hero.guards.includes(at)), hero = guard ?? up.find(one => one.id === at)
  let floored = false
  if (!hero) {
    const amount = Math.round(foe.power * (fight.lantern.drawn ? N.drawn : 1))
    fight.light.now = Math.max(0, fight.light.now - amount)
    fight.events.push(is === 'blow' ? { is, by: foe.id, on: 'lantern', amount, left: fight.light.now } : { is, by: foe.id, at, on: 'lantern', amount, left: fight.light.now })
    return false
  }
  const weak = !guard && !fight.gentle && fits(foe.element, hero), amount = Math.round(foe.power * (guard ? N.guard : weak ? N.weakness : 1))
  hero.health = Math.max(0, hero.health - amount)
  fight.events.push(is === 'blow' ? { is, by: foe.id, on: hero.id, amount, left: hero.health } : { is, by: foe.id, at, on: hero.id, amount, left: hero.health })
  if (guard && at !== hero.id) fight.moments.push(at === 'lantern' ? { kind: 'covered', by: hero.id, foe: foe.thing } : { kind: 'covered', by: hero.id, whom: at })
  if (!hero.health) { hero.guards = []; hero.dazzled = false; hero.bright = 0; fight.events.push({ is: 'guttered', who: hero.id }); fight.moments.push({ kind: 'guttered', by: hero.id }); for (const one of standing(fight.foes)) if (one.aim === hero.id) one.aim = look(fight, one) }
  else if (weak && !hero.dazzled) { hero.dazzled = floored = true; hero.guards = []; fight.events.push({ is: 'floored', who: hero.id }) }
  if (guard?.answers && guard.health > 0) land(fight, guard, foe, 1, 'answer', null)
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
export const wouldDazzle = (fight: Fight, hero: Hero, foe: Foe) => isOpen(foe) && fits((fight.turn === hero.id && fight.tint) || hero.element, foe)
/** Friends who could take the light now and knock somebody else down with it. */
export const helpers = (fight: Fight): Hero[] => fight.heroes.filter(hero => whyNot(fight, { do: 'pass', at: hero.id }) === null && (hero.breath + N.pass.breath >= N.colourCost) && standing(fight.foes).some(foe => isOpen(foe) && fits(hero.element, foe)))
/** A pane that would knock somebody down when nobody's own colour can. */
export const missing = (fight: Fight): Element | undefined => {
  const open = standing(fight.foes).filter(isOpen)
  return open.length && !open.some(foe => standing(fight.heroes).some(hero => fits(hero.element, foe))) ? fight.panes.find(pane => open.some(foe => fits(pane, foe))) : undefined
}

/** What went wrong, for a hint after a loss. */
export function whatHappened(fight: Fight): 'no-colour' | 'let-it-swing' | 'hit-the-same-one' | 'no-pass' | 'no-glass' | 'nearly' {
  const { colours, blows, wasted, passes, shines } = fight.tally
  if (colours < 2) return 'no-colour'
  if (fight.heroes.length > 1) return !passes ? 'no-pass' : !shines && fight.panes.length ? 'no-glass' : blows > 1 ? 'let-it-swing' : 'nearly'
  return blows > 0 ? 'let-it-swing' : wasted > 1 ? 'hit-the-same-one' : 'nearly'
}

export function result(fight: Fight): BattleReport | null {
  if (!fight.over) return null
  const fought = fight.heroes.map(hero => hero.id)
  return { encounter: fight.encounter, won: fight.over === 'won', fought, moments: fight.moments, barSpent: Object.fromEntries(fought.map(id => [id, N.spark.fight])) }
}
