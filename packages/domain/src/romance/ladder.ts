import type { Love } from '../save/v4'

const rungs = (letter: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${letter}${i + 1}`)
/** Every step of her route in order, what `nextRung` names: the 26 rungs with an event (without her
 * arrival) and the spouse levels S2 and S4, which have none and come at night. */
export const ROUTE_RUNGS: readonly string[] = [...rungs('f', 10), 'confession', ...rungs('r', 10), 'proposal', 'wedding', ...rungs('s', 5)]
/** The rungs that cost nothing: each is Ready the day after the rung before (the proposal also needs a ring). */
export const WAITING_RUNGS: readonly string[] = ['confession', 'proposal', 'wedding']
/** The spouse levels with no Ready event: they come at night when their bar fills (the morning plays their scene). */
export const NIGHT_RUNGS: readonly string[] = ['s2', 's4']

/** Heart n on friendship and romance costs 160 + 40n. */
export const HEART_BASE = 160
export const HEART_STEP = 40
/** A spouse level costs 600. */
export const SPOUSE_COST = 600

/** What a rung costs: 160 + 40n for a friendship or romance heart, 600 a spouse level, 0 a waiting rung. */
export function costOf(rung: string): number {
  if (!ROUTE_RUNGS.includes(rung)) throw new RangeError(`No rung ${rung}`)
  if (WAITING_RUNGS.includes(rung)) return 0
  return rung.startsWith('s') ? SPOUSE_COST : HEART_BASE + HEART_STEP * Number(rung.slice(1))
}
/** A whole route: 3,800 a friendship or romance ladder, 3,000 the spouse ladder, 10,600 in all. */
export const ROUTE_POINTS = ROUTE_RUNGS.reduce((sum, rung) => sum + costOf(rung), 0)

/** Her next rung, or null once S5 has played (her route is complete). */
export function nextRung(love: Pick<Love, 'stage' | 'level'>): string | null {
  switch (love.stage) {
    case 'friendship': return `f${love.level + 1}`
    case 'romance': return `r${love.level + 1}`
    case 'spouse': return love.level >= 5 ? null : `s${love.level + 1}`
    default: return love.stage
  }
}

/** Her bar toward the next rung: its points held to the cost, the cost, what's banked past it, and whether it's
 * full. A waiting rung's bar is full at once, every point banked into the next ladder. A complete route has none. */
export interface Bar {
  rung: string | null
  points: number
  cost: number
  banked: number
  full: boolean
}
export function bar(love: Pick<Love, 'stage' | 'level' | 'points'>): Bar {
  const rung = nextRung(love)
  if (rung === null) return { rung, points: 0, cost: 0, banked: 0, full: false }
  const cost = costOf(rung)
  return { rung, points: Math.min(love.points, cost), cost, banked: Math.max(0, love.points - cost), full: love.points >= cost }
}
