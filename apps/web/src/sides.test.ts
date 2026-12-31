import { describe, expect, it } from 'vitest'
import { CLEAR_MIRRORS, type RegionId } from '@farm/rules/battle'
import sides from './sides'

const save = (bonds: Record<string, { tier: string }>, won?: unknown, busy = false) => ({
  state: { life: { bonds }, rpg: { won, fight: busy ? {} : null } },
}) as unknown as Parameters<typeof sides.heart>[0]

describe('the two sides in docs/story.md', () => {
  it('uses the deepest bond and waits for a quiet moment', () => {
    expect(sides.heart(save({}))).toBe(0)
    expect(sides.heart(save({ a: { tier: 'met' }, b: { tier: 'trusted' } }))).toBeCloseTo(3 / 5)
    expect(sides.heart(save({ a: { tier: 'true-love' } }))).toBe(1)
    expect(sides.free(save({}))).toBe(true)
    expect(sides.free(save({}, undefined, true))).toBe(false)
    expect(sides.free({ ...save({}), state: { life: { evening: {} }, rpg: {} } })).toBe(false)
    // Out at night, or away on the road, isn't at home (docs/night.md).
    expect(sides.free({ ...save({}), state: { life: { bonds: {} }, rpg: { night: {} } } } as never)).toBe(false)
    expect(sides.free({ ...save({}), state: { life: { bonds: {} }, rpg: {}, road: { trip: 'a-city' } } } as never)).toBe(false)
  })

  it('lights the deed from the mirrors cleared and the acts, never from wins alone (uma-canon pages/soul.md)', () => {
    const deed = (state: object) => sides.deed({ state } as never)
    expect(deed({ rpg: { won: { a: 1, b: 2, c: 1 } } })).toBe(0)
    // Each city's mirror adds its tenth, in steps as it clears.
    const [first, second] = Object.keys(CLEAR_MIRRORS) as RegionId[]
    expect(deed({ rpg: { won: {}, mirrors: { [first!]: CLEAR_MIRRORS[first!]! / 2 } } })).toBeCloseTo(0.05)
    expect(deed({ rpg: { won: {}, mirrors: { [first!]: CLEAR_MIRRORS[first!]!, [second!]: 99 } } })).toBeCloseTo(0.2)
    // Each act adds an eighth.
    const played = (...scenes: string[]) => ({ story: { played: scenes.map((scene) => ({ scene })), facts: {} } })
    expect(deed(played('home/a-city/arrive/scene'))).toBeCloseTo(1 / 8); expect(deed({ road: { trip: 'a-city' } })).toBeCloseTo(1 / 8)
    expect(deed(played('story/reveal/scene'))).toBeCloseTo(1 / 8); expect(deed(played('pair/2/homecoming/scene'))).toBeCloseTo(1 / 8)
    expect(deed(played('home/a-city/node/end', 'party/1/strike/end'))).toBeCloseTo(2 / 8)
    // Everything gives the whole of it; an older save, restored, counts what it had done.
    const all = { ...played('home/a-city/arrive/scene', 'story/reveal/scene', 'pair/1/homecoming/scene', 'home/a-city/node/end'), rpg: { won: {}, mirrors: { ...CLEAR_MIRRORS } } }
    expect(deed(all)).toBe(1); expect(deed(JSON.parse(JSON.stringify(all)))).toBe(1)
    expect(deed(JSON.parse(JSON.stringify({ rpg: { won: { a: 4 }, mirrors: { [first!]: CLEAR_MIRRORS[first!]! } } })))).toBeCloseTo(0.1)
  })
})
