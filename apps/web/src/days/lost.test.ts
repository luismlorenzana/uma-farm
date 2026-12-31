// docs/night.md, "Lost things, and the Lost": a team's `lost` chapter brings home somebody the Hollow took. Life hears of it as a
// moment by whoever fought, once a team, and the market's sign says so for a week.
import type { World } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { farmLife, homeNow, LOST_HOME, type Town } from './projects'

const world = (brought: string[]) => ({ game: 'farm', random: () => () => .32, read: (id: string) => (id === 'rpg' ? { brought } : undefined) }) as unknown as World
const done = { type: 'battle/done', report: { fought: ['one'], moments: [], barSpent: {} } }
const start = (): Town => ({ ...farmLife.start(world([])), day: 9 }) as Town

describe('the Lost', () => {
  it('comes home with the team\'s lost chapter: Life hears of it, once a team', () => {
    const home = farmLife.hear!(start(), done as never, world(['party/1/strike', 'party/1/lost'])) as Town
    expect(home.lost).toEqual({ 1: 9 }); expect(home.toTalkAbout).toContainEqual({ kind: 'lost-home', by: 'one' })
    const again = farmLife.hear!(home, done as never, world(['party/1/strike', 'party/1/lost'])) as Town
    expect(again.toTalkAbout.filter((one) => one.kind === 'lost-home')).toHaveLength(1)
  })
  it('never comes home from another chapter', () => {
    expect((farmLife.hear!(start(), done as never, world(['party/1/strike', 'home/a-city/street-1'])) as Town).lost).toBeUndefined()
  })
  it('is on the market\'s sign for a week', () => {
    expect(homeNow({ lost: { 1: 9 }, day: 9 })).toBe(true); expect(homeNow({ lost: { 1: 9 }, day: 9 + LOST_HOME.days - 1 })).toBe(true)
    expect(homeNow({ lost: { 1: 9 }, day: 9 + LOST_HOME.days })).toBe(false); expect(homeNow({ day: 9 })).toBe(false)
  })
})
