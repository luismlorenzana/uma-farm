// What's on show in a place today (docs/city.md, "The night and the road come home"): a project's sign, a place whose colour came
// back after last night, and in the market, the Lost home for a week and a city's day once its base's business is open, with whoever
// comes with it. Apart from the page so each sign is held by a test. Nothing here names the night (docs/world.md, "Names").
import { mirrorOf, type Element } from '@farm/rules/battle'
import { colourBack, type PlaceId } from '@farm/rules/world'
import { homeNow, streetSign, type Town } from '../days/projects'
import { WORDS } from './words'

/** A city's day in the market: which city it is, by its name, the mirror its covens hold, whether its base's business is open, and
 * whether its node is freed. */
export interface CityDay { name: string; mirror?: string; open: boolean; free: boolean }

/** Every coven woman you've freed whose city this is: her coven's own city, wherever she was freed (docs/foes.md, "Freed"). */
export const visitorsOf = (life: Pick<Town, 'freed'>, mirror: string | undefined): number =>
  mirror ? (life.freed ?? []).filter((one) => mirrorOf(one.coven as Element) === mirror).length : 0

/** The signs up where you're standing today. A city has its day only once its base's business is open, so its stall, its freedom and
 * its visitors wait on that. */
export function signsHere(life: Town, at: PlaceId, quarter: Parameters<typeof streetSign>[1], day: CityDay | undefined): string[] {
  const market = at === 'market', today = market && day?.open ? day : undefined, visitors = visitorsOf(life, today?.mirror)
  return [streetSign(life, quarter), colourBack(life.city, at, life.day) ? WORDS.colour : undefined,
    market && homeNow(life) ? WORDS.home : undefined,
    today?.free ? WORDS.cityFree(today.name) : undefined,
    today && visitors ? WORDS.freedHome(today.name, visitors) : undefined,
    today ? WORDS.cityDay(today.name) : undefined].filter((one): one is string => !!one)
}
