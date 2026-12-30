// docs/city.md, "Lantern night": the winter festival in the real Life module. Whoever goes with you lowers a light beside yours after
// dusk, at the courtyard well; it's once, and only that night; and an evening with her that night fills her Spark to full.
import type { World } from '@luismlorenzana/uma-engine'
import { festivalOn, FULL_BAR, MAPS, STRANGER } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { farmLife, isLanternNight, type Town } from './projects'

const night = Array.from({ length: 480 }, (_, i) => i + 1).find((day) => festivalOn('farm', day)?.season === 3)!
const world = { game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World
const area = MAPS.farm.areas[0]!.id
const start = (day: number): Town => ({ ...farmLife.start(world), day, cast: { one: { party: 1, area }, two: { party: 1, area } }, bonds: { one: { ...STRANGER, tier: 'friend' as const, bar: 10 }, two: { ...STRANGER, tier: 'friend' as const, bar: 10 } } }) as Town
const apply = (state: Town, command: unknown) => farmLife.apply(state, command as never, world).state as Town

describe('lantern night (docs/city.md, "Lantern night")', () => {
  it('is the winter festival', () => {
    expect(night).toBeGreaterThan(0); expect(isLanternNight(start(night))).toBe(true); expect(isLanternNight(start(night - 1))).toBe(false)
  })
  it('keeps who went to the festival with you, and lowers your light beside theirs after dusk, once', () => {
    const fair = apply(start(night), { type: 'life/festival', with: ['one'] })
    expect(fair.lantern).toEqual({ day: night, with: ['one'] })
    expect(() => apply(fair, { type: 'life/lower' })).toThrow('after dusk')
    const evening = { ...fair, part: 'evening' as const, fair: undefined }, lowered = apply(evening, { type: 'life/lower' })
    expect(lowered.lantern).toEqual({ day: night, with: ['one'], lowered: night })
    expect(() => apply(lowered, { type: 'life/lower' })).toThrow('already')
  })
  it('lowers your light alone when nobody went with you, and never on another night', () => {
    expect(apply({ ...start(night), part: 'evening' }, { type: 'life/lower' }).lantern).toEqual({ day: night, with: [], lowered: night })
    expect(() => apply({ ...start(night - 1), part: 'evening' }, { type: 'life/lower' })).toThrow('lantern night')
  })
  it('fills her Spark to full for an evening with her that night, and only that night', () => {
    const out = { type: 'life/evening', as: 'out', with: ['two'] }
    expect(apply({ ...start(night), part: 'evening' }, out).bonds.two!.bar).toBe(FULL_BAR)
    expect(apply({ ...start(night - 1), part: 'evening' }, out).bonds.two!.bar).toBeLessThan(FULL_BAR)
  })
})
