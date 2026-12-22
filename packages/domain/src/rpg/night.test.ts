import { describe, expect, it } from 'vitest'
import { holder, helpers, prepare, standing, step, whyNot, wouldDazzle, costOf, type Fight, type HeroSpec, type Move } from './battle'
import type { Element, Habit, Part, Style } from './elements'
import { applyRpg, startRpg, type RpgCommand, type RpgState } from './module'
import { nightReport, type Meeting } from './night'
import { NIGHT, NUMBERS as N } from './numbers'
import { tonight, WALL_GLASS } from './streets'

const hero = (id: string, element: Element, style: Style, part: Part, habit: Habit): HeroSpec => ({ id, element, style, part, habit, breath: N.hero.breath, ...N.parts[part] })
const FIVE = [hero('gale', 'gale', 'blade', 'star', 'held'), hero('storm', 'storm', 'shot', 'trickster', 'weak'), hero('flame', 'flame', 'spell', 'muse', 'lift'), hero('sun', 'radiance', 'blade', 'shield', 'cover'), hero('frost', 'frost', 'spell', 'healer', 'heal')]
const down = (seed = 1): RpgState => applyRpg(startRpg(), { type: 'rpg/night', order: { party: FIVE.map(one => one.id), bonds: [], seed, heroes: FIVE, panes: ['dream', 'tide', 'thorn'] } })
const go = (state: RpgState, ...commands: RpgCommand[]) => commands.reduce(applyRpg, state)
const first = (state: RpgState) => tonight(state.night!.order.seed, state.night!.street).out.find(one => !state.night!.clear.includes(state.night!.street + ':' + one.id))!
/** Ends the fight as if it had been played. */
const end = (state: RpgState, over: 'won' | 'lost', change: (now: Fight) => void = () => undefined): RpgState => {
  const now = structuredClone(state.fight!.now) as Fight; now.over = over; for (const foe of now.foes) if (over === 'won') foe.health = 0; change(now)
  return go({ ...state, fight: { ...state.fight!, now } }, { type: 'rpg/leave' })
}
const meet = (state: RpgState, how: Meeting = 'met') => go(state, { type: 'rpg/meet', foe: state.night!.street === 3 ? 'herald' : first(state).id, how, at: [12, 0] })
const street = (state: RpgState) => go(end(meet(end(meet(state), 'won')), 'won'), { type: 'rpg/lamp', at: [43, 0] }, { type: 'rpg/cross' })

describe('how a fight starts', () => {
  it('lets the five go first after a flash, and any first hit knocks one down', () => {
    const state = meet(down(), 'flash'), { now } = state.fight!
    expect(state.night!.light.now).toBe(NIGHT.light - NIGHT.flash)
    expect(now.events.map(event => event.is)).toEqual(['round', 'turn'])
    expect(now.line.slice(0, 4).every(id => FIVE.some(one => one.id === id))).toBe(true)
    const foe = now.foes[0]!, hit = step(now, { do: 'strike', at: foe.id })
    expect(hit.foes[0]).toMatchObject({ dazzled: true, startled: false }); expect(hit.again).toBe(true)
    expect(now.heroes.every(one => wouldDazzle(now, one, foe))).toBe(true)
  })
  it('lets them go first when they catch you, and the lantern feels it', () => {
    const { night, fight } = meet(down(), 'caught')
    expect(night!.light.now).toBe(NIGHT.light - NIGHT.caught)
    const acted = fight!.now.events.filter(event => 'by' in event).map(event => (event as { by: string }).by)
    expect(new Set(acted).size).toBe(fight!.now.foes.length)
  })
})

describe('a night out', () => {
  it('carries Light, health, Breath and her Colour from fight to fight', () => {
    const state = end(meet(down()), 'won', now => { now.light.now = 71; Object.assign(now.heroes[0]!, { health: 20, breath: 9, ring: 68 }); now.heroes[1]!.health = 0 })
    expect(state.night!.light.now).toBe(71); expect(state.fight).toBeUndefined()
    const { now } = meet(state).fight!, of = (id: string) => now.heroes.find(one => one.id === id)!
    expect(of('gale')).toMatchObject({ breath: 9, ring: 68 }); expect(of('gale').health).toBeLessThanOrEqual(20)
    // Whoever was out stands up again, with a quarter of her health.
    expect(state.night!.team['storm']!.health).toBe(Math.round(N.parts.trickster.health * NIGHT.stands))
  })
  it('mends you a little at each lamp, once', () => {
    let state = end(meet(down()), 'won', now => { now.light.now = 50; for (const one of now.heroes) Object.assign(one, { health: 10, breath: 4 }) })
    state = go(state, { type: 'rpg/lamp', at: [43, 0] })
    expect(state.night!.light.now).toBe(50 + NIGHT.lamp.light); expect(state.night!.team['gale']!.health).toBeGreaterThan(10); expect(state.night!.team['gale']!.breath).toBe(4 + NIGHT.lamp.breath)
    expect(() => go(state, { type: 'rpg/lamp', at: [43, 0] })).toThrow('lit already')
    expect(() => go(down(), { type: 'rpg/cross' })).toThrow('Light the lamp first')
  })
  it('sends you back to the last lamp when you lose, with everything you found and everybody you beat', () => {
    let state = street(down())
    state = go(state, { type: 'rpg/find', what: 'lost', at: [17, 3] })
    state = end(meet(state), 'won')
    state = end(meet(state), 'lost', now => { now.light.now = 0; for (const one of now.heroes) one.health = 0 })
    expect(state.night).toMatchObject({ street: 0, over: null, found: ['watch'] }); expect(state.night!.clear).toHaveLength(3)
    expect(state.night!.light.now).toBeGreaterThanOrEqual(NIGHT.wake); expect(Object.values(state.night!.team).every(one => one.health > 15)).toBe(true)
    expect(go(state, { type: 'rpg/cross' }).night!.street).toBe(1)
  })
  it('keeps the glass in the wall for good', () => {
    const state = go(street(down()), { type: 'rpg/find', what: 'glass', at: [17, -3] })
    expect(state.glass).toContain(WALL_GLASS); expect(meet(state).fight!.now.panes).toContain(WALL_GLASS)
    expect(() => go(state, { type: 'rpg/find', what: 'glass', at: [17, -3] })).toThrow('no glass')
  })
  it('ends when you go home, or when you free her, and says what you brought back', () => {
    const home = go(down(), { type: 'rpg/find', what: 'lost', at: [9, 3] }, { type: 'rpg/home' })
    expect(nightReport(home.night!)).toMatchObject({ won: false, found: [{ id: 'key', count: 1 }], barSpent: {} })
    expect(go(home, { type: 'rpg/leave' }).night).toBeUndefined()
    const heart = [0, 1, 2].reduce(street, down()), freed = end(meet(heart), 'won')
    expect(heart.night!.street).toBe(3); expect(heart.night!.fights).toBe(6)
    expect(nightReport(freed.night!)).toMatchObject({ won: true, barSpent: { gale: 6 * N.spark.fight + N.spark.boss } })
  })
  it('keeps glass you were thanked with for the rest of the night, and not one you traded away in the square', () => {
    const more = end(meet(down()), 'won', now => { now.panes = [...now.panes, 'steel'] }); expect(meet(more).fight!.now.panes).toContain('steel')
    expect(end(meet([0, 1, 2].reduce(street, down())), 'won', now => { now.panes = [] }).night!.panes).toHaveLength(3)
  })
  it('gives you something for stopping, once', () => {
    const shy = go(end(meet(down()), 'won', now => { now.light.now = 60 }), { type: 'rpg/stop', at: [9, -2] })
    expect(shy.night!.light.now).toBe(60 + NIGHT.shy); expect(() => go(shy, { type: 'rpg/stop', at: [9, -2] })).toThrow('nothing to stop for')
    const tram = go(street(down()), { type: 'rpg/stop', at: [13, 2] }), mile = go(street(tram), { type: 'rpg/stop', at: [26, 3], with: 'frost' })
    expect(mile.night!.stops).toEqual(['tram', 'table']); expect(mile.night!.team['frost']).toMatchObject({ ring: 100, breath: N.hero.breath })
    expect(meet(mile).fight!.now.heroes.find(one => one.id === 'frost')!.ring).toBe(100)
    expect(mile.night!.moments).toContainEqual({ kind: 'sat-with', by: 'frost' })
    expect(() => go(street(tram), { type: 'rpg/stop', at: [26, 3] })).toThrow('one of them')
  })
  it('refuses what you couldn\'t do', () => {
    expect(() => go(down(), { type: 'rpg/meet', foe: 'nobody', how: 'met', at: [0, 0] })).toThrow('nobody there')
    expect(() => go(meet(down()), { type: 'rpg/home' })).toThrow('not out')
    expect(() => go(down(), { type: 'rpg/night', order: down().night!.order })).toThrow('out already')
    expect(() => go(startRpg(), { type: 'rpg/home' })).toThrow('not out')
  })
})

describe('the balance of a whole night on Normal', () => {
  const careful = (fight: Fight): Move => {
    const one = holder(fight)!, foes = standing(fight.foes), able = one.breath >= costOf(fight, 'colour'), prey = foes.find(foe => wouldDazzle(fight, one, foe)), hurt = standing(fight.heroes).sort((a, b) => a.health - b.health)[0]!
    if (fight.deal !== null) return { do: 'refuse' }
    if (fight.offer) return { do: 'bloom' }
    if (able && prey) return { do: 'colour', at: prey.id }
    const pane = foes.some(foe => !foe.wary && !foe.dazzled) && able ? fight.panes.find(glass => !whyNot(fight, { do: 'shine', pane: glass }) && foes.some(foe => wouldDazzle({ ...fight, tint: glass }, one, foe))) : undefined
    if (fight.again && helpers(fight).length) return { do: 'pass', at: helpers(fight)[0]!.id }
    if (pane) return { do: 'shine', pane }
    if (one.part === 'shield' && !whyNot(fight, { do: 'part', at: hurt.id })) return { do: 'part', at: hurt.id }
    if (one.part === 'healer' && hurt.health < hurt.most.health * 0.55 && !whyNot(fight, { do: 'part', at: hurt.id })) return { do: 'part', at: hurt.id }
    return { do: 'strike', at: foes[0]!.id }
  }
  const strike = (fight: Fight): Move => ({ do: fight.deal !== null ? 'refuse' : fight.offer ? 'hold' : 'strike', at: standing(fight.foes)[0]!.id }) as Move
  /** Whether they reach the heart, and with how much Light. */
  const reach = (play: (fight: Fight) => Move, how: Meeting, seed: number) => {
    let state = down(seed)
    for (let n = 0; n < 6; n++) {
      state = meet(state, how); let now = state.fight!.now, moves = 0
      while (!now.over && moves++ < 300) now = step(now, play(now))
      state = go({ ...state, fight: { ...state.fight!, now } }, { type: 'rpg/leave' })
      if (now.over !== 'won') return null
      if (n % 2) state = go(state, { type: 'rpg/lamp', at: [43, 0] }, { type: 'rpg/cross' })
    }
    return state.night!.light.now
  }
  const nights = (play: (fight: Fight) => Move, how: Meeting) => { const all = Array.from({ length: 40 }, (_, i) => reach(play, how, i + 1)), got = all.filter(one => one !== null); return { rate: got.length / all.length, light: got.reduce((a, b) => a + b, 0) / (got.length || 1) } }

  it('is lost by only striking, walked by care, and easier the quieter you are', () => {
    const met = nights(careful, 'met'), flashed = nights(careful, 'flash'), caught = nights(careful, 'caught')
    expect(nights(strike, 'met').rate).toBe(0)
    expect(met.rate).toBeGreaterThan(0.8)
    expect(flashed.rate).toBeGreaterThanOrEqual(met.rate); expect(flashed.light).toBeGreaterThan(met.light)
    expect(caught.rate).toBeLessThan(met.rate)
  })
  it('starts every fight the same from the same save', () => {
    const state = meet(down(9), 'flash')
    expect(prepare(state.fight!.order)).toEqual(state.fight!.now)
  })
})
