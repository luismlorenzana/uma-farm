import { describe, expect, it } from 'vitest'
import { FIVE } from '../sim/five'
import { careful, strikes } from '../sim/players'
import { nights } from '../sim/run'
import { prepare, priceOf, step, wouldDazzle, type Fight } from './battle'
import { dealtTwist, panesFreed } from './covens'
import { elementOf, herPane } from './glass'
import { cartsOn } from '../world/farms'
import { applyRpg, playRpg, startRpg, type RpgCommand, type RpgState, type Today } from './module'
import { applyNight, CAMP, campKeepsake, clearedStreets, nightReport, tonightHere, type Meeting } from './night'
import { NIGHT, NUMBERS, NUMBERS as N } from './numbers'
import { CLEAR_MIRRORS, REGION, REGION_IDS, REGIONS, squareTonight, tonight, WALL_GLASS, type RegionId } from './regions'
import { KEEPSAKES, TWISTS } from './elements'

const down = (seed = 1): RpgState => applyRpg(startRpg(), { type: 'rpg/night', order: { party: FIVE.map(one => one.id), bonds: [], seed, heroes: [...FIVE], panes: ['dream', 'tide', 'thorn'] } })
const go = (state: RpgState, ...commands: RpgCommand[]) => commands.reduce(applyRpg, state)
const first = (state: RpgState) => tonight(state.night!.order.seed, state.night!.street, state.night!.region).out.find(one => !state.night!.clear.includes(state.night!.street + ':' + one.id))!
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
    // A kind that shelters says so with who it is, not by whom.
    const acted = fight!.now.events.flatMap(event => ('by' in event ? [(event as { by: string }).by] : event.is === 'shelter' ? [event.who] : []))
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
    state = go(state, { type: 'rpg/find', raised: true, what: 'lost', at: [17, 3] })
    state = end(meet(state), 'won')
    state = end(meet(state), 'lost', now => { now.light.now = 0; for (const one of now.heroes) one.health = 0 })
    expect(state.night).toMatchObject({ street: 0, over: null, found: ['watch'] }); expect(state.night!.clear).toHaveLength(3)
    expect(state.night!.light.now).toBeGreaterThanOrEqual(NIGHT.wake); expect(Object.values(state.night!.team).every(one => one.health > 15)).toBe(true)
    expect(go(state, { type: 'rpg/cross' }).night!.street).toBe(1)
  })
  it('keeps the glass in the wall for good', () => {
    const state = go(street(down()), { type: 'rpg/find', raised: true, what: 'glass', at: [17, -3] })
    expect(state.glass).toContain(WALL_GLASS); expect(meet(state).fight!.now.panes).toContain(WALL_GLASS)
    expect(() => go(state, { type: 'rpg/find', raised: true, what: 'glass', at: [17, -3] })).toThrow('no glass')
  })
  it('ends when you go home, or when you free her, and says what you brought back', () => {
    const home = go(down(), { type: 'rpg/find', raised: true, what: 'lost', at: [9, 3] }, { type: 'rpg/home' })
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

describe('the night\'s extras (docs/night.md)', () => {
  const going = (more: Partial<RpgState>, from?: number) => applyRpg({ ...startRpg(), ...more }, { type: 'rpg/night', order: { party: FIVE.map(one => one.id), bonds: [], seed: 1, heroes: [...FIVE], panes: ['dream'] }, ...(from !== undefined && { from }) })
  it('lights a lamp you mended by day as you come into its street, and rides you to one', () => {
    const mended = going({ mended: [0, 2] })
    expect(mended.night!.lamps).toEqual([0]); expect(mended.night!.wake.street).toBe(0)
    expect(go(mended, { type: 'rpg/cross' }).night!.lamps).toEqual([0])
    // The second street's isn't mended: walk to it. The third's is lit as you come in.
    const third = go(end(meet(end(meet(go(mended, { type: 'rpg/cross' })), 'won')), 'won'), { type: 'rpg/lamp', at: [47, 0] }, { type: 'rpg/cross' })
    expect(third.night!.lamps).toEqual([0, 1, 2]); expect(third.night!.street).toBe(2)
    const ridden = going({ mended: [0, 2] }, 2)
    expect(ridden.night!.street).toBe(2); expect(ridden.night!.lamps).toEqual([2]); expect(ridden.night!.found).toEqual([])
    expect(() => going({ mended: [0] }, 1)).toThrow('ride to a lamp you\'ve mended')
  })
  it('carries three suppers down when the café packed them, each worth some Light', () => {
    const packed = going({ packed: 0 }), hungry = { ...packed, night: { ...packed.night!, light: { now: 50, most: 100 } } }
    expect(packed.night!.suppers).toBe(NIGHT.supper.carried); expect(going({}).night!.suppers).toBeUndefined()
    const fed = go(hungry, { type: 'rpg/eat' }, { type: 'rpg/eat' }, { type: 'rpg/eat' })
    expect(fed.night!.light.now).toBe(50 + 3 * NIGHT.supper.light); expect(fed.night!.suppers).toBe(0)
    expect(() => go(fed, { type: 'rpg/eat' })).toThrow('no supper left')
    expect(() => go(meet(packed), { type: 'rpg/eat' })).toThrow('not out on the streets')
  })
  it('finds the side door by a raised lantern, a different one each night, and goes round to the lamp', () => {
    expect(new Set(Array.from({ length: 30 }, (_, seed) => tonight(seed, 0).door!.join())).size).toBeGreaterThan(1)
    expect(() => go(down(), { type: 'rpg/door' })).toThrow('found a way round')
    // Only a raised lantern finds the side door, the list's thing and the wall's pane (HR3; docs/night.md).
    for (const what of ['door', 'lost', 'glass'] as const) expect(() => go(down(), { type: 'rpg/find', raised: false, what, at: tonight(1, 0).door! })).toThrow('Raise the lantern')
    const found = go(down(), { type: 'rpg/find', raised: true, what: 'door', at: tonight(1, 0).door! })
    expect(found.night!.doors).toEqual([0]); expect(() => go(found, { type: 'rpg/find', raised: true, what: 'door', at: [0, 0] })).toThrow('no way round')
    const round = go({ ...found, night: { ...found.night!, light: { now: 60, most: 100 } } }, { type: 'rpg/door' })
    expect(round.night!.lamps).toEqual([0]); expect(round.night!.light.now).toBe(60 + NIGHT.lamp.light); expect(round.night!.at).toEqual(REGION[0]!.lamp)
    expect(go(round, { type: 'rpg/cross' }).night!.street).toBe(1)
  })
  it('changes the five at a lamp: whoever stays is as she was, and whoever comes in is rested', () => {
    const lit = go(end(meet(down()), 'won', now => { for (const one of now.heroes) one.health = 9 }), { type: 'rpg/lamp', at: [43, 0] })
    const newcomer = { ...FIVE[0]!, id: 'wren' }, party = ['wren', ...FIVE.slice(1).map(one => one.id)], heroes = [newcomer, ...FIVE.slice(1)]
    expect(() => go(down(), { type: 'rpg/five', party, heroes })).toThrow('at a lamp')
    expect(() => go(lit, { type: 'rpg/five', party: [...party, 'extra'], heroes })).toThrow('One to five')
    const changed = go(lit, { type: 'rpg/five', party, heroes })
    expect(changed.night!.order.party).toEqual(party); expect(changed.night!.team['gale']).toBeUndefined()
    expect(changed.night!.team['storm']).toEqual(lit.night!.team['storm']); expect(changed.night!.team['wren']!.health).toBe(FIVE[0]!.health)
    expect(meet(go(changed, { type: 'rpg/cross' })).fight!.order.party).toEqual(party)
  })
  it('leaves a keepsake where she stood when she\'s freed: the next one you haven\'t got', () => {
    const freed = end(meet([0, 1, 2].reduce(street, down())), 'won'), home = go(freed, { type: 'rpg/leave' })
    expect(home.keepsakes).toEqual([KEEPSAKES[0]])
    expect(go({ ...freed, keepsakes: [KEEPSAKES[0]!] }, { type: 'rpg/leave' }).keepsakes).toEqual([KEEPSAKES[0], KEEPSAKES[1]])
    expect(go(go(down(), { type: 'rpg/home' }), { type: 'rpg/leave' }).keepsakes).toBeUndefined()
  })
})

describe('camp (docs/night.md)', () => {
  const lit = () => go(end(meet(end(meet(down()), 'won')), 'won'), { type: 'rpg/lamp', at: [43, 0] })
  it('works a farm good into one charm at a lamp you\'ve mended, and she has its rule until you\'re home', () => {
    const camped = go(lit(), { type: 'rpg/camp', who: 'gale', good: 'honey' })
    expect(camped.night!.camp).toEqual({ who: 'gale', good: 'honey' }); expect(camped.night!.moments).toContainEqual({ kind: 'camp', by: 'gale' })
    const { heroes } = meet(go(camped, { type: 'rpg/cross' })).fight!.order
    expect(heroes.find(one => one.id === 'gale')!.keepsakes).toEqual(['clings'])
    expect(heroes.filter(one => one.id !== 'gale').every(one => !one.keepsakes?.length)).toBe(true)
    // The night's own order is untouched: it's only hers in the fights.
    expect(camped.night!.order.heroes.find(one => one.id === 'gale')!.keepsakes).toBeUndefined()
  })
  it('gives each farm\'s goods the rule the canon gives them, and never doubles one she has', () => {
    expect(CAMP).toEqual({ market: 'tinted', hill: 'kindled', river: 'breather', works: 'footing', shore: 'clings' })
    expect(['fruit', 'tea', 'milk', 'thread', 'wool'].map(good => campKeepsake(good as never))).toEqual(['tinted', 'kindled', 'breather', 'footing', 'clings'])
    const has = applyRpg(startRpg(), { type: 'rpg/night', order: { party: FIVE.map(one => one.id), bonds: [], seed: 1, heroes: FIVE.map(one => one.id === 'gale' ? { ...one, keepsakes: ['clings'] } : one), panes: ['dream'] } })
    const again = go(end(meet(end(meet(has), 'won')), 'won'), { type: 'rpg/lamp', at: [43, 0] }, { type: 'rpg/camp', who: 'gale', good: 'honey' }, { type: 'rpg/cross' })
    expect(meet(again).fight!.order.heroes.find(one => one.id === 'gale')!.keepsakes).toEqual(['clings'])
  })
  it('is once a night, by a lamp, for one of the five, with what came in this morning', () => {
    expect(() => go(down(), { type: 'rpg/camp', who: 'gale', good: 'honey' })).toThrow('lamp')
    expect(() => go(lit(), { type: 'rpg/camp', who: 'gale', good: 'honey' }, { type: 'rpg/camp', who: 'storm', good: 'milk' })).toThrow('already')
    expect(() => go(lit(), { type: 'rpg/camp', who: 'nobody', good: 'honey' })).toThrow('one of them')
    expect(() => go(lit(), { type: 'rpg/camp', who: 'gale', good: 'gold' as never })).toThrow('this morning')
    const today: Today = { day: 4, seed: 7 }, carts = Object.values(cartsOn(today.seed, today.day)), other = (['honey', 'wool', 'asters'] as const).find(good => !carts.includes(good))!
    expect(() => playRpg(lit(), { type: 'rpg/camp', who: 'gale', good: other }, today)).toThrow('this morning')
    expect(playRpg(lit(), { type: 'rpg/camp', who: 'gale', good: carts[4]! }, today).night!.camp!.good).toBe(carts[4])
  })
})

describe('the balance of a whole night on Normal', () => {
  it('is lost by only striking, walked by care, and easier the quieter you are', () => {
    const met = nights(careful(), 40), flashed = nights(careful(), 40, () => 'flash'), caught = nights(careful(), 40, () => 'caught')
    expect(nights(strikes, 40).reach).toBe(0)
    expect(met.reach).toBeGreaterThan(0.8)
    expect(flashed.reach).toBeGreaterThanOrEqual(met.reach); expect(flashed.light).toBeGreaterThan(met.light)
    expect(caught.light).toBeLessThan(met.light)
  })
  it('starts every fight the same from the same save', () => {
    const state = meet(down(9), 'flash')
    expect(prepare(state.fight!.order)).toEqual(state.fight!.now)
  })
})

describe('the regions of the Hollow (docs/night.md, "The regions")', () => {
  const into = (region: RegionId, rank?: number, seed = 1): RpgState => applyRpg(region === 'deep' ? { ...startRpg(), mirrors: { ...CLEAR_MIRRORS } } : startRpg(), { type: 'rpg/night', region, order: { party: FIVE.map(one => one.id), bonds: [], seed, heroes: [...FIVE], panes: ['thorn'], ...(rank && { rank }) } })
  it('goes down the well into the home crossing\'s, as every night did before', () => {
    const night = down().night!
    expect(night.region).toBeUndefined(); expect(night.order.depth).toBe(1)
  })
  it('goes into a city\'s mirror at that region\'s rank, without the well\'s lamps or the ride', () => {
    const mended: RpgState = { ...startRpg(), mended: [0, 1] }, night = applyRpg(mended, { type: 'rpg/night', region: 'tide-dream', order: { party: FIVE.map(one => one.id), bonds: [], seed: 3, heroes: [...FIVE] } }).night!
    expect(night.region).toBe('tide-dream'); expect(night.order.depth).toBe(REGIONS['tide-dream'].rank); expect(night.mended).toBeUndefined(); expect(night.street).toBe(0)
    expect(() => applyRpg(mended, { type: 'rpg/night', region: 'tide-dream', from: 1, order: night.order })).toThrow('mended')
    expect(() => applyRpg(startRpg(), { type: 'rpg/night', region: 'nowhere' as RegionId, order: night.order })).toThrow('no way down')
  })
  it('makes a lantern far above a region free its lost things with a flash, and one level with it fight them (HR3, HR24)', () => {
    const above = into('well', 1 + N.rank.far), level = into('storm-steel', REGIONS['storm-steel'].rank)
    expect(meet(above, 'flash').fight).toBeUndefined(); expect(meet(above, 'flash').night!.clear).toHaveLength(1)
    expect(meet(level, 'flash').fight!.now.gap).toBe(1)
  })
  it('finds each region\'s own pane in its wall, and brings it home', () => {
    for (const region of REGION_IDS) {
      let state = street(into(region, REGIONS[region].rank))
      const { glass } = tonight(state.night!.order.seed, 1, region)
      state = go(state, { type: 'rpg/find', raised: true, what: 'glass', at: glass! })
      expect(state.glass, region).toContain(REGIONS[region].glass)
      expect(nightReport(go(state, { type: 'rpg/home' }).night!).found.map(one => one.id), region).toContain('glass:' + REGIONS[region].glass)
    }
  })
  it('can be walked end to end in every region, and freed in its heart, by somebody careful at its rank', () => {
    for (const region of REGION_IDS) {
      const got = nights(careful(), 12, undefined, {}, region)
      expect(got.reach, region).toBeGreaterThan(0.6); expect(got.heart, region).toBeGreaterThan(0)
    }
  }, 60_000)
})

describe('a city\'s mirror held by its own two covens, by night (docs/foes.md, "Who meets whom")', () => {
  /** Down into a region, through its three streets, and up to whoever holds its heart. */
  const toHeart = (state: RpgState, region: RegionId, op = false) => {
    let now = applyRpg(region === 'deep' ? { ...state, mirrors: { ...CLEAR_MIRRORS, ...state.mirrors } } : state, { type: 'rpg/night', region, ...(op && { op }), order: { party: FIVE.map(one => one.id), bonds: [], seed: 4, heroes: [...FIVE], panes: ['thorn'], rank: REGIONS[region].rank } })
    for (let n = 0; n < 3; n++) now = street(now)
    return now
  }
  /** Frees whoever holds it, and comes home. */
  const free = (state: RpgState) => go(end(meet(state), 'won'), { type: 'rpg/leave' })
  it('meets each of the ten covens in its own city\'s mirror: the Lieutenants first, the Heralds once the op is won', () => {
    const met: string[] = []
    for (const region of REGION_IDS.filter(id => REGIONS[id].covens)) {
      const [outer, inner] = REGIONS[region].covens!
      let state = startRpg()
      for (const [coven, rank, op] of [[outer, 'lieutenant', false], [inner, 'lieutenant', false], [outer, 'herald', true], [inner, 'herald', true]] as const) {
        const at = toHeart(state, region, op), fight = meet(at).fight!
        expect(fight.order.leads, `${region} ${coven} ${rank}`).toEqual([{ slot: '', coven, rank }])
        // A Dream woman puts her doubles round her, so she's the one with masks.
        expect(fight.now.foes.find(foe => foe.masks)!.masks, region).toHaveLength(rank === 'herald' ? 3 : 2)
        met.push(coven)
        state = free(at)
      }
      expect(state.mirrors?.[region]).toBe(4)
    }
    expect(new Set(met).size).toBe(10)
  })
  it('keeps her freed: with both Lieutenants freed and no op won, the heart is clear until the op', () => {
    let state = startRpg()
    for (let n = 0; n < 2; n++) state = free(toHeart(state, 'tide-dream'))
    const clear = toHeart(state, 'tide-dream')
    expect(clear.night!.holder).toBeNull(); expect(() => meet(clear)).toThrow('nobody there')
    expect(go(clear, { type: 'rpg/home' }).night!.over).toBe('home')
    expect(toHeart(state, 'tide-dream', true).night!.holder).toEqual({ slot: '', coven: 'tide', rank: 'herald' })
  })
  it('gives a pane of her own for every woman freed by night: the square\'s, a mirror\'s and the deep\'s, her coven\'s rule at 6 Light (HR29)', () => {
    expect(N.shine.hers).toBe(6)
    for (const region of ['well', 'storm-steel', 'tide-dream', 'deep'] as const) {
      const at = toHeart(startRpg(), region), coven = at.night!.holder!.coven
      // Played to the end, with her last face on and next to nothing left of her, so the next blow frees her.
      const met = meet(at), now = structuredClone(met.fight!.now) as Fight
      for (const foe of now.foes) { if (foe.masks) foe.mask = foe.masks.length - 1; foe.health = 1 }
      let state: RpgState = { ...met, fight: { ...met.fight!, now } }
      for (let n = 0; n < 40 && !state.fight!.now.over; n++) state = go(state, { type: 'rpg/move', move: strikes(state.fight!.now) })
      expect(state.fight!.now.over, region).toBe('won')
      const twist = at.night!.holder!.twist ?? dealtTwist(at.night!.order.seed, coven), pane = herPane(coven, twist)
      expect(state.glass, region).toEqual([pane])
      expect(elementOf(pane)).toBe(coven); expect(priceOf(state.fight!.now, pane), region).toBe(twist === 'hungry' ? 6 - 3 : 6)
    }
  })
  it('deals a twist to a woman who came without one from the night\'s seed and her coven, the same each time', () => {
    expect(dealtTwist(4, 'storm')).toBe(dealtTwist(4, 'storm'))
    expect(new Set(Array.from({ length: 80 }, (_, seed) => dealtTwist(seed, 'tide'))).size).toBe(TWISTS.length)
    expect(panesFreed([{ masks: [{ rule: 'frost' }], twist: 'spite' } as never], 9)).toEqual(['frost-hers-spite'])
  })
  it('is nobody yet: unnamed, so Life hears of nobody freed, until the pack names her', () => {
    const at = toHeart(startRpg(), 'gale-thorn'), won = end(meet(at), 'won')
    expect(won.night!.over).toBe('freed'); expect(nightReport(won.night!).won).toBe(true)
    expect(meet(at).fight!.now.foes.every(foe => !foe.slot)).toBe(true)
  })
  it('holds the deep with a Queen of another coven each time one\'s freed, and the well\'s square a different coven each night (docs/night.md)', () => {
    expect(() => applyRpg(startRpg(), { type: 'rpg/night', region: 'deep', order: { party: FIVE.map(one => one.id), bonds: [], seed: 4, heroes: [...FIVE] } })).toThrow('isn\'t open')
    const deep = toHeart(startRpg(), 'deep'), queen = deep.night!.holder!
    expect(queen).toMatchObject({ slot: '', rank: 'queen' }); expect(meet(deep).fight!.order.leads).toEqual([queen])
    const freed = free(deep)
    expect(freed.mirrors?.deep).toBe(1); expect(toHeart(freed, 'deep').night!.holder!.coven).not.toBe(queen.coven)
    const well = toHeart(startRpg(), 'well'), square = well.night!.holder!
    expect(square).toMatchObject({ slot: '', rank: 'lieutenant' }); expect(meet(well).fight!.order.leads).toEqual([square])
    expect(free(well).mirrors).toBeUndefined()
  })
  it('deals the well\'s square from the night\'s seed, never last night\'s coven, and a Herald from the lantern\'s tenth rank', () => {
    for (let seed = 1; seed < 60; seed++) {
      const tonight = squareTonight(seed, 1)
      expect(squareTonight(seed, 1, tonight.coven).coven).not.toBe(tonight.coven)
      expect(TWISTS).toContain(tonight.twist)
    }
    expect(new Set(Array.from({ length: 60 }, (_, seed) => squareTonight(seed, 1).coven)).size).toBeGreaterThanOrEqual(8)
    expect(squareTonight(3, NIGHT.square.herald - 1).rank).toBe('lieutenant'); expect(squareTonight(3, NIGHT.square.herald).rank).toBe('herald')
    const first = applyRpg(startRpg(), { type: 'rpg/night', order: { party: [...FIVE].map(one => one.id), bonds: [], seed: 5, heroes: [...FIVE] } })
    expect(first.lastSquare).toBe(first.night!.holder!.coven)
  })
  it('makes a thing on tonight\'s list worth more for each lamp lit before it\'s found (HR6, the run)', () => {
    const night = applyRpg(startRpg(), { type: 'rpg/night', order: { party: [...FIVE].map(one => one.id), bonds: [], seed: 1, heroes: [...FIVE] } }).night!
    const found = applyNight({ ...night, lamps: [0, 1] }, { type: 'rpg/find', raised: true, what: 'lost', at: [9, 3] })
    expect(found.finds).toEqual({ [found.found[0]!]: 2 })
    const home = applyRpg({ ...startRpg(), night: { ...found, over: 'home' } }, { type: 'rpg/leave' })
    expect(home.rank!.glow).toBe(NUMBERS.rank.gives.lost + 2 * NIGHT.run)
  })
})

describe('streets cleared by night (docs/city.md, "The night and the road come home")', () => {
  const down = () => applyRpg(startRpg(), { type: 'rpg/night', order: { party: [...FIVE].map(one => one.id), bonds: [], seed: 3, heroes: [...FIVE] } }).night!
  it('clears a street when both its lost things are sent home and its lamp is lit, and only the home crossing\'s tells the city', () => {
    const night = down(), out = tonight(night.order.seed, 0, night.region).out.map(one => `0:${one.id}`)
    expect(clearedStreets({ ...night, clear: out, lamps: [0] })).toEqual([0])
    expect(clearedStreets({ ...night, clear: out.slice(0, 1), lamps: [0] })).toEqual([])
    expect(clearedStreets({ ...night, clear: out, lamps: [] })).toEqual([])
    expect(nightReport({ ...night, clear: out, lamps: [0], over: 'home' }).cleared).toEqual([0])
    expect('cleared' in nightReport({ ...night, region: 'storm-steel', over: 'home' })).toBe(false)
  })
})

describe('a city\'s coven woman freed (docs/foes.md, "Freed")', () => {
  it('tells home who was freed, and in which city\'s mirror', () => {
    const night = down().night!, holder = { coven: 'storm', rank: 'lieutenant', slot: 'storm.outer.lieutenant-1' } as const
    expect(nightReport({ ...night, over: 'freed', region: 'storm-steel', holder } as never)).toMatchObject({ holderFreed: { region: 'storm-steel', coven: 'storm', rank: 'lieutenant', slot: holder.slot } })
    expect(nightReport({ ...night, over: 'freed' } as never)).not.toHaveProperty('holderFreed')
    expect(nightReport({ ...night, over: 'home', region: 'storm-steel', holder } as never)).not.toHaveProperty('holderFreed')
  })
})

describe('the nights that teach their own idea (the battle spec, HR32; #454)', () => {
  const night = (state: RpgState, seed = 1) => applyRpg(state, { type: 'rpg/night', order: { party: FIVE.map(one => one.id), bonds: [], seed, heroes: [...FIVE] } }).night!
  it('turns the first night\'s first lost thing away from where you come in, on the first night only', () => {
    for (let seed = 1; seed < 40; seed++) {
      const first = night(startRpg(), seed), beat = tonightHere(first).out[0]!.beat
      expect(first.teach).toBe('first'); expect(beat.to[0], `seed ${seed}`).toBeGreaterThanOrEqual(beat.from[0])
    }
    expect(night({ ...startRpg(), nightsOut: 1 }).teach).toBeUndefined()
  })
  it('counts nights out, and on the third has the first street\'s first foe asleep when you meet her', () => {
    const home = (state: RpgState) => applyRpg({ ...state, night: { ...state.night!, over: 'home' } }, { type: 'rpg/leave' })
    let state = applyRpg(startRpg(), { type: 'rpg/night', order: { party: FIVE.map(one => one.id), bonds: [], seed: 2, heroes: [...FIVE] } })
    state = home(state); expect(state.nightsOut).toBe(1)
    state = home(applyRpg(state, { type: 'rpg/night', order: { party: FIVE.map(one => one.id), bonds: [], seed: 3, heroes: [...FIVE] } })); expect(state.nightsOut).toBe(2)
    const third = applyRpg(state, { type: 'rpg/night', order: { party: FIVE.map(one => one.id), bonds: [], seed: 4, heroes: [...FIVE] } })
    expect(third.night!.teach).toBe('third')
    const met = applyRpg(third, { type: 'rpg/meet', foe: tonightHere(third.night!).out[0]!.id, how: 'met', at: [12, 0] })
    expect(met.fight!.now.foes[0]).toMatchObject({ trouble: 'dozing' }); expect(met.fight!.now.foes.slice(1).every(one => one.trouble === null)).toBe(true)
    // A save from before kept no count: once it's been down, it's past its teaching nights.
    expect(night({ ...startRpg(), downs: { a: 1 } }).teach).toBeUndefined()
  })
})
