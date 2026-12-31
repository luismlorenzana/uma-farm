// Each coven's half of its city's mirror (docs/night.md, "The covens' halves"): whose half each street is, and every coven's rule
// in its street.
import { describe, expect, it } from 'vitest'
import { FIVE } from '../sim/five'
import { ELEMENTS } from './elements'
import { gusts, halfOf, heatHere, inSpotlight, intoTheWind, priceHere, reachHere, rootsOf, spotlightAt, struck, tideTurned, frozen, withers } from './halves'
import { beginNight, planTonight, applyNight, tonightHere, type Night } from './night'
import { HALVES, NIGHT, NUMBERS } from './numbers'
import { holderOf, REGION_IDS, REGIONS, tonight, type RegionId } from './regions'
import { push, sees, type Spot, type StreetPlan } from './streets'

const MIRRORS = REGION_IDS.filter(id => REGIONS[id].covens)
/** A night in a region, on one of its streets, with whoever holds its heart tonight. */
const on = (region: RegionId, street: number, freed = 0): Night => ({ ...beginNight({ party: FIVE.map(one => one.id), bonds: [], seed: 6, heroes: [...FIVE] }, {}, region, holderOf(region, freed)), street })
/** Every half step you could take from the way in reaches this spot. */
function reaches(plan: StreetPlan, spot: Spot): boolean {
  const seen = new Set<string>(), queue: Spot[] = [[1.4, 0.4]], key = ([x, z]: Spot) => Math.round(x * 2) + ',' + Math.round(z * 2)
  while (queue.length) {
    const [x, z] = queue.pop()!
    for (const [dx, dz] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]] as const) { const to = push(plan, x + dx, z + dz); if (Math.hypot(to[0] - x, to[1] - z) < 0.9 && !seen.has(key(to))) { seen.add(key(to)); queue.push(to) } }
  }
  return [...seen].some(one => { const [a, b] = one.split(',').map(n => Number(n) / 2) as [number, number]; return Math.hypot(a - spot[0], b - spot[1]) < 1 })
}

describe('whose half a street is', () => {
  it('gives a mirror\'s first street to its outer coven, its second to its inner, and its third to whoever holds the heart', () => {
    for (const region of MIRRORS) {
      const [outer, inner] = REGIONS[region].covens!
      expect([0, 1, 2, 3].map(street => halfOf(on(region, street)))).toEqual([outer, inner, outer, null])
      // The inner coven's Lieutenant holds it once the outer's is freed; nobody, once both are, and then it's the inner's ground.
      expect(halfOf(on(region, 2, 1))).toBe(inner); expect(halfOf(on(region, 2, 2))).toBe(inner)
    }
    expect(halfOf(on('well', 0))).toBeNull(); expect(halfOf(on('deep', 1))).toBeNull()
  })
  it('lets every one of the ten covens play its half in its own city\'s mirror', () => {
    const played = new Set(MIRRORS.flatMap(region => [0, 1, 2].map(street => halfOf(on(region, street)))))
    expect([...played].sort()).toEqual([...ELEMENTS].sort())
  })
})

describe('each coven\'s rule in its street', () => {
  it('Storm: lightning on a lantern held up too long, which costs Light', () => {
    expect(struck(HALVES.storm.hold - 0.1)).toBe(false); expect(struck(HALVES.storm.hold)).toBe(true)
    const night = on('storm-steel', 0), hit = applyNight(night, { type: 'rpg/struck' })
    expect(hit.light.now).toBe(night.light.now - HALVES.storm.light)
    expect(() => applyNight(on('storm-steel', 1), { type: 'rpg/struck' })).toThrow('no lightning')
  })
  it('Shade: the lantern only reaches half as far', () => {
    expect(reachHere('shade', NUMBERS.streets.reach.raised)).toBe(NUMBERS.streets.reach.raised * HALVES.shade.reach); expect(reachHere('storm', 6)).toBe(6)
  })
  it('Steel: a find or a lamp costs Light, and only here', () => {
    const night = on('storm-steel', 1), what = tonightHere(night)
    expect(priceHere('steel')).toBe(HALVES.steel.price); expect(priceHere('storm')).toBe(0)
    expect(applyNight(night, { type: 'rpg/find', raised: true, what: 'lost', at: what.find!.at }).light.now).toBe(night.light.now - HALVES.steel.price)
    const lamp = applyNight({ ...night, light: { now: 50, most: 100 } }, { type: 'rpg/lamp', at: [40, 0] })
    expect(lamp.light.now).toBe(50 + NIGHT.lamp.light - HALVES.steel.price)
    const free = on('storm-steel', 0)
    expect(applyNight(free, { type: 'rpg/find', raised: true, what: 'lost', at: tonightHere(free).find!.at }).light.now).toBe(free.light.now)
  })
  it('Tide: it turns every so often, and every beat runs the other way', () => {
    expect([0, HALVES.tide.every - 0.1, HALVES.tide.every, HALVES.tide.every * 2].map(tideTurned)).toEqual([false, false, true, false])
  })
  it('Dream: a flash on one of its reflections is wasted Light', () => {
    const night = on('tide-dream', 1)
    expect(applyNight(night, { type: 'rpg/wasted' }).light.now).toBe(night.light.now - NIGHT.flash)
    expect(() => applyNight(on('tide-dream', 0), { type: 'rpg/wasted' })).toThrow('nothing to flash')
  })
  it('Flame: the street heats the longer you\'re in it, and they notice you from further', () => {
    expect([0, HALVES.flame.every - 1, HALVES.flame.every, HALVES.flame.every * 2 + 1].map(heatHere)).toEqual([0, 0, HALVES.flame.step, HALVES.flame.step * 2])
    const open: StreetPlan = { id: 'x', length: 60, props: [], beats: [], out: 0, fights: [], finds: [] }, one = { x: 20, z: 0, dx: -1, dz: 0, mood: 'stroll' as const, t: 0, leg: 0 as const }
    const you = { x: 20 - NUMBERS.streets.notice.lowered - 0.5, z: 0, dx: 0, dz: 0, raised: false }
    expect(sees(open, one, you)).toBe(false); expect(sees(open, one, you, heatHere(HALVES.flame.every))).toBe(true)
  })
  it('Radiance: a spotlight sweeps the street there and back, and standing in it is seen', () => {
    expect(spotlightAt(0, 40)).toBe(0); expect(spotlightAt(HALVES.radiance.sweep, 40)).toBe(40); expect(spotlightAt(HALVES.radiance.sweep * 1.5, 40)).toBe(20)
    expect(inSpotlight(20, HALVES.radiance.sweep / 2, 40)).toBe(true); expect(inSpotlight(5, HALVES.radiance.sweep / 2, 40)).toBe(false)
  })
  it('Frost: stand still too long and you freeze', () => {
    expect(frozen(HALVES.frost.still - 0.1)).toBe(false); expect(frozen(HALVES.frost.still)).toBe(true)
  })
  it('Gale: a gust every so often, and walking back into the wind is slow', () => {
    expect([0, HALVES.gale.every, HALVES.gale.every * 3 + 1].map(gusts)).toEqual([0, 1, 3]); expect(intoTheWind(-1)).toBe(HALVES.gale.against); expect(intoTheWind(1)).toBe(1)
  })
  it('Thorn: roots close its side door and grow across its lanes, and a raised lantern beside one withers it', () => {
    const region = 'gale-thorn', street = 1, night = on(region, street)
    expect(halfOf(night)).toBe('thorn')
    expect(tonight(6, street, region).door).not.toBeNull(); expect(tonightHere(night).door).toBeNull()
    expect(() => applyNight(night, { type: 'rpg/find', raised: true, what: 'door', at: [20, -3] })).toThrow('no way round')
    const plan = planTonight(night), roots = rootsOf(REGIONS[region].streets[street]!)
    expect(plan.props.filter(one => one.kind === 'bramble')).toHaveLength(roots.length)
    expect(withers(roots[0]!, [roots[0]![0] + 1, roots[0]![1]])).toBe(true); expect(withers(roots[0]!, [roots[0]![0] + 3, roots[0]![1]])).toBe(false)
    const after = applyNight(night, { type: 'rpg/wither', root: 0 })
    expect(planTonight(after).props.filter(one => one.kind === 'bramble')).toHaveLength(roots.length - 1)
    expect(() => applyNight(after, { type: 'rpg/wither', root: 0 })).toThrow('no root')
    expect(() => applyNight(on(region, 0), { type: 'rpg/wither', root: 0 })).toThrow('no root')
  })
})

it('can still walk every street of every half to its lamp, roots and all', () => {
  for (const region of MIRRORS) for (const street of [0, 1, 2]) {
    const plan = planTonight(on(region, street))
    expect(reaches(plan, plan.lamp!), `${region} ${street}`).toBe(true)
  }
})
