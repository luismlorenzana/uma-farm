// The festival contests (docs/contests.md): what has to stay true, and the odds the page states.
import { describe, expect, it } from 'vitest'
import { PARTS, type Part } from '../battle/elements'
import { CONTEST, contestOn, forecast, playContest, spiritsOf, type Contest, type Entry, type Result, type Spirits } from './index'

const team = (spirits: Spirits[] = ['even', 'even', 'even', 'even', 'even']): Entry[] => PARTS.map((part, i) => ({ who: `w${i}`, part, spirits: spirits[i]! }))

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

/** Every way to seat five and place your cheer, for the player who plans. */
const orders = (items: Entry[]): Entry[][] => (items.length <= 1 ? [items] : items.flatMap((one, i) => orders(items.filter((_, j) => j !== i)).map(rest => [one, ...rest])))
function best(contest: Contest, five: Entry[], city: number): Result {
  let top: Result | undefined
  const places = city >= 3 ? [0, 1, 2, 3, 4].flatMap(a => [0, 1, 2, 3, 4].filter(b => b > a).map(b => [a, b])) : [0, 1, 2, 3, 4].map(a => [a])
  for (const seats of orders(five)) for (const cheer of places) {
    const result = playContest(contest, seats, cheer, city) as Result
    if (!top || result.wins > top.wins) top = result
  }
  return top!
}
/** Seats whoever matches each event's lean, in order, and cheers the first event: no forecast, no moods. */
function byPart(contest: Contest, five: Entry[], city: number): Result {
  const left = [...five], seats = contest.leans.map((lean: Part) => { const i = Math.max(0, left.findIndex(one => one.part === lean)); return left.splice(i, 1)[0]! })
  return playContest(contest, seats, 0, city) as Result
}
const MOODS: Spirits[] = ['up', 'up', 'even', 'even', 'even', 'down']
function odds(play: (contest: Contest, five: Entry[], city: number) => Result, city = 0, tries = 600): number {
  let won = 0
  for (let i = 0; i < tries; i++) {
    const contest = contestOn(`fair-${i % 6}`, 10 + i, i * 7919), five = team(PARTS.map((_, j) => MOODS[(i * 5 + j * 3 + (i >> 2)) % MOODS.length]!))
    if (play(contest, five, city).won) won++
  }
  return won / tries
}

describe('how hard it is (docs/contests.md)', () => {
  const plain = odds(byPart), careful = odds(best), cheered = odds(best, 3)
  if (process.env.SHOW) console.log(`CONTEST plain ${plain} careful ${careful} c1 ${odds(best, 1)} c2 ${odds(best, 2)} cheered ${cheered}`)
  it('is about a coin toss choosing by part alone, about two in three planning, and about nine in ten with the city cheering', () => {
    expect(plain).toBeGreaterThan(0.35); expect(plain).toBeLessThan(0.62)
    expect(careful).toBeGreaterThan(0.58); expect(careful).toBeLessThan(0.8)
    expect(cheered).toBeGreaterThan(0.82)
  })
})
