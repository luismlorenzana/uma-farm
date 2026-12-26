import { MAPS } from '@luismlorenzana/uma-life'
import { doorTiles, parsePlace, placeGrid, placesProblems, reachable, type PlaceDesign } from '@luismlorenzana/uma-stage/formats'
import { describe, expect, it } from 'vitest'
import { cartsOn, GOODS, goodsOf, HOME, isPlace, LINES, pageOf, PAGES, placeFor, PLACES, placesIn, QUARTERS, quarterOf, SPOTS, standing, type PlaceId } from './index'

const all = Object.values(PLACES) as PlaceDesign[], walks = (p: PlaceDesign): PlaceDesign => ({ ...p, doors: p.doors.filter((d) => !pageOf(d)) })

describe('the city', () => {
  it.each(all.map((p) => [p.id, p] as const))('%s can be walked: every spot and every door', (id, place) => {
    expect(parsePlace(JSON.parse(JSON.stringify(place)))).toMatchObject({ id })
    expect(isPlace(id)).toBe(true)
  })
  it('joins up: every door comes back, and the house reaches everywhere on foot', () => {
    expect(placesProblems(all.map(walks))).toEqual([])
    const seen = new Set<string>([HOME]), next: string[] = [HOME]
    while (next.length) for (const d of walks(PLACES[next.shift() as PlaceId]).doors) if (!seen.has(d.to.place)) { seen.add(d.to.place); next.push(d.to.place) }
    expect([...seen].sort()).toEqual(Object.keys(PLACES).sort())
  })
  it('has a way to every page, and a tram and a cart in every quarter', () => {
    expect(new Set(all.flatMap((p) => p.doors.flatMap((d) => pageOf(d) ?? [])))).toEqual(new Set(PAGES))
    for (const quarter of QUARTERS) expect(PLACES[quarter].doors.map((d) => d.id)).toEqual(expect.arrayContaining(['tram', 'cart']))
    expect(PLACES.station.doors.filter((d) => pageOf(d) === 'trains').map((d) => d.id)).toEqual([...LINES])
  })
  it('has somewhere to stand, for two, everywhere Life sends anybody', () => {
    // The same five quarters as Life's, in the same order, with the same four places in each.
    expect(MAPS.farm.areas.map((area) => area.spots.length)).toEqual(QUARTERS.map((quarter) => SPOTS[quarter].length))
    for (const quarter of QUARTERS) for (const spot of SPOTS[quarter]) for (const part of ['first', 'second', 'evening']) {
      const place = placeFor(quarter, spot), three = ['a', 'b', 'c'].map((heroine) => ({ heroine, quarter, spot }))
      expect(quarterOf(place)).toBe(quarter)
      expect(standing(place, three, part), spot).toEqual({ here: [{ id: 'a', spot }, { id: 'b', spot: `${spot}-2` }], more: 1 })
      expect(placesIn(quarter).filter((p) => p !== place).flatMap((p) => standing(p, three, part).here)).toEqual([])
    }
  })
  it('never needs more than a minute to cross', () => {
    for (const place of all) {
      const grid = placeGrid(place), tiles = [...reachable(grid, place.start)].length
      expect(tiles, place.id).toBeGreaterThan(40)
      for (const door of place.doors) expect(doorTiles(door).every((t) => grid.walkable(t.x, t.z)), `${place.id}/${door.id}`).toBe(true)
    }
  })
})

describe('the farms', () => {
  it('has one beyond every quarter, and each sends all it has before anything comes round again', () => {
    expect(new Set(Object.values(GOODS))).toEqual(new Set(QUARTERS))
    for (const quarter of QUARTERS) for (const seed of [0, 7, 2 ** 31]) {
      const days = Array.from({ length: goodsOf(quarter).length }, (_, day) => cartsOn(seed, day + 1)[quarter])
      expect(new Set(days)).toEqual(new Set(goodsOf(quarter)))
    }
    expect(cartsOn(5, 9)).toEqual(cartsOn(5, 9))
  })
})
