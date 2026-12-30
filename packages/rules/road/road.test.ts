// The road (docs/night.md, "The road"): a bout by day, and the base.
import { describe, expect, it } from 'vitest'
import { MOODS } from '../battle/elements'
import { again, answer, applyRoad, bout, BOUTS, facing, fixed, isStreet, kindOf, KINDS, LEANS, over, whisper, won, type Bout } from './index'

const street = 'home/sample-town/street-1'
/** Answers every round the way it wants, or every round wrong. */
const play = (now: Bout, right: boolean, five = ['a', 'b', 'c', 'd', 'e']) => five.reduce((was, who) => (over(was) ? was : answer(was, who, right ? whisper(facing(was)!) : MOODS[facing(was)!] === 'kind' ? 'plain' : 'kind')), now)

describe('a bout by day', () => {
  it('is how a city\'s streets are fought, and nothing else', () => {
    expect(isStreet(`${street}/road`)).toBe(true); expect(isStreet('home/sample-town/street-2/objective')).toBe(true)
    expect(isStreet('home/sample-town/op/objective')).toBe(false); expect(isStreet('party/1/strike/road')).toBe(false)
  })
  it('is three rounds on the way and five at the street\'s public face, won by reading the room', () => {
    const road = bout(`${street}/road`, 1), face = bout(`${street}/objective`, 1)
    expect([road.moods.length, road.win, road.kind]).toEqual([BOUTS.road.rounds, 2, null])
    expect([face.moods.length, face.win, face.kind]).toEqual([5, 3, kindOf(street)])
    expect(over(play(road, true))).toBe('won'); expect(over(play(face, true))).toBe('won')
    expect(over(play(road, false))).toBe('lost'); expect(won(play(road, false))).toBe(0)
  })
  it('lets each of the five answer once, and ends as soon as it\'s decided', () => {
    const one = answer(bout(`${street}/road`, 3), 'a', 'kind')
    expect(() => answer(one, 'a', 'kind')).toThrow('had her say')
    const done = play(bout(`${street}/road`, 3), true)
    expect(done.said).toHaveLength(2); expect(facing(done)).toBeNull(); expect(() => answer(done, 'e', 'kind')).toThrow('over')
  })
  it('leans on its two moods, twice as often as either other', () => {
    const counts = new Map<string, number>()
    for (let seed = 0; seed < 600; seed++) for (const mood of bout(`${street}/objective`, seed).moods) counts.set(mood, (counts.get(mood) ?? 0) + 1)
    const [a, b] = LEANS[kindOf(street)], leaned = (counts.get(a) ?? 0) + (counts.get(b) ?? 0), all = [...counts.values()].reduce((x, y) => x + y)
    expect(leaned / all).toBeGreaterThan(0.6); expect(leaned / all).toBeLessThan(0.73)
  })
  it('gives each street one of the canon\'s six faces, always the same one', () => {
    const faces = new Set(Array.from({ length: 40 }, (_, i) => kindOf(`home/city-${i}/street-${(i % 2) + 1}`)))
    expect([...faces].every((one) => KINDS.includes(one))).toBe(true); expect(faces.size).toBeGreaterThan(3)
    expect(bout(`${street}/objective`, 9)).toEqual(bout(`${street}/objective`, 9))
  })
  it('starts again at once when it\'s lost, in other moods', () => {
    const lost = play(bout(`${street}/objective`, 4), false), next = again(lost)
    expect(next.said).toEqual([]); expect(next.id).toBe(lost.id); expect(next.moods).not.toEqual(lost.moods)
  })
})

describe('a trip, and the base', () => {
  it('runs from the train there to the train home', () => {
    const there = applyRoad({}, { type: 'road/go', city: 'sample-town' })
    expect(there.trip).toBe('sample-town'); expect(applyRoad(there, { type: 'road/home' })).toEqual({})
    expect(() => applyRoad({}, { type: 'road/home' })).toThrow('home already')
  })
  it('fixes the base up a job at a time, on a trip there, and opens its business when all three are done', () => {
    let state = applyRoad({}, { type: 'road/go', city: 'sample-town' })
    expect(() => applyRoad({}, { type: 'road/job', city: 'sample-town', job: 'weather' })).toThrow('Take the train')
    for (const job of ['home', 'weather'] as const) state = applyRoad(state, { type: 'road/job', city: 'sample-town', job })
    expect(fixed(state, 'sample-town')).toBe(false); expect(() => applyRoad(state, { type: 'road/job', city: 'sample-town', job: 'home' })).toThrow('done already')
    state = applyRoad(state, { type: 'road/job', city: 'sample-town', job: 'business' })
    expect(fixed(state, 'sample-town')).toBe(true); expect(state.jobs).toEqual({ 'sample-town': ['home', 'weather', 'business'] })
  })
})
