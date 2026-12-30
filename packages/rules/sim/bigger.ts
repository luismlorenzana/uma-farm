// The bigger mode's odds, played with the real rules: how often a festival contest is won by how you seat it (docs/contests.md,
// "How hard it is"), and how often a careful player frees a city's op by the Light it starts on (docs/op.md, and the city's
// readiness in docs/city.md, "Upkeep"). The tests hold the odds the pages state; the design export charts them.
import { PARTS, type Part } from '../battle/elements'
import { applyRpg, startRpg, type RpgCommand, type RpgState } from '../battle/module'
import { NUMBERS } from '../battle/numbers'
import { contestOn, playContest, type Contest, type Entry, type Result, type Spirits } from '../contest'
import { FIVE, order } from './five'
import { careful } from './players'

/** One of each part, on the day's spirits. */
export const team = (spirits: Spirits[] = ['even', 'even', 'even', 'even', 'even']): Entry[] => PARTS.map((part, i) => ({ who: `w${i}`, part, spirits: spirits[i]! }))
/** Every way to seat five, for the player who plans. */
const orders = (items: Entry[]): Entry[][] => (items.length <= 1 ? [items] : items.flatMap((one, i) => orders(items.filter((_, j) => j !== i)).map(rest => [one, ...rest])))
/** The best seating and cheer there is: the player who reads the forecast and their moods. */
export function best(contest: Contest, five: Entry[], city: number): Result {
  let top: Result | undefined
  const places = city >= 3 ? [0, 1, 2, 3, 4].flatMap(a => [0, 1, 2, 3, 4].filter(b => b > a).map(b => [a, b])) : [0, 1, 2, 3, 4].map(a => [a])
  for (const seats of orders(five)) for (const cheer of places) {
    const result = playContest(contest, seats, cheer, city) as Result
    if (!top || result.wins > top.wins) top = result
  }
  return top!
}
/** Seats whoever matches each event's lean, in order, and cheers the first event: no forecast, no moods. */
export function byPart(contest: Contest, five: Entry[], city: number): Result {
  const left = [...five], seats = contest.leans.map((lean: Part) => { const i = Math.max(0, left.findIndex(one => one.part === lean)); return left.splice(i, 1)[0]! })
  return playContest(contest, seats, 0, city) as Result
}
const MOODS: Spirits[] = ['up', 'up', 'even', 'even', 'even', 'down']
/** The share of contests won, over `tries` festivals with the five's moods spread as a season spreads them. */
export function contestOdds(play: (contest: Contest, five: Entry[], city: number) => Result, city = 0, tries = 600): number {
  let won = 0
  for (let i = 0; i < tries; i++) {
    const contest = contestOn(`fair-${i % 6}`, 10 + i, i * 7919), five = team(PARTS.map((_, j) => MOODS[(i * 5 + j * 3 + (i >> 2)) % MOODS.length]!))
    if (play(contest, five, city).won) won++
  }
  return won / tries
}

const OF = 'home/a-city/op/objective'
const go = (state: RpgState, ...commands: RpgCommand[]) => commands.reduce(applyRpg, state)
/** Plays the front the lantern's at, carefully, to its end. */
function play(state: RpgState, most = 200): RpgState {
  let now = state
  for (let i = 0; i < most && now.fight && !now.fight.now.over; i++) now = go(now, { type: 'rpg/move', move: careful()(now.fight!.now) })
  return now
}
/** One op with three teams on the second front, played by a careful player who holds the second front first, on `light`. */
export function opWon(seed: number, light: number = NUMBERS.op.light): boolean {
  const teams = [1, 2, 3].map(n => FIVE.map(one => ({ ...one, id: `${one.id}-${n}` })))
  const wave = (n: number) => order(NUMBERS.op.second, { seed: seed + n, heroes: teams[n]!, party: teams[n]!.map(one => one.id) })
  let state = go(startRpg(), { type: 'rpg/op', of: OF, first: order('masks', { seed, light: { now: light, most: light } }), second: wave(0), more: [wave(1), wave(2)] }, { type: 'rpg/carry' })
  for (let n = 0; n < 3 && state.op?.at === 1; n++) {
    state = play(state)
    if (state.fight?.now.over === 'lost') state = play(go(state, { type: 'rpg/again' }))
    if (!state.fight) return false
    state = go(state, { type: 'rpg/leave' })
  }
  state = play(state)
  return state.fight?.now.over === 'won' && state.op?.at === 0
}
/** The share of ops a careful player frees on `light`, over `seeds` seeds. */
export const opOdds = (light: number, seeds = 12): number => Array.from({ length: seeds }, (_, i) => opWon(i + 1, light)).filter(Boolean).length / seeds
