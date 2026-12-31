// Uma Design's export holds together: every chart has its numbers in shape, a spec page that exists, and nothing but
// numbers and the rules' words. With DESIGN_EXPORT=1 (`pnpm design:export`) it also writes the full export to
// .cache/design/design.json, where uma-platform's tools/design/sync.mjs reads it.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { designExport } from './design'
import { deskSeason } from './place'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

describe('the design export', () => {
  const exported = designExport({ runs: 12, seeds: 1, builtAt: '2027-01-01T00:00:00.000Z' })
  it('gives each chart a stable id, a pillar, a spec page that exists, and one number for every x', () => {
    expect(exported.schema).toBe(1)
    expect(new Set(exported.charts.map(c => c.id)).size).toBe(exported.charts.length)
    for (const chart of exported.charts) {
      expect(['bonds', 'place', 'fight', 'bigger']).toContain(chart.pillar)
      expect(existsSync(join(root, chart.spec.path)), chart.spec.path).toBe(true)
      expect(chart.series.length).toBeGreaterThan(0)
      for (const series of chart.series) {
        expect(series.values).toHaveLength(chart.x.values.length)
        for (const v of series.values) expect(v === null || Number.isFinite(v)).toBe(true)
      }
    }
    expect(existsSync(join(root, exported.life.spec.path))).toBe(true)
  })
  it('reads its numbers from the rules: the parts, the costs, the ranks and the night’s Spark', () => {
    const chart = (id: string) => exported.charts.find(c => c.id === id)!
    expect(chart('fight.parts').series.map(s => s.id)).toEqual(['health', 'power', 'pace'])
    expect(chart('growth.next').series[0]!.values[0]).toBeGreaterThan(0)
    expect(chart('growth.gap').series[0]!.values[20]).toBe(1)
    expect(chart('fight.winrate').series[0]!.values.every(v => v !== null && v >= 0 && v <= 100)).toBe(true)
    expect(exported.life.tuning.bar.talk).toBeGreaterThan(0)
  })
  it('charts all four pillars, and gives the place its stores and their season', () => {
    const pillars = new Set(exported.charts.map(c => c.pillar))
    expect([...pillars].sort()).toEqual(['bigger', 'bonds', 'fight', 'place'])
    expect(exported.stores.stores.map(s => s.id)).toEqual(['power', 'fuel', 'budget'])
    for (const store of exported.stores.stores) expect(exported.stores.season.have[store.id]).toHaveLength(exported.stores.season.days.length)
    expect(exported.life.tuning.bar.supper).toBeGreaterThan(exported.charts.find(c => c.id === 'bonds.fill')!.series[1]!.values[2]!)
  })
  it.runIf(process.env.DESIGN_EXPORT === '1')('writes the full export', () => {
    const file = join(root, '.cache', 'design', 'design.json')
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(designExport()) + '\n')
    console.log(`Wrote ${file}`)
  }, 600_000)
})

describe('the pillars\' place charts (docs/pillars.md)', () => {
  it('opens about eight projects by day 30 and all fifteen public works by day 60 with the council voting, on each of the five seeds the chart plays', () => {
    for (let seed = 1; seed <= 5; seed++) { const open = deskSeason(60, seed); expect(open[29]!, `seed ${seed}`).toBeGreaterThanOrEqual(8); expect(open[29]!).toBeLessThanOrEqual(9); expect(open[59]!).toBe(15) }
  })
})
