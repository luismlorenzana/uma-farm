// The city's facilities (docs/city.md, "Facilities"): who may be asked, her days on and off, the draw at the day's end, dark when
// the grid's short, and an effect only while active.
import { describe, expect, it } from 'vitest'
import { startCity, type City, type Project } from './city'
import { activeOf, darkOf, drawOf, FACILITY, facilitiesOf, keeperOf, levels, lightUp, lookAfter, onDuty, postOf, restingAt, thank } from './facilities'
import { resting } from './upkeep'

const SEED = 5
/** A city with two open public works in the market (suppers, camp), one waiting for its vote, and her own kitchen in the river. */
const works = (rank: 1 | 2 | 3, choice: 0 | 1): Project => ({ id: `works/market/${rank}`, quarter: 'market', rank, choice, step: 'open', since: 1 })
const city = (): City => ({ ...startCity(), projects: [works(1, 0), works(2, 0), { id: 'works/hill/1', quarter: 'hill', rank: 1, step: 'vote', since: 1 }, { id: 'hers/kai', quarter: 'river', her: 'kai', kind: 'kitchen', step: 'open', since: 1 }] })
const asked = (her = 'ana', facility = 'works/market/1', day = 10): City => lookAfter(city(), facility, her, 'market', true, day) as City

describe('who looks after a facility', () => {
  it('counts every open project, a public work or hers, and nothing still on its way', () => {
    expect(facilitiesOf(city()).map((one) => one.id)).toEqual(['works/market/1', 'works/market/2', 'hers/kai'])
  })
  it('has her keep her own project herself, and nobody keep a public work until somebody says yes', () => {
    const [first, , hers] = facilitiesOf(city())
    expect(keeperOf(city(), hers!)).toBe('kai'); expect(keeperOf(city(), first!)).toBeUndefined()
  })
  it('says yes from Friend, and not before', () => {
    expect(lookAfter(city(), 'works/market/1', 'ana', 'market', false, 10)).toMatch(/friends/)
    const yes = asked()
    expect(yes.posts).toEqual({ 'works/market/1': { her: 'ana', since: 11 } }); expect(postOf(yes, 'ana')?.id).toBe('works/market/1')
  })
  it('asks only near her project, one woman to a facility and one facility to a woman, and never for somebody\'s own', () => {
    expect(lookAfter(city(), 'works/market/1', 'ana', 'shore', true, 10)).toMatch(/near her/)
    expect(lookAfter(asked(), 'works/market/1', 'bea', 'market', true, 10)).toMatch(/already/)
    expect(lookAfter(asked(), 'works/market/2', 'ana', 'market', true, 10)).toMatch(/one already/)
    expect(lookAfter(city(), 'hers/kai', 'ana', 'river', true, 10)).toMatch(/somebody else/)
    expect(lookAfter(city(), 'works/hill/1', 'ana', 'hill', true, 10)).toMatch(/nothing open/)
  })
  it('lets her stop whenever you thank her, at once, with its effect gone that day', () => {
    const lit = lightUp(asked(), 11, SEED, 20).city
    expect(activeOf(lit, 11).map((one) => one.id)).toContain('works/market/1')
    const thanked = thank(lit, 'works/market/1') as City
    expect(thanked.posts).toEqual({}); expect(activeOf(thanked, 11).map((one) => one.id)).not.toContain('works/market/1')
    expect(thank(thanked, 'works/market/1')).toMatch(/Nobody/)
  })
})

describe('her days', () => {
  it('starts the morning after she says yes, works three days, rests the fourth, and starts again', () => {
    const kept = asked(), work = facilitiesOf(kept)[0]!
    expect([10, 11, 12, 13, 14, 15, 16, 17, 18].map((day) => onDuty(kept, work, day, SEED))).toEqual([false, true, true, true, false, true, true, true, false])
    expect(restingAt(kept, work, 14, SEED)).toBe(true); expect(FACILITY.on + FACILITY.off).toBe(4)
  })
  it('keeps her own project six days a week, resting on her own day', () => {
    const hers = facilitiesOf(city())[2]!, week = Array.from({ length: 7 }, (_, i) => 20 + i)
    expect(week.filter((day) => !onDuty(city(), hers, day, SEED))).toEqual(week.filter((day) => resting('kai', day, SEED)))
    expect(week.filter((day) => !onDuty(city(), hers, day, SEED))).toHaveLength(1)
  })
})

describe('power at the day\'s end', () => {
  /** Both market works kept from day 11, and her kitchen. */
  const working = (): City => ({ ...asked(), posts: { ...asked().posts, 'works/market/2': { her: 'bea', since: 11 } } })
  const day = Array.from({ length: 3 }, (_, i) => 11 + i).find((d) => !resting('kai', d, SEED))!
  it('draws a unit for each public work on duty the next day, nothing for her own, and lights what it pays', () => {
    const { city: lit, draw } = lightUp(working(), day, SEED, 20)
    expect(draw).toBe(2 * FACILITY.draw); expect(drawOf(facilitiesOf(lit)[2]!)).toBe(0); expect(activeOf(lit, day).map((one) => one.id)).toEqual(['works/market/1', 'works/market/2', 'hers/kai'])
    expect(darkOf(lit, day, SEED)).toEqual([])
  })
  it('draws nothing for a facility nobody keeps or whose keeper rests', () => {
    expect(lightUp(city(), 14, SEED, 20).draw).toBe(0)
    expect(lightUp(asked(), 14, SEED, 20).city.lit!.ids).not.toContain('works/market/1')
  })
  it('goes dark when the grid is short, the latest to open first, and lights again once the power\'s back; her own never does', () => {
    const short = lightUp(working(), day, SEED, 1)
    expect(short.draw).toBe(1); expect(activeOf(short.city, day).map((one) => one.id)).toEqual(['works/market/1', 'hers/kai'])
    expect(darkOf(short.city, day, SEED).map((one) => one.id)).toEqual(['works/market/2'])
    expect(activeOf(lightUp(working(), day, SEED, 0).city, day).map((one) => one.id)).toEqual(['hers/kai'])
    const back = lightUp(short.city, day + 1, SEED, 20)
    expect(darkOf(back.city, day + 1, SEED)).toEqual([])
  })
  it('lights them all when there\'s no grid to read, and draws nothing', () => {
    expect(lightUp(working(), day, SEED, undefined)).toMatchObject({ draw: 0, city: { lit: { day, ids: ['works/market/1', 'works/market/2', 'hers/kai'] } } })
  })
})

describe('an effect only while active', () => {
  it('gives nothing from a public work nobody keeps, and its effect once she does and the grid pays', () => {
    expect(levels(lightUp(city(), 11, SEED, 20).city, 11).suppers).toBe(resting('kai', 11, SEED) ? 0 : 1)
    const lit = lightUp(asked(), 11, SEED, 20).city
    expect(levels(lit, 11).suppers).toBe(resting('kai', 11, SEED) ? 1 : 2)
  })
  it('gives nothing on her rest day, nor while it\'s dark, nor on a day the day\'s end never paid', () => {
    const kept = asked()
    expect(levels(lightUp(kept, 14, SEED, 20).city, 14).suppers).toBe(resting('kai', 14, SEED) ? 0 : 1)
    expect(levels(lightUp(kept, 11, SEED, 0).city, 11).suppers).toBe(resting('kai', 11, SEED) ? 0 : 1)
    expect(levels(lightUp(kept, 11, SEED, 20).city, 12).suppers).toBe(0)
  })
})
