// docs/foes.md, "Freed" (HR29: the city changes, and so does she): every coven woman freed by night is kept, once a woman, Life hears it
// once, from the fight's own moment by whoever freed her, and the quarter with the lowest standing is glad of each.
import type { World } from '@luismlorenzana/uma-engine'
import { FREED } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { cityOf, farmLife, type Town } from './projects'

const world = { game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World
/** A city's mirror's four women, unnamed as every woman freed by night is until the pack names her: its outer coven's Lieutenant, its
 * inner's, then its two Heralds. */
const MIRROR = [['storm', 'lieutenant'], ['steel', 'lieutenant'], ['storm', 'herald'], ['steel', 'herald']].map(([coven, rank]) => ({ region: 'storm-steel', coven: coven!, rank: rank!, slot: '' }))
/** The night home: the fight's own `freed` moment by whoever freed her, as the rules report it. */
const done = (holderFreed?: (typeof MIRROR)[number], by = 'one') => ({ type: 'battle/done', report: { fought: ['one', 'two'], moments: holderFreed ? [{ kind: 'freed', by, foe: 'herald' }] : [], barSpent: {}, ...(holderFreed && { holderFreed }) } })
const start = (): Town => ({ ...farmLife.start(world), day: 12, city: { ...cityOf({ day: 12 }), standing: { market: 3, hill: 1, river: 3, works: 3, shore: 3 } } }) as Town
const hear = (state: Town, event: ReturnType<typeof done>) => farmLife.hear!(state, event as never, world) as Town
const talkedOf = (state: Town) => state.toTalkAbout.filter((one) => one.kind === 'freed')

describe('a freed coven woman comes home', () => {
  it('keeps all four of a mirror\'s women, freed one night after another, each with her day', () => {
    let state = start()
    for (const [i, woman] of MIRROR.entries()) state = hear({ ...state, day: 12 + i }, done(woman))
    expect(state.freed).toEqual(MIRROR.map((woman, i) => ({ ...woman, day: 12 + i })))
  })
  it('gladdens the quarter furthest behind once for each of them, and never twice for one', () => {
    // The hill's far enough behind to stay furthest behind all four times.
    let state: Town = { ...start(), city: { ...cityOf(start()), standing: { market: 9, hill: 1, river: 9, works: 9, shore: 9 } } }
    for (const woman of MIRROR) { const behind = cityOf(state).standing.hill; state = hear(state, done(woman)); expect(cityOf(state).standing.hill).toBe(behind + FREED.standing) }
    const again = hear(state, done(MIRROR[0]))
    expect(again.freed).toHaveLength(4); expect(cityOf(again).standing).toEqual(cityOf(state).standing)
  })
  it('is heard of by Life once a woman, by whoever freed her', () => {
    let state = start()
    for (const [i, woman] of MIRROR.entries()) { state = hear(state, done(woman, i % 2 ? 'two' : 'one')); expect(talkedOf(state)).toHaveLength(i + 1) }
    expect(talkedOf(state).map((one) => one.by)).toEqual(['one', 'two', 'one', 'two'])
  })
  it('keeps a woman the pack names by her slot, and the deep\'s Queen by her coven', () => {
    const named = { region: 'storm-steel', coven: 'storm', rank: 'lieutenant', slot: 'storm.outer.lieutenant-1' }, queen = { region: 'deep', coven: 'tide', rank: 'queen', slot: '' }
    const state = hear(hear(hear(start(), done(MIRROR[0])), done(named)), done(queen))
    expect(state.freed?.map((one) => one.slot || one.coven + ' ' + one.rank)).toEqual(['storm lieutenant', 'storm.outer.lieutenant-1', 'tide queen'])
  })
  it('is nobody after a night without one', () => {
    expect(hear(start(), done()).freed).toBeUndefined()
  })
})
