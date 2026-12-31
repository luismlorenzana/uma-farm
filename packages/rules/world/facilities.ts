// The city's facilities (docs/city.md, "Facilities"): every open project is one. A woman's own project is hers to keep; a public work
// waits for somebody to look after it, and the mayor asks, never orders (uma-platform's pillars, A1 and A2). A public work on duty
// draws a unit of power at the day's end for the day ahead; short of power it goes dark. Her own project runs on her own takings and
// draws nothing. Only an active facility gives its effect.
// Pure and seeded, like the rest of the city.
import { EFFECTS, effectOf, CITY, type City, type Effect, type Project } from './city'
import { resting } from './upkeep'
import type { Quarter } from './index'

/** Every number the page names (docs/city.md, "Facilities"): what one draws a day, and a post's days on and its day off. */
export const FACILITY = { draw: 1, on: 3, off: 1 } as const
/** Who looks after a public work, and her first day there. */
export interface Post { her: string; since: number }

/** The city's facilities: every project whose ribbon's cut, in the order they opened. */
export const facilitiesOf = (city: City | undefined): Project[] => (city?.projects ?? []).filter((one) => one.step === 'open')
/** Who keeps it: her own project, herself; a public work, whoever said yes. */
export const keeperOf = (city: City | undefined, project: Project): string | undefined => project.her ?? city?.posts?.[project.id]?.her
/** The public work she looks after, if any. */
export const postOf = (city: City | undefined, her: string): Project | undefined => facilitiesOf(city).find((one) => !one.her && city?.posts?.[one.id]?.her === her)
/** Her day off: her own project's is her rest day of the week; a post's is every fourth day from her first. */
export function restingAt(city: City | undefined, project: Project, day: number, seed: number): boolean {
  if (project.her) return resting(project.her, day, seed)
  const post = city?.posts?.[project.id]
  return !!post && (day - post.since) % (FACILITY.on + FACILITY.off) >= FACILITY.on
}
/** Somebody's there to keep it that day: kept, started and not resting. */
export const onDuty = (city: City | undefined, project: Project, day: number, seed: number): boolean => {
  const post = !project.her && city?.posts?.[project.id]
  return !!keeperOf(city, project) && (!post || day >= post.since) && !restingAt(city, project, day, seed)
}
/** Active today: the day's end before paid its power, and it's still kept. Only an active facility gives its effect. */
export const activeOf = (city: City | undefined, day: number): Project[] =>
  city?.lit?.day === day ? facilitiesOf(city).filter((one) => city.lit!.ids.includes(one.id) && !!keeperOf(city, one)) : []
/** On duty today but unpaid: dark until the grid can pay it again. */
export const darkOf = (city: City | undefined, day: number, seed: number): Project[] => {
  const active = new Set(activeOf(city, day).map((one) => one.id))
  return facilitiesOf(city).filter((one) => onDuty(city, one, day, seed) && !active.has(one.id))
}
/** What a facility draws a day: a public work its unit of the grid's power, her own project nothing. */
export const drawOf = (project: Project): number => (project.her ? 0 : FACILITY.draw)
/** The day's end: every facility on duty on `day` draws its power, in the order they opened, while the grid has it. With no grid
 * to read (`power` undefined), all of them are lit and nothing's drawn. What's paid is lit for `day`; the rest go dark. */
export function lightUp(city: City, day: number, seed: number, power: number | undefined): { city: City; draw: number } {
  const lit: string[] = []
  let left = power ?? Number.POSITIVE_INFINITY, draw = 0
  for (const one of facilitiesOf(city)) {
    if (!onDuty(city, one, day, seed) || left < drawOf(one)) continue
    lit.push(one.id); left -= drawOf(one); draw += drawOf(one)
  }
  return { city: { ...city, lit: { day, ids: lit } }, draw: power === undefined ? 0 : draw }
}

/** The mayor asks her to look after a public work in her quarter, near her project. From Friend on she says yes, and starts the
 * next morning; before, she'd rather not yet. `quarter` is hers; `friend` says she's a Friend or closer. */
export function lookAfter(city: City, facility: string, her: string, quarter: Quarter | undefined, friend: boolean, day: number): City | string {
  const project = facilitiesOf(city).find((one) => one.id === facility)
  if (!project) return 'There\'s nothing open to look after.'
  if (project.her) return project.her === her ? 'It\'s hers already.' : 'That one\'s somebody else\'s own.'
  if (city.posts?.[facility]) return 'Somebody looks after it already.'
  if (postOf(city, her)) return 'She looks after one already.'
  if (project.quarter !== quarter) return 'It isn\'t near her.'
  if (!friend) return 'Not yet. Ask again once you\'re friends.'
  return { ...city, posts: { ...city.posts, [facility]: { her, since: day + 1 } } }
}
/** Thank her, and she stops: at once, any day. Nothing follows, never a bond. */
export function thank(city: City, facility: string): City | string {
  if (!city.posts?.[facility]) return 'Nobody looks after it.'
  const { [facility]: _, ...posts } = city.posts
  return { ...city, posts, ...(city.lit && { lit: { ...city.lit, ids: city.lit.ids.filter((id) => id !== facility) } }) }
}

/** How far each effect has come today: a level for each active facility that gives it, up to three. `more` adds levels from
 * elsewhere, such as a base's business, which needs nobody to keep it. */
export function levels(city: City | undefined, day: number, more: readonly Effect[] = []): Record<Effect, number> {
  const given = [...activeOf(city, day).map(effectOf), ...more]
  return Object.fromEntries(EFFECTS.map((effect) => [effect, Math.min(CITY.levels, given.filter((one) => one === effect).length)])) as Record<Effect, number>
}
