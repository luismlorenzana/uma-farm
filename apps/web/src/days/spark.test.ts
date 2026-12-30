// docs/life.md, "The Farm's own Spark pace": the Farm's numbers are Life's for this game, and the pace they make. A night down
// spends what the battle spec says (HR28); time together fills it as the Farm's table says.
import { NUMBERS } from '@farm/rules/battle'
import { drainBar, fillBar } from '@luismlorenzana/uma-engine'
import { DEFAULT_TUNING, TUNINGS } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { FARM_TUNING } from './projects'

/** A night at the well with a boss at the end: six street fights and the square (HR28). */
const NIGHT = 6 * NUMBERS.spark.fight + NUMBERS.spark.boss
const FIVE = ['a', 'b', 'c', 'd', 'e']

/** Two weeks of nights with the same five, and what the days give back. Returns each woman's lowest Spark and her last. */
function fortnight(day: (n: number, bars: Record<string, number>) => void) {
  const bars: Record<string, number> = Object.fromEntries(FIVE.map((one) => [one, 100])), low: Record<string, number> = { ...bars }
  for (let n = 0; n < 14; n++) {
    day(n, bars)
    for (const one of FIVE) { bars[one] = drainBar(bars[one]!, NIGHT); low[one] = Math.min(low[one]!, bars[one]!) }
  }
  return { low, last: bars }
}

describe('the Farm\'s own Spark', () => {
  it('is the Farm\'s table in Life, over the shared one: a meal, a supper and a festival worth more, the rest as shared', () => {
    expect(TUNINGS.farm.bar).toEqual({ ...DEFAULT_TUNING.bar, ...FARM_TUNING.bar })
    expect(TUNINGS.farm.bar.eat).toBeGreaterThan(DEFAULT_TUNING.bar.eat); expect(TUNINGS.farm.bar.festival).toBe(30)
    expect(TUNINGS.quest).toEqual(DEFAULT_TUNING); expect(TUNINGS.cyberpunk).toEqual(DEFAULT_TUNING)
  })
  it('keeps the five above 50, so Dating\'s lift stays lit, for a player who goes down every night and sups with four of them', () => {
    const { low } = fortnight((n, bars) => {
      // Four visits by day, each a meal with one of the five in turn, and supper at the long table with the other four.
      for (let v = 0; v < 4; v++) { const one = FIVE[(n * 4 + v) % 5]!; bars[one] = fillBar(bars[one]!, 'meal', TUNINGS.farm.bar.eat) }
      for (const one of FIVE.filter((_, i) => i !== n % 5)) bars[one] = fillBar(bars[one]!, 'meal', TUNINGS.farm.bar.supper)
    })
    for (const one of FIVE) expect(low[one], one).toBeGreaterThan(50)
  })
  it('lets their Spark fall under 25 within a week for a player who goes down every night and never sees them by day', () => {
    let under: number | undefined
    const bars: Record<string, number> = Object.fromEntries(FIVE.map((one) => [one, 100]))
    for (let n = 0; n < 7 && under === undefined; n++) { for (const one of FIVE) bars[one] = drainBar(bars[one]!, NIGHT); if (bars.a! < 25) under = n + 1 }
    expect(under).toBeDefined(); expect(under!).toBeLessThanOrEqual(7)
    expect(bars.a).toBeGreaterThanOrEqual(0)
  })
  it('lets an evening together set her back to full, whatever the nights took', () => {
    expect(fillBar(drainBar(100, NIGHT * 4), 'night')).toBe(100)
  })
})
