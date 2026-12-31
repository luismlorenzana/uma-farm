// docs/contests.md. A festival day's contest through the shipped Life handlers, with an invented team of five.
import type { World } from '@luismlorenzana/uma-engine'
import { calendarOf, keepCalendar, MAPS, moodOf, skyOf, STRANGER, type LifeCommand } from '@luismlorenzana/uma-life'
import { PARTS } from '@farm/rules/battle'
import { cityCheer, contestOn, playContest, spiritsOf, type Result } from '@farm/rules/contest'
import { rpg, startRpg, type RpgState } from '@farm/rules/battle'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cityOf, CONTEST_STALL, contestToday, farmLife, isLanternNight, type Enter, type Town } from './projects'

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

  it('is there at a festival\'s first stop with five of a team whose party chat you\'ve had, and never on lantern night', () => {
    const there = play(start(), chatted, { type: 'life/festival', with: five })
    expect(contestToday(there, story(['party/4/chat/scene']) as never)?.festival).toBe('spring-fair')
    expect(contestToday(there, story([]) as never)).toBeUndefined()
    expect(contestToday(play(start(), chatted, { type: 'life/festival', with: ['a'] }), story(['party/4/chat/scene']) as never)).toBeUndefined()
    const winter = { ...start(), day: 90 + 2 } as Town
    expect(isLanternNight(winter)).toBe(true)
    expect(contestToday(play(winter, chatted, { type: 'life/festival', with: five }), story(['party/4/chat/scene']) as never)).toBeUndefined()
    // A smaller day the save keeps in winter isn't lantern night: it has its contest.
    const small = { ...start(), day: 90 + 5, days: [{ id: 'snow-day', name: 'Snow', season: 3, day: 5, small: true as const }] } as Town
    expect(isLanternNight(small)).toBe(false)
    expect(contestToday(play(small, chatted, { type: 'life/festival', with: five }), story(['party/4/chat/scene']) as never)?.festival).toBe('snow-day')
  })
  it('plays the same contest the screen does with the budget short: no city\'s cheer, so one cheer and the plain score', () => {
    const projects = [0, 1, 2].map(n => ({ id: `cheer-${n}`, quarter: 'market' as const, kind: 'show' as const, step: 'open' as const, since: 1 }))
    const there = { ...play(start(), chatted, { type: 'life/festival', with: five }), city: { ...cityOf({ day: 1 }), projects } } as Town
    const short = { have: { budget: 0 }, short: { budget: 3 } }, shortWorld = { ...chatted, read: (id: string) => (id === 'stores' ? short : chatted.read(id)) } as World
    // The screen asks the rules the same question.
    expect(cityCheer(there.city, short)).toBe(0); expect(cityCheer(there.city, undefined)).toBe(3)
    expect(() => play(there, shortWorld, { type: 'life/contest', seats: seats(), cheer: [0, 2] })).toThrow('no such event')
    const contest = contestOn('spring-fair', 1, there.seed), plain = playContest(contest, seats().map(one => ({ ...one, spirits: spiritsOf(moodOf(skyOf(there, 'farm'), one.who, 1)) })), [0], 0) as Result
    expect(play(there, shortWorld, { type: 'life/contest', seats: seats(), cheer: [0] }).contests?.[1]).toMatchObject({ won: plain.won, wins: plain.wins, events: plain.events })
  })
  it('makes the prize with the win, in the same command, so it\'s there after a reload, and keeps the board the screen shows', () => {
    // The city's cheer at its third level, and a save whose festival a good seating can win.
    const projects = [0, 1, 2].map(n => ({ id: `cheer-${n}`, quarter: 'market' as const, kind: 'show' as const, step: 'open' as const, since: 1 }))
    const orders = (left: string[]): string[][] => (left.length ? left.flatMap((one, i) => orders([...left.slice(0, i), ...left.slice(i + 1)]).map(rest => [one, ...rest])) : [[]])
    const pairs = [0, 1, 2, 3, 4].flatMap(a => [0, 1, 2, 3, 4].filter(b => b !== a).map(b => [a, b])), part = Object.fromEntries(seats().map(one => [one.who, one.part]))
    const found = Array.from({ length: 40 }, (_, seed) => {
      const there = { ...play({ ...start(), seed: seed + 1 }, chatted, { type: 'life/festival', with: five }), city: { ...cityOf({ day: 1 }), projects } } as Town, contest = contestOn('spring-fair', 1, there.seed)
      const spirits = (who: string) => spiritsOf(moodOf(skyOf(there, 'farm'), who, 1))
      const win = orders(five).flatMap(order => pairs.map(cheer => ({ order, cheer }))).find(({ order, cheer }) => (playContest(contest, order.map(who => ({ who, part: part[who]!, spirits: spirits(who) })), cheer, 3) as Result).won)
      return win && { there, contest, win }
    }).find(Boolean)!
    const { there, contest, win } = found
    const applied = farmLife.apply(there, { type: 'life/contest', seats: win.order.map(who => ({ who, part: part[who]! })), cheer: win.cheer } as never, chatted)
    expect(applied.events).toEqual([{ type: 'farm/prize', day: 1 }])
    const saved = (applied.state as Town).contests![1]!
    expect(saved).toMatchObject({ won: true, leans: contest.leans, clubs: contest.clubs }); expect(saved.events!.map(one => one.who)).toEqual(win.order)
    const rpgState = rpg.hear!(startRpg(), applied.events![0]!, chatted) as RpgState
    expect(rpgState.keepsakes).toHaveLength(1); expect(rpgState.prizes).toEqual([1])
    // A seating that loses makes no prize.
    const spirits = (who: string) => spiritsOf(moodOf(skyOf(there, 'farm'), who, 1)), losing = orders(five).find(order => !(playContest(contest, order.map(who => ({ who, part: part[who]!, spirits: spirits(who) })), [], 3) as Result).won)!
    const lost = farmLife.apply(there, { type: 'life/contest', seats: losing.map(who => ({ who, part: part[who]! })), cheer: [] } as never, chatted)
    expect((lost.state as Town).contests![1]!.won).toBe(false); expect(lost.events ?? []).toEqual([])
  })
  it('takes each seat\'s part from the screen, which reads the pack\'s sheet, and refuses one that isn\'t a part', () => {
    const there = play(start(), chatted, { type: 'life/festival', with: five })
    // A team can share a part, as the stand-in pack's do: the contest still plays.
    expect(play(there, chatted, { type: 'life/contest', seats: five.map(who => ({ who, part: 'striker' as const })), cheer: [] }).contests?.[1]).toBeDefined()
    expect(() => play(there, chatted, { type: 'life/contest', seats: seats().map((one, i) => (i === 4 ? { ...one, part: 'baker' as never } : one)), cheer: [] })).toThrow('no such part')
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
