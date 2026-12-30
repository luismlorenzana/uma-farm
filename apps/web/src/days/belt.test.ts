// docs/city.md, "The green belt's agreements", in the real Life module: the farm's agreement on the desk as the second season
// begins, kept as it stands for nothing, or the crew given what they ask from the budget, which the stores hear in the same command.
import type { World } from '@luismlorenzana/uma-engine'
import { BELT, QUARTERS } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { cityOf, deskMatter, farmLife, type Town } from './projects'

const world = (budget: number) => ({ game: 'farm', random: () => () => .32, read: (id: string) => (id === 'stores' ? { have: { budget }, short: {}, open: {} } : undefined) }) as unknown as World
const day31 = (): Town => ({ ...farmLife.start(world(30)), day: BELT.from }) as Town
const desk = (choice: 0 | 1, budget = 30) => farmLife.apply(day31(), { type: 'life/desk', matter: 0, choice } as never, world(budget))

describe('the green belt\'s agreements at the desk', () => {
  it('puts the first farm\'s agreement on the desk on the second season\'s first day', () => {
    expect(deskMatter(day31())).toEqual({ kind: 'belt', quarter: QUARTERS[0] })
  })
  it('keeps it as it stands for nothing', () => {
    const kept = desk(0)
    expect(kept.events ?? []).toEqual([]); expect(cityOf(kept.state).belt).toBeUndefined()
  })
  it('gives the crew what they ask from the budget, and gladdens the quarter', () => {
    const given = desk(1)
    expect(given.events).toContainEqual({ type: 'farm/stores', spend: { budget: BELT.ask } })
    expect(cityOf(given.state).belt).toEqual({ [QUARTERS[0]]: 1 })
    expect(cityOf(given.state).standing[QUARTERS[0]]).toBe(cityOf(day31()).standing[QUARTERS[0]] + BELT.standing)
  })
  it('waits when the budget can\'t give it, and keeping it stays open', () => {
    expect(() => desk(1, BELT.ask - 1)).toThrow('budget'); expect(() => desk(0, 0)).not.toThrow()
  })
})
