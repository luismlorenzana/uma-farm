// docs/city.md, "Projects" and "Gathering", on uma-life's own placement: a woman whose project is open works at it, in her quarter,
// and is off on her rest day, the same day the stores hold her shop's takings, by Life's own weekday.
import type { World } from '@luismlorenzana/uma-engine'
import { restDay, resting, standing, weekdayOf, type Project } from '@farm/rules/world'
import { dateOf, MAPS, placeOf, STRANGER } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { farmLife, projectsSpot, type Town } from './projects'

const world = (budget = 90) => ({ game: 'farm', random: () => () => .32, read: (id: string) => (id === 'stores' ? { have: { budget }, short: {}, open: {} } : undefined) }) as unknown as World
const area = MAPS.farm.areas[2]!.id
const project: Project = { id: 'hers/one', quarter: 'river', her: 'one', kind: 'shop', step: 'build', since: -99 }
const start = (): Town => ({
  ...farmLife.start(world()), day: 20,
  cast: { one: { party: 1, area, work: MAPS.farm.areas[2]!.spots.find((spot) => spot.work)?.id ?? MAPS.farm.areas[2]!.spots[0]!.id } },
  bonds: { one: { ...STRANGER, tier: 'friend' as const } },
  city: { standing: { market: 5, hill: 5, river: 5, works: 5, shore: 5 }, projects: [project], brought: ['one'] },
}) as Town
const open = () => farmLife.apply(start(), { type: 'life/ribbon', project: project.id } as never, world()).state as Town

describe('she works her own project, and rests from it', () => {
  it('has Life\'s map carry a workplace for the women\'s projects in each quarter', () => {
    expect(MAPS.farm.areas.map((one) => one.spots.some((spot) => spot.id === projectsSpot(['market', 'hill', 'river', 'works', 'shore'][MAPS.farm.areas.indexOf(one)] as never)))).toEqual([true, true, true, true, true])
  })
  it('passes Life her project\'s workplace and her rest day when its ribbon is cut', () => {
    const opened = open()
    expect(opened.workplaces?.one).toEqual({ area, spot: projectsSpot('river'), rests: restDay('one', opened.seed) })
  })
  it('has her at her project on a work day and away from it on her rest day, the day the stores hold her takings', () => {
    const opened = open(), week = Array.from({ length: 7 }, (_, i) => opened.day + i)
    const at = (day: number) => (['first', 'second'] as const).some((part) => placeOf({ ...opened, day, part }, 'farm', 'one').spot === projectsSpot('river'))
    const off = week.find((day) => resting('one', day, opened.seed))!
    expect(week.filter((day) => resting('one', day, opened.seed))).toHaveLength(1)
    expect(dateOf('farm', off).weekday).toBe(weekdayOf(off)); expect(weekdayOf(off)).toBe(restDay('one', opened.seed))
    expect(at(off)).toBe(false); expect(week.filter((day) => day !== off).some(at)).toBe(true)
  })
})

describe('nobody else at a workplace that isn\'t open (main\'s "Nobody new came by")', () => {
  const ids = Array.from({ length: 30 }, (_, i) => `w${i}`)
  const cast = Object.fromEntries(ids.map((id, i) => [id, { party: 1 + (i % 6), area: MAPS.farm.areas[i % 5]!.id }]))
  const at = (state: Town) => ids.flatMap((id) => (['first', 'second'] as const).map((part) => placeOf({ ...state, part }, 'farm', id).spot))
  it('places nobody at a quarter\'s projects until a woman\'s own project opens there, on any seed or day', () => {
    const spots = Array.from({ length: 40 }, (_, seed) => Array.from({ length: 8 }, (_, day) => at({ ...farmLife.start(world()), seed: seed + 1, day: day + 1, cast, bonds: {}, asked: ids[seed % 30] } as Town))).flat(2)
    expect(spots.filter((spot) => spot.endsWith('-projects'))).toEqual([])
  })
  it('opens her quarter\'s workplace when her project opens', () => {
    expect(open().opened).toContain(projectsSpot('river'))
  })
  it('draws anybody Life places at a spot the place doesn\'t draw at its next free one, so nobody is out of reach', () => {
    const drawn = standing('river', [{ heroine: 'one', quarter: 'river', spot: projectsSpot('river') }], 'first')
    expect(drawn.here).toHaveLength(1); expect(drawn.here[0]!.spot.startsWith('about')).toBe(false)
  })
})
