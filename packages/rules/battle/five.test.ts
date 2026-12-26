import { describe, expect, it } from 'vitest'
import { costOf, helpers, holder, missing, prepare, standing, step, whyNot, wouldDazzle, type Fight, type HeroSpec, type Move, type Order } from './battle'
import { OPPOSITE, type Element, type Part, type Style } from './elements'
import { NUMBERS as N } from './numbers'

const HABIT = { star: 'held', trickster: 'weak', muse: 'lift', shield: 'cover', healer: 'heal' } as const
const hero = (id: string, element: Element, style: Style, part: Part): HeroSpec => ({ id, element, style, part, habit: HABIT[part], breath: N.hero.breath, ...N.parts[part] })
const FIVE = [hero('gale', 'gale', 'blade', 'star'), hero('storm', 'storm', 'shot', 'trickster'), hero('flame', 'flame', 'spell', 'muse'), hero('sun', 'radiance', 'blade', 'shield'), hero('frost', 'frost', 'spell', 'healer')]
const order = (seed = 1, more: Partial<Order> = {}): Order => ({ party: FIVE.map(one => one.id), bonds: [], encounter: 'five', seed, heroes: FIVE, panes: ['dream', 'tide', 'thorn'], ...more })
/** A fight set up by hand: whoever's turn it is, with everything else as given. */
const at = (turn: string, change: (fight: Fight) => void = () => undefined): Fight => {
  const fight = structuredClone(prepare(order())) as Fight
  Object.assign(fight, { turn, chain: { count: 0, held: [turn] }, again: false, line: [], events: [] })
  for (const foe of fight.foes) Object.assign(foe, { health: foe.most, dazzled: false, wary: false, swinging: false, aim: 'lantern' })
  for (const one of fight.heroes) Object.assign(one, { health: one.most.health, dazzled: false })
  fight.light.now = 60; change(fight)
  return fight
}
const is = (fight: Fight) => fight.events.map(event => event.is)
const one = (fight: Fight, id: string) => fight.heroes.find(hero => hero.id === id)!
const foe = (fight: Fight, id: string) => fight.foes.find(foe => foe.id === id)!

describe('passing the light', () => {
  it('goes to anyone standing, once each in a chain, and gets brighter', () => {
    let fight = step(at('storm'), { do: 'colour', at: 'small' })
    expect(fight.again).toBe(true)
    expect(helpers(fight).map(hero => hero.id)).toEqual(['gale'])
    const breath = one(fight, 'gale').breath
    fight = step(fight, { do: 'pass', at: 'gale' })
    expect(fight).toMatchObject({ turn: 'gale', again: false, chain: { count: 1, held: ['storm', 'gale'] } })
    expect(one(fight, 'gale').breath).toBe(Math.min(30, breath + N.pass.breath))
    expect(whyNot(fight, { do: 'pass', at: 'flame' })).toContain('once she\'s knocked somebody down')
    fight = step(fight, { do: 'colour', at: 'hunter' })
    const plain = N.parts.star.power * N.colour.blade * N.weakness
    expect(fight.events[0]).toMatchObject({ is: 'hit', weak: true })
    expect((fight.events[0] as { amount: number }).amount).toBeGreaterThan(plain * 1.13)
    expect(whyNot(fight, { do: 'pass', at: 'storm' })).toContain('already held it')
  })

  it('leaves her own turn where it was', () => {
    let fight = at('storm', now => { now.line = ['gale', 'sun'] })
    fight = step(step(fight, { do: 'colour', at: 'small' }), { do: 'pass', at: 'gale' })
    fight = step(fight, { do: 'strike', at: 'big' })
    expect(fight.turn).toBe('gale')
    expect(fight.chain).toEqual({ count: 0, held: ['gale'] })
  })

  it('makes the fifth Heroine\'s skill free', () => {
    const fight = at('frost', now => { now.chain = { count: 4, held: ['storm', 'gale', 'flame', 'sun', 'frost'] }; one(now, 'frost').breath = 0 })
    expect(costOf(fight, 'colour')).toBe(0)
    expect(one(step(fight, { do: 'colour', at: 'big' }), 'frost').breath).toBe(0)
  })
})

describe('the lantern', () => {
  it('colours one hit with a pane, once a round', () => {
    let fight = at('flame')
    expect(foe(fight, 'big').element).toBe('steel')
    expect(FIVE.some(hero => OPPOSITE.steel === hero.element)).toBe(false)
    expect(wouldDazzle(fight, holder(fight)!, foe(fight, 'big'))).toBe(false)
    fight = step(fight, { do: 'shine', pane: 'dream' })
    expect(fight).toMatchObject({ turn: 'flame', tint: 'dream', light: { now: 60 - N.shine } })
    expect(wouldDazzle(fight, holder(fight)!, foe(fight, 'big'))).toBe(true)
    expect(whyNot(fight, { do: 'shine', pane: 'tide' })).toContain('one thing this round')
    fight = step(fight, { do: 'colour', at: 'big' })
    expect(foe(fight, 'big').dazzled).toBe(true)
    expect(fight.tint).toBeNull()
  })

  it('says which pane is missing only when nobody can answer', () => {
    expect(missing(at('gale'))).toBeUndefined()
    expect(missing(at('gale', now => { foe(now, 'small').dazzled = foe(now, 'hunter').dazzled = true }))).toBe('dream')
  })

  it('brings somebody back, and never spends its last Light', () => {
    const down = at('gale', now => { one(now, 'sun').health = 0 })
    const fight = step(down, { do: 'rekindle', at: 'sun' })
    expect(one(fight, 'sun').health).toBe(33)
    expect(fight).toMatchObject({ turn: 'gale', light: { now: 60 - N.rekindle } })
    expect(whyNot(at('gale', now => { one(now, 'sun').health = 0; now.light.now = N.rekindle }), { do: 'rekindle', at: 'sun' })).toContain('isn\'t enough Light')
  })

  it('takes half while it\'s drawn in', () => {
    const swing = (drawn: boolean) => { let fight = at('gale', now => { foe(now, 'big').swinging = true; now.line = ['big', 'sun'] }); if (drawn) fight = step(fight, { do: 'draw' }); return step(fight, { do: 'strike', at: 'small' }).light.now }
    expect(60 - swing(false)).toBe(25)
    expect(60 - swing(true)).toBe(13)
  })
})

describe('striking together', () => {
  it('is offered when they\'re all down, is free, and leaves the rest Wary', () => {
    let fight = at('gale', now => { foe(now, 'small').dazzled = foe(now, 'big').dazzled = true; foe(now, 'small').health = 20 })
    fight = step(fight, { do: 'colour', at: 'hunter' })
    expect(is(fight)).toEqual(['hit', 'dazzled', 'again', 'offer'])
    expect(step(fight, { do: 'hold' })).toMatchObject({ offer: false, again: true, turn: 'gale' })
    const breath = one(fight, 'gale').breath, before = foe(fight, 'big').health
    const after = step(fight, { do: 'bloom' }), total = FIVE.reduce((sum, hero) => sum + hero.power, 0)
    expect(after.events[0]).toMatchObject({ is: 'bloom', by: 'gale', amount: total })
    expect(foe(after, 'big').health).toBe(before - total)
    expect(foe(after, 'small').health).toBe(0)
    expect(foe(after, 'big')).toMatchObject({ dazzled: false })
    expect(one(after, 'gale').breath).toBe(breath)
    expect(after.moments).toContainEqual({ kind: 'full-bloom', by: 'gale' })
  })
  it('isn\'t offered to one Heroine alone', () => {
    const fight = at('gale', now => { for (const hero of now.heroes) if (hero.id !== 'gale') hero.health = 0; foe(now, 'small').dazzled = foe(now, 'big').dazzled = true })
    expect(step(fight, { do: 'colour', at: 'hunter' }).offer).toBe(false)
  })
})

describe('when they hit back', () => {
  const hunted = (more: (fight: Fight) => void = () => undefined) => at('storm', now => { foe(now, 'hunter').aim = 'gale'; now.line = ['hunter', 'sun', 'gale']; more(now) })
  it('knocks her down through her weakness, goes again, and she stands up for her own turn', () => {
    const fight = step(hunted(), { do: 'strike', at: 'big' })
    expect(is(fight)).toEqual(expect.arrayContaining(['nip', 'floored', 'foe-again']))
    expect(one(fight, 'gale').dazzled).toBe(true)
    const next = step(fight, { do: 'strike', at: 'big' })
    expect(next.turn).toBe('gale')
    expect(one(next, 'gale').dazzled).toBe(false)
  })
  it('is stopped by whoever stands in front, and a Shield answers', () => {
    const fight = step(at('sun', now => { foe(now, 'hunter').aim = 'gale'; now.line = ['hunter', 'gale'] }), { do: 'part', at: 'gale' })
    expect(is(fight)).not.toContain('floored')
    expect(fight.events.find(event => event.is === 'nip')).toMatchObject({ at: 'gale', on: 'sun', amount: 9 })
    expect(fight.events.find(event => event.is === 'hit')).toMatchObject({ how: 'answer', by: 'sun', at: 'hunter' })
    expect(fight.moments).toContainEqual({ kind: 'covered', by: 'sun', whom: 'gale' })
  })
  it('closes in on the lantern when everybody\'s down', () => {
    const fight = step(hunted(now => { for (const hero of now.heroes) hero.dazzled = hero.id !== 'gale' }), { do: 'strike', at: 'big' })
    expect(is(fight)).toContain('dark')
  })
  it('never looks at somebody who has fallen', () => {
    for (let seed = 1; seed < 60; seed++) {
      let fight = prepare(order(seed)), n = 0
      while (!fight.over && n++ < 60) { fight = step(fight, { do: 'strike', at: standing(fight.foes)[0]!.id }); for (const one of standing(fight.foes)) if (!fight.over && one.aim !== 'lantern') expect(fight.heroes.find(hero => hero.id === one.aim)!.health).toBeGreaterThan(0) }
    }
  })
})

describe('her part', () => {
  it('leaves a trouble that another way of fighting opens', () => {
    let fight = step(at('storm', now => { now.line = ['flame'] }), { do: 'part', at: 'big' })
    expect(foe(fight, 'big').trouble).toBe('drenched')
    expect(foe(fight, 'hunter').trouble).toBe('drenched')
    fight = step(fight, { do: 'colour', at: 'big' })
    expect(is(fight).filter(name => name === 'opened')).toHaveLength(2)
    expect(foe(fight, 'big')).toMatchObject({ dazzled: true, trouble: null })
  })
  it('heals, gets her back on her feet, and lifts', () => {
    const healed = step(at('frost', now => { Object.assign(one(now, 'gale'), { health: 10, dazzled: true }) }), { do: 'part', at: 'gale' })
    expect(one(healed, 'gale')).toMatchObject({ health: 10 + N.heal, dazzled: false })
    const lifted = step(at('flame'), { do: 'part', at: 'gale' })
    expect(one(lifted, 'gale').bright).toBe(N.bright.turns)
  })
  it('hits harder the longer the chain, for a Star', () => {
    const blow = (count: number) => (step(at('gale', now => { now.chain.count = count }), { do: 'part', at: 'big' }).events[0] as { amount: number }).amount
    expect(blow(3)).toBeGreaterThan(blow(0) * 2)
  })
})

describe('the balance on Normal', () => {
  type Player = (fight: Fight, random: () => number) => Move
  const weakest = (fight: Fight) => standing(fight.foes).sort((a, b) => a.health - b.health)[0]!
  const colour = (glass: boolean, cover: boolean): Player => fight => {
    const hero = holder(fight)!, able = hero.breath >= costOf(fight, 'colour'), open = standing(fight.foes).filter(foe => wouldDazzle(fight, hero, foe))
    if (fight.offer) return { do: 'bloom' }
    if (able && open.length) return { do: 'colour', at: (open.find(foe => foe.swinging) ?? open[0]!).id }
    if (fight.again && helpers(fight).length && (glass || cover)) return { do: 'pass', at: helpers(fight)[0]!.id }
    const pane = missing(fight)
    if (glass && able && pane && !fight.tint && !whyNot(fight, { do: 'shine', pane })) return { do: 'shine', pane }
    if (cover && hero.part === 'shield' && standing(fight.foes).some(foe => foe.swinging)) return { do: 'guard', at: 'lantern' }
    return able && hero.breath > 12 ? { do: 'colour', at: weakest(fight).id } : { do: 'strike', at: weakest(fight).id }
  }
  const PLAYERS: Record<string, Player> = { strikes: fight => ({ do: 'strike', at: weakest(fight).id }), colours: colour(false, false), glass: colour(true, false), covers: colour(false, true) }
  const rate = (name: string, difficulty: Order['difficulty'] = 'normal', runs = 150) => Array.from({ length: runs }, (_, seed) => {
    let fight = prepare(order(seed + 1, { difficulty })), n = 0
    while (!fight.over && n++ < 200) fight = step(fight, PLAYERS[name]!(fight, Math.random))
    return fight.over === 'won'
  }).filter(Boolean).length / runs

  it('can be lost, and has two good ways through', () => {
    expect(rate('strikes')).toBe(0)
    expect(rate('colours')).toBeGreaterThan(0.25)
    expect(rate('colours')).toBeLessThan(0.7)
    expect(rate('glass')).toBeGreaterThan(0.95)
    expect(rate('covers')).toBeGreaterThan(0.9)
  })
  it('stays winnable on Hard and gets kinder on Stroll', () => {
    expect(rate('glass', 'hard')).toBeGreaterThan(0.85)
    expect(rate('colours', 'stroll')).toBeGreaterThan(0.95)
  })
})

it('replays the same from its moves', () => {
  let fight = prepare(order(9)); const moves: Move[] = []
  for (let n = 0; n < 40 && !fight.over; n++) {
    const hero = holder(fight)!, move: Move = fight.offer ? { do: 'bloom' } : helpers(fight).length ? { do: 'pass', at: helpers(fight)[0]!.id } : n % 5 === 3 ? { do: 'guard', at: 'lantern' } : hero.breath > 6 ? { do: 'colour', at: standing(fight.foes)[n % standing(fight.foes).length]!.id } : { do: 'strike', at: standing(fight.foes)[0]!.id }
    moves.push(move); fight = step(fight, move)
  }
  expect(moves.reduce(step, prepare(order(9)))).toEqual(fight)
})
