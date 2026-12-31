// A whole campaign of growing, carried in one save (the battle spec, "Growing"; docs/night.md, "The regions"). The page's
// tables of it are held by tables.test.ts; this holds what they promise.
import { expect, it } from 'vitest'
import { FIVE } from './five'
import { applyRpg, rushes, startRpg, type RpgState } from '../battle/module'
import { NUMBERS as N } from '../battle/numbers'
import { CLEAR_MIRRORS, REGION_IDS, REGIONS, tonight, type RegionId } from '../battle/regions'
import { campaign } from './campaign'

it('carries one save from the home crossing\'s to the deep, arriving at each region near its rank', () => {
  for (const seed of [1, 2, 3]) {
    const run = campaign(seed)
    let before = 0
    for (const region of REGION_IDS) {
      const { night, rank } = run.arrive[region]
      expect(night, region).toBeGreaterThan(before); before = night
      expect(Math.abs(rank - REGIONS[region].rank), `${region}: rank ${rank} on arrival, and it's ${REGIONS[region].rank}`).toBeLessThanOrEqual(2)
    }
    expect(run.rank).toBeGreaterThan(REGIONS.deep.rank)
    expect(run.reached[N.rank.other]).toBeLessThan(run.arrive['storm-steel'].night)
  }
}, 120_000)

it('lets a lantern far above any region free its lost things with a flash, and its fights rush themselves (HR3, HR24)', () => {
  const down = (region: RegionId, rank: number, more: Partial<RpgState> = {}) => applyRpg({ ...startRpg(), ...(region === 'deep' && { mirrors: { ...CLEAR_MIRRORS } }), ...more }, { type: 'rpg/night', region, order: { party: FIVE.map(one => one.id), bonds: [], seed: 5, heroes: [...FIVE], rank } })
  for (const region of REGION_IDS) {
    const above = down(region, REGIONS[region].rank + N.rank.far), level = down(region, REGIONS[region].rank)
    expect(rushes(above), region).toBe(true); expect(rushes(level), region).toBe(false); expect(rushes(down(region, REGIONS[region].rank, { setting: { rush: true } })), region).toBe(true)
    const foe = tonight(5, 0, region).out[0]!.id, freed = applyRpg(above, { type: 'rpg/meet', foe, how: 'flash', at: [12, 0] })
    expect(freed.fight, region).toBeUndefined(); expect(freed.night!.clear, region).toContain('0:' + foe)
    expect(applyRpg(level, { type: 'rpg/meet', foe, how: 'flash', at: [12, 0] }).fight, region).toBeDefined()
  }
})
