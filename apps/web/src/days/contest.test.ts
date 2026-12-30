// docs/contests.md. A festival day's contest through the shipped Life handlers, with an invented team of five.
import type { World } from '@luismlorenzana/uma-engine'
import { calendarOf, keepCalendar, MAPS, moodOf, skyOf, STRANGER, type LifeCommand } from '@luismlorenzana/uma-life'
import { PARTS } from '@farm/rules/battle'
import { contestOn, playContest, spiritsOf, type Result } from '@farm/rules/contest'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cityOf, CONTEST_STALL, contestToday, farmLife, type Enter, type Town } from './projects'

const five = ['a', 'b', 'c', 'd', 'e']
const story = (played: string[]) => ({ played: played.map(scene => ({ scene })) })
const worldWith = (played: string[]): World => ({ game: 'farm', random: () => () => .32, read: (id: string) => (id === 'story' ? story(played) : undefined) }) as unknown as World
const chatted = worldWith(['party/4/chat/scene'])
const start = (): Town => ({
  ...farmLife.start(chatted),
  cast: Object.fromEntries(five.map(id => [id, { party: 4, area: MAPS.farm.areas[0]!.id }])),
  bonds: Object.fromEntries(five.map(id => [id, { ...STRANGER, tier: 'friend' as const }])),
}) as Town
const play = (state: Town, world: World, ...commands: (LifeCommand | Enter)[]) => commands.reduce((s, command) => farmLife.apply(s, command as never, world).state as Town, state)
const seats = (): Enter['seats'] => five.map((who, i) => ({ who, part: PARTS[i]! }))

describe('the festival contest', () => {
  const plain = calendarOf('farm')
  beforeEach(() => keepCalendar('farm', { ...plain, festivals: [{ id: 'spring-fair', name: 'Spring', season: 0, day: 1 }, { id: 'winter-fair', name: 'Winter', season: 3, day: 2 }] }))
  afterEach(() => keepCalendar('farm', plain))

  it('is there at a festival\'s first stop with five of a team whose party chat you\'ve had, and never at the winter one', () => {
    const there = play(start(), chatted, { type: 'life/festival', with: five })
    expect(contestToday(there, story(['party/4/chat/scene']) as never)?.festival).toBe('spring-fair')
    expect(contestToday(there, story([]) as never)).toBeUndefined()
    expect(contestToday(play(start(), chatted, { type: 'life/festival', with: ['a'] }), story(['party/4/chat/scene']) as never)).toBeUndefined()
    const winter = { ...start(), day: 90 + 2 } as Town
    expect(contestToday(play(winter, chatted, { type: 'life/festival', with: five }), story(['party/4/chat/scene']) as never)).toBeUndefined()
  })
  it('plays by the rules, takes the contest stop, and gives each of the five a moment, with nothing taken if it\'s lost', () => {
    const there = play(start(), chatted, { type: 'life/festival', with: five })
    const contest = contestOn('spring-fair', 1, there.seed), expected = playContest(contest, seats().map(one => ({ ...one, spirits: spiritsOf(moodOf(skyOf(there, 'farm'), one.who, 1)) })), [0]) as Result
    const after = play(there, chatted, { type: 'life/contest', seats: seats(), cheer: [0] })
    expect(after.fair?.stops).toEqual([{ stall: CONTEST_STALL }])
    expect(after.contests?.[1]).toMatchObject({ festival: 'spring-fair', with: five })
    expect(after.contests?.[1]).toMatchObject({ won: expected.won, wins: expected.wins })
    expect(after.toTalkAbout.filter(one => one.kind.startsWith('contest')).map(one => one.by)).toEqual(five)
    expect(after.bonds).toEqual(there.bonds)
    const gain = after.contests![1]!.won ? 1 : 0
    expect(cityOf(after).standing.market).toBe(cityOf(there).standing.market + gain)
    expect(() => play(after, chatted, { type: 'life/contest', seats: seats(), cheer: [0] })).toThrow()
  })
  it('refuses a seat for somebody who didn\'t come, two events for one, and a contest with no festival', () => {
    const there = play(start(), chatted, { type: 'life/festival', with: five })
    expect(() => play(there, chatted, { type: 'life/contest', seats: [...seats().slice(0, 4), { who: 'z', part: 'trickster' }], cheer: [] })).toThrow()
    expect(() => play(there, chatted, { type: 'life/contest', seats: [...seats().slice(0, 4), seats()[0]!], cheer: [] })).toThrow()
    expect(() => play(start(), chatted, { type: 'life/contest', seats: seats(), cheer: [] })).toThrow()
  })
})
