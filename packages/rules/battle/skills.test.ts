// Her four skills, her part on a passed turn, lifts and drops, and the lantern's four cuts of glass.
import { describe, expect, it } from 'vitest'
import { at, bond, foe, FIVE, hits, one, order, said, withOne } from '../sim/five'
import { aimOf, costOf, gapOf, nextUp, prepare, priceOf, rush, skillsOf, step, whyNot, type Fight, type HeroSpec, type Move, type Order } from './battle'
import { DROP_OF, FLOURISHES, LIFT_OF, LIFTS, PARTS, STYLES } from './elements'
import { put } from './fight'
import { holds, isPane, melt, PANES } from './glass'
import { NUMBERS as N } from './numbers'

const play = (turn: string, move: Move, change?: (fight: Fight) => void, more: Partial<Order> = {}) => step(at(turn, change, order('five', more)), move)
const passed = (fight: Fight) => { fight.chain = { count: 1, held: ['somebody', fight.turn!] } }
const about = (a: number, b: number) => expect(Math.abs(a / b - 1)).toBeLessThan(0.14)

describe('her four skills', () => {
  it('are three until your lantern is bright enough, and cost four to ten Breath', () => {
    expect(skillsOf(at('gale'))).toEqual(['colour', 'part', 'second'])
    expect(whyNot(at('gale'), { do: 'other', at: 'big' })).toContain('hasn\'t learned')
    const ranked = at('gale', undefined, order('five', { rank: N.rank.other }))
    expect(whyNot(ranked, { do: 'other', at: 'big' })).toBeNull()
    expect((['colour', 'part', 'second', 'other'] as const).map(how => costOf(ranked, how))).toEqual([4, 6, 8, 10])
  })
  it('are only her colour in her opening', () => { expect(skillsOf(prepare(order('first', { heroes: [FIVE[0]!] })))).toEqual(['colour']) })
  it('say who they\'re for, so the screen knows whether to ask', () => {
    for (const part of PARTS) for (const style of STYLES) {
      const her = at('gale', undefined, order('five', { heroes: withOne('gale', { part, style }) })).heroes[0]!
      expect([aimOf(her, 'colour'), aimOf(her, 'other')]).toEqual(style === 'spell' ? ['all', 'foe'] : ['foe', 'all'])
      expect(aimOf(her, 'part')).toBe(part === 'guard' || part === 'support' ? 'friend' : 'foe')
    }
  })
  it('turn her colour the other way: on all of them, or all on one', () => {
    const rank = N.rank.other
    expect(hits(play('gale', { do: 'other', at: 'big' }, undefined, { rank })).map(hit => hit.at)).toEqual(['small', 'big', 'hunter'])
    expect(hits(play('flame', { do: 'other', at: 'big' }, undefined, { rank })).map(hit => hit.at)).toEqual(['big'])
  })
  it('let a Striker finish whoever\'s down', () => {
    const blow = (dazzled: boolean) => hits(play('gale', { do: 'second', at: 'big' }, fight => { foe(fight, 'big').dazzled = dazzled }))[0]!
    expect(blow(false).element).toBeNull(); about(blow(true).amount / blow(false).amount, N.striker.down * N.dazzledTarget)
  })
  it('let a Guard stand in front of everybody, without hitting back', () => {
    const fight = play('sun', { do: 'second', at: 'sun' }, now => { now.line = ['gale'] })
    expect(one(fight, 'sun')).toMatchObject({ guards: FIVE.map(hero => hero.id), answers: 0 })
  })
  it('let a Blaster leave her drop on one, or on all of them', () => {
    const single = play('flame', { do: 'part', at: 'big' }, now => { now.line = ['gale'] }), all = play('flame', { do: 'second', at: 'big' }, now => { now.line = ['gale'] })
    expect(foe(single, 'big').states).toEqual({ dim: N.states.turns }); expect(foe(single, 'small').states).toEqual({})
    expect(all.foes.map(one => one.states)).toEqual([{ dim: 3 }, { dim: 3 }, { dim: 3 }])
    expect(one(single, 'flame').ring).toBe(N.ring.step)
  })
  it('let a Support lift a friend', () => {
    for (const style of STYLES) expect(one(play('frost', { do: 'second', at: 'gale' }, now => { now.line = ['sun'] }, { heroes: withOne('frost', { style }) }), 'gale').states).toEqual({ [LIFT_OF[style]]: N.states.turns })
  })
  it('let a Trickster make them all look at her, except whoever\'s winding up', () => {
    const fight = play('storm', { do: 'second', at: 'storm' }, now => { foe(now, 'big').swinging = true; now.line = ['gale'] })
    expect(fight.foes.map(one => one.aim)).toEqual(['storm', 'lantern', 'storm']); expect(one(fight, 'storm').guards).toEqual(['storm']); expect(said(fight)).toContain('decoy')
  })
})

describe('her part on a passed turn', () => {
  it('hits a tenth harder still, for a Striker', () => {
    const blow = (count: number) => hits(play('gale', { do: 'part', at: 'big' }, now => { now.chain.count = count }))[0]!.amount
    about(blow(1) / blow(0), ((N.striker.hit + N.striker.chain) / N.striker.hit) * (1 + N.pass.step) * N.striker.passed)
  })
  it('leaves a Trickster\'s trouble on two', () => {
    const stuck = (more?: (fight: Fight) => void) => play('gale', { do: 'part', at: 'small' }, now => { now.line = ['sun']; more?.(now) }, { heroes: withOne('gale', { part: 'trickster', style: 'shot' }) }).foes.filter(one => one.trouble).length
    expect(stuck()).toBe(1); expect(stuck(passed)).toBe(2)
  })
  it('covers a friend and the lantern, for a Guard', () => {
    const guards = (target: string, more?: (fight: Fight) => void) => one(play('sun', { do: 'part', at: target }, now => { now.line = ['gale']; one(now, 'frost').health = 5; more?.(now) }), 'sun').guards
    expect(guards('storm')).toEqual(['sun', 'storm']); expect(guards('storm', passed)).toEqual(['sun', 'storm', 'lantern']); expect(guards('lantern', passed)).toEqual(['sun', 'lantern', 'frost'])
  })
  it('clears whatever\'s dragging her friend down, for a Support', () => {
    const left = (more?: (fight: Fight) => void) => one(play('frost', { do: 'part', at: 'gale' }, now => { one(now, 'gale').states = { dim: 3, bright: 2 }; now.line = ['sun']; more?.(now) }), 'gale').states
    expect(left()).toEqual({ dim: 3, bright: 2 }); expect(left(passed)).toEqual({ bright: 2 })
  })
  it('makes a Blaster\'s drop last a turn longer', () => { expect(foe(play('flame', { do: 'part', at: 'big' }, now => { passed(now); now.line = ['gale'] }), 'big').states).toEqual({ dim: N.states.turns + 1 }) })
})

describe('lifts and drops', () => {
  const hit = (change: (fight: Fight) => void) => hits(play('gale', { do: 'strike', at: 'big' }, change))[0]!.amount
  it('make a third of a difference to what she gives and what they take', () => {
    const plain = hit(() => undefined)
    about(hit(now => { one(now, 'gale').states = { bright: 1 } }) / plain, 1.3); about(hit(now => { one(now, 'gale').states = { dim: 1 } }) / plain, 0.7)
    about(hit(now => { foe(now, 'big').states = { bare: 1 } }) / plain, 1.3); about(hit(now => { foe(now, 'big').states = { veiled: 1 } }) / plain, 0.7)
  })
  it('count the same for what comes back', () => {
    const nip = (change: (fight: Fight) => void) => { const fight = play('gale', { do: 'strike', at: 'small' }, now => { foe(now, 'hunter').aim = 'flame'; now.line = ['hunter', 'sun']; change(now) }); return FIVE[2]!.health - one(fight, 'flame').health }
    const plain = nip(() => undefined)
    about(nip(now => { foe(now, 'hunter').states = { dim: 2 } }) / plain, 0.7); about(nip(now => { one(now, 'flame').states = { veiled: 2 } }) / plain, 0.7); about(nip(now => { one(now, 'flame').states = { bare: 2 } }) / plain, 1.3)
  })
  it('move somebody up or down the line at once, and in the rounds after', () => {
    const fight = at('gale', now => { now.line = ['storm', 'hunter', 'sun', 'big'] })
    put(fight, 'gale', one(fight, 'sun'), 'swift'); expect(fight.line).toEqual(['sun', 'storm', 'hunter', 'big'])
    put(fight, 'gale', foe(fight, 'hunter'), 'slow'); expect(fight.line).toEqual(['sun', 'storm', 'big', 'hunter'])
    const order = nextUp({ ...fight, line: [] }, 9).slice(1); expect(order.indexOf('sun')).toBeLessThan(order.indexOf('gale')); expect(order.at(-1)).toBe('hunter')
  })
  it('don\'t stack, start over, last three of her own turns, and clear their opposite', () => {
    for (const [lift, drop] of Object.entries(LIFTS) as [keyof typeof LIFTS, (typeof LIFTS)[keyof typeof LIFTS]][]) {
      const fight = at('gale'), gale = one(fight, 'gale')
      put(fight, 'gale', gale, lift); put(fight, 'gale', gale, lift); expect(gale.states).toEqual({ [lift]: N.states.turns })
      put(fight, 'gale', gale, drop); expect(gale.states).toEqual({})
    }
    let fight = at('gale', now => { one(now, 'gale').states = { bright: N.states.turns } }), turns = 0
    while (one(fight, 'gale').states.bright) { fight = step({ ...fight, turn: 'gale', line: ['gale', 'gale'] }, { do: 'strike', at: 'big' }); turns++ }
    expect(turns).toBe(N.states.turns)
  })
  it('are gone when her mask cracks', () => {
    const fight = step(at('gale', now => { Object.assign(now.foes[0]!, { health: 1, states: { bare: 3 } }) }, order('masks')), { do: 'strike', at: 'herald' })
    expect(fight.foes[0]).toMatchObject({ mask: 1, states: {} })
  })
  it('follow from how she fights, one each', () => { expect(new Set(Object.values(LIFT_OF)).size).toBe(3); expect(new Set(Object.values(DROP_OF)).size).toBe(3) })
})

describe('glass', () => {
  const shine = (pane: Order['panes'] extends (infer P)[] | undefined ? P : never, turn = 'sun') => step(at(turn, undefined, order('five', { panes: [pane] })), { do: 'shine', pane })
  it('comes in four cuts of ten colours, and costs four to eight Light', () => {
    expect(PANES).toHaveLength(40); expect(PANES.every(isPane)).toBe(true); expect(isPane('flame-clear')).toBe(false); expect(isPane('jam')).toBe(false)
    expect((['dream', 'dream-wide', 'dream-ward', 'dream-deep'] as const).map(pane => priceOf(at('sun'), pane))).toEqual([4, 8, 6, 6])
  })
  it('colours everybody\'s hits for the round when it\'s wide, a little weaker', () => {
    let fight = shine('dream-wide'); expect(fight).toMatchObject({ wash: 'dream', tint: null })
    fight = step({ ...fight, line: ['frost'] }, { do: 'colour', at: 'big' }); expect(foe(fight, 'big').dazzled).toBe(true)
    const clear = hits(step(shine('dream'), { do: 'colour', at: 'big' }))[0]!.amount; about(hits(fight)[0]!.amount / clear, N.wide)
    const next = step({ ...fight, again: false, turn: 'frost', line: ['gale'] }, { do: 'colour', at: 'big' }); expect(hits(next).every(hit => hit.element === 'dream')).toBe(true)
    expect(step({ ...next, line: [] }, { do: 'strike', at: 'big' }).wash).toBeNull()
  })
  it('turns away one attack of its colour when it\'s a ward', () => {
    const fight = step({ ...shine('steel-ward'), foes: at('sun').foes.map(one => (one.id === 'big' ? { ...one, swinging: true } : one)), line: ['big', 'gale'] }, { do: 'strike', at: 'small' })
    expect(said(fight)).toContain('ward'); expect(fight).toMatchObject({ ward: null, light: { now: 60 - N.shine.ward } })
  })
  it('leaves its trouble as well when it\'s deep', () => { expect(foe(step({ ...shine('tide-deep'), line: ['gale'] }, { do: 'colour', at: 'big' }), 'big').trouble).toBe('drenched') })
  it('is melted at home, two into a third', () => {
    expect(melt(['flame', 'tide', 'dream'], ['flame', 'tide'], 'wide')).toEqual(['dream', 'flame-wide'])
    expect(() => melt(['flame'], ['flame', 'tide'], 'wide')).toThrow('two panes'); expect(() => melt(['flame'], ['flame', 'flame'], 'wide')).toThrow('two panes')
  })
  it('fits three in the lantern at first, and six in the end', () => { expect([1, 9, 10, 20, 30, 50].map(holds)).toEqual([3, 3, 4, 5, 6, 6]) })
})

describe('the lantern\'s rank', () => {
  it('changes nothing when the place is level with it, and never past its limits', () => {
    expect(gapOf(12, 12)).toBe(1); expect(gapOf(50, 1)).toBe(N.rank.gap.least); expect(gapOf(1, 50)).toBe(N.rank.gap.most)
    expect(prepare(order('five', { rank: 20, depth: 20 })).foes).toEqual(prepare(order('five')).foes)
    const harder = prepare(order('five', { rank: 5, depth: 10 })).foes[0]!; expect(harder.most).toBeGreaterThan(prepare(order('five')).foes[0]!.most)
  })
})

describe('an easy fight', () => {
  it('can run itself, and stops as soon as something needs you', () => {
    const calm = at('gale'); expect(rush(calm)).toEqual({ do: 'colour', at: 'hunter' }); expect(rush(at('sun'))).toEqual({ do: 'strike', at: 'small' })
    for (const change of [(now: Fight) => { foe(now, 'big').swinging = true }, (now: Fight) => { now.light.now = 5 }, (now: Fight) => { one(now, 'sun').health = 3 }, (now: Fight) => { one(now, 'sun').health = 0 }, (now: Fight) => { now.offer = true }]) expect(rush(at('gale', change))).toBeNull()
  })
})

it('puts any five of the 200 in the same puzzle', () => {
  for (const [i, first] of FIVE.entries()) {
    const heroes: HeroSpec[] = FIVE.map((hero, n) => ({ ...hero, element: FIVE[(n + i) % 5]!.element })), { foes } = prepare(order('five', { heroes }))
    expect(first && foes.map(one => heroes.some(hero => LIFTS && hero.element === ({ flame: 'frost', frost: 'flame', radiance: 'shade', shade: 'radiance', storm: 'tide', tide: 'storm', gale: 'thorn', thorn: 'gale', steel: 'dream', dream: 'steel' } as const)[one.element]))).toEqual([true, false, true])
  }
})
it('knows how many flourishes there are', () => { expect(PARTS.map(part => new Set(FLOURISHES[part]).size)).toEqual([8, 8, 8, 8, 8]); expect(bond('x', 4).perks.trueLove).toBe(true) })
