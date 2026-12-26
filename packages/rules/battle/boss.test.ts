import { describe, expect, it } from 'vitest'
import { canDuo, costOf, helpers, holder, prepare, result, standing, step, whyNot, wouldDazzle, type Fight, type HeroSpec, type Move, type Order } from './battle'
import type { BondView } from './contracts'
import type { Element, Habit, Part, Style } from './elements'
import { applyRpg, startRpg, type RpgState } from './module'
import { NUMBERS as N } from './numbers'

const hero = (id: string, element: Element, style: Style, part: Part, habit: Habit): HeroSpec => ({ id, element, style, part, habit, breath: N.hero.breath, ...N.parts[part] })
const FIVE = [hero('gale', 'gale', 'blade', 'star', 'held'), hero('storm', 'storm', 'shot', 'trickster', 'weak'), hero('flame', 'flame', 'spell', 'muse', 'lift'), hero('sun', 'radiance', 'blade', 'shield', 'cover'), hero('frost', 'frost', 'spell', 'healer', 'heal')]
const bond = (heroine: string, lit: number): BondView => ({ heroine, tier: 'met', bar: 100, perks: { friend: lit > 0, trusted: lit > 1, dating: lit > 2, trueLove: lit > 3 } })
const order = (more: Partial<Order> = {}): Order => ({ party: FIVE.map(one => one.id), bonds: [], encounter: 'masks', seed: 1, heroes: FIVE, panes: ['dream', 'tide', 'thorn'], ...more })
const at = (turn: string, change: (fight: Fight) => void = () => undefined, more: Partial<Order> = {}): Fight => {
  const fight = structuredClone(prepare(order(more))) as Fight
  Object.assign(fight, { turn, marked: turn, chain: { count: 0, held: [turn] }, again: false, line: [], events: [] })
  for (const foe of fight.foes) Object.assign(foe, { health: foe.most, dazzled: false, wary: false, aim: 'lantern', bolt: true })
  for (const one of fight.heroes) Object.assign(one, { health: one.most.health, dazzled: false })
  fight.light.now = 60; change(fight)
  return fight
}
const is = (fight: Fight) => fight.events.map(event => event.is)
const one = (fight: Fight, id: string) => fight.heroes.find(hero => hero.id === id)!

describe('masks', () => {
  it('crack one by one: a new colour, everyone strikes into it, and she makes an offer', () => {
    const fight = step(at('gale', now => { now.foes[0]!.health = 5 }), { do: 'strike', at: 'herald' })
    expect(is(fight)).toEqual(['hit', 'mask', 'offered'])
    expect(fight.foes[0]).toMatchObject({ mask: 1, element: 'shade', wary: true, health: 175 - FIVE.reduce((sum, hero) => sum + hero.power, 0) })
    expect(fight).toMatchObject({ deal: 1, turn: 'gale', over: null })
    expect(whyNot(fight, { do: 'strike', at: 'herald' })).toContain('waiting for an answer')
  })
  it('end in her going home, freed', () => {
    const fight = step(at('gale', now => { Object.assign(now.foes[0]!, { mask: 2, health: 5 }) }), { do: 'strike', at: 'herald' })
    expect(fight.over).toBe('won')
    expect(fight.moments).toContainEqual({ kind: 'freed', by: 'gale', foe: 'herald' })
  })
  it('never give a Full Bloom before they crack', () => {
    const fight = step(at('storm', now => { now.tint = 'tide' }), { do: 'colour', at: 'herald' })
    expect(fight.foes[0]!.dazzled).toBe(true)
    expect(fight).toMatchObject({ again: true, offer: false })
  })
})

describe('her offers', () => {
  const cracked = (mask: number, change: (fight: Fight) => void = () => undefined, more: Partial<Order> = {}) => step(at('gale', now => { Object.assign(now.foes[0]!, { mask: mask - 1, health: 5 }); now.line = ['sun']; change(now) }, more), { do: 'strike', at: 'herald' })
  it('trade your glass for Light, and their Breath for their health', () => {
    expect(step(cracked(1), { do: 'take' })).toMatchObject({ deal: null, panes: [], light: { now: 80 } })
    const mended = step(cracked(2, now => { one(now, 'frost').health = 0 }), { do: 'take' })
    expect(one(mended, 'frost').health).toBeGreaterThan(20)
    expect(mended.heroes.every(hero => hero.breath <= N.offer.breath)).toBe(true)
  })
  it('can be refused, for nothing', () => {
    const fight = cracked(1)
    expect(step(fight, { do: 'refuse' })).toMatchObject({ deal: null, panes: ['dream', 'tide', 'thorn'], light: { now: 60 }, turn: 'sun' })
  })
  it('have one better answer, if you noticed what she lost', () => {
    expect(whyNot(cracked(1), { do: 'know' })).toContain('don\'t know what she lost')
    const fight = step(cracked(1, undefined, { noticed: true }), { do: 'know' })
    expect(fight.foes[0]!.health).toBe(Math.round(175 * N.offer.known))
    expect(fight).toMatchObject({ noticed: false, foes: [{ dazzled: true }] })
  })
})

describe('Storm\'s rule', () => {
  it('sends lightning to whoever last held the light, and every other move is a blow', () => {
    let fight = at('storm', now => { now.line = ['herald', 'herald', 'sun'] })
    fight = step(fight, { do: 'strike', at: 'herald' })
    expect(fight.events.find(event => event.is === 'bolt')).toMatchObject({ at: 'storm', on: 'storm', amount: 24 })
    expect(is(fight).filter(name => name === 'bolt')).toHaveLength(1)
    expect(is(fight)).toContain('nip')
  })
  it('follows a pass, and is halved by whoever guards', () => {
    const passed = step(at('storm', now => { now.again = true; now.line = ['herald', 'frost'] }), { do: 'pass', at: 'sun' })
    expect(passed.marked).toBe('sun')
    expect(step(passed, { do: 'guard', at: 'sun' }).events.find(event => event.is === 'bolt')).toMatchObject({ on: 'sun', amount: 12 })
  })
  it('goes wild behind her own face', () => {
    const fight = step(at('storm', now => { now.foes[0]!.mask = 2; now.line = ['herald', 'sun'] }), { do: 'strike', at: 'herald' })
    expect(is(fight).filter(name => name === 'bolt')).toHaveLength(2)
  })
})

describe('bonds in a fight', () => {
  const lit = (id: string, tiers: number) => ({ bonds: [bond(id, tiers)] })
  it('a friend joins in once a round', () => {
    let fight = step(at('sun', now => { now.foes[0]!.element = 'shade' }, lit('gale', 1)), { do: 'colour', at: 'herald' })
    expect(fight.events.filter(event => event.is === 'hit').map(event => 'how' in event && event.how)).toEqual(['colour', 'follow'])
    fight = structuredClone(fight) as Fight; Object.assign(fight.foes[0]!, { dazzled: false, wary: false })
    expect(step(fight, { do: 'colour', at: 'herald' }).events.filter(event => event.is === 'hit')).toHaveLength(1)
  })
  it('a friend takes the blow that would have put her out, once a fight', () => {
    const fight = step(at('gale', now => { one(now, 'gale').health = 10; now.line = ['herald', 'sun'] }, lit('frost', 1)), { do: 'strike', at: 'herald' })
    expect(is(fight)).toContain('saved')
    expect(one(fight, 'gale').health).toBe(10)
    expect(one(fight, 'frost')).toMatchObject({ health: 48 - 12, did: { save: true } })
  })
  it('trust makes a pass count twice', () => {
    expect(step(at('storm', now => { now.again = true }, lit('gale', 2)), { do: 'pass', at: 'gale' }).chain.count).toBe(2)
    expect(step(at('storm', now => { now.again = true }), { do: 'pass', at: 'gale' }).chain.count).toBe(1)
  })
  it('dating lifts her, and nothing takes her below her base', () => {
    expect(one(prepare(order(lit('gale', 3))), 'gale').most.health).toBe(Math.round(52 * 1.15))
    expect(one(prepare(order()), 'gale').most.health).toBe(52)
  })
  it('true love keeps her Colour for one strike with you', () => {
    const full = at('gale', now => { one(now, 'gale').ring = 100 }, lit('gale', 4))
    expect(canDuo(holder(full)!)).toBe(true)
    expect(costOf(full, 'colour')).toBe(N.colourCost)
    const fight = step(full, { do: 'duo', at: 'herald' })
    expect(is(fight).slice(0, 2)).toEqual(['duo', 'hit'])
    expect(one(fight, 'gale')).toMatchObject({ ring: 0, did: { duo: true } })
    expect(whyNot(at('gale', now => { one(now, 'gale').ring = 100 }), { do: 'duo', at: 'herald' })).not.toBeNull()
  })
})

describe('her Colour', () => {
  it('fills by being herself, then makes one skill free and stronger', () => {
    let fight = at('frost')
    fight = step(fight, { do: 'part', at: 'gale' })
    expect(one(fight, 'frost').ring).toBe(N.ring.step)
    const hit = (ring: number) => (step(at('gale', now => { one(now, 'gale').ring = ring }), { do: 'colour', at: 'herald' }).events.find(event => event.is === 'hit') as { amount: number }).amount
    expect(hit(100)).toBeGreaterThan(hit(0) * 1.35)
    const spent = step(at('gale', now => { one(now, 'gale').ring = 100 }), { do: 'colour', at: 'herald' })
    expect(one(spent, 'gale')).toMatchObject({ ring: 0, breath: one(at('gale'), 'gale').breath })
  })
})

/** A careful player in code, or one who only ever strikes. */
const play = (good: boolean) => (fight: Fight): Move => {
  const hero = holder(fight)!, foe = fight.foes[0]!, able = hero.breath >= costOf(fight, 'colour'), hurt = standing(fight.heroes).sort((a, b) => a.health - b.health)[0]!
  if (fight.deal !== null) return { do: fight.noticed ? 'know' : good && fight.deal === 1 && fight.light.now < 34 ? 'take' : 'refuse' }
  if (!good) return { do: 'strike', at: foe.id }
  if (!foe.wary && canDuo(hero)) return { do: 'duo', at: foe.id }
  const out = fight.heroes.find(one => one.health <= 0)
  if (out && !whyNot(fight, { do: 'rekindle', at: out.id }) && fight.light.now > 24) return { do: 'rekindle', at: out.id }
  if (able && wouldDazzle(fight, hero, foe)) return { do: 'colour', at: foe.id }
  if (fight.again && helpers(fight).length) return { do: 'pass', at: helpers(fight)[0]!.id }
  if (able && foe.element === 'storm' && !foe.wary && !foe.dazzled && !whyNot(fight, { do: 'shine', pane: 'tide' })) return { do: 'shine', pane: 'tide' }
  if (hero.part === 'healer' && hurt.health < hurt.most.health * 0.55 && !whyNot(fight, { do: 'part', at: hurt.id })) return { do: 'part', at: hurt.id }
  if (hero.part === 'shield' && !whyNot(fight, { do: 'part', at: hurt.id })) return { do: 'part', at: hurt.id }
  return able && foe.element !== hero.element && hero.breath > 8 ? { do: 'colour', at: foe.id } : { do: 'strike', at: foe.id }
}

describe('the balance on Normal', () => {
  const rate = (good: boolean, more: Partial<Order> = {}, runs = 120) => Array.from({ length: runs }, (_, seed) => {
    let fight = prepare(order({ seed: seed + 1, ...more })), n = 0
    while (!fight.over && n++ < 300) fight = step(fight, play(good)(fight))
    return fight.over === 'won'
  }).filter(Boolean).length / runs

  it('is a real fight alone, and a kinder one after a good evening', () => {
    const alone = rate(true), supper = rate(true, { bonds: FIVE.map(one => bond(one.id, 2)) })
    expect(rate(false)).toBe(0)
    expect(alone).toBeGreaterThan(0.45)
    expect(alone).toBeLessThan(0.95)
    expect(supper).toBeGreaterThan(0.9)
    expect(supper).toBeGreaterThan(alone)
    expect(rate(true, { noticed: true })).toBeGreaterThan(alone)
  })
})

describe('trying again', () => {
  // Careful until her mask cracks, and then they only ever cover their own heads.
  const lose = (masks: number): RpgState => {
    let state = applyRpg(startRpg(), { type: 'rpg/begin', order: order({ seed: 4 }) }), n = 0
    while (!state.fight!.now.over && n++ < 300) { const { now } = state.fight!; state = applyRpg(state, { type: 'rpg/move', move: now.foes[0]!.mask < masks || now.deal !== null ? play(true)(now) : { do: 'guard', at: now.turn! } }) }
    expect(state.fight!.now).toMatchObject({ over: 'lost' }); expect(state.fight!.now.foes[0]!.mask).toBe(masks)
    return state
  }
  it('goes back to the mask you\'d reached, exactly as you were', () => {
    const lost = lose(1), { fight } = applyRpg(lost, { type: 'rpg/again', from: 'mask' })
    expect(fight!.now).toMatchObject({ over: null, deal: 1 }); expect(fight!.now.foes[0]!.mask).toBe(1); expect(fight!.tries).toBe(2)
    expect(fight!.moves.length).toBeLessThan(lost.fight!.moves.length)
    expect(fight!.moves.reduce(step, prepare(fight!.order))).toEqual(fight!.now)
  })
  it('goes back to the start when you ask, or when no mask has cracked', () => {
    for (const [masks, from] of [[1, 'start'], [0, 'mask']] as const) expect(applyRpg(lose(masks), { type: 'rpg/again', from }).fight).toMatchObject({ moves: [], now: prepare(order({ seed: 4 })) })
  })
  it('stops where an older save\'s moves no longer fit', () => {
    const lost = lose(1), moves: Move[] = [{ do: 'bloom' }, ...lost.fight!.moves]
    expect(applyRpg({ ...lost, fight: { ...lost.fight!, moves } }, { type: 'rpg/again', from: 'mask' }).fight!.moves).toEqual([])
  })
})

it('sends Life what it cost: ten each, and twenty more for the strike with you', () => {
  const fight = { ...at('gale'), over: 'won' as const, heroes: at('gale').heroes.map(one => (one.id === 'gale' ? { ...one, did: { ...one.did, duo: true } } : one)) }
  expect(result(fight)!.barSpent).toEqual({ gale: 30, storm: 10, flame: 10, sun: 10, frost: 10 })
})
