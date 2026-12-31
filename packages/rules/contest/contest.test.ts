// The festival contests (docs/contests.md): what has to stay true, and the odds the page states.
import { describe, expect, it } from 'vitest'
import { best, byPart, contestOdds, team } from '../sim/bigger'
import { cheersOf, CONTEST, cityCheer, contestOn, forecast, playContest, spiritsOf, type Contest, type Result } from './index'
import { levels, startCity } from '../world/city'


describe('a contest', () => {
  it('is the same contest for the same festival, day and save, with one part leaning twice and one not at all', () => {
    const one = contestOn('spring', 22, 7), again = contestOn('spring', 22, 7)
    expect(one).toEqual(again); expect(one.leans).toHaveLength(5); expect(new Set(one.leans).size).toBe(4)
    expect(one.clubs[0]).not.toBe(one.clubs[1])
    for (const club of one.scores) for (const n of club) { expect(n).toBeGreaterThanOrEqual(CONTEST.clubs.low); expect(n).toBeLessThanOrEqual(CONTEST.clubs.high) }
    expect(contestOn('spring', 22, 7, 2).scores[0][0]).toBe(one.scores[0][0]! + 2 * CONTEST.clubs.yearly)
  })
  it('takes the pack\'s order of leans when it has one', () => {
    expect(contestOn('spring', 22, 7, 0, ['guard', 'guard', 'guard', 'support', 'striker']).leans).toEqual(['guard', 'guard', 'guard', 'support', 'striker'])
  })
  it('scores the lean, her day, the hand-off and the cheer, and a tie wins nothing', () => {
    const contest: Contest = { festival: 'x', day: 1, leans: ['striker', 'guard', 'blaster', 'support', 'striker'], clubs: ['market', 'hill'], scores: [[3, 3, 9, 3, 3], [1, 1, 1, 1, 1]] }
    const seats = team(['up', 'even', 'even', 'down', 'even'])
    const result = playContest(contest, seats, 3) as Result
    expect(forecast(contest)).toEqual([3, 3, 9, 3, 3])
    expect(result.events.map(one => one.yours)).toEqual([2 + 2 + 1, 2 + 2 + 1, 2 + 2 + 2, 2 + 2 - 1 + 0 + 2, 2 + 1])
    expect(result.events.map(one => one.won)).toEqual([true, true, false, true, false])
    expect(result.won).toBe(true)
    expect((playContest({ ...contest, scores: [[4, 9, 9, 9, 9], [1, 1, 1, 1, 1]] }, team(), null) as Result).events[0]!.won).toBe(false)
  })
  it('refuses anybody taking two events, and a cheer on no event', () => {
    expect(playContest(contestOn('x', 1, 1), [...team().slice(0, 4), team()[0]!], null)).toBe('Everybody takes one event.')
    expect(playContest(contestOn('x', 1, 1), team(), 5)).toBe('There\'s no such event.')
  })
  it('reads her day from Life\'s mood', () => {
    expect(['fired-up', 'sunny', 'worn-out', 'soft', undefined].map(spiritsOf)).toEqual(['up', 'up', 'down', 'even', 'even'])
  })
})

describe('the page\'s numbers (docs/contests.md, "An event" and "Cheap to change")', () => {
  const even = (leans: Contest['leans'], scores: number[]): Contest => ({ festival: 'x', day: 1, leans, clubs: ['market', 'hill'], scores: [scores, scores.map(() => 0)] })
  it('pins the knobs the page names', () => {
    expect(CONTEST).toEqual({ events: 5, score: { base: 2, lean: 2, mood: 1 }, handoff: { step: 1, most: 3 }, cheer: 2, second: 1, clubs: { low: 2, high: 6, yearly: 1 }, wins: 3 })
  })
  it('hands off a point for each win in a row, up to 3', () => {
    const result = playContest(even(['striker', 'guard', 'blaster', 'support', 'trickster'], [1, 1, 1, 1, 1]), team(), null) as Result
    expect(result.events.map(one => one.handoff)).toEqual([0, 1, 2, 3, 3])
  })
  it('wins nothing on a tie, and the tie breaks the run', () => {
    // The second event is a tie at 5: no win, and the third starts with no hand-off.
    const result = playContest(even(['striker', 'guard', 'blaster', 'support', 'trickster'], [1, 5, 1, 1, 1]), team(), null) as Result
    expect(result.events.map(one => [one.yours, one.won, one.handoff])).toEqual([[4, true, 0], [5, false, 1], [4, true, 0], [5, true, 1], [6, true, 2]])
  })
  it('gives your cheer 2, 3 and 4 by the city\'s level, and a second cheer of 1 at its third', () => {
    expect([0, 1, 2, 3].map(cheersOf)).toEqual([{ count: 1, loud: 2 }, { count: 1, loud: 3 }, { count: 1, loud: 4 }, { count: 2, loud: 4 }])
    const plain = even(['striker', 'striker', 'striker', 'striker', 'striker'], [9, 9, 9, 9, 9]), yours = (cheer: number[], city: number) => (playContest(plain, team(), cheer, city) as Result).events.map(one => one.yours)
    expect(yours([2], 0)[2]).toBe(2 + 2); expect(yours([2], 1)[2]).toBe(2 + 3); expect(yours([2], 2)[2]).toBe(2 + 4)
    expect(yours([2, 4], 3)).toEqual([4, 2, 2 + 4, 2, 2 + 1])
    expect(playContest(plain, team(), [2, 4], 2)).toBe('There\'s no such event.')
  })
  it('deals each club\'s score from 2 to 6, a point more each year after the first', () => {
    const seen = new Set<number>()
    for (let day = 1; day <= 120; day++) for (const club of contestOn('fair', day, 3).scores) for (const n of club) seen.add(n)
    expect([...seen].sort()).toEqual([2, 3, 4, 5, 6])
    for (const year of [1, 2, 5]) expect(contestOn('fair', 9, 3, year).scores).toEqual(contestOn('fair', 9, 3).scores.map(club => club.map(n => n + year)))
  })
  it('has no city\'s cheer while the budget\'s short, whatever the city\'s level', () => {
    const city = { ...startCity(), projects: [0, 1, 2].map(n => ({ id: `cheer-${n}`, quarter: 'market' as const, kind: 'show' as const, step: 'open' as const, since: 1 })) }
    expect(levels(city).cheer).toBe(3)
    expect(cityCheer(city, { have: { budget: 4 }, short: {} })).toBe(3)
    expect(cityCheer(city, { have: { budget: 0 }, short: { budget: 2 } })).toBe(0)
    expect(cityCheer(undefined, undefined)).toBe(0)
  })
})

describe('how hard it is (docs/contests.md)', () => {
  const plain = contestOdds(byPart), careful = contestOdds(best), cheered = contestOdds(best, 3)
  if (process.env.SHOW) console.log(`CONTEST plain ${plain} careful ${careful} c1 ${contestOdds(best, 1)} c2 ${contestOdds(best, 2)} cheered ${cheered}`)
  // Each row of the page's table, within 4 points, on 600 festivals.
  it.each([['seating by knack and cheering the first', () => plain, 0.38], ['planning every seating and cheer', () => careful, 0.65], ['planning, with the city\'s cheer at its first level', () => contestOdds(best, 1), 0.7],
    ['at its second level', () => contestOdds(best, 2), 0.73], ['at its third, with a second cheer', () => cheered, 0.9]] as const)('wins %s about as often as the page says', (_, odds, page) => {
    expect(Math.abs(odds() - page)).toBeLessThanOrEqual(0.04)
  })
})
