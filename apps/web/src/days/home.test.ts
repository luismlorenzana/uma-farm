// docs/city.md, "Your house", on uma-life's own placement: a married woman is at home in her room on her side of the day, found there
// for an ordinary visit; and after supper, one of the table can take the guest room and is at the café first thing in the morning.
import type { World } from '@luismlorenzana/uma-engine'
import { MAPS, placeOf, STRANGER } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { AT_HOME, farmLife, type Town } from './projects'

const world = { game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World
const area = MAPS.farm.areas[2]!.id
const wed = (married: boolean): Town => ({
  ...farmLife.start(world), cast: { one: { party: 1, area }, two: { party: 1, area } },
  bonds: { one: { ...STRANGER, tier: 'true-love' as const }, two: { ...STRANGER, tier: 'friend' as const } },
  ...(married && { promises: { one: { agreed: 1, married: 2 } } }),
}) as Town
const apply = (state: Town, command: unknown) => farmLife.apply(state, command as never, world).state as Town

describe('a married woman at home (docs/city.md, "Your house")', () => {
  it('is at home in the Lantern House on her room\'s side of the day once she\'s chosen it', () => {
    const early = apply(wed(true), { type: 'life/room', her: 'one', side: 'early' })
    expect(early.homes?.one).toEqual({ part: 'first', ...AT_HOME })
    expect(placeOf({ ...early, part: 'first' }, 'farm', 'one').spot).toBe(AT_HOME.spot)
    expect(apply(early, { type: 'life/room', her: 'one', side: 'quiet' }).homes?.one?.part).toBe('second')
  })
  it('waits for the wedding: a room chosen before it places nobody, and refuses nothing', () => {
    expect(apply(wed(false), { type: 'life/room', her: 'one', side: 'early' }).homes?.one).toBeUndefined()
  })
})

describe('the guest room after supper', () => {
  it('puts one of the supper table at the café first thing the next morning', () => {
    const supper = { ...wed(true), part: 'evening' as const, evening: { as: 'supper' as const, with: ['two'], stage: 'done' } } as Town
    const stayed = apply(supper, { type: 'life/stayed', heroine: 'two', ...AT_HOME })
    expect(stayed.stayed).toEqual({ heroine: 'two', day: supper.day + 1, ...AT_HOME })
    expect(placeOf({ ...stayed, day: supper.day + 1, part: 'first', evening: undefined }, 'farm', 'two').spot).toBe(AT_HOME.spot)
    expect(() => apply(supper, { type: 'life/stayed', heroine: 'one', ...AT_HOME })).toThrow('supper')
  })
})
