// The city, as places you walk (docs/world.md). Everything here is data and pure rules: which places there are, how they join up, and
// where somebody stands when her day puts her somewhere. The ids only say what a place is. Its name is the pack's to give.
import { seatPeople, type PlaceDesign, type PlaceDoor } from '@luismlorenzana/uma-stage/formats'
import { HOUSE_PLACES } from './house'
import { QUARTER_PLACES } from './quarters'

export { homePart, LINES, SIDES, type Side } from './house'
export { cartsOn, GOODS, goodsOf, goodsOn, type Good } from './farms'
/** A place's three lights outdoors, and indoors' (docs/world.md, "How it looks"). */
export { IN, OUT } from './plan'

export const QUARTERS = ['market', 'hill', 'river', 'works', 'shore'] as const
export type Quarter = (typeof QUARTERS)[number]
/** Where people are in each quarter, in the order Life lists its own places there. */
export const SPOTS = {
  market: ['cafe', 'bakery', 'tram-stop', 'market-lane'], hill: ['observatory', 'steps', 'reading-room', 'tea'], river: ['station', 'boats', 'noodles', 'walk'], works: ['forge', 'paint', 'green', 'canteen'], shore: ['arcade', 'beach', 'supper', 'boathouse'],
} as const satisfies Record<Quarter, readonly string[]>
export const PLACES = { ...QUARTER_PLACES, ...HOUSE_PLACES } as const satisfies Record<string, PlaceDesign>
export type PlaceId = keyof typeof PLACES
/** Where a morning starts: your own kitchen. */
export const HOME = 'house' satisfies PlaceId
export const isPlace = (id: string): id is PlaceId => Object.hasOwn(PLACES, id)
export const isQuarter = (id: string): id is Quarter => (QUARTERS as readonly string[]).includes(id)

/** Some doors open a page and not a place: the tram's map, the radio, your desk, the pantry, a farm's cart, a train, the well, your
 * workbench, and the rooms upstairs (docs/city.md, "Your house"). */
export const PAGES = ['map', 'radio', 'desk', 'pantry', 'farm', 'trains', 'well', 'bench', 'glass', 'rooms'] as const
export const isPage = (id: string | undefined): id is Page => (PAGES as readonly (string | undefined)[]).includes(id)
export type Page = (typeof PAGES)[number]
export const pageOf = (door: PlaceDoor): Page | undefined => PAGES.find((page) => page === door.to.place)

/** Which quarter a place belongs to. */
export const quarterOf = (place: PlaceId): Quarter => (isQuarter(place) ? place : place === 'station' ? 'river' : 'market')
/** The place you'd walk to for one of its spots: most are on the street, and two are indoors. */
export const placeFor = (quarter: Quarter, spot: string): PlaceId => (isPlace(spot) ? spot : quarter)
/** Every place somebody might be in that quarter. */
export const placesIn = (quarter: Quarter): PlaceId[] => (Object.keys(PLACES) as PlaceId[]).filter((id) => quarterOf(id) === quarter)

export interface Somebody { heroine: string; quarter: Quarter; spot: string }
/**
 * Who's in this place, and the spot each of them is asked to stand on. Life says she's at the bakery, and the place has two spots there:
 * hers, and one for whoever came along. `more` is how many there wasn't room to draw.
 */
export function standing(place: PlaceId, people: readonly Somebody[], part: string): { here: { id: string; spot: string }[]; more: number } {
  const design: PlaceDesign = PLACES[place], used = new Set<string>()
  const mine = people.filter((p) => placeFor(p.quarter, p.spot) === place)
  const here = mine.flatMap(({ heroine, spot }) => {
    // Her own spot when the place draws it; when it doesn't (a workplace of the game's own, such as a quarter's projects), the next
    // free one, so nobody Life places here is out of reach.
    const fits = (s: PlaceDesign['spots'][number]) => !used.has(s.id) && (!s.parts || s.parts.includes(part))
    const drawn = design.spots.some((s) => s.id === spot || s.id === `${spot}-2`)
    const free = drawn ? design.spots.find((s) => (s.id === spot || s.id === `${spot}-2`) && fits(s)) : design.spots.find((s) => !s.id.startsWith('about') && fits(s))
    if (!free) return []
    used.add(free.id)
    return [{ id: heroine, spot: free.id }]
  })
  return { here: here.filter((p) => seatPeople(design, part, here).seated.has(p.id)), more: mine.length - here.length }
}

export * from './city'
export * from './upkeep'
export * from './spark'
