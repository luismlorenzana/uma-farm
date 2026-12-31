// docs/world.md, "Finding her", "The places" and "How it looks": the logic behind the street's marks and the map, the passers-by,
// the paints and the lights. CI draws the city on paper, so none of this is ever drawn under test: it's held here instead.
import type { World } from '@luismlorenzana/uma-engine'
import { MAPS, STRANGER, type Weather } from '@luismlorenzana/uma-life'
import { IN, OUT, PLACES, QUARTERS, type PlaceId } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { farmLife, type Town } from '../days/projects'
import { LIGHTS } from './City'
import { PAINT } from './kit'
import { about, areaOf, DULL, dullDay, FACES, facesOf, laterIn, markOf, passersBy } from './who'
import { WORDS } from './words'

const world = { game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World
/** Ten women you know, two in each quarter's Life area, on a day with visits left. */
const ids = Array.from({ length: 10 }, (_, i) => `w${i}`)
const town = (): Town => ({ ...farmLife.start(world), day: 9, cast: Object.fromEntries(ids.map((id, i) => [id, { party: 1, area: MAPS.farm.areas[i % 5]!.id }])), bonds: Object.fromEntries(ids.map((id) => [id, { ...STRANGER, tier: 'friend' as const }])) }) as Town

describe('her mark in the street', () => {
  it('is ! when she has something for you, ? when you haven\'t met, and ••• otherwise', () => {
    expect(markOf({ may: true, wants: true, known: true })).toBe('!'); expect(markOf({ may: true, wants: true, known: false })).toBe('?')
    expect(markOf({ may: true, wants: false, known: true })).toBe('•••')
  })
  it('is none, with no visit, when she can\'t be called on', () => {
    expect(markOf({ may: false, wants: true, known: true })).toBeUndefined(); expect(markOf({ may: false, wants: false, known: true })).toBeUndefined()
  })
  it('can\'t be called on once you\'ve seen her today, with no visits left, in the evening, or in another quarter\'s part of the day', () => {
    const state = town(), people = about(state), one = people.find((p) => p.may)!
    expect(people.length).toBeGreaterThan(0); expect(one).toBeDefined()
    expect(about({ ...state, visited: [one.heroine] }).find((p) => p.heroine === one.heroine)?.may).toBe(false)
    expect(about({ ...state, visitsLeft: 0 }).some((p) => p.may)).toBe(false)
    expect(about({ ...state, part: 'evening' }).some((p) => p.may)).toBe(false)
    const busy = { ...state, at: areaOf(one.quarter).id }
    expect(about(busy).filter((p) => p.quarter !== one.quarter).some((p) => p.may)).toBe(false)
  })
})

describe('the map', () => {
  it('shows four faces a quarter, then how many more', () => {
    expect(FACES).toBe(4); expect(facesOf([1, 2, 3])).toEqual({ shown: [1, 2, 3], more: 0 }); expect(facesOf([1, 2, 3, 4, 5, 6])).toEqual({ shown: [1, 2, 3, 4], more: 2 })
  })
  it('fades a quarter whose people are for another time of day, once this part belongs to one quarter', () => {
    const state = town()
    expect(QUARTERS.some((quarter) => laterIn(state, quarter))).toBe(false)
    const busy = { ...state, at: areaOf('river').id }
    expect(QUARTERS.filter((quarter) => laterIn(busy, quarter))).toEqual(QUARTERS.filter((quarter) => quarter !== 'river'))
  })
})

describe('the places\' passers-by', () => {
  it('are two, outdoors, in the café and in the station, and nobody in your own rooms', () => {
    for (const id of Object.keys(PLACES) as PlaceId[]) expect(passersBy(PLACES[id], id, 3, 'first'), id).toHaveLength(id === 'house' || id === 'upstairs' ? 0 : 2)
  })
  it('are never Heroines, have nothing to say and carry no mark, and change with the part of the day', () => {
    const two = passersBy(PLACES.market, 'market', 3, 'first')
    for (const one of two) { expect(one.id.startsWith('passing/')).toBe(true); expect(one).toMatchObject({ name: '', quiet: true }); expect('mark' in one).toBe(false) }
    expect(passersBy(PLACES.market, 'market', 3, 'second').map((one) => one.id)).not.toEqual(two.map((one) => one.id))
  })
})

describe('how it looks', () => {
  it('paints each quarter its own way, the house as the market and the station as the river', () => {
    expect(Object.keys(PAINT)).toEqual([...QUARTERS]); expect(new Set(QUARTERS.map((quarter) => PAINT[quarter].front)).size).toBe(5)
    expect(PLACES.house.kit).toBe('market'); expect(PLACES.cafe.kit).toBe('market'); expect(PLACES.station.kit).toBe('river')
    for (const quarter of QUARTERS) expect(PLACES[quarter].kit).toBe(quarter)
  })
  it('has three lights outdoors, morning, day and dusk, and indoors lit, warmer in the evening', () => {
    expect(OUT).toEqual({ first: 'morning', second: 'day', evening: 'dusk' }); expect(IN).toEqual({ first: 'indoor', second: 'indoor', evening: 'indoor-night' })
    for (const place of Object.values(PLACES)) expect(place.light, place.id).toEqual(place.around ? OUT : IN)
  })
  it('greys a wet or snowy day outdoors, with the lamps on', () => {
    expect((['fair', 'rain', 'wind', 'heat', 'snow'] as Weather[]).filter(dullDay)).toEqual(['rain', 'snow'])
    expect(DULL).toEqual({ first: 'grey', second: 'grey', evening: 'dusk' }); expect(LIGHTS.grey!.lamps).toBeGreaterThan(0)
  })
  it('has the radio forecast every weather Life gives', () => {
    for (const weather of ['fair', 'rain', 'wind', 'heat', 'snow'] as Weather[]) expect(WORDS.radio.forecast[weather]).toBeTruthy()
  })
})
