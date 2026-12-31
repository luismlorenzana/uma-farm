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

describe('the places as the page counts them (docs/world.md, "The places")', () => {
  it('are ten: five quarters, the house\'s four and the station, with five platforms there, one for each city', () => {
    expect(Object.keys(PLACES).sort()).toEqual([...QUARTERS, 'house', 'cafe', 'upstairs', 'yard', 'station'].sort())
    expect(LINES).toHaveLength(5); expect(PLACES.station.doors.filter((d) => pageOf(d) === 'trains')).toHaveLength(5)
  })
  it('join as the page says: house, café and market; the yard\'s gate to the market; the market to the hill, the works and the river; the river to the shore; the station off the river', () => {
    const joins = new Set(all.flatMap((p) => walks(p).doors.map((d) => [p.id, d.to.place].sort().join('-'))))
    expect([...joins].sort()).toEqual(['cafe-house', 'cafe-market', 'house-upstairs', 'house-yard', 'market-yard', 'hill-market', 'market-works', 'market-river', 'river-shore', 'river-station'].sort())
  })
  it('has a table for six in the house, with your desk, the radio, the pantry and your workbench in its rooms, and you start there', () => {
    expect(PLACES.house.props.filter((p) => p.piece === 'chair')).toHaveLength(6)
    expect(PLACES.house.doors.flatMap((d) => pageOf(d) ?? [])).toEqual(expect.arrayContaining(['desk', 'radio', 'pantry', 'bench']))
    expect(HOME).toBe('house'); expect(PLACES.upstairs.doors.flatMap((d) => pageOf(d) ?? [])).toEqual(['rooms'])
  })
})

describe('the farms', () => {
  it('send fifteen goods, three to a farm', () => {
    expect(Object.keys(GOODS)).toHaveLength(15); for (const quarter of QUARTERS) expect(goodsOf(quarter)).toHaveLength(3)
  })
  it('has one beyond every quarter, and each sends all it has before anything comes round again', () => {
    expect(new Set(Object.values(GOODS))).toEqual(new Set(QUARTERS))
    for (const quarter of QUARTERS) for (const seed of [0, 7, 2 ** 31]) {
      const days = Array.from({ length: goodsOf(quarter).length }, (_, day) => cartsOn(seed, day + 1)[quarter])
      expect(new Set(days)).toEqual(new Set(goodsOf(quarter)))
    }
    expect(cartsOn(5, 9)).toEqual(cartsOn(5, 9))
  })
})
