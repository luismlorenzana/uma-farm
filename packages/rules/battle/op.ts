// A city's op: two fights at once, linked (docs/op.md). The first front is the city's five Leaders against the coven woman who holds
// its mirror; the second is your chosen team against her hollowborn. One lantern stands at one front at a time, both burn the same
// Light, and what falls on one shows on the other. Every number is in `NUMBERS.op`, so it's cheap to change.
import { prepare, result, type Fight, type Move, type Order } from './battle'
import type { BattleReport, Moment } from './contracts'
import { NUMBERS } from './numbers'
import type { Pane } from './glass'

const N = NUMBERS.op
/** One front's fight, as the save keeps a fight. */
export interface Front { order: Order; now: Fight; moves: Move[]; tries: number }
export interface Op {
  /** The story's name for it, the same on both fronts. */
  of: string
  /** Which front the lantern's at: 0 is the Leaders', 1 is your team's. */
  at: 0 | 1
  /** The front the lantern isn't at, exactly as it was left. */
  away: Front
  /** Both fronts' orders, to start the op again from the beginning. */
  orders: [Order, Order]
  /** The first front's glass, put by while the route's cut. */
  cut?: Pane[]
  /** The second front's later waves, one for each team still to step in (docs/op.md, "The second front, held by three teams"). */
  waves?: Order[]
  /** Every wave's order, the first included, to start the op again from the beginning. Left out, there's one. */
  all?: Order[]
  /** Who fought in the waves that are over, and what they did, for Life. */
  done?: { fought: string[]; moments: Moment[] }
}
/** How many waves the second front has in all. */
export const wavesOf = (op: Pick<Op, 'all'>): number => Math.max(1, op.all?.length ?? 1)

/** Both fronts on the op's one Light: `NUMBERS.op.light`, or what the first front's order says (the city's readiness adds to it,
 * docs/city.md, "Upkeep"). */
const sharedOn = (light: number) => (order: Order): Order => ({ ...order, light: { now: light, most: light } })
/** The op as it starts: the lantern at the Leaders' front, both fronts on the op's Light. `more` are the second front's later
 * waves, one for each team after the first (docs/op.md, "The second front, held by three teams"). */
export function beginOp(of: string, first: Order, second: Order, more: readonly Order[] = []): { fight: Front; op: Op } {
  const shared = sharedOn(first.light?.most ?? N.light), wave = (order: Order) => shared({ ...order, encounter: order.encounter || N.second })
  const orders: [Order, Order] = [shared(first), wave(second)], waves = more.slice(0, 2).map(wave)
  return { fight: { order: orders[0], now: prepare(orders[0]), moves: [], tries: 1 }, op: { of, at: 0, away: { order: orders[1], now: prepare(orders[1]), moves: [], tries: 1 }, orders, ...(waves.length && { waves, all: [orders[1], ...waves] }) } }
}
/** Your team's front is over, won or lost, and another team's still to come: she steps in against the next wave, on the Light
 * that's left, and the way through is open again. The lantern stays where it is. */
export function stepIn(fight: Front, op: Op): { fight: Front; op: Op } | null {
  const [next, ...later] = op.waves ?? []
  if (op.at !== 1 || !fight.now.over || !next) return null
  const order = { ...next, light: { ...fight.now.light } }, done = { fought: [...(op.done?.fought ?? []), ...fight.now.heroes.map(one => one.id)], moments: [...(op.done?.moments ?? []), ...fight.now.moments] }
  const away = op.cut ? { ...op.away, now: { ...op.away.now, panes: op.cut } } : op.away
  const { cut: _, waves: __, ...rest } = op
  return { fight: { order, now: prepare(order), moves: [], tries: 1 }, op: { ...rest, away, done, ...(later.length && { waves: later }) } }
}
/** Whether the lantern can be carried now: at one of your moves, with nobody waiting on an answer, or once this front's over. */
export const mayCarry = (now: Fight): boolean => (now.over !== null && !(now.over === 'won' && now.foes.some(foe => foe.masks))) || (now.turn !== null && now.deal === null && now.asking === null)
/** Carries the lantern to the other front. The Light comes with it, since it's one lantern. */
export function carry(fight: Front, op: Op): { fight: Front; op: Op } {
  const there: Front = { ...op.away, now: { ...op.away.now, light: { ...fight.now.light } } }
  return { fight: there, op: { ...op, at: op.at === 0 ? 1 : 0, away: fight } }
}
/** After a move on one front, what it does to the other (docs/op.md, "How they link"). */
export function link(before: Fight, fight: Front, op: Op): Op {
  const now = fight.now, away = { ...op.away, now: structuredClone(op.away.now) as Fight }
  let { cut } = op
  if (op.at === 1) {
    // Sent home on your team's front: a piece of her mask on the Leaders'.
    const home = now.events.filter(event => event.is === 'home' && !before.foes.find(foe => foe.id === event.who)?.masks).length
    const her = away.now.foes.find(foe => foe.masks && foe.health > 0)
    if (her && home) her.health = Math.max(1, her.health - Math.round(her.most * (N.home / wavesOf(op)) * home))
    // The route: lost, the Leaders' glass is put by; won back, it's theirs again.
    if (N.cut && now.over === 'lost' && !cut) { cut = away.now.panes; away.now.panes = [] }
    if (now.over === 'won' && cut) { away.now.panes = cut; cut = undefined }
  } else if (N.crack && now.events.some(event => event.is === 'mask')) {
    // A mask cracked on the Leaders' front: everybody on the other front goes down.
    const up = away.now.foes.filter(foe => foe.health > 0)
    for (const foe of up) { foe.dazzled = true; foe.wary = false }
    if (up.length && away.now.turn && away.now.heroes.filter(one => one.health > 0).length > 1) away.now.offer = true
  }
  const { cut: _, ...rest } = op
  return { ...rest, away, ...(cut && { cut }) }
}
/** Whether the op itself is lost: the Light's out, or everybody on the Leaders' front is. Your team's front lost only cuts the route. */
export const opLost = (fight: Front, op: Op): boolean => fight.now.light.now <= 0 || (op.at === 0 ? fight.now.over === 'lost' : op.away.now.over === 'lost')
/** Whether she's freed, and the op won. */
export const opWon = (fight: Front, op: Op): boolean => op.at === 0 && fight.now.over === 'won'
/** What Life hears when the op's put away, won or lost: everybody on both fronts fought, the Leaders as against a boss. */
export function opTold(fight: Front, op: Op): BattleReport {
  const [first, second] = op.at === 0 ? [fight.now, op.away.now] : [op.away.now, fight.now]
  const base = result(first) ?? { encounter: first.encounter, won: false, fought: first.heroes.map(one => one.id), barSpent: Object.fromEntries(first.heroes.map(one => [one.id, NUMBERS.spark.boss])), moments: first.moments }
  const spent = { ...base.barSpent }, theirs = [...(op.done?.fought ?? []), ...second.heroes.map(one => one.id)]
  for (const one of theirs) spent[one] = (spent[one] ?? 0) + NUMBERS.spark.fight
  return { ...base, won: opWon(fight, op), fought: [...new Set([...base.fought, ...theirs])], barSpent: spent, moments: [...base.moments, ...(op.done?.moments ?? []), ...second.moments] }
}
