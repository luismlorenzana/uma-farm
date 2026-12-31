// The Hollow's battle (docs/rpg/definition.md): pure, seeded and replayable. A state and a move give the next state and the
// events that led there, in order, which is all a screen needs to play it.
import { refuse, type BattleReport } from './contracts'
import { LIFT_OF, MOODS, OPPOSITE, type Answer, type Mood } from './elements'
import { beginRound, counted, looksLike, onPass, onRepeat, putOn, shuffle, under, unlock } from './covens'
import { encounter } from './encounters'
import { canDuo, byPace, colourNow, drops, dropsOf, fits, flair, has, holder, inFullColour, isOpen, keeps, put, SKILLS, spend, standing, tick, together, type Fight, type Foe, type Hero, type HeroSpec, type Move, type Order, type Skill } from './fight'
import { act, look } from './foes'
import { cutOf, elementOf, holds, paneOf, twistOf, type Pane } from './glass'
import { fill, land, mend, stain, stick, warm } from './hits'
import { DIFFICULTY, HERS, LEADS, NUMBERS as N } from './numbers'

export { canDuo, colourNow, holder, inFullColour, isLift, SKILLS, standing, type Carried, type Fight, type FightEvent, type Foe, type Hero, type HeroSpec, type Move, type Order, type Skill, type States } from './fight'

/** From the seed, and not from the fight's own dice, so what she's like never changes what happens. */
const moodOf = (seed: number, seat: number): Mood => (Object.keys(MOODS) as Mood[])[Math.floor((Math.imul((seed ^ (seat * 0x5bd1e995)) >>> 0, 0x9e3779b1) >>> 0) / 4294967296 * 4)]!
/** How much stronger the place is than your lantern. Level with it, everything is as the numbers say. */
export const gapOf = (rank: number, depth: number) => { const { step, gap } = N.rank, at = (level: number) => 1 + step * (level - 1); return Math.min(gap.most, Math.max(gap.least, at(depth) / at(rank))) }
/** Everybody in their places, before anyone has moved. */
export function lineUp(order: Order): Fight {
  if (!order.heroes.length || order.heroes.length > 5) return refuse('One to five Heroines go down together.')
  const { light, foes, id, gentle = false } = encounter(order.encounter, { heroes: order.heroes, panes: order.panes ?? [] }, order.leads, { region: order.region, seed: order.seed }), setting = DIFFICULTY[order.difficulty ?? 'normal'], most = Math.round(light * setting.light)
  const rank = order.rank ?? 1, gap = gapOf(rank, order.depth ?? rank), scale = { foeHealth: setting.foeHealth * gap, foePower: setting.foePower * gap }
  return {
    encounter: id, gentle, rank, gap, seed: order.seed, rolls: 0, round: 0, light: order.light ? { ...order.light } : { now: most, most }, lantern: { used: false, drawn: false, free: false },
    panes: order.panes ?? [], tint: null, wash: null, ward: null, unlit: false,
    heroes: order.heroes.map(hero => {
      const perks = order.bonds.find(bond => bond.heroine === hero.id)?.perks ?? { friend: false, trusted: false, dating: false, trueLove: false }, more = perks.dating ? N.bonds.radiant : 1, health = Math.round(hero.health * more)
      const had = order.carried?.[hero.id], ring = Math.max(had?.ring ?? 0, hero.keepsakes?.includes('kindled') ? N.keepsake.kindled : 0)
      return { ...hero, ...(gentle && { style: 'blade' as const }), power: hero.power * more, most: { health, breath: hero.breath }, health: had?.health ?? health, breath: had?.breath ?? hero.breath, ring, dazzled: false, guards: [], answers: 0, states: {}, shield: 0, perks, did: { follow: false, save: false, duo: false }, once: [], last: null, frozen: false, double: false }
    }),
    foes: foes.map((foe, i) => {
      // A taught fight can set a seat up its own way (`meetingsOf`), on top of the setting's and the place's scale.
      const tune = order.tune?.[foe.id], strong = (power: number) => Math.round(power * scale.foePower * (tune?.power ?? 1)), health = Math.round(foe.health * scale.foeHealth * (tune?.health ?? 1))
      const masks = foe.masks?.map(mask => ({ ...mask, health: Math.round(mask.health * scale.foeHealth), power: strong(mask.power), bolt: strong(mask.bolt) }))
      return { ...foe, health, most: health, power: strong(foe.power), ...(tune?.pace && { pace: foe.pace * tune.pace }), ...(masks && { masks }), dazzled: false, wary: false, startled: order.start === 'flash', swinging: !!tune?.swinging, aim: 'lantern', mood: foe.mood ?? moodOf(order.seed, i), mask: 0, bolt: true, states: {}, ...(order.dozing === foe.id ? { trouble: 'dozing' as const, troubled: 2 } : { trouble: null, troubled: 0 }), by: null, spotted: null, stung: false, moves: 0, heat: 0, footing: false, sly: false, covers: null }
    }),
    line: [], turn: null, again: false, offer: false, asking: null, asked: false, deal: null, dealer: null, locked: [], spot: null, ebb: false, lastDid: null, noticed: order.noticed ?? false, marked: null, chain: { count: 0, held: [] }, over: null, tally: { colours: 0, blows: 0, wasted: 0, passes: 0, shines: 0, bolts: 0 }, moments: [], events: [],
  }
}
export function prepare(order: Order): Fight {
  const fight = lineUp(order)
  for (const foe of fight.foes) { foe.aim = look(fight, foe); if (foe.masks) putOn(fight, foe) }
  for (const hero of standing(fight.heroes)) {
    if (keeps(hero, 'quick')) { fight.events.push({ is: 'keepsake', who: hero.id, which: 'quick' }); put(fight, hero.id, hero, 'swift') }
    if (!fight.gentle && flair(fight, hero, 'ready')) hero.guards = [hero.id, 'lantern']
  }
  if (order.start) {
    // Whoever did the surprising goes first, for the first round.
    const line = byPace(fight), ours = (id: string) => fight.heroes.some(one => one.id === id), first = line.filter(id => ours(id) === (order.start === 'flash'))
    fight.line = [...first, ...line.filter(id => !first.includes(id))]; fight.events.push({ is: 'round', n: ++fight.round }); beginRound(fight)
  }
  runOn(fight)
  return fight
}

/** How many of her skills she has: three, and the fourth once your lantern's rank is high enough. */
export const skillsOf = (fight: Fight): readonly Skill[] => (fight.gentle ? SKILLS.slice(0, 1) : fight.rank >= N.rank.other ? SKILLS : SKILLS.slice(0, 3))
/** What a skill costs right now. After four passes, or in full colour, it's free. */
export function costOf(fight: Fight, how: Skill, hero = holder(fight)): number {
  if (fight.chain.count >= N.pass.free || (hero && inFullColour(hero))) return 0
  if (hero && keeps(hero, 'gift') && !hero.once.includes('gift') && fight.chain.count > 0) return 0
  if (hero?.flourish === 'reckless' && how === 'part' && hero.health < hero.most.health * N.flourish.reckless) return 0
  return N.cost[how] - (!hero ? 0 : how === 'colour' && has(hero, 'thrift') ? N.petal.thrift : how === 'part' && has(hero, 'hushed') ? N.petal.hushed : 0)
}
/** What shining a pane costs in Light. */
export const priceOf = (fight: Fight, pane: Pane): number => {
  const hero = holder(fight)
  return fight.lantern.free ? 0 : Math.max(0, N.shine[cutOf(pane)] - (twistOf(pane) === 'hungry' ? HERS.hungry : 0) - (hero && keeps(hero, 'borrow') ? N.keepsake.borrow : 0))
}
/** Who a skill is for: one foe, one friend, or everybody at once, so there's nobody to choose. */
export function aimOf(hero: Hero, how: Skill): 'foe' | 'friend' | 'all' {
  if (how === 'colour') return hero.style === 'spell' ? 'all' : 'foe'
  if (how === 'other') return hero.style === 'spell' ? 'foe' : 'all'
  if (how === 'part') return hero.part === 'guard' ? 'friend' : hero.part === 'support' ? (has(hero, 'all') ? 'all' : 'friend') : 'foe'
  return hero.part === 'support' ? 'friend' : hero.part === 'striker' ? 'foe' : 'all'
}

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
  const nobody = 'Pick somebody who\'s still standing.', foeUp = 'at' in move && standing(fight.foes).some(one => one.id === move.at)
  switch (move.do) {
    case 'strike': return foeUp ? null : nobody
    case 'colour': case 'part': case 'second': case 'other': {
      if (!skillsOf(fight).includes(move.do)) return 'She hasn\'t learned that one yet.'
      if (move.do === 'colour' && fight.locked.includes(hero.id)) return 'It\'s been bought. Buy it back, or knock her down.'
      if (hero.breath < costOf(fight, move.do)) return 'She\'s out of Breath. A Strike gets some back.'
      const aim = aimOf(hero, move.do)
      if (aim === 'all') return null
      if (aim === 'foe') return foeUp ? null : nobody
      if (friend && !friend.health && move.do === 'part' && canRevive(hero)) return null
      return friend?.health || (hero.part === 'guard' && move.at === 'lantern') ? null : nobody
    }
    case 'duo': return !canDuo(hero) ? 'Not yet. Her Colour isn\'t full.' : foeUp ? null : nobody
    case 'guard': return move.at === 'lantern' || friend?.health ? null : nobody
    case 'pass':
      if (!fight.again) return 'She can pass the light once she\'s knocked somebody down.'
      if (!friend?.health || friend === hero) return 'Pass it to a friend who\'s still standing.'
      if (friend.dazzled) return 'She\'s on the floor. She can\'t take it.'
      return fight.chain.held.includes(friend.id) ? 'She\'s already held it in this chain.' : null
    case 'shine': case 'draw': case 'rekindle': case 'buy': {
      if (fight.lantern.used) return 'The lantern has done its one thing this round.'
      const cost = move.do === 'shine' ? priceOf(fight, move.pane) : move.do === 'rekindle' ? N.rekindle : move.do === 'buy' ? LEADS.steel.price : 0
      if (move.do === 'buy' && !fight.locked.includes(move.at)) return 'Nobody\'s bought anything of hers.'
      if (move.do === 'shine' && !fight.panes.includes(move.pane)) return 'You haven\'t got that glass.'
      if (move.do === 'rekindle' && (!friend || friend.health > 0)) return 'She\'s still standing.'
      return fight.light.now > cost ? null : 'There isn\'t enough Light left for that.'
    }
    case 'ask': return !fight.offer ? 'They aren\'t all down.' : !canAsk(fight) ? 'You\'ve had your talk.' : foeUp ? null : 'Pick somebody who\'s still here.'
    case 'bloom': case 'hold': return fight.offer ? null : 'They aren\'t all down.'
    default: return 'She doesn\'t know how to do that.'
  }
}
const canRevive = (hero: Hero) => hero.flourish === 'revives' && !hero.once.includes('revives')

/** The next state. The one before it is never changed. */
export function step(before: Fight, move: Move): Fight {
  const why = whyNot(before, move)
  if (why) return refuse(why)
  const fight: Fight = {
    ...before, light: { ...before.light }, lantern: { ...before.lantern }, line: [...before.line], chain: { count: before.chain.count, held: [...before.chain.held] }, tally: { ...before.tally }, moments: [...before.moments], events: [],
    heroes: before.heroes.map(one => ({ ...one, did: { ...one.did }, once: [...one.once] })), foes: before.foes.map(one => ({ ...one })),
  }
  const hero = holder(fight)!, friend = 'at' in move ? fight.heroes.find(one => one.id === move.at) : undefined, foe = 'at' in move ? fight.foes.find(one => one.id === move.at) : undefined
  onRepeat(fight, hero, move.do)
  switch (move.do) {
    case 'strike': {
      hero.breath = Math.min(hero.most.breath, hero.breath + N.strikeBreath + (has(hero, 'catch') ? N.petal.catch : 0))
      // A Strike has no colour of its own, so a pane shining on her isn't spent on it: it waits for her next skill (HR17).
      const tinted = spend(fight, hero, 'tinted'), keep = !tinted && fight.turn === hero.id ? fight.tint : null
      after(fight, hero, land(fight, hero, foe!, 1, 'strike', tinted ? colourNow(fight, hero) : null))
      if (keep && !fight.over) { if (fight.turn === hero.id) fight.tint = keep; else fight.kept = { who: hero.id, pane: keep } }
      return fight
    }
    case 'colour': case 'part': case 'second': case 'other': return skill(fight, hero, move.do, foe, friend, move.at)
    case 'duo':
      hero.ring = 0; hero.did.duo = true; fight.events.push({ is: 'duo', who: hero.id }); fight.moments.push({ kind: 'duo-bloom', by: hero.id })
      return after(fight, hero, land(fight, hero, foe!, N.bonds.duo, 'duo', OPPOSITE[foe!.element]))
    case 'take': case 'refuse': case 'know': return answer(fight, hero, move.do)
    case 'guard': {
      hero.breath = Math.min(hero.most.breath, hero.breath + N.guardBreath)
      if (friend && friend !== hero) friend.breath = Math.min(friend.most.breath, friend.breath + (has(hero, 'share') ? N.petal.share : 0) + (keeps(hero, 'breather') ? N.keepsake.breather : 0))
      return stand(fight, hero, [hero.id, move.at], has(hero, 'answer') ? N.petal.answer : 0)
    }
    case 'pass':
      fight.chain.count += hero.perks.trusted || friend!.perks.trusted ? N.bonds.trusted : 1; fight.chain.held.push(friend!.id); fight.marked = friend!.id
      fill(fight, hero, 'pass'); fill(fight, friend!, 'held'); fight.tally.passes++; fight.turn = friend!.id; fight.again = fight.offer = false; fight.tint = fight.heat = null
      friend!.breath = Math.min(friend!.most.breath, friend!.breath + N.pass.breath); tick(hero)
      fight.events.push({ is: 'pass', by: hero.id, to: friend!.id, count: fight.chain.count })
      if (flair(fight, hero, 'lends', friend)) put(fight, hero.id, friend!, 'bright', 1)
      if (fight.chain.held.length === 5) fight.moments.push({ kind: 'perfect-chain', by: friend!.id })
      onPass(fight)
      return fight
    case 'shine': {
      const cut = cutOf(move.pane), element = elementOf(move.pane)
      fight.light.now -= priceOf(fight, move.pane); fight.lantern = { ...fight.lantern, used: true, free: false }; fight.tally.shines++
      if (cut === 'wide') fight.wash = element; else if (cut === 'ward') fight.ward = element; else fight.tint = move.pane
      fight.events.push({ is: 'shine', pane: move.pane, who: hero.id, left: fight.light.now })
      if (cut === 'hers') hersNow(fight, hero, move.pane)
      return fight
    }
    case 'buy': fight.lantern.used = true; fight.light.now -= LEADS.steel.price; unlock(fight, move.at); return fight
    case 'draw': fight.lantern = { ...fight.lantern, used: true, drawn: true }; fight.events.push({ is: 'draw' }); return fight
    case 'rekindle':
      fight.lantern.used = true; fight.light.now -= N.rekindle; friend!.health = Math.ceil(friend!.most.health / 2); friend!.dazzled = false
      fight.events.push({ is: 'rekindle', who: friend!.id, health: friend!.health, left: fight.light.now }); fight.moments.push({ kind: 'rekindled', by: hero.id, whom: friend!.id })
      return fight
    case 'hold': fight.offer = false; return fight
    case 'ask': fight.offer = false; fight.asked = true; fight.asking = { foe: foe!.id, step: 'talk' }; fight.events.push({ is: 'asked', who: foe!.id }); return fight
    case 'answer': case 'thanks': return talk(fight, hero, move)
    case 'bloom': {
      const amount = together(fight)
      for (const one of standing(fight.foes)) { one.health = Math.max(0, one.health - amount); one.dazzled = one.swinging = false; one.trouble = one.by = null; one.wary = one.health > 0 }
      fight.events.push({ is: 'bloom', by: hero.id, amount, left: Object.fromEntries(fight.foes.map(one => [one.id, one.health])) })
      for (const one of fight.foes) if (before.foes.find(old => old.id === one.id)!.health > 0) fight.events.push(one.health ? { is: 'rise', who: one.id } : { is: 'home', who: one.id })
      fight.moments.push({ kind: 'full-bloom', by: hero.id })
      return settle(fight) ? fight : end(fight, hero)
    }
  }
  return fight
}

/** One of her four skills. In full colour it's free, half as strong again, and leaves something behind. */
function skill(fight: Fight, hero: Hero, how: Skill, foe: Foe | undefined, friend: Hero | undefined, at: string): Fight {
  const cost = costOf(fight, how), ringing = inFullColour(hero), full = ringing ? N.ring.more : 1
  if (!cost && !ringing && fight.chain.count < N.pass.free && fight.chain.count > 0) spend(fight, hero, 'gift')
  if (!cost && how === 'part') flair(fight, hero, 'reckless')
  hero.breath -= cost
  if (ringing) {
    hero.ring = has(hero, 'keep') ? N.petal.keep : 0; fight.events.push({ is: 'full-colour', who: hero.id })
    if (has(hero, 'glow')) warm(fight, hero, N.petal.glow)
  }
  const element = colourNow(fight, hero), up = standing(fight.foes), passed = fight.chain.count > 0
  // A wide pane is everybody's, and weaker for it.
  const wide = !fight.tint && fight.wash ? N.wide : 1, times = full * wide, tint = fight.tint
  // A Frost woman's glass leaves every foe her hit lands on Slow and Dim (docs/foes.md, "The pane she gives you").
  const hit = (one: Foe, much: number, reach = 1) => {
    if (one.health <= 0) return false
    const down = land(fight, hero, one, much * times, how, element, reach)
    if (frost && one.health > 0) { put(fight, hero.id, one, 'slow'); put(fight, hero.id, one, 'dim') }
    return down
  }
  const storm = tint && cutOf(tint) === 'hers' && element === 'storm', frost = tint && cutOf(tint) === 'hers' && element === 'frost'
  const deep = (one: Foe | undefined) => {
    // Lightning finds a second foe.
    if (storm) { const other = standing(fight.foes).find(foe => foe !== one); if (other) land(fight, hero, other, HERS.storm, 'through', 'storm') }
    if (one && one.health > 0 && tint && cutOf(tint) === 'deep') stick(fight, hero, one, element) }
  const next = up.find(one => one !== foe && isOpen(one) && drops(element, one)) ?? up.find(one => one !== foe)

  if (how === 'colour' || how === 'other') {
    if (how === 'colour') fight.tally.colours++
    const all = aimOf(hero, how) === 'all', first = foe && foe.health > 0 ? foe : up[0]!
    let down = false
    if (all) { const much = how === 'other' ? N.other[hero.style] : has(hero, 'focus') && up.length === 1 ? N.petal.focus : N.colour.spell; for (const one of up) down = hit(one, much, up.length) || down }
    else if (how === 'colour' && hero.style === 'shot') { down = hit(first, N.colour.shot); down = hit((has(hero, 'split') && next) || first, N.colour.shot * (has(hero, 'split') && next ? N.petal.split : 1)) || down }
    else down = hit(first, how === 'other' ? N.other.spell : N.colour.blade)
    if (how === 'colour' && has(hero, 'through') && next && next.health > 0) land(fight, hero, next, N.petal.through * times, 'through', null)
    if (how === 'colour' && has(hero, 'warm')) warm(fight, hero, N.petal.warm)
    deep(first)
    return after(fight, hero, down)
  }

  if (how === 'part') switch (hero.part) {
    case 'striker': { const down = hit(foe!, has(hero, 'steady') ? N.petal.steady : N.striker.hit + (has(hero, 'long') ? N.petal.long : N.striker.chain) * fight.chain.count); deep(foe); return after(fight, hero, down) }
    case 'blaster': { const down = hit(foe!, N.blaster.hit); deep(foe); if (foe!.health > 0) leave(fight, hero, [foe!], full > 1); return after(fight, hero, down) }
    case 'trickster': {
      const down = hit(foe!, N.trouble), at = standing(fight.foes)
      // Drenched runs off onto whoever's beside her. On a passed turn, or by her petal, any trouble lands on two.
      const two = passed || has(hero, 'spread') || element === 'storm' || element === 'tide'
      const on = [foe!, ...(two ? [at[at.indexOf(foe!) + 1] ?? at.find(one => one !== foe)] : [])].filter((one): one is Foe => !!one && one.health > 0)
      for (const one of on) stick(fight, hero, one, element)
      if (on.length) fill(fight, hero, 'trouble')
      return after(fight, hero, down)
    }
    case 'guard': return stand(fight, hero, [hero.id, at, ...(passed ? ['lantern', ...(at === 'lantern' ? weakest(fight, hero) : [])] : [])], has(hero, 'hushed') ? 0 : has(hero, 'thorns') ? N.petal.thorns : 1)
    case 'support': {
      fill(fight, hero, 'heal')
      const dim = hero.flourish === 'lowlight' && flair(fight, hero, 'lowlight') ? 1 + N.flourish.lowlight * (1 - fight.light.now / fight.light.most) : 1, much = N.heal * full * dim
      const cared = has(hero, 'all') ? standing(fight.heroes) : [friend!]
      if (friend && !friend.health && !has(hero, 'all')) { flair(fight, hero, 'revives', friend); hero.once.push('revives'); fight.moments.push({ kind: 'rekindled', by: hero.id, whom: friend.id }) }
      for (const one of cared) {
        mend(fight, hero, one, has(hero, 'all') ? much * N.petal.all : much)
        // On a passed turn whatever's dragging her down goes too.
        if (passed) for (const drop of dropsOf(one)) { const { [drop]: _, ...rest } = one.states; one.states = rest }
        if (has(hero, 'lift')) put(fight, hero.id, one, 'bright', N.petal.lift)
        if (flair(fight, hero, 'steadies', one)) one.breath = Math.min(one.most.breath, one.breath + N.flourish.steadies)
      }
      if (flair(fight, hero, 'hums')) fight.light.now = Math.min(fight.light.most, fight.light.now + N.flourish.hums)
      return end(fight, hero)
    }
  }
  switch (hero.part) {
    case 'striker': { const down = land(fight, hero, foe!, N.striker.second * (foe!.dazzled ? N.striker.down : 1) * full, how, null); return after(fight, hero, down) }
    case 'blaster': { let down = false; for (const one of up) down = hit(one, N.blaster.volley, up.length) || down; leave(fight, hero, standing(fight.foes), full > 1); return after(fight, hero, down) }
    case 'trickster': {
      // A shadow facing the wrong way: they all look at her, and she sees it coming.
      for (const one of up) if (!one.swinging) one.aim = hero.id
      fight.events.push({ is: 'decoy', who: hero.id }); fill(fight, hero, 'trouble')
      return stand(fight, hero, [hero.id], 0)
    }
    case 'guard': return stand(fight, hero, standing(fight.heroes).map(one => one.id), 0)
    case 'support': {
      const lift = LIFT_OF[hero.style], turns = N.states.turns + (flair(fight, hero, 'lingers') ? N.flourish.lingers : 0)
      fill(fight, hero, 'lift')
      put(fight, hero.id, friend!, lift, turns + (friend === hero ? 1 : 0))
      if (passed && friend !== hero) put(fight, hero.id, hero, lift, turns + 1)
      const other = standing(fight.heroes).find(one => one !== friend && one !== hero)
      if (other && flair(fight, hero, 'pairs', other)) put(fight, hero.id, other, lift, N.flourish.pairs)
      return end(fight, hero)
    }
  }
}
/** A pane from a woman you freed: her coven's rule turned round for your side, and her own twist. */
function hersNow(fight: Fight, hero: Hero, pane: Pane): void {
  const foes = standing(fight.foes), ours = (id: string) => fight.heroes.some(one => one.id === id)
  fight.events.push({ is: 'hers', pane, who: hero.id })
  switch (elementOf(pane)) {
    // Whoever of them is next to move has sold you that move.
    case 'steel': { const at = fight.line.findIndex(id => !ours(id)); if (at >= 0) fight.line = fight.line.filter((_, i) => i !== at); break }
    case 'tide': fight.line = [...fight.line].reverse(); break
    case 'dream': hero.double = true; break
    case 'flame': put(fight, hero.id, hero, 'bare', 2); fight.heat = { who: hero.id, coven: 'flame' }; break
    case 'radiance': for (const foe of foes) if (!foe.swinging) foe.aim = hero.id; fight.heat = { who: hero.id, coven: 'radiance' }; break
    case 'shade': fight.unlit = true; break
    case 'gale': fight.line = [...fight.line.filter(ours), ...fight.line.filter(id => !ours(id))]; break
    case 'thorn': warm(fight, hero, HERS.thorn); break
  }
  const friend = standing(fight.heroes).filter(one => one !== hero).sort((a, b) => a.breath - b.breath)[0]
  switch (twistOf(pane)) {
    case 'quick': put(fight, hero.id, hero, 'swift'); break
    case 'veiled': put(fight, hero.id, hero, 'veiled', 2); break
    case 'sure-footed': hero.shield = Math.max(hero.shield, HERS.footing); break
    case 'sly': for (const foe of foes) if (foe.aim === 'lantern' && !foe.swinging) foe.aim = look(fight, { ...foe, greed: 0 }); break
    case 'heavy': put(fight, hero.id, hero, 'bright', 1); break
    case 'company': if (friend) friend.breath = Math.min(friend.most.breath, friend.breath + HERS.company); break
    case 'spite': for (const foe of foes) put(fight, hero.id, foe, 'dim', 1); break
  }
}
function leave(fight: Fight, hero: Hero, on: readonly Foe[], full: boolean): void {
  for (const one of on) stain(fight, hero, one, full)
  if (on.length) fill(fight, hero, 'trouble')
}
/** Whoever has least left, for a Guard who can take two. */
const weakest = (fight: Fight, not: Hero) => standing(fight.heroes).filter(one => one !== not).sort((a, b) => a.health / a.most.health - b.health / b.most.health).slice(0, 1).map(one => one.id)

/** Whether there's anybody to talk to: not alone in her opening, not a coven woman, and once a fight. */
export const canAsk = (fight: Fight): boolean => !fight.asked && !fight.gentle && fight.foes.every(foe => !foe.masks && foe.mood)
/** Whether her pane would be a new one. A night's thanks can put one more in the lantern than it carries. */
export const hasGlass = (fight: Fight): boolean => { const foe = fight.foes.find(one => one.id === fight.asking?.foe); return !!foe && fight.panes.length <= holds(fight.rank) && !fight.panes.includes(paneOf(foe.element, 'clear')) }
/** The answer a friend would try, if the one who's holding the light is a friend, or has the ear for it. */
export const whisper = (fight: Fight): Answer | null => { const hero = holder(fight), foe = fight.foes.find(one => one.id === fight.asking?.foe); return fight.asking?.step === 'talk' && hero && (hero.perks.friend || keeps(hero, 'whisper')) && foe ? MOODS[foe.mood] : null }
/** Asking (HR20). Answer her well and she goes home and leaves you something, and the others get up. Badly, and she startles
 * them all: they're up, and they all act at once. */
function talk(fight: Fight, hero: Hero, move: { do: 'answer'; how: Answer } | { do: 'thanks'; pick: 'glass' | 'light' }): Fight {
  const foe = fight.foes.find(one => one.id === fight.asking!.foe)!
  const rise = (bare: boolean) => { for (const one of standing(fight.foes)) { one.dazzled = false; one.trouble = one.by = null; one.wary = !bare; fight.events.push({ is: 'rise', who: one.id, ...(bare && { bare: true as const }) }) } }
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
  // And one more thing, by its mood.
  if (foe.mood === 'proud') put(fight, hero.id, hero, 'bright', N.ask.proud + 1)
  if (foe.mood === 'shy') for (const one of standing(fight.heroes)) one.breath = Math.min(one.most.breath, one.breath + N.ask.shy)
  if (foe.mood === 'cross') for (const one of standing(fight.foes)) put(fight, hero.id, one, 'dim', N.ask.cross)
  if (foe.mood === 'wistful') warm(fight, hero, N.ask.wistful)
  return settle(fight) ? fight : end(fight, hero)
}
/** Her offer: your glass for Light, then their Breath for their health. Or you say what she lost, and it floors her. */
function answer(fight: Fight, hero: Hero, how: 'take' | 'refuse' | 'know'): Fight {
  const mask = fight.deal!, foe = fight.foes.find(one => one.id === fight.dealer)!
  fight.deal = null; fight.dealer = null; fight.events.push({ is: 'answered', how, mask })
  if (how === 'know') { fight.noticed = false; foe.health = Math.min(foe.health, Math.round(foe.most * N.offer.known)); foe.dazzled = true; foe.wary = false; fight.moments.push({ kind: 'saw-through-her', by: hero.id, foe: foe.thing }) }
  else if (how === 'take' && mask === 1) { fight.light.now = Math.min(fight.light.most, fight.light.now + N.offer.light); fight.panes = [] }
  else if (how === 'take') for (const one of fight.heroes) { one.health = Math.max(one.health, Math.round(one.most.health * N.offer.health)); one.breath = Math.min(one.breath, N.offer.breath); one.dazzled = false }
  return end(fight, hero)
}
/** After her hit: she goes again if somebody fell over, and they strike together if everybody did. */
function after(fight: Fight, hero: Hero, down: boolean): Fight {
  fight.tint = null
  if (settle(fight)) return fight
  // Dream, behind her own face: they change places after every hit.
  const dream = under(fight, 'dream')
  if (dream?.how === 'wild' && fight.events.some(event => event.is === 'hit' || event.is === 'popped')) shuffle(fight, dream.foe, 'wild')
  if (fight.deal !== null) { fight.events.push({ is: 'offered', who: fight.dealer!, mask: fight.deal }); return fight }
  if (!down) return end(fight, hero)
  fight.again = true; fight.events.push({ is: 'again', who: hero.id })
  if (standing(fight.heroes).length > 1 && standing(fight.foes).every(foe => foe.dazzled && !foe.masks)) { fight.offer = true; fight.events.push({ is: 'offer' }) }
  return fight
}
function stand(fight: Fight, hero: Hero, guards: string[], answers: number): Fight {
  hero.guards = [...new Set(guards)]; hero.answers = answers; fight.events.push({ is: 'guard', who: hero.id, guards: hero.guards, answers: answers > 0 })
  if (hero.guards.includes('lantern') && flair(fight, hero, 'paned')) fight.lantern.free = true
  return end(fight, hero)
}
function end(fight: Fight, hero: Hero): Fight {
  if (!fight.line.some(id => fight.heroes.some(one => one.id === id && one.health > 0))) fill(fight, hero, 'last')
  tick(hero)
  fight.turn = fight.tint = fight.heat = null; fight.again = fight.offer = false; fight.chain = { count: 0, held: [] }
  runOn(fight)
  return fight
}

/** Ends the fight if it's over. */
function settle(fight: Fight): boolean {
  if (!counted(fight).length) { fight.over = 'won'; fight.events.push({ is: 'won' }) }
  else if (fight.light.now <= 0) { fight.over = 'lost'; fight.events.push({ is: 'lost', why: 'lantern' }) }
  else if (!standing(fight.heroes).length) { fight.over = 'lost'; fight.events.push({ is: 'lost', why: 'guttered' }) }
  if (fight.over) { fight.turn = null; fight.line = []; fight.again = fight.offer = false }
  return fight.over !== null
}

/** Plays the foes' moves until a Heroine has to choose. */
function runOn(fight: Fight): void {
  while (!fight.over) {
    if (!fight.line.length) { fight.line = byPace(fight); fight.lantern = { used: false, drawn: false, free: fight.lantern.free }; fight.wash = null; fight.unlit = false; for (const one of fight.heroes) one.did.follow = false; fight.events.push({ is: 'round', n: ++fight.round }); beginRound(fight) }
    const id = fight.line.shift()!, up = standing(fight.heroes), hero = up.find(one => one.id === id)
    if (hero) {
      hero.dazzled = false; hero.answers = 0; hero.guards = []
      if (hero.frozen) { hero.frozen = false; tick(hero); fight.events.push({ is: 'thaw', who: id }); continue }
      fight.turn = fight.marked = id; fight.chain = { count: 0, held: [id] }; fight.events.push({ is: 'turn', who: id })
      if (fight.kept?.who === id) { fight.tint = fight.kept.pane; fight.kept = null }
      if (up.length === 1 && fight.heroes.length > 1) fill(fight, hero, 'alone')
      return
    }
    const foe = standing(fight.foes).find(one => one.id === id)
    if (foe) { act(fight, foe); settle(fight) }
  }
}

/** Who moves next, soonest first, as if nobody falls. */
export function nextUp(fight: Fight, count: number): string[] {
  const line = [...(fight.turn ? [fight.turn] : []), ...fight.line], round = byPace(fight)
  while (round.length && line.length < count) line.push(...round)
  return line.slice(0, count)
}
/** Whether her colour, or the glass on her, would knock this foe down right now. */
export const wouldDazzle = (fight: Fight, hero: Hero, foe: Foe) => { const seen = looksLike(fight, foe); return isOpen(seen) && drops(colourNow(fight, hero), seen) }
/** Friends who could take the light now and knock somebody else down with it. */
export const helpers = (fight: Fight): Hero[] => fight.heroes.filter(hero => whyNot(fight, { do: 'pass', at: hero.id }) === null && (hero.breath + N.pass.breath >= N.cost.colour) && standing(fight.foes).some(foe => isOpen(foe) && drops(fight.wash ?? hero.element, foe)))
/** A pane that would knock somebody down when nobody's own colour can. */
export const missing = (fight: Fight): Pane | undefined => {
  const open = standing(fight.foes).filter(isOpen)
  return open.length && !open.some(foe => standing(fight.heroes).some(hero => drops(hero.element, foe))) ? fight.panes.find(pane => cutOf(pane) !== 'ward' && open.some(foe => fits(elementOf(pane), foe))) : undefined
}
/** An easy fight can run by itself: the plain hit they'd make, or null as soon as something needs you. */
export function rush(fight: Fight): Move | null {
  const hero = holder(fight), foes = standing(fight.foes)
  if (!hero || fight.offer || fight.asking || fight.deal !== null || foes.some(foe => foe.swinging || foe.masks) || fight.light.now < fight.light.most * 0.3 || standing(fight.heroes).length < fight.heroes.length || fight.heroes.some(one => one.health < one.most.health * 0.35)) return null
  const prey = foes.find(foe => wouldDazzle(fight, hero, foe))
  return prey && hero.breath >= costOf(fight, 'colour') ? { do: 'colour', at: prey.id } : { do: 'strike', at: foes.sort((a, b) => a.health - b.health)[0]!.id }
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
  const freed = fight.over === 'won' ? fight.foes.flatMap(foe => (foe.slot ? [foe.slot] : [])) : []
  return { encounter: fight.encounter, won: fight.over === 'won', fought, moments: fight.moments, barSpent: Object.fromEntries(fight.heroes.map(hero => [hero.id, cost + (hero.did.duo ? N.spark.duo : 0)])), ...(freed.length && { freed }) }
}
