// The Hollow in the save: what Life hears, what the lantern and each of them keep, and what can only be done at home.
import { createRules, Refusal, story, type GameEvent, type Module } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { bond, FIVE, order } from '../sim/five'
import { careful } from '../sim/players'
import type { HeroSpec } from './battle'
import { applyRpg, benchDays, chapterOf, lostOf, charmHolds, openBases, lanternPanes, petalsOpen, petalsUp, LANTERN_HOUSE, prized, rankOf, readyFor, rpg, startRpg, toNext, type RpgCommand, type RpgState } from './module'
import { applyNight, campsOf } from './night'
import { ELEMENTS, KEEPSAKES, OPPOSITE } from './elements'
import { holderOf, squareTonight } from './regions'
import { NIGHT, NUMBERS, NUMBERS as N } from './numbers'
import { cartsOn, goodsOn } from '../world/farms'
import { boonsOf, LANTERN_NIGHT, lanternLight, levels, startCity, type City, type Kind } from '../world/city'
import { GATHER } from '../world/upkeep'

/** Life, as far as this needs it: everybody trusts you, and it writes down what it hears. */
const heard: GameEvent[] = []
const life: Module<null, { type: 'life/none' }> = { id: 'life', version: 1, start: () => null, apply: state => ({ state }), hear: (state, event) => { heard.push(event); return state }, bond: (_, her) => bond(her, 2) }
const save = createRules('farm', [story, life, rpg])
const begin = () => save.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0001', seed: 1, at: 0 })
type Save = ReturnType<typeof begin>
const send = (now: Save, ...commands: RpgCommand[]) => commands.reduce((before, command) => save.send(before, command as never, 1), now)
const mine = (now: Save) => now.state.rpg as RpgState
const heroes: HeroSpec[] = [...FIVE], night: RpgCommand = { type: 'rpg/night', order: { party: heroes.map(one => one.id), bonds: [], seed: 1, heroes } }
/** Plays the fight that's on to its end, and puts it away. */
const finish = (now: Save): Save => { let next = now; while (!mine(next).fight!.now.over) next = send(next, { type: 'rpg/move', move: careful()(mine(next).fight!.now) }); return next }

describe('the save', () => {
  it('keeps the Hollow, refuses what its rules refuse in their own words, and replays', () => {
    const fresh = begin()
    expect(fresh.state.rpg).toEqual({ won: {}, glass: [] }); expect(() => send(fresh, { type: 'rpg/again' })).toThrow(Refusal)
    const played = send(finish(send(fresh, { type: 'rpg/begin', order: order('five') })), { type: 'rpg/leave' })
    expect(save.replay(played)).toEqual(played.state)
  })
  it('takes her bond from Life, whatever the command says', () => {
    const now = send(begin(), { type: 'rpg/begin', order: order('five', { bonds: [bond('gale', 4)] }) }), gale = mine(now).fight!.now.heroes[0]!
    expect(gale.perks).toEqual({ friend: true, trusted: true, dating: false, trueLove: false })
    expect(mine(send(begin(), night)).night!.order.bonds.map(one => one.tier)).toEqual(Array(5).fill('trusted'))
  })
  it('tells Life once, when a fight is put away, what each of them spent', () => {
    heard.length = 0
    const over = finish(send(begin(), { type: 'rpg/begin', order: order('five') })); expect(heard).toEqual([])
    send(over, { type: 'rpg/leave' }); expect(heard).toHaveLength(1)
    expect(heard[0]).toMatchObject({ type: 'battle/done', report: { won: true, encounter: 'five', barSpent: { gale: N.spark.fight } } })
  })
  it('tells Life about a whole night at once, when you\'re home', () => {
    let now = send(begin(), night); heard.length = 0
    now = finish(meetFirst(now))
    now = send(now, { type: 'rpg/leave' }); expect(heard).toEqual([])
    now = send(now, { type: 'rpg/home' }, { type: 'rpg/leave' })
    expect(heard).toHaveLength(1); expect(heard[0]).toMatchObject({ report: { encounter: 'night', barSpent: { sun: N.spark.fight } } }); expect(mine(now).downs).toEqual(Object.fromEntries(heroes.map(one => [one.id, 1])))
  })
})
/** Whoever's out on the first street tonight. */
function meetFirst(now: Save): Save {
  for (const foe of ['a', 'b', 'c']) try { return send(now, { type: 'rpg/meet', foe, how: 'met', at: [15, 0] }) } catch { /* not out tonight */ }
  throw new Error('nobody is out')
}

describe('the lantern\'s rank', () => {
  const won = (state: RpgState, encounter: 'five' | 'masks') => applyRpg({ ...state, fight: { order: order(encounter), now: { ...applyRpg(startRpg(), { type: 'rpg/begin', order: order(encounter) }).fight!.now, over: 'won' }, moves: [], tries: 1 } }, { type: 'rpg/leave' })
  it('goes up by what you do down there, and stops at fifty', () => {
    expect(rankOf(startRpg())).toBe(1); expect(won(startRpg(), 'five').rank).toEqual({ now: 1, glow: N.rank.gives.fight })
    expect(won(startRpg(), 'masks').rank).toEqual({ now: 3, glow: N.rank.gives.boss - toNext(1) - toNext(2) })
    expect(won({ ...startRpg(), rank: { now: 49, glow: toNext(49) - 1 } }, 'masks').rank).toEqual({ now: 50, glow: 0 })
  })
  it('gives nothing for a loss, and goes down with you', () => {
    const lost = applyRpg({ ...startRpg(), rank: { now: 7, glow: 3 }, fight: { order: order('five'), now: { ...applyRpg(startRpg(), { type: 'rpg/begin', order: order('five') }).fight!.now, over: 'lost' }, moves: [], tries: 1 } }, { type: 'rpg/leave' })
    expect(lost.rank).toEqual({ now: 7, glow: 3 }); expect(applyRpg(lost, night).night!.order.rank).toBe(7)
  })
  it('lets a flash free what\'s far below it, on the spot', () => {
    const down = (depth: number) => applyRpg({ ...startRpg(), rank: { now: 20, glow: 0 } }, { ...night, order: { ...night.order, depth } } as RpgCommand)
    const flash = (state: RpgState) => { for (const foe of ['a', 'b', 'c']) try { return applyRpg(state, { type: 'rpg/meet', foe, how: 'flash', at: [15, 0] }) } catch { /* not out tonight */ } throw new Error('nobody') }
    const easy = flash(down(20 - N.rank.far)), even = flash(down(19)); expect(easy.fight).toBeUndefined(); expect(easy.night!.clear).toHaveLength(1); expect(even.fight).toBeDefined()
  })
})

describe('glass, at home', () => {
  const have: RpgState = { ...startRpg(), glass: ['flame', 'tide', 'dream', 'gale'] }
  it('is chosen before you go down, as much as the lantern holds', () => {
    expect(lanternPanes(have)).toEqual(['flame', 'tide', 'dream'])
    const chosen = applyRpg(have, { type: 'rpg/hold', panes: ['gale', 'dream'] }); expect(applyRpg(chosen, night).night!.panes).toEqual(['gale', 'dream'])
    expect(() => applyRpg(have, { type: 'rpg/hold', panes: ['flame', 'tide', 'dream', 'gale'] })).toThrow('hold that many'); expect(() => applyRpg(have, { type: 'rpg/hold', panes: ['steel'] })).toThrow('haven\'t got')
  })
  it('is melted at the Lantern House, its own rooms, and nowhere else', () => {
    for (const at of LANTERN_HOUSE) expect(applyRpg({ ...have, held: ['flame', 'gale'] }, { type: 'rpg/melt', of: ['flame', 'tide'], cut: 'ward', at })).toMatchObject({ glass: ['dream', 'gale', 'flame-ward'], held: ['gale'] })
    for (const at of ['market', 'station', 'river']) expect(() => applyRpg(have, { type: 'rpg/melt', of: ['flame', 'tide'], cut: 'ward', at })).toThrow('Lantern House')
    expect(() => applyRpg(applyRpg(have, night), { type: 'rpg/melt', of: ['flame', 'tide'], cut: 'ward', at: 'house' })).toThrow('at home')
  })
  it('packs itself for whoever holds the heart tonight, until you\'ve chosen', () => {
    const covered = new Set(heroes.map(one => one.element))
    // A night whose square is held by a coven none of the five answers, so its answer is worth packing.
    const seed = Array.from({ length: 60 }, (_, n) => n + 1).find(n => !covered.has(OPPOSITE[squareTonight(n, 1).coven]))!, answer = OPPOSITE[squareTonight(seed, 1).coven]
    const glass = [...ELEMENTS.filter(one => one !== answer), answer], down = applyRpg({ ...startRpg(), glass }, { ...night, order: { ...night.order, seed } } as RpgCommand).night!
    expect(down.holder!.coven).toBe(squareTonight(seed, 1).coven); expect(down.panes).toHaveLength(3); expect(down.panes[0]).toBe(answer)
    // A mirror's holder, the same way.
    const mirror = holderOf('storm-steel', 0)!, theirs = OPPOSITE[mirror.coven]
    const into = applyRpg({ ...startRpg(), glass: [...ELEMENTS.filter(one => one !== theirs), theirs] }, { ...night, region: 'storm-steel' } as RpgCommand).night!
    if (!covered.has(theirs)) expect(into.panes[0]).toBe(theirs)
    expect(applyRpg({ ...startRpg(), glass, held: ['gale'] }, { ...night, order: { ...night.order, seed } } as RpgCommand).night!.panes).toEqual(['gale'])
  })
})

describe('the lamp talks (docs/night.md, "The night\'s extras")', () => {
  it('keeps each talk heard, once, at home or in the street, so the next is one they haven\'t had', () => {
    const heard = applyRpg(applyRpg(startRpg(), night), { type: 'rpg/talked', scene: 'party/1/chat/lamp/1' })
    expect(heard.talked).toEqual(['party/1/chat/lamp/1'])
    expect(applyRpg(heard, { type: 'rpg/talked', scene: 'party/1/chat/lamp/1' })).toBe(heard)
    expect(applyRpg(heard, { type: 'rpg/talked', scene: 'party/1/chat/lamp/2' }).talked).toEqual(['party/1/chat/lamp/1', 'party/1/chat/lamp/2'])
    expect(() => applyRpg(heard, { type: 'rpg/talked', scene: '' })).toThrow('no such talk')
  })
})

describe('what each of them keeps', () => {
  it('opens three petals by going down with you, and two in her own story', () => {
    const after = (downs: number, tiers = 0) => petalsOpen({ ...startRpg(), downs: { gale: downs }, tiers: { gale: tiers } }, 'gale')
    expect([0, 1, 4, 9, 40].map(downs => after(downs))).toEqual([0, 1, 2, 3, 3]); expect(after(9, 2)).toBe(5)
    const done = (earned: string[], again = false) => rpg.hear!(startRpg(), { type: 'story/done', scene: 'heroine/gale/friend-1', heroine: 'gale', source: 'stand-in', earned, again } as GameEvent, undefined as never).tiers
    expect(done(['tier/friend'])).toEqual({ gale: 1 }); expect(done(['tier/met'])).toBeUndefined(); expect(done(['tier/friend'], true)).toBeUndefined()
  })
  it('opens her trust petal only in her trust scene, as Life makes her Trusted only there', () => {
    const done = (scene: string) => rpg.hear!(startRpg(), { type: 'story/done', scene: `heroine/gale/${scene}`, heroine: 'gale', source: 'stand-in', earned: ['tier/trusted'], again: false } as GameEvent, undefined as never).tiers
    expect(done('friend-3')).toBeUndefined(); expect(done('trusted')).toEqual({ gale: 1 })
  })
  it('turns one over at home, only once it\'s open', () => {
    const state: RpgState = { ...startRpg(), downs: { gale: 4 } }
    const turned = applyRpg(state, { type: 'rpg/petal', who: 'gale', petals: [1, 0] }); expect(petalsUp(turned, 'gale')).toEqual([1, 0]); expect(petalsUp({ ...turned, downs: { gale: 9 } }, 'gale')).toEqual([1, 0, 0])
    expect(() => applyRpg(state, { type: 'rpg/petal', who: 'gale', petals: [1, 0, 1] })).toThrow('hasn\'t opened'); expect(() => applyRpg(applyRpg(state, night), { type: 'rpg/petal', who: 'gale', petals: [1] })).toThrow('at home')
  })
  it('shares keepsakes: two in a charm at first, three later, and never in two charms', () => {
    let state = (['quick', 'clings', 'borrow'] as const).reduce((now, id) => applyRpg(now, { type: 'rpg/keepsake', id }), startRpg()); expect(() => applyRpg(state, { type: 'rpg/keepsake', id: 'quick' })).toThrow('already')
    state = applyRpg(state, { type: 'rpg/charm', who: 'gale', keepsakes: ['quick', 'clings'] }); state = applyRpg(state, { type: 'rpg/charm', who: 'sun', keepsakes: ['quick'] }); expect(state.charms).toEqual({ gale: ['clings'], sun: ['quick'] })
    expect(() => applyRpg(state, { type: 'rpg/charm', who: 'sun', keepsakes: ['quick', 'clings', 'borrow'] })).toThrow('hold that many'); expect(charmHolds({ ...state, rank: { now: N.rank.charm, glow: 0 } })).toBe(3); expect(() => applyRpg(state, { type: 'rpg/charm', who: 'sun', keepsakes: ['gift'] })).toThrow('haven\'t got')
    expect(readyFor(state, 'sun', { element: 'radiance', style: 'blade', part: 'guard', habit: 'cover', flourish: 'feeds' })).toMatchObject({ keepsakes: ['quick'], flourish: 'feeds', health: N.parts.guard.health })
  })
})

describe('the lantern packs itself', () => {
  const state: RpgState = { ...startRpg(), glass: ['gale', 'flame-wide', 'shade', 'dream', 'tide'] }, going = { heroes: [{ element: 'gale' as const }, { element: 'flame' as const }] }
  it('with colours nobody has, and first of all with what answers her', () => {
    expect(lanternPanes(state)).toEqual(['gale', 'flame-wide', 'shade'])
    expect(lanternPanes(state, going)).toEqual(['shade', 'dream', 'tide'])
    expect(lanternPanes(state, { ...going, meeting: ['storm'] })).toEqual(['tide', 'shade', 'dream'])
  })
  it('until you choose', () => { expect(lanternPanes({ ...state, held: ['gale'] }, { ...going, meeting: ['storm'] })).toEqual(['gale']) })
})
describe('what a story asks for', () => {
  const over = (state: RpgState, how: 'won' | 'lost'): RpgState => ({ ...state, fight: { ...state.fight!, now: { ...state.fight!.now, over: how } } })
  it('teaches a thing once, and counts the Full Blooms', () => {
    const met = applyRpg(applyRpg(startRpg(), { type: 'rpg/met', ideas: ['pass', 'glass', 'pass'] }), { type: 'rpg/met', ideas: ['glass', 'guard'] })
    expect(met.met).toEqual(['pass', 'glass', 'guard']); expect(applyRpg(met, { type: 'rpg/met', ideas: ['guard'] })).toBe(met)
    const begun = applyRpg(startRpg(), { type: 'rpg/begin', order: order('five') }), now = { ...begun.fight!.now, offer: true, foes: begun.fight!.now.foes.map(foe => ({ ...foe, dazzled: true })) }
    expect(applyRpg({ ...begun, fight: { ...begun.fight!, now } }, { type: 'rpg/move', move: { do: 'bloom' } }).blooms).toBe(1)
  })
  it('opens a story\'s fight over another story\'s that was left in the middle, and nothing else', () => {
    const begin = (state: RpgState, of?: string) => applyRpg(state, { type: 'rpg/begin', order: order('five'), ...(of && { of }) }), first = begin(startRpg(), 'party/1/lost/road')
    expect(begin(first, 'party/2/lost/road').fight!.of).toBe('party/2/lost/road')
    expect(() => begin(first, 'party/1/lost/road')).toThrow('a fight on already'); expect(() => begin(first)).toThrow('a fight on already')
  })
  it('remembers how many parts of a chapter\'s fight are won, and only what\'s won', () => {
    const node = 'home/x/node/objective', begin = (state: RpgState, of: string) => applyRpg(state, { type: 'rpg/begin', order: order('five'), of })
    const first = applyRpg(over(begin(startRpg(), node), 'won'), { type: 'rpg/leave' }); expect(first.front).toEqual({ id: node, won: 1 })
    const lost = applyRpg(over(begin(first, node), 'lost'), { type: 'rpg/leave' }); expect(lost.front).toEqual(first.front)
    const tried = applyRpg(over(begin(first, node), 'lost'), { type: 'rpg/again' }); expect(tried.fight).toMatchObject({ of: node, tries: 2 })
    expect(applyRpg(over(tried, 'won'), { type: 'rpg/leave' }).front!.won).toBe(2); expect(first.fought).toEqual(order('five').party)
    expect(applyRpg(over(begin(first, 'party/1/lost/road'), 'won'), { type: 'rpg/leave' }).front).toEqual({ id: 'party/1/lost/road', won: 1 })
  })
})

it('opens an older profile with the same name, day and game progress', () => {
  const current = begin()
  const saved = { ...current, player: { name: current.player.name, pronouns: 'they' } }
  const opened = save.open(saved)
  expect(opened.changed).toBe(true)
  expect(opened.save).toEqual(current)
  expect(opened.save.player).toStrictEqual({ name: current.player.name })
  expect(save.open(opened.save).changed).toBe(false)
})

describe('what you noticed by day reaches her offer (docs/night.md, "What you noticed by day")', () => {
  type Day = { day: number; seed: number }
  const calendar: Module<Day, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7 }), apply: state => ({ state }), bond: (_, her) => bond(her, 0) }
  const roads = (noticed: string[]): Module<{ noticed: string[] }, { type: 'road/none' }> => ({ id: 'road', version: 1, start: () => ({ noticed }), apply: state => ({ state }) })
  const save = (noticed: string[]) => { const rules = createRules('farm', [story, calendar, roads(noticed), rpg]); return { rules, now: rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0007', seed: 1, at: 0 }) } }
  const lead = (coven: 'storm' | 'tide') => ({ slot: 'a-slot', coven, rank: 'lieutenant' as const })
  it('lets a story\'s fight against one of a noticed coven\'s women, and an op\'s first front, offer the third answer', () => {
    const { rules, now } = save(['storm'])
    const fought = (coven: 'storm' | 'tide') => (rules.send(now, { type: 'rpg/begin', order: order('masks', { leads: [lead(coven)] }) } as never, 1).state.rpg as RpgState).fight!.now.noticed
    expect(fought('storm')).toBe(true); expect(fought('tide')).toBe(false)
    const op = rules.send(now, { type: 'rpg/op', of: 'home/a-city/op/objective', first: order('masks', { leads: [lead('storm')] }), second: order('five') } as never, 1).state.rpg as RpgState
    expect(op.fight!.now.noticed).toBe(true)
  })
  it('lets the heart of her city\'s mirror offer it too', () => {
    const { rules, now } = save(['storm']), down = rules.send(now, { ...night, region: 'storm-steel' } as never, 1).state.rpg as RpgState
    expect(down.night!.holder!.coven).toBe('storm'); expect(down.night!.order.noticed).toBe(true)
    const other = save(['tide']), there = other.rules.send(other.now, { ...night, region: 'storm-steel' } as never, 1).state.rpg as RpgState
    expect(there.night!.order.noticed).toBeFalsy()
  })
})

describe('the night and the day above it (docs/night.md)', () => {
  /** Life, as far as the night needs it: a day that turns, and the save's seed for the carts. */
  type Day = { day: number; seed: number }
  const calendar: Module<Day, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7 }), apply: state => ({ state: { ...state, day: state.day + 1 } }), bond: (_, her) => bond(her, 0) }
  const days = createRules('farm', [story, calendar, rpg])
  const fresh = () => days.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0002', seed: 1, at: 0 })
  type DaySave = ReturnType<typeof fresh>
  const run = (now: DaySave, ...commands: (RpgCommand | { type: 'life/turn' })[]) => commands.reduce((before, command) => days.send(before, command as never, 1), now)
  const ours = (now: DaySave) => now.state.rpg as RpgState
  const turn = { type: 'life/turn' } as const
  /** A night where you pick up the first street's thing and go straight home. */
  const fetch = (now: DaySave) => run(now, night, { type: 'rpg/find', raised: true, what: 'lost', at: [9, 3] }, { type: 'rpg/home' }, { type: 'rpg/leave' })

  it('opens the well only in the evening: by day it\'s only a well, and a city\'s mirror keeps its trip\'s night', () => {
    type Part = Day & { part: string }
    const byDay: Module<Part, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7, part: 'first' }), apply: state => ({ state: { ...state, part: state.part === 'first' ? 'second' : 'evening' } }), bond: (_, her) => bond(her, 0) }
    const rules = createRules('farm', [story, byDay, rpg]), begun = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0009', seed: 1, at: 0 })
    expect(() => rules.send(begun, night as never, 1)).toThrow('only a well by daylight')
    const afternoon = rules.send(begun, turn as never, 1)
    expect(() => rules.send(afternoon, night as never, 1)).toThrow('only a well by daylight')
    expect((rules.send(begun, { ...night, region: 'storm-steel' } as never, 1).state.rpg as RpgState).night!.region).toBe('storm-steel')
    expect((rules.send(rules.send(afternoon, turn as never, 1), night as never, 1).state.rpg as RpgState).night).toBeDefined()
  })
  it('goes down once an evening', () => {
    const home = fetch(fresh())
    expect(ours(home).lastNight).toBe(1)
    expect(() => run(home, night)).toThrow('Tomorrow night')
    expect(ours(run(home, turn, night)).night!.order.party).toEqual(heroes.map(one => one.id))
  })
  it('brings what you found home, carried by the team\'s first, and gives it back the next day', () => {
    const home = fetch(fresh())
    expect(ours(home).back).toEqual([{ id: 'key', by: heroes[0]!.id, day: 1 }])
    expect(() => run(home, { type: 'rpg/return', id: 'key' })).toThrow('Tomorrow')
    expect(() => run(home, turn, { type: 'rpg/return', id: 'watch' })).toThrow('Nobody has that')
    const given = run(home, turn, { type: 'rpg/return', id: 'key' })
    expect(ours(given).back).toBeUndefined(); expect(days.replay(given)).toEqual(given.state)
    // Another night's first find goes with the team's first again, and waits beside the other.
    const two = run(home, turn, night, { type: 'rpg/find', raised: true, what: 'lost', at: [9, 3] }, { type: 'rpg/home' }, { type: 'rpg/leave' })
    expect(ours(two).back).toEqual([{ id: 'key', by: heroes[0]!.id, day: 1 }, { id: 'key', by: heroes[0]!.id, day: 2 }])
  })
  it('chooses how hard before you go down or at a lamp, and nowhere else', () => {
    const set = run(fresh(), { type: 'rpg/setting', difficulty: 'hard', rush: true })
    expect(ours(set).setting).toEqual({ difficulty: 'hard', rush: true })
    const down = run(set, night)
    expect(ours(down).night!.order.difficulty).toBe('hard'); expect(ours(down).night!.light.most).toBe(90)
    expect(() => run(down, { type: 'rpg/setting', difficulty: 'stroll' })).toThrow('At a lamp')
    const lamp = run(down, { type: 'rpg/lamp', at: [43, 0] }, { type: 'rpg/setting', difficulty: 'stroll', rush: false })
    expect(ours(lamp).night!.order.difficulty).toBe('stroll'); expect(ours(lamp).setting).toEqual({ difficulty: 'stroll', rush: false })
  })
  it('mends one street lamp a day, for good, and only at home', () => {
    const once = run(fresh(), { type: 'rpg/mend', street: 1 })
    expect(ours(once)).toMatchObject({ mended: [1], mendedOn: 1 })
    expect(() => run(once, { type: 'rpg/mend', street: 0 })).toThrow('One lamp a day')
    expect(() => run(once, turn, { type: 'rpg/mend', street: 1 })).toThrow('mended already')
    expect(() => run(once, turn, { type: 'rpg/mend', street: 3 })).toThrow('no lamp there')
    expect(ours(run(once, turn, { type: 'rpg/mend', street: 0 })).mended).toEqual([0, 1])
    expect(() => run(fresh(), night, { type: 'rpg/mend', street: 0 })).toThrow('at home')
  })
  it('packs supper for tonight only', () => {
    const packed = run(fresh(), { type: 'rpg/pack' })
    expect(() => run(packed, { type: 'rpg/pack' })).toThrow('packed already')
    expect(ours(run(packed, night)).night!.suppers).toBe(3)
    expect(ours(run(packed, turn, night)).night!.suppers).toBeUndefined()
  })
  it('makes a keepsake at your workbench once a week, the next you haven\'t got', () => {
    const made = run(fresh(), { type: 'rpg/make' })
    expect(ours(made)).toMatchObject({ keepsakes: ['quick'], madeOn: 1 })
    expect(() => run(made, turn, turn, turn, turn, turn, turn, { type: 'rpg/make' })).toThrow('a week')
    expect(ours(run(made, turn, turn, turn, turn, turn, turn, turn, { type: 'rpg/make' })).keepsakes).toEqual(['quick', 'gift'])
  })
  it('camps only with this morning\'s goods', () => {
    const lamp = run(fresh(), night, { type: 'rpg/lamp', at: [43, 0] }), carts = Object.values(cartsOn(7, 1))
    expect(ours(run(lamp, { type: 'rpg/camp', who: 'sun', good: carts[0]! })).night!.camp).toEqual({ who: 'sun', good: carts[0] })
    const other = (['fruit', 'herbs', 'beans'] as const).find(good => !carts.includes(good))!
    expect(() => run(lamp, { type: 'rpg/camp', who: 'sun', good: other })).toThrow('this morning')
  })
})

describe('a chapter\'s lost thing (docs/night.md, "Lost things, and the Lost")', () => {
  const won = (of: string, from = begin()) => { const fought = finish(send(from, { type: 'rpg/begin', order: order('five'), of })); expect(mine(fought).fight!.now.over).toBe('won'); return send(fought, { type: 'rpg/leave' }) }
  it('brings one thing home from a team\'s or a city\'s chapter, carried by its first, once a chapter', () => {
    const once = won('party/1/strike/objective')
    expect(mine(once).back).toEqual([{ id: lostOf('party/1/strike'), by: order('five').party[0], day: 0 }]); expect(mine(once).brought).toEqual(['party/1/strike'])
    expect(mine(won('party/1/strike/objective', once)).back).toHaveLength(1)
    expect(mine(won('home/a-city/street-1/road', once)).brought).toEqual(['party/1/strike', 'home/a-city/street-1'])
  })
  it('brings one thing home from a pair\'s chapter and from the story\'s own, once each', () => {
    const pair = won('pair/1/crossing/fight'), both = won('story/finale/fight', pair)
    expect(mine(pair).back).toEqual([{ id: lostOf('pair/1/crossing'), by: order('five').party[0], day: 0 }])
    expect(mine(both).brought).toEqual(['pair/1/crossing', 'story/finale']); expect(mine(both).back).toHaveLength(2)
    expect(mine(won('pair/1/crossing/fight', both)).back).toHaveLength(2); expect(mine(won('story/finale/fight', both)).back).toHaveLength(2)
    expect(chapterOf('story/finale/fight')).toBe('story/finale'); expect(chapterOf('pair/1/free/fight')).toBe('pair/1/free')
  })
  it('brings nothing from her opening, or from a fight lost', () => {
    expect(mine(won('heroine/one/opening')).back).toBeUndefined()
    expect(chapterOf('heroine/one/opening')).toBeUndefined(); expect(chapterOf('party/1/lost/objective')).toBe('party/1/lost')
  })
})

describe('the garden menu (docs/city.md, "Gathering")', () => {
  /** Life on a day you ate from the garden menu with her. */
  const fed: Module<{ day: number; seed: number; menu?: number }, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7, menu: 1 }), apply: state => ({ state: { ...state, day: state.day + 1 } }), bond: (_, her) => bond(her, 0) }
  const days = createRules('farm', [story, fed, rpg])
  const fresh = () => days.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0006', seed: 1, at: 0 })
  const run = (now: ReturnType<typeof fresh>, ...commands: (RpgCommand | { type: 'life/turn' })[]) => commands.reduce((before, command) => days.send(before, command as never, 1), now)
  const suppers = (now: ReturnType<typeof fresh>) => (now.state.rpg as RpgState).night!.suppers ?? 0
  it('sends a supper more down that night, packed or not, and not the next', () => {
    expect(suppers(run(fresh(), night))).toBe(GATHER.menu.suppers)
    expect(suppers(run(fresh(), { type: 'rpg/pack' }, night))).toBe(NIGHT.supper.carried + GATHER.menu.suppers)
    expect(suppers(run(fresh(), { type: 'life/turn' }, night))).toBe(0)
  })
})

describe('lantern night (docs/city.md, "Lantern night")', () => {
  /** Life on lantern night, your light lowered beside two others'. */
  const lowered: Module<{ day: number; seed: number; lantern?: { day: number; with: string[]; lowered?: number } }, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7, lantern: { day: 1, with: ['a', 'b'], lowered: 1 } }), apply: state => ({ state: { ...state, day: state.day + 1 } }), bond: (_, her) => bond(her, 0) }
  const plain: Module<{ day: number; seed: number }, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7 }), apply: state => ({ state: { ...state, day: state.day + 1 } }), bond: (_, her) => bond(her, 0) }
  const down = (life: Module<never, never>, ...before: (RpgCommand | { type: 'life/turn' })[]) => {
    const days = createRules('farm', [story, life, rpg]), fresh = days.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0007', seed: 1, at: 0 })
    return ([...before, night] as never[]).reduce((now, command) => days.send(now, command, 1), fresh).state.rpg as RpgState
  }
  it('lights every lamp of the home crossing, adds Light for each light beside yours, and sends supper and one more down, packed or not', () => {
    const lit = down(lowered as never).night!, dark = down(plain as never).night!
    expect(lit.mended).toEqual([0, 1, 2]); expect(dark.mended).toBeUndefined()
    expect(lit.light.most - dark.light.most).toBe(lanternLight(2)); expect(lanternLight(5)).toBe(LANTERN_NIGHT.most)
    expect(lit.suppers).toBe(NIGHT.supper.carried + LANTERN_NIGHT.suppers); expect(dark.suppers).toBeUndefined()
  })
  it('is that night only', () => {
    expect(down(lowered as never, { type: 'life/turn' }).night!.mended).toBeUndefined()
  })
})

describe('the green belt\'s agreements at camp (docs/city.md, "The green belt\'s agreements")', () => {
  /** Life in the second season, the market farm's crew given what they asked. */
  const belt: Module<{ day: number; seed: number; city: City }, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 40, seed: 7, city: { ...startCity(), belt: { market: 1 } } }), apply: state => ({ state: { ...state, day: state.day + 1 } }), bond: (_, her) => bond(her, 0) }
  it('camps with the second good the market farm\'s cart brings that season', () => {
    const days = createRules('farm', [story, belt, rpg]), fresh = days.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0008', seed: 1, at: 0 })
    const at = ([night, { type: 'rpg/lamp', at: [43, 0] }] as never[]).reduce((now, command) => days.send(now, command, 1), fresh)
    const second = goodsOn(7, 40, ['market']).at(-1)!
    expect(Object.values(cartsOn(7, 40))).not.toContain(second)
    expect((days.send(at, { type: 'rpg/camp', who: 'sun', good: second } as never, 1).state.rpg as RpgState).night!.camp).toEqual({ who: 'sun', good: second })
  })
})

describe('what the city\'s projects give the night (docs/city.md)', () => {
  /** Life with a city whose open projects give two suppers, a lamp, two ways, the bench three times and camp three times. */
  type Day = { day: number; seed: number; city: City }
  const open = (kind: Kind, n: number) => Array.from({ length: n }, (_, i) => ({ id: `hers/${kind}${i}`, quarter: 'market' as const, her: `${kind}${i}`, kind, step: 'open' as const, since: 1 }))
  const city: City = { ...startCity(), projects: [...open('kitchen', 2), ...open('clinic', 1), ...open('garden', 2), ...open('workshop', 3), ...open('shop', 3)] }
  const calendar: Module<Day, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7, city }), apply: state => ({ state: { ...state, day: state.day + 1 } }), bond: (_, her) => bond(her, 0) }
  const days = createRules('farm', [story, calendar, rpg])
  const fresh = () => days.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0005', seed: 1, at: 0 })
  const run = (now: ReturnType<typeof fresh>, ...commands: (RpgCommand | { type: 'life/turn' })[]) => commands.reduce((before, command) => days.send(before, command as never, 1), now)
  const ours = (now: ReturnType<typeof fresh>) => now.state.rpg as RpgState
  const turn = { type: 'life/turn' } as const

  it('packs more suppers, finds the first streets\' side doors already, and brings the lamps\' and camps\' gifts down', () => {
    const down = ours(run(fresh(), { type: 'rpg/pack' }, night)).night!
    expect(down.suppers).toBe(NIGHT.supper.carried + 2); expect(down.doors).toEqual([0, 1])
    expect(down.boons).toEqual({ lampLight: 4, camps: 3, campLight: 10 })
  })
  it('lets a lamp give more Light', () => {
    const down = ours(run(fresh(), night)).night!, low = { ...down, light: { ...down.light, now: 50 } }
    expect(applyNight(low, { type: 'rpg/lamp', at: [43, 0] }).light.now).toBe(50 + NIGHT.lamp.light + 4)
  })
  it('camps at as many lamps as it allows, one a lamp, each giving Light back', () => {
    const carts = Object.values(cartsOn(7, 1)), first = run(fresh(), night, { type: 'rpg/lamp', at: [43, 0] }, { type: 'rpg/camp', who: 'sun', good: carts[0]! })
    expect(() => run(first, { type: 'rpg/camp', who: 'gale', good: carts[1]! })).toThrow('at this lamp')
    const night1 = ours(first).night!
    expect(campsOf(night1)).toEqual([{ who: 'sun', good: carts[0], street: 0 }])
    const two = applyNight({ ...night1, street: 1, lamps: [...night1.lamps, 1], light: { ...night1.light, now: 60 } }, { type: 'rpg/camp', who: 'gale', good: carts[1]! })
    expect(campsOf(two)).toHaveLength(2); expect(two.light.now).toBe(70)
  })
  it('makes a won contest\'s prize with the win: the next keepsake with no wait, once a day, and the glory alone with all twelve (docs/contests.md)', () => {
    type Won = Day & { won: number[] }
    const won: Module<Won, { type: 'life/won' } | { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7, city, won: [] }), bond: (_, her) => bond(her, 0),
      apply: (state, command) => (command.type === 'life/turn' ? { state: { ...state, day: state.day + 1 } } : { state: { ...state, won: [...state.won, state.day] }, events: [{ type: 'farm/prize', day: state.day }] }) }
    const rules = createRules('farm', [story, won, rpg]), begun = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0006', seed: 1, at: 0 })
    const send = (now: typeof begun, ...commands: (RpgCommand | { type: 'life/won' } | { type: 'life/turn' })[]) => commands.reduce((before, command) => rules.send(before, command as never, 1), now)
    const made = send(begun, { type: 'rpg/make' }, { type: 'life/won' })
    expect((made.state.rpg as RpgState)).toMatchObject({ keepsakes: ['quick', 'gift'], prizes: [1], madeOn: 1 })
    expect(send(made, { type: 'life/won' }).state.rpg).toEqual(made.state.rpg)
    expect((send(made, turn, { type: 'life/won' }).state.rpg as RpgState).prizes).toEqual([1, 2])
    const all: RpgState = { ...startRpg(), keepsakes: [...KEEPSAKES] }
    expect(prized(all, 5)).toBe(all)
  })
  it('counts each open base\'s business among the effects (docs/city.md, "The night and the road come home")', () => {
    type Plain = { day: number; seed: number }
    const plain: Module<Plain, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7 }), apply: state => ({ state }), bond: (_, her) => bond(her, 0) }
    const road: Module<{ jobs: Record<string, string[]> }, { type: 'road/none' }> = { id: 'road', version: 1, start: () => ({ jobs: { 'a-city': ['weather', 'home', 'business'], 'b-city': ['weather'] } }), apply: state => ({ state }) }
    expect(openBases({ 'a-city': ['weather', 'home', 'business'], 'b-city': ['weather'] })).toEqual(['a-city'])
    const rules = createRules('farm', [story, plain, road, rpg]), now = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0008', seed: 1, at: 0 })
    const down = [{ type: 'rpg/pack' }, night].reduce((before, command) => rules.send(before, command as never, 1), now).state.rpg as RpgState
    expect(down.night!.suppers).toBe(NIGHT.supper.carried + 1)
  })
  it('makes keepsakes sooner at the bench', () => {
    expect(benchDays({ boons: boonsOf(levels(city)) })).toBe(NUMBERS.make - 3)
    const made = run(fresh(), { type: 'rpg/make' })
    expect(() => run(made, turn, turn, turn, { type: 'rpg/make' })).toThrow('a week')
    expect(ours(run(made, turn, turn, turn, turn, { type: 'rpg/make' })).keepsakes).toEqual(['quick', 'gift'])
  })
})

describe('what the city\'s upkeep does to the night (docs/city.md, "Upkeep")', () => {
  type Day = { day: number; seed: number }
  const calendar: Module<Day, { type: 'life/turn' }> = { id: 'life', version: 1, start: () => ({ day: 1, seed: 7 }), apply: state => ({ state }), bond: (_, her) => bond(her, 0) }
  const short = (stores: Record<string, number>): Module<{ have: Record<string, number>; short: Record<string, number> }, { type: 'stores/none' }> => ({ id: 'stores', version: 1, start: () => ({ have: { power: 0, fuel: 0, budget: 0 }, short: stores }), apply: state => ({ state }) })
  const save = (stores: Record<string, number>) => { const rules = createRules('farm', [story, calendar, short(stores), rpg]); return { rules, now: rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0009', seed: 1, at: 0 }) } }
  const send = (rules: ReturnType<typeof save>['rules'], now: ReturnType<typeof save>['now'], ...commands: RpgCommand[]) => commands.reduce((before, command) => rules.send(before, command as never, 1), now)
  it('lets a lamp give half its Light and leaves no fire for camp, short of fuel', () => {
    const { rules, now } = save({ fuel: 2 }), down = (send(rules, now, night).state.rpg as RpgState).night!
    expect(down.boons).toMatchObject({ half: true, camps: 0 })
    expect(applyNight({ ...down, light: { ...down.light, now: 40 } }, { type: 'rpg/lamp', at: [43, 0] }).light.now).toBe(40 + Math.round(NIGHT.lamp.light * 0.5))
    expect(campsOf(down)).toEqual([])
    expect(() => applyNight(applyNight(down, { type: 'rpg/lamp', at: [43, 0] }), { type: 'rpg/camp', who: 'sun', good: 'fruit' })).toThrow('camp')
  })
  it('keeps the lamps mended by day dark, and won\'t ride to one, short of power', () => {
    const { rules, now } = save({ power: 1 }), mended = send(rules, now, { type: 'rpg/mend', street: 1 })
    expect((send(rules, mended, night).state.rpg as RpgState).night!.mended).toBeUndefined()
    expect(() => send(rules, mended, { ...night, from: 1 } as RpgCommand)).toThrow('grid')
  })
  it('packs no supper, short of the budget', () => {
    const { rules, now } = save({ budget: 1 })
    expect(() => send(rules, now, { type: 'rpg/pack' })).toThrow('budget')
    const fine = save({})
    expect((send(fine.rules, fine.now, { type: 'rpg/pack' }).state.rpg as RpgState).packed).toBe(1)
  })
})
