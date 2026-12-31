// docs/foes.md, "Freed" (HR29: the city changes, and so does she): a city's coven woman freed in its mirror is kept, Life hears it as
// a moment by whoever freed her, once, and the quarter with the lowest standing is glad of it.
import type { World } from '@luismlorenzana/uma-engine'
import { FREED } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { cityOf, farmLife, type Town } from './projects'

const world = { game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World
const freed = { region: 'storm-steel', coven: 'storm', rank: 'lieutenant', slot: 'storm.outer.lieutenant-1' }
const done = (holderFreed?: typeof freed) => ({ type: 'battle/done', report: { fought: ['one'], moments: [], barSpent: {}, ...(holderFreed && { holderFreed }) } })
const start = (): Town => ({ ...farmLife.start(world), day: 12, city: { ...cityOf({ day: 12 }), standing: { market: 3, hill: 1, river: 3, works: 3, shore: 3 } } }) as Town

describe('a freed coven woman comes home', () => {
  it('is kept with her day, heard of by Life, and gladdens the quarter furthest behind, once', () => {
    const heard = farmLife.hear!(start(), done(freed) as never, world) as Town
    expect(heard.freed).toEqual([{ ...freed, day: 12 }]); expect(heard.toTalkAbout).toContainEqual({ kind: 'freed', by: 'one' })
    expect(cityOf(heard).standing.hill).toBe(1 + FREED.standing)
    const again = farmLife.hear!(heard, done(freed) as never, world) as Town
    expect(again.freed).toHaveLength(1); expect(cityOf(again).standing.hill).toBe(1 + FREED.standing)
  })
  it('is nobody after a night without one', () => {
    expect((farmLife.hear!(start(), done() as never, world) as Town).freed).toBeUndefined()
  })
})
