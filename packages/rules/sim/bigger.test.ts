// The pillars' op chart (docs/pillars.md, "The charts"; docs/op.md): how often a careful player frees a city's op by the city's
// readiness. Drawn by `opOdds` on 40 seeded ops a level, as the design export draws it; held here within 5 points.
import { expect, it } from 'vitest'
import { NUMBERS } from '../battle/numbers'
import { SHORT } from '../world/upkeep'
import { opOdds } from './bigger'

it('frees about 70% of ops with no store kept up, 75% with one or two, and 83% with all three', () => {
  const at = (kept: number) => opOdds(NUMBERS.op.light + kept * SHORT.op.light, 40)
  for (const [kept, page] of [[0, 0.7], [1, 0.75], [2, 0.75], [3, 0.83]] as const) expect(Math.abs(at(kept) - page), `${kept} kept`).toBeLessThanOrEqual(0.05)
}, 60_000)
