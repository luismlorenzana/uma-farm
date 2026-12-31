// A fight's rules where the code fell short of the battle spec and the foes' page (#452): Drenched spreading, a Flame or Radiance
// woman's pane for the whole turn, a Frost woman's on every foe hit, a coven's rule once however many of its women, and the save
// counting losses to each coven woman for the hint.
import { describe, expect, it } from 'vitest'
import { at, foe, one, order } from '../sim/five'
import { standing, step, wouldDazzle, type Fight } from './battle'
import { bossKey, heatUp, holdsRule, type Lead } from './covens'
import { ELEMENTS, OPPOSITE, type Element } from './elements'
import { stick } from './hits'
import { applyRpg, startRpg, type RpgState } from './module'

describe('Drenched (the battle spec, HR15: her troubles spread to the foe beside her)', () => {
  it('runs a trouble left on a Drenched foe onto whoever\'s beside her, once a move', () => {
    const fight = at('gale'), [first, second, third] = standing(fight.foes) as [Fight['foes'][number], Fight['foes'][number], Fight['foes'][number]], hero = one(fight, 'gale')
    Object.assign(first, { trouble: 'drenched', troubled: 2 }); Object.assign(second, { trouble: 'drenched', troubled: 2 })
    stick(fight, hero, first, 'flame')
    expect([first.trouble, second.trouble]).toEqual(['cracked', 'cracked'])
    // What spread doesn't spread again, though the foe beside was Drenched too.
    expect(third.trouble).toBeNull()
  })
  it('spreads nothing from a foe who isn\'t Drenched', () => {
    const fight = at('gale'), [first, second] = standing(fight.foes) as [Fight['foes'][number], Fight['foes'][number]]
    stick(fight, one(fight, 'gale'), first, 'flame')
    expect(first.trouble).toBe('cracked'); expect(second.trouble).toBeNull()
  })
})

describe('a freed woman\'s pane (docs/foes.md, "The pane she gives you")', () => {
  it('heats every hit she makes this turn with a Flame woman\'s, going again included, and none after', () => {
    // The small one's of a colour a flame hit knocks down.
    const weak = ELEMENTS.find(element => OPPOSITE[element] === 'flame')!
    let fight = step(at('flame', now => { now.panes = ['flame-hers']; foe(now, 'small').element = weak }), { do: 'shine', pane: 'flame-hers' })
    expect(fight.heat).toEqual({ who: 'flame', coven: 'flame' })
    // Her flame-coloured hit knocks one down, so she goes again.
    const her = one(fight, 'flame'), down = fight.foes.find(f => wouldDazzle(fight, her, f))!, other = fight.foes.find(f => f !== down)!
    fight = step(fight, { do: 'colour', at: down.id })
    expect(fight.turn).toBe('flame'); expect(fight.again).toBe(true); expect(fight.tint).toBeNull(); expect(fight.heat).toEqual({ who: 'flame', coven: 'flame' })
    // The same hit, with the heat and without it.
    const hot = step(structuredClone(fight), { do: 'strike', at: other.id }), cold = step({ ...structuredClone(fight), heat: null }, { do: 'strike', at: other.id })
    expect(foe(hot, other.id).health).toBeLessThan(foe(cold, other.id).health)
    expect(hot.heat ?? null).toBeNull()
  })
  it('leaves every foe a Frost woman\'s hit lands on Slow and Dim, a Spell\'s every one of them', () => {
    const caster = at('gale').heroes.find(hero => hero.style === 'spell')!
    const fight = step(step(at(caster.id, now => { now.panes = ['frost-hers'] }), { do: 'shine', pane: 'frost-hers' }), { do: 'colour', at: 'big' })
    const hit = fight.foes.filter(one => one.health > 0)
    expect(hit.length).toBeGreaterThan(1)
    for (const one of hit) expect(Object.keys(one.states), one.id).toEqual(expect.arrayContaining(['slow', 'dim']))
  })
})

describe('a coven\'s rule works once, however many of its women are there (docs/foes.md, "Who meets whom")', () => {
  const lead = (coven: Element, rank: Lead['rank'], more: Partial<Lead> = {}): Lead => ({ slot: `${coven}-${rank}`, coven, rank, ...more })
  const two = (coven: Element) => at('gale', () => undefined, order('chapter', { leads: [lead(coven, 'herald'), lead(coven, 'lieutenant', { back: true })] }))
  it('heats only the highest rank of the Flame women standing', () => {
    const fight = two('flame'), [herald, back] = fight.foes.filter(one => one.masks) as [Fight['foes'][number], Fight['foes'][number]]
    expect(herald.masks!.length).toBeGreaterThan(back.masks!.length)
    const before = back.heat; heatUp(fight, back); expect(back.heat).toBe(before)
    const was = herald.heat; heatUp(fight, herald); expect(herald.heat).not.toBe(was)
    // Once she's gone home, the one left holds the rule.
    herald.health = 0; expect(holdsRule(fight, back, 'flame')).toBe(true)
  })
  it('lets one Thorn woman heal from the roots and one wild Radiance woman move the light', () => {
    for (const coven of ['thorn', 'radiance'] as const) {
      const fight = two(coven), [top, back] = fight.foes.filter(one => one.masks) as [Fight['foes'][number], Fight['foes'][number]]
      expect(holdsRule(fight, top, coven), coven).toBe(true); expect(holdsRule(fight, back, coven), coven).toBe(false)
    }
  })
})

describe('losing to the same coven woman (the battle spec, HR32: the hint)', () => {
  const lose = (state: RpgState): RpgState => {
    let now = state
    for (let n = 0; n < 400 && !now.fight!.now.over; n++) now = applyRpg(now, { type: 'rpg/move', move: { do: 'strike', at: standing(now.fight!.now.foes)[0]!.id } })
    return now
  }
  it('counts each loss to her, by her slot or her coven and rank, once a fight', () => {
    const begin = (state: RpgState) => applyRpg(state, { type: 'rpg/begin', order: { ...order('chapter', { leads: [{ slot: '', coven: 'storm', rank: 'herald' }] }), heroes: order('chapter').heroes.map(hero => ({ ...hero, health: 1 })) } as never })
    const once = lose(begin(startRpg()))
    expect(once.fight!.now.over).toBe('lost')
    const key = bossKey(once.fight!.now.foes.find(one => one.masks)!)
    expect(key).toBe('storm:3'); expect(once.losses).toEqual({ [key]: 1 })
    expect(lose(begin(once)).losses).toEqual({ [key]: 2 })
    expect(bossKey({ slot: 'storm.outer.herald-1', masks: [] })).toBe('storm.outer.herald-1')
  })
})
