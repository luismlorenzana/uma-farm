// A city's op on two fronts (docs/op.md): one lantern, one Light, and what falls on one front shows on the other.
import { describe, expect, it } from 'vitest'
import { bond, FIVE, order } from '../sim/five'
import { careful } from '../sim/players'
import { canDuo, type Fight } from './battle'
import { applyRpg, rpg, startRpg, type RpgCommand, type RpgState } from './module'
import { NUMBERS } from './numbers'
import { link, opTold, wavesOf } from './op'
import { readiness, SHORT } from '../world/upkeep'
import { createRules, story, type GameEvent, type Module } from '@luismlorenzana/uma-engine'

const N = NUMBERS.op, OF = 'home/a-city/op/objective'
const go = (state: RpgState, ...commands: RpgCommand[]) => commands.reduce(applyRpg, state)
const begin = (seed = 3) => go(startRpg(), { type: 'rpg/op', of: OF, first: order('masks', { seed }), second: order(N.second, { seed }) })
/** Plays the front the lantern's at, carefully, until `until` says stop or it's over. */
function play(state: RpgState, until: (fight: Fight) => boolean = () => false, most = 200): RpgState {
  let now = state
  for (let i = 0; i < most && !now.fight!.now.over && !until(now.fight!.now); i++) now = go(now, { type: 'rpg/move', move: careful()(now.fight!.now) })
  return now
}
/** Ends the front the lantern's at, as if it had been played. */
const end = (state: RpgState, over: 'won' | 'lost', change: (fight: Fight) => void = () => undefined): RpgState => {
  const now = structuredClone(state.fight!.now) as Fight
  now.over = over; if (over === 'won') for (const foe of now.foes) foe.health = 0; else for (const one of now.heroes) one.health = 0
  change(now)
  return { ...state, fight: { ...state.fight!, now } }
}
const her = (fight: Fight) => fight.foes.find(foe => foe.masks)!

describe('two fronts at once', () => {
  it('starts with the lantern at the Leaders\' front, and both fronts on the op\'s one Light', () => {
    const state = begin()
    expect(state.op!.at).toBe(0); expect(state.fight!.of).toBe(OF); expect(state.op!.of).toBe(OF)
    expect(state.fight!.now.foes.some(foe => foe.masks)).toBe(true); expect(state.op!.away.now.foes.some(foe => foe.masks)).toBe(false)
    expect([state.fight!.now.light, state.op!.away.now.light]).toEqual([{ now: N.light, most: N.light }, { now: N.light, most: N.light }])
  })
  it('carries the lantern to the other front at one of your moves, with whatever Light is left', () => {
    const spent = { ...begin(), fight: { ...begin().fight!, now: { ...begin().fight!.now, light: { now: 51, most: N.light } } } }
    const there = go(spent, { type: 'rpg/carry' })
    expect(there.op!.at).toBe(1); expect(there.fight!.now.light.now).toBe(51); expect(there.fight!.now.foes.some(foe => foe.masks)).toBe(false)
    expect(go(there, { type: 'rpg/carry' }).op!.at).toBe(0)
    expect(() => go(startRpg(), { type: 'rpg/carry' })).toThrow('only the one front')
  })
  it('takes a piece of her mask for each foe sent home on your team\'s front', () => {
    const there = go(begin(), { type: 'rpg/carry' }), was = her(there.op!.away.now).health
    const sent = play(there, fight => fight.foes.some(foe => foe.health <= 0))
    const home = sent.fight!.now.foes.filter(foe => foe.health <= 0).length, now = her(sent.op!.away.now)
    expect(home).toBeGreaterThan(0)
    expect(now.health).toBe(Math.max(1, was - Math.round(now.most * N.home) * home))
  })
  it('knocks everybody on the other front down when a mask cracks on the Leaders\'', () => {
    const cracked = play(begin(), fight => fight.events.some(event => event.is === 'mask'))
    expect(cracked.fight!.now.events.some(event => event.is === 'mask')).toBe(true)
    expect(cracked.op!.away.now.foes.filter(foe => foe.health > 0).every(foe => foe.dazzled)).toBe(true)
  })
})

describe('the route, losing and winning', () => {
  it('cuts the Leaders\' glass while your team\'s front is lost, and tries that front again on the Light that\'s left', () => {
    const there = go(begin(), { type: 'rpg/carry' }), before = there.fight!.now
    const lost = end(there, 'lost', fight => { fight.light.now = 37 }), cut = link(before, lost.fight!, there.op!)
    expect(cut.away.now.panes).toEqual([]); expect(cut.cut).toEqual(order('masks').panes)
    const again = go({ ...lost, op: cut }, { type: 'rpg/again' })
    expect(again.op!.at).toBe(1); expect(again.fight!.now.over).toBeNull(); expect(again.fight!.now.light.now).toBe(37)
    const won = link(again.fight!.now, end(again, 'won').fight!, again.op!)
    expect(won.away.now.panes).toEqual(order('masks').panes); expect(won.cut).toBeUndefined()
  })
  it('loses the whole op when the Light goes out, and starts both fronts again', () => {
    const out = end(begin(), 'lost', fight => { fight.light.now = 0 })
    const again = go(out, { type: 'rpg/again' })
    expect(again.op!.at).toBe(0); expect(again.fight!.now.light.now).toBe(N.light); expect(again.op!.away.now.over).toBeNull(); expect(again.fight!.tries).toBe(2)
  })
  it('carries the lantern back when your team\'s front is put away, and puts the op away once she\'s freed', () => {
    const won = end(go(begin(), { type: 'rpg/carry' }), 'won')
    const back = go(won, { type: 'rpg/leave' })
    expect(back.op!.at).toBe(0); expect(back.fight!.now.foes.some(foe => foe.masks)).toBe(true)
    const freed = go(end(back, 'won'), { type: 'rpg/leave' })
    expect(freed.op).toBeUndefined(); expect(freed.fight).toBeUndefined(); expect(freed.front).toEqual({ id: OF, won: 1 })
  })
  it('is won by a careful player, playing your team\'s front first and then the Leaders\'', () => {
    let wins = 0
    for (let seed = 1; seed <= 12; seed++) {
      let state = play(go(begin(seed), { type: 'rpg/carry' }))
      if (state.fight!.now.over === 'lost') state = play(go(state, { type: 'rpg/again' }))
      state = play(go(state, { type: 'rpg/leave' }))
      if (state.fight!.now.over === 'won' && state.op!.at === 0) wins++
    }
    expect(wins).toBeGreaterThanOrEqual(8)
  })
})

describe('the second front, held by three teams (docs/op.md)', () => {
  const teams = [1, 2, 3].map(n => FIVE.map(one => ({ ...one, id: `${one.id}-${n}` })))
  const wave = (n: number, seed = 3) => order(N.second, { seed: seed + n, heroes: teams[n]!, party: teams[n]!.map(one => one.id) })
  const three = (seed = 3) => go(startRpg(), { type: 'rpg/op', of: OF, first: order('masks', { seed }), second: wave(0, seed), more: [wave(1, seed), wave(2, seed)] })
  it('starts with a wave for each team, at most three', () => {
    const state = three()
    expect(state.op!.waves).toHaveLength(2); expect(wavesOf(state.op!)).toBe(3); expect(wavesOf(begin().op!)).toBe(1)
    expect(go(startRpg(), { type: 'rpg/op', of: OF, first: order('masks'), second: wave(0), more: [wave(1), wave(2), wave(0)] }).op!.waves).toHaveLength(2)
  })
  it('takes a third as much of her mask for each foe sent home, so three waves weigh what one does', () => {
    const there = go(three(), { type: 'rpg/carry' }), before = there.fight!.now
    const home = structuredClone(there.fight!) ; home.now.events = [{ is: 'home', who: before.foes[0]!.id } as never]
    const her = (op: NonNullable<RpgState['op']>) => op.away.now.foes.find(foe => foe.masks)!
    const most = her(there.op!).most, after = link(before, home, there.op!)
    expect(most - her(after).health).toBe(Math.round(most * N.home / 3))
  })
  it('lets the next team step in when a wave is won, on the Light that\'s left, with the lantern where it was', () => {
    const won = end(go(three(), { type: 'rpg/carry' }), 'won', fight => { fight.light.now = 44 })
    const next = go(won, { type: 'rpg/leave' })
    expect(next.op!.at).toBe(1); expect(next.fight!.now.heroes[0]!.id).toBe('gale-2'); expect(next.fight!.now.light.now).toBe(44)
    expect(next.op!.waves).toHaveLength(1); expect(next.op!.done!.fought).toEqual(teams[0]!.map(one => one.id))
  })
  it('opens the way through again when the next team steps in after a lost wave', () => {
    const there = go(three(), { type: 'rpg/carry' }), before = there.fight!.now
    const lost = end(there, 'lost'), cut = { ...lost, op: link(before, lost.fight!, there.op!) }
    expect(cut.op.away.now.panes).toEqual([])
    const next = go(cut, { type: 'rpg/leave' })
    expect(next.op!.away.now.panes).toEqual(order('masks').panes); expect(next.op!.cut).toBeUndefined(); expect(next.fight!.now.heroes[0]!.id).toBe('gale-2')
  })
  it('carries the lantern back once the last wave\'s over, tells Life of every team, and starts every wave again if the op\'s lost', () => {
    let state = go(three(), { type: 'rpg/carry' })
    for (let n = 0; n < 3; n++) state = go(end(state, 'won'), { type: 'rpg/leave' })
    expect(state.op!.at).toBe(0); expect(state.op!.waves).toBeUndefined()
    const told = opTold(end(state, 'won').fight!, state.op!)
    for (const team of teams) for (const one of team) expect(told.barSpent[one.id]).toBe(NUMBERS.spark.fight)
    const again = go(end(state, 'lost', fight => { fight.light.now = 0 }), { type: 'rpg/again' })
    expect(again.op!.waves).toHaveLength(2); expect(again.op!.done).toBeUndefined()
  })
  it('is still won at least two ops in three by a careful player who holds the second front first', () => {
    let wins = 0
    for (let seed = 1; seed <= 12; seed++) {
      let state = go(three(seed), { type: 'rpg/carry' })
      for (let n = 0; n < 3 && state.op!.at === 1; n++) {
        state = play(state)
        if (state.fight!.now.over === 'lost') state = play(go(state, { type: 'rpg/again' }))
        state = go(state, { type: 'rpg/leave' })
      }
      state = play(state)
      if (state.fight!.now.over === 'won' && state.op!.at === 0) wins++
    }
    expect(wins).toBeGreaterThanOrEqual(8)
  })
})

describe('the op as op.md says it (#462)', () => {
  const teams = [1, 2, 3].map(n => FIVE.map(one => ({ ...one, id: `${one.id}-${n}` })))
  const wave = (n: number, seed = 3) => order(N.second, { seed: seed + n, heroes: teams[n]!, party: teams[n]!.map(one => one.id) })
  const three = (seed = 3) => go(startRpg(), { type: 'rpg/op', of: OF, first: order('masks', { seed }), second: wave(0, seed), more: [wave(1, seed), wave(2, seed)] })
  it('pins the knobs the page names', () => {
    expect(N).toEqual({ light: 80, home: 0.15, crack: true, second: 'chain', cut: true })
    expect(SHORT.op.light).toBe(10)
  })
  it('starts on 80 Light, and 10 more for each of the city\'s stores kept up', () => {
    const kept = (n: number) => ({ have: Object.fromEntries(Object.entries(SHORT.op.needs).map(([store, need], i) => [store, i < n ? need : need - 1])), short: {} })
    expect([0, 1, 2, 3].map(n => N.light + readiness(kept(n)).light)).toEqual([80, 90, 100, 110])
  })
  it('takes 15% of her mask for each foe sent home with one wave, shared out over the waves', () => {
    const there = go(begin(), { type: 'rpg/carry' }), before = there.fight!.now
    const home = structuredClone(there.fight!); home.now.events = [{ is: 'home', who: before.foes[0]!.id } as never]
    const most = her(there.op!.away.now).most, after = link(before, home, there.op!)
    expect(most - her(after.away.now).health).toBe(Math.round(most * 0.15))
  })
  it('loses the whole op when the Light runs out on either front, and tries both fronts again', () => {
    for (const front of [0, 1] as const) {
      const at = front ? go(begin(), { type: 'rpg/carry' }) : begin(), out = end(at, 'lost', fight => { fight.light.now = 0 })
      const again = go(out, { type: 'rpg/again' })
      expect(again.op!.at, `front ${front}`).toBe(0); expect(again.fight!.now.light.now).toBe(N.light); expect(again.op!.away.now.over).toBeNull()
    }
    // Put away with the Light out on the second front, the op's over: nothing to carry back to.
    const away = go(end(go(begin(), { type: 'rpg/carry' }), 'lost', fight => { fight.light.now = 0 }), { type: 'rpg/leave' })
    expect(away.op).toBeUndefined(); expect(away.fight).toBeUndefined()
  })
  it('loses the second front once every team\'s wave is lost, and cuts the route', () => {
    let state = go(three(), { type: 'rpg/carry' })
    for (let n = 0; n < 3; n++) { const before = state.fight!.now, lost = end(state, 'lost'); state = go({ ...lost, op: link(before, lost.fight!, state.op!) }, { type: 'rpg/leave' }) }
    expect(state.op!.at).toBe(0); expect(state.op!.away.now.over).toBe('lost'); expect(state.op!.cut).toBeDefined(); expect(state.fight!.now.panes).toEqual([])
  })
  it('offers a Full Bloom on the other front when a mask cracks, with two or more of the five standing', () => {
    const cracked = play(begin(), fight => fight.events.some(event => event.is === 'mask'))
    const away = cracked.op!.away.now
    expect(away.foes.filter(foe => foe.health > 0).every(foe => foe.dazzled && !foe.wary)).toBe(true)
    if (away.turn && away.heroes.filter(one => one.health > 0).length > 1) expect(away.offer).toBe(true)
  })
  it('tells Life only of the teams that stepped in: a wave never reached never fought', () => {
    let state = go(three(), { type: 'rpg/carry' })
    state = go(end(state, 'won'), { type: 'rpg/leave' })
    state = go(state, { type: 'rpg/carry' })
    const told = opTold(end(state, 'won').fight!, state.op!)
    for (const one of [...teams[0]!, ...teams[1]!]) expect(told.fought, one.id).toContain(one.id)
    for (const one of teams[2]!) { expect(told.fought).not.toContain(one.id); expect(told.barSpent[one.id]).toBeUndefined() }
  })
})

describe('what Life hears', () => {
  it('hears the op once, when she\'s freed, with everybody on both fronts', () => {
    const heard: GameEvent[] = []
    const life: Module<null, { type: 'life/none' }> = { id: 'life', version: 1, start: () => null, apply: state => ({ state }), hear: (state, event) => { heard.push(event); return state } }
    const rules = createRules('farm', [story, life, rpg]), send = (now: ReturnType<typeof rules.begin>, command: RpgCommand) => rules.send(now, command as never, 1)
    let save = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0003', seed: 1, at: 0 })
    const second = FIVE.map(one => ({ ...one, id: `${one.id}-2` }))
    save = send(save, { type: 'rpg/op', of: OF, first: order('masks'), second: order(N.second, { heroes: second, party: second.map(one => one.id) }) })
    const mine = () => save.state.rpg as RpgState
    const finish = () => { while (!mine().fight!.now.over) save = send(save, { type: 'rpg/move', move: careful()(mine().fight!.now) }) }
    save = send(save, { type: 'rpg/carry' }); finish()
    if (mine().fight!.now.over === 'lost') { save = send(save, { type: 'rpg/again' }); finish() }
    save = send(save, { type: 'rpg/leave' }); expect(heard).toEqual([])
    finish(); save = send(save, { type: 'rpg/leave' })
    expect(heard).toHaveLength(1)
    const report = (heard[0] as Extract<GameEvent, { type: 'battle/done' }>).report
    expect(report.fought).toEqual(expect.arrayContaining([...FIVE.map(one => one.id), ...second.map(one => one.id)]))
    expect(report.barSpent['gale-2']).toBe(NUMBERS.spark.fight); expect(report.barSpent['gale']).toBeGreaterThanOrEqual(NUMBERS.spark.boss)
  })
  it('lights both fronts from Life: a friend follows up on each, and a True Love can strike with your lantern on each', () => {
    // docs/op.md, "Both fronts fight with their bonds lit". Whatever the command says, the bonds are Life's.
    const life: Module<null, { type: 'life/none' }> = { id: 'life', version: 1, start: () => null, apply: state => ({ state }), bond: (_, her) => bond(her, 4) }
    const rules = createRules('farm', [story, life, rpg]), send = (now: ReturnType<typeof rules.begin>, command: RpgCommand) => rules.send(now, command as never, 1)
    let save = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0004', seed: 1, at: 0 })
    const second = FIVE.map(one => ({ ...one, id: `${one.id}-2` }))
    save = send(save, { type: 'rpg/op', of: OF, first: order('masks'), second: order(N.second, { heroes: second, party: second.map(one => one.id) }) })
    const mine = () => save.state.rpg as RpgState, lit = (fight: Fight) => fight.heroes.every(one => one.perks.friend && one.perks.trueLove)
    expect(lit(mine().fight!.now)).toBe(true); expect(lit(mine().op!.away.now)).toBe(true)
    const finish = () => { while (!mine().fight!.now.over) save = send(save, { type: 'rpg/move', move: careful()(mine().fight!.now) }); return mine().fight!.now.moments.map(one => one.kind) }
    save = send(save, { type: 'rpg/carry' })
    // Three hollowborn fall before anybody's Colour fills, so here it's enough that a full one could go with you.
    expect(mine().fight!.now.heroes.every(one => canDuo({ ...one, ring: 100 }))).toBe(true)
    const theirs = finish(); save = send(save, { type: 'rpg/leave' })
    const leaders = finish()
    expect(theirs).toContain('followed-up'); expect(leaders).toEqual(expect.arrayContaining(['followed-up', 'duo-bloom']))
  })
})
