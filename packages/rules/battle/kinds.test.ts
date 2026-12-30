// The kinds of lost thing (docs/foes.md, "The kinds"): every one walks somewhere, fills a street's seats, and does its habit.
import { describe, expect, it } from 'vitest'
import { FIVE, order, PANES } from '../sim/five'
import { prepare, type Fight, type Foe } from './battle'
import { encounter, kindsFor, STREET_FIGHT_IDS } from './encounters'
import { act, look } from './foes'
import { land } from './hits'
import { KIND_IDS, KINDS, type KindId } from './kinds'
import { KIND_HABITS } from './numbers'
import { REGION_IDS, REGIONS } from './regions'

/** A street's fight in the home crossing's, with its first foe turned into this kind, ready to move. */
function with_(kind: KindId, change: (fight: Fight, foe: Foe) => void = () => undefined): { fight: Fight; foe: Foe } {
  const fight = structuredClone(prepare(order('chain', { region: 'well', seed: 3 }))), foe = fight.foes[0]!, { plan, habit } = KINDS[kind]
  Object.assign(foe, { kind, plan, habit, dazzled: false, wary: false, swinging: false, greed: 0 })
  fight.events = []; change(fight, foe)
  return { fight, foe }
}
const hits = (fight: Fight) => fight.events.filter(event => event.is === 'nip' || event.is === 'blow') as { is: 'nip'; on: string; amount: number }[]
const stateOn = (fight: Fight, state: string) => fight.events.filter(event => event.is === 'state' && event.state === state).map(event => (event as { at: string }).at)

describe('the kinds', () => {
  it('are the canon\'s sixteen, each with its own plan and habit, and each walks in at least one region', () => {
    expect(KIND_IDS).toHaveLength(16)
    expect(new Set(KIND_IDS.map(id => `${KINDS[id].plan}/${KINDS[id].habit}`)).size).toBe(16)
    const walking = new Set(REGION_IDS.flatMap(id => REGIONS[id].kinds))
    for (const kind of KIND_IDS) expect(walking.has(kind), kind).toBe(true)
  })
  it('fill each region\'s street fights from its own kinds, never one alone, with a swinger where it must go for the lantern', () => {
    for (const region of REGION_IDS) for (const id of STREET_FIGHT_IDS) for (let seed = 1; seed < 30; seed++) {
      const { foes } = encounter(id, { heroes: FIVE, panes: [...PANES] }, [], { region, seed })
      expect(foes.length, `${region} ${id}`).toBeGreaterThan(1)
      for (const foe of foes) { expect(REGIONS[region].kinds, `${region} ${id}`).toContain(foe.kind); expect(foe.mood).toBe(KINDS[foe.kind!].mood); expect(foe.habit).toBe(KINDS[foe.kind!].habit) }
      if (id === 'hunt') expect(foes.every(foe => foe.plan === 'swing')).toBe(true)
    }
  })
  it('change from fight to fight with the seed, and never within one', () => {
    const seen = new Set(Array.from({ length: 20 }, (_, seed) => kindsFor('chain', 'deep', seed + 1).join()))
    expect(seen.size).toBeGreaterThan(1)
    expect(kindsFor('glass', 'gale-thorn', 9)).toEqual(kindsFor('glass', 'gale-thorn', 9))
    // A pair's other half sits beside it.
    const paired = Array.from({ length: 30 }, (_, seed) => kindsFor('chain', 'gale-thorn', seed + 1)).find(kinds => kinds.includes('pair'))!
    expect(paired.filter(kind => kind === 'pair')).toHaveLength(2)
  })
  it('leave a story\'s own fights plain: they teach one thing at a time (HR32)', () => {
    const { foes } = encounter('chain', { heroes: FIVE, panes: [...PANES] })
    expect(foes.map(foe => [foe.thing, foe.plan, foe.kind])).toEqual([['umbrella', 'nip', undefined], ['clock', 'nip', undefined], ['umbrella', 'nip', undefined]])
    expect(prepare(order('chain', { region: 'tide-dream', seed: 2 })).foes.every(foe => foe.kind && foe.mood === KINDS[foe.kind].mood)).toBe(true)
  })
})

describe('each habit, as a rule', () => {
  it('hands its turn on: the next of them is Swift', () => {
    const { fight, foe } = with_('relay'); act(fight, foe)
    expect(stateOn(fight, 'swift')).toHaveLength(1); expect(stateOn(fight, 'swift')[0]).not.toBe(foe.id)
  })
  it('keeps time: harder every move it keeps its feet, and back to the start once it\'s knocked down', () => {
    const blow = (moves: number) => { const { fight, foe } = with_('tempo', (_, one) => { one.moves = moves; one.aim = 'lantern' }); act(fight, foe); return hits(fight)[0]!.amount }
    expect(blow(3)).toBeGreaterThan(blow(0) * 1.15)
    const { fight, foe } = with_('tempo', (_, one) => { one.moves = 3; one.dazzled = true }); act(fight, foe)
    expect(foe.moves).toBe(0)
  })
  it('waits for a gap: past whoever\'s in front, at somebody nobody covers', () => {
    const { fight, foe } = with_('flanker', (now, one) => { const [guard, aimed] = now.heroes; one.aim = aimed!.id; guard!.guards = [aimed!.id] }); act(fight, foe)
    expect(fight.events.some(event => event.is === 'sly')).toBe(true)
  })
  it('takes Light from the lantern each move', () => {
    for (const kind of ['drainer', 'leech'] as const) {
      const { fight, foe } = with_(kind, (_, one) => { one.aim = fight0(_) }), before = fight.light.now
      act(fight, foe)
      const drain = fight.events.find(event => event.is === 'drain') as { amount: number; left: number }
      expect(drain.amount, kind).toBe(KIND_HABITS.drain); expect(fight.light.now).toBeLessThanOrEqual(before - KIND_HABITS.drain)
    }
  })
  it('leaves whoever it hits Slow, Bare or Dim', () => {
    for (const [kind, state] of [['slower', 'slow'], ['dimmer', 'dim']] as const) {
      const { fight, foe } = with_(kind, (now, one) => { one.aim = now.heroes[0]!.id }); act(fight, foe)
      expect(stateOn(fight, state), kind).toContain(fight.heroes[0]!.id)
    }
    // A breaker's blow leaves whoever stands in front of the lantern Bare.
    const { fight, foe } = with_('breaker', (now, one) => { one.swinging = true; one.aim = 'lantern'; now.heroes[0]!.guards = ['lantern'] }); act(fight, foe)
    expect(stateOn(fight, 'bare')).toContain(fight.heroes[0]!.id)
  })
  it('swings round a group: two of them, softer', () => {
    const { fight, foe } = with_('sweeper', (now, one) => { one.aim = now.heroes[0]!.id }); act(fight, foe)
    const on = hits(fight).map(one => one.on)
    expect(new Set(on).size).toBe(2)
    const plain = with_('relay', (now, one) => { one.aim = now.heroes[0]!.id; one.habit = 'none' }); act(plain.fight, plain.foe)
    expect(hits(fight)[0]!.amount).toBeLessThan(hits(plain.fight)[0]!.amount)
  })
  it('goes for whoever last held the light', () => {
    const { fight, foe } = with_('stalker', now => { now.marked = now.heroes[3]!.id })
    expect(look(fight, foe)).toBe(fight.heroes[3]!.id)
  })
  it('calls one of them, keeps on at her, and hits her harder unless somebody\'s in front', () => {
    const { fight, foe } = with_('marker', (now, one) => { one.aim = now.heroes[2]!.id }); act(fight, foe)
    expect(fight.events.find(event => event.is === 'called')).toMatchObject({ who: foe.id, at: fight.heroes[2]!.id })
    expect(look(fight, foe)).toBe(fight.heroes[2]!.id)
    const plain = with_('marker', (now, one) => { one.aim = now.heroes[2]!.id; one.habit = 'none' }); act(plain.fight, plain.foe)
    expect(hits(fight)[0]!.amount).toBeGreaterThan(hits(plain.fight)[0]!.amount)
  })
  it('come in twos: knock one down and the other is Bright', () => {
    const { fight, foe } = with_('pair', (now, one) => { const other = now.foes[1]!; Object.assign(other, { kind: 'pair', habit: 'pairs', plan: 'nip' }); one.wary = false })
    const hero = fight.heroes.find(one => one.element === 'storm') ?? fight.heroes[0]!
    foe.element = ({ storm: 'tide', tide: 'storm' } as const)[hero.element as 'storm'] ?? foe.element
    land(fight, hero, foe, 1, 'colour', hero.element)
    if (foe.dazzled) expect(stateOn(fight, 'bright')).toContain(fight.foes[1]!.id)
    else expect.fail('the hit should have knocked it down')
  })
  it('the rest only do their plan: a blocker shelters, a sapper saps, a mender mends, a swinger swings', () => {
    const blocker = with_('blocker'); act(blocker.fight, blocker.foe); expect(blocker.fight.events.some(event => event.is === 'shelter')).toBe(true)
    const sapper = with_('sapper', (now, one) => { one.aim = now.heroes[0]!.id }); act(sapper.fight, sapper.foe); expect(sapper.fight.events.some(event => event.is === 'sapped')).toBe(true)
    const mender = with_('mender', now => { now.foes[1]!.health -= 20 }); act(mender.fight, mender.foe); expect(mender.fight.events.some(event => event.is === 'mended')).toBe(true)
    const swinger = with_('swinger'); act(swinger.fight, swinger.foe); expect(swinger.fight.events.some(event => event.is === 'swing')).toBe(true)
  })
})

/** Somebody to aim at. */
const fight0 = (fight: Fight) => fight.heroes[0]!.id
