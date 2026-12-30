// docs/city.md, "The radio's interview", in the real Life module: once a week, the day before the council sits, never twice.
import type { World } from '@luismlorenzana/uma-engine'
import { CITY, RADIO } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { cityOf, farmLife, type Town } from './projects'

const world = { game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World
const on = (day: number): Town => ({ ...farmLife.start(world), day }) as Town
const say = (state: Town, choice: 0 | 1) => farmLife.apply(state, { type: 'life/radio', choice } as never, world).state as Town

describe('the radio\'s interview in the game', () => {
  const eve = CITY.council.from - 1
  it('takes your answer the day before the council sits, once', () => {
    const given = say(on(eve), 1)
    expect(cityOf(given).radio).toMatchObject({ day: eve, choice: 1 })
    expect(Object.values(cityOf(given).standing).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(Object.values(cityOf(on(eve)).standing).reduce((a, b) => a + b, 0) + RADIO.standing)
    expect(() => say(given, 0)).toThrow('this week')
  })
  it('is never on another day', () => {
    expect(() => say(on(CITY.council.from), 0)).toThrow('day before')
  })
})
