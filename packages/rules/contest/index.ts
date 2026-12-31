// The festival contests (docs/contests.md): the Farm's bigger mode by day. Your team against two of the quarters' clubs, five
// events each leaning on one of the five parts, everybody once, and a hand-off for every win in a row. Pure and seeded: the
// clubs' scores are dealt from the day and the save's seed and shown before you choose, so nothing's rolled after.
import { PARTS, type Part } from '../battle/elements'
import { QUARTERS, type Quarter } from '../world/index'
import { CITY, levels, type City } from '../world/city'
import { shortfallOf, type StoresView } from '../world/upkeep'

/** Every number the page names (docs/contests.md, "Cheap to change"). */
export const CONTEST = {
  events: 5,
  /** Her score: the base, the lean's bonus when her part is the event's, and her day's mood. */
  score: { base: 2, lean: 2, mood: 1 },
  /** A point for each event your team has won in a row just before, up to three. */
  handoff: { step: 1, most: 3 },
  /** Your own cheer, once a contest, and the second one the city's projects can give you. */
  cheer: 2,
  second: 1,
  /** Each club's score for an event, dealt between these, and a point more each year after the first. */
  clubs: { low: 2, high: 6, yearly: 1 },
  wins: 3,
} as const

/** How she is today, from Life's mood: fired-up or sunny is up, worn out is down (`pages/duality.md`, her mood). */
export type Spirits = 'up' | 'even' | 'down'
export const spiritsOf = (mood: string | undefined): Spirits => (mood === 'fired-up' || mood === 'sunny' ? 'up' : mood === 'worn-out' ? 'down' : 'even')

export interface Contest {
  festival: string
  day: number
  /** Each event's lean, in order. */
  leans: Part[]
  /** The two clubs, and each one's score for each event. */
  clubs: readonly [Quarter, Quarter]
  scores: readonly [number[], number[]]
}
const hash = (text: string) => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7)
/** A small counter-based dealer, so the same festival on the same save is always the same contest. */
function dealer(seed: number) {
  let n = (Math.abs(Math.trunc(seed)) * 2654435761 + 1) >>> 0
  return () => { n = (Math.imul(n ^ (n >>> 15), 2246822507) + 0x9e3779b9) >>> 0; return n / 2 ** 32 }
}
/** The contest at a festival: each event's lean (the pack's order when it has one, else dealt from the festival's id), the two
 * clubs and their scores. `year` counts from 0, the save's first. */
export function contestOn(festival: string, day: number, seed: number, year = 0, leans?: readonly Part[]): Contest {
  const deal = dealer(hash(`${festival}:${day}:${seed}`))
  // Every team has all five parts, so one part leans on two events and another on none: where your matches go is the choice.
  const dealt = [...PARTS].sort((a, b) => hash(`${festival}:${day}:${a}`) - hash(`${festival}:${day}:${b}`))
  dealt[CONTEST.events - 1] = dealt[Math.floor(deal() * (CONTEST.events - 1))]!
  const order = leans && leans.length === CONTEST.events && leans.every(one => (PARTS as readonly string[]).includes(one)) ? [...leans] : dealt
  const first = Math.floor(deal() * QUARTERS.length), second = (first + 1 + Math.floor(deal() * (QUARTERS.length - 1))) % QUARTERS.length
  const { low, high, yearly } = CONTEST.clubs
  const club = () => order.map(() => low + Math.floor(deal() * (high - low + 1)) + year * yearly)
  return { festival, day, leans: order, clubs: [QUARTERS[first]!, QUARTERS[second]!], scores: [club(), club()] }
}
/** The better of the two clubs' scores at each event: the one to beat, shown as a forecast. */
export const forecast = (contest: Contest): number[] => contest.leans.map((_, i) => Math.max(contest.scores[0][i]!, contest.scores[1][i]!))

/** One of your five, as the contest needs her: who, her part, and how she is today. */
export interface Entry { who: string; part: Part; spirits: Spirits }
export interface EventResult { who: string; yours: number; theirs: number; handoff: number; won: boolean }
export interface Result { events: EventResult[]; wins: number; won: boolean }
/** Your cheers, with the city's projects behind you (docs/city.md, "Cheer"): its first two levels make your cheer louder, and its
 * third gives you a second, quieter one. The first event you name gets the loud one. */
export const cheersOf = (city: number): { count: number; loud: number } => ({ count: city >= 3 ? 2 : 1, loud: CONTEST.cheer + Math.min(2, city) * CITY.boons.cheer })
/** The city's cheer a contest may use today (docs/city.md, "Cheer" and "Upkeep"): its projects' level, and none while the budget's
 * short. The screen and the save both ask this, so they play the same contest. */
export const cityCheer = (city: City | undefined, stores: StoresView | undefined): number => (shortfallOf(stores).budget ? 0 : levels(city).cheer)
/** Plays the contest out: `seats[i]` takes event `i`, everybody once. `cheerAt` is the event (or, with the city's third level, the
 * two events) your cheer goes on, and `city` the city's projects' cheer. */
export function playContest(contest: Contest, seats: readonly Entry[], cheerAt: number | readonly number[] | null, city = 0): Result | string {
  if (seats.length !== CONTEST.events || new Set(seats.map(one => one.who)).size !== CONTEST.events) return 'Everybody takes one event.'
  const cheers = cheerAt === null ? [] : typeof cheerAt === 'number' ? [cheerAt] : [...cheerAt], { count, loud } = cheersOf(city)
  if (cheers.length > count || new Set(cheers).size !== cheers.length || cheers.some(at => !(Number.isInteger(at) && at >= 0 && at < CONTEST.events))) return 'There\'s no such event.'
  const against = forecast(contest), events: EventResult[] = []
  let run = 0
  seats.forEach((one, i) => {
    const handoff = Math.min(CONTEST.handoff.most, run * CONTEST.handoff.step)
    const yours = CONTEST.score.base + (one.part === contest.leans[i] ? CONTEST.score.lean : 0) + (one.spirits === 'up' ? CONTEST.score.mood : one.spirits === 'down' ? -CONTEST.score.mood : 0) + handoff + (cheers[0] === i ? loud : cheers.includes(i) ? CONTEST.second : 0)
    const won = yours > against[i]!
    run = won ? run + 1 : 0
    events.push({ who: one.who, yours, theirs: against[i]!, handoff, won })
  })
  const wins = events.filter(one => one.won).length
  return { events, wins, won: wins >= CONTEST.wins }
}
