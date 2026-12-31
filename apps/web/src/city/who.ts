// Who's about, what can be done about it, and what everywhere is called. It's Life's own rules and the pack's own names: nothing here
// decides anything, it puts the answers where a street and a map can use them.
import { QUARTERS, SPOTS, type PlaceId, type Quarter } from '@farm/rules/world'
import { bondOf, MAPS, newFace, openAreas, today, whoIsAt, type LifeState } from '@luismlorenzana/uma-life'

/** A quarter as Life and the pack know it. Both list the five in one order, so no name is written here. */
export const areaOf = (quarter: Quarter) => MAPS.farm.areas[QUARTERS.indexOf(quarter)]!
/** The pack's id for a place, or for one of a quarter's spots: its name is at `place/<id>`. What Life has no id for is `city-<id>`. */
export const packId = (id: PlaceId | (string & {})): string => {
  const quarter = QUARTERS.find((one) => one === id), spot = QUARTERS.flatMap((one) => { const i = (SPOTS[one] as readonly string[]).indexOf(id); return i < 0 ? [] : [areaOf(one).spots[i]!.id] })[0]
  return quarter ? areaOf(quarter).id : spot ?? `city-${id}`
}
/** And for the farm beyond a quarter. */
export const farmId = (quarter: Quarter): string => `${areaOf(quarter).id}-farm`

export interface About {
  heroine: string
  quarter: Quarter
  spot: string
  /** You've met. Somebody new is only ever the one who's looking for you. */
  known: boolean
  /** You could stop and talk. */
  may: boolean
  /** She has something for you today. */
  wants: boolean
}
/** Everybody you might stop for, in every quarter: whoever you've met, and the one new face. */
export function about(life: LifeState): About[] {
  const wanted = newFace(life, 'farm')?.heroine, open = new Set(openAreas(life, 'farm').flatMap((a) => (a.open ? [a.area.id] : [])))
  const reasons = new Set(today(life, 'farm').flatMap((t) => ('heroine' in t && t.kind !== 'mood' ? [t.heroine] : [])))
  return QUARTERS.flatMap((quarter) => { const area = areaOf(quarter); return whoIsAt(life, 'farm', area.id).filter((w) => w.met || w.heroine === wanted).map((w): About => ({
    heroine: w.heroine, quarter, spot: SPOTS[quarter][Math.max(0, area.spots.findIndex((s) => s.id === w.spot))]!, known: !!bondOf(life, w.heroine).tier || life.first === w.heroine, wants: w.heroine === wanted || reasons.has(w.heroine),
    may: life.part !== 'evening' && life.visitsLeft > 0 && !life.visited.includes(w.heroine) && open.has(area.id),
  })) }).sort((a, b) => Number(b.wants) - Number(a.wants))
}
/** The quarter this part of the day's visits belong to, once there's been one. */
export const busyIn = (life: LifeState): Quarter | undefined => QUARTERS.find((quarter) => areaOf(quarter).id === life.at)

/** Her mark over her in the street (docs/world.md, "Finding her"): `!` when she has something for you, `?` when you haven't met,
 * `•••` otherwise; and none at all, with no visit, when you've seen her today, there's no time left, it's evening, or this part of
 * the day belongs to another quarter. The stage draws `•••` itself over anybody who isn't quiet. */
export const markOf = (p: Pick<About, 'may' | 'wants' | 'known'>): '!' | '?' | '•••' | undefined => (!p.may ? undefined : p.wants ? (p.known ? '!' : '?') : '•••')
/** The map shows four faces a quarter, then how many more (docs/world.md, "Finding her"). */
export const FACES = 4
export const facesOf = <P>(there: readonly P[]): { shown: P[]; more: number } => ({ shown: there.slice(0, FACES), more: Math.max(0, there.length - FACES) })
/** A quarter whose people are for another time of day: this part's visits already belong to another (the map fades them there). */
export const laterIn = (life: LifeState, quarter: Quarter): boolean => { const busy = busyIn(life); return !!busy && busy !== quarter }
/** A wet or snowy day is grey, with the lamps on (docs/world.md, "How it looks"): outdoors only. */
export const dullDay = (weather: string): boolean => weather === 'rain' || weather === 'snow'
export const DULL = { first: 'grey', second: 'grey', evening: 'dusk' } as const
/** Whoever's only passing through (docs/world.md, "The places"): two at a place's `about` spots, outdoors, in the café and in the
 * station; never a Heroine, nothing to say, no mark, and never the same two all day. Your own rooms have no `about` spot. */
const PASSING = ['cook', 'docker', 'constable', 'steward', 'chandler', 'teacher']
export function passersBy(design: { spots: readonly { id: string }[] }, at: string, day: number, part: string): { id: string; spot: string; name: ''; quiet: true }[] {
  return design.spots.filter((s) => s.id.startsWith('about')).map((s, i) => ({ id: `passing/${PASSING[(day * 2 + i + at.length + (part === 'second' ? 3 : 0)) % PASSING.length]!}`, spot: s.id, name: '', quiet: true }))
}
