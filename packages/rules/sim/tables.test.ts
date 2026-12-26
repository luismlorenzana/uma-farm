// Holds docs/rpg/definition.md and docs/foes.md to the rules: every table of odds marked `<!-- sim: name -->` is played again and compared, cell
// by cell. `pnpm --filter @farm/rules simulate` prints what the rules say today.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { flourishes, RUNS, TABLES } from './tables'

const names = Object.keys(TABLES) as (keyof typeof TABLES)[], page = ['rpg/definition.md', 'foes.md'].map(name => readFileSync(new URL(`../../../docs/${name}`, import.meta.url), 'utf8')).join('\n\n')
/** The rows of the table after a mark, by the bold words that open each. */
function written(name: string): Map<string, string[]> {
  const from = page.indexOf(`<!-- sim: ${name} -->`)
  expect(from, `the page has a table for ${name}`).toBeGreaterThan(-1)
  const [, , ...rows] = page.slice(from).split('\n\n')[0]!.split('\n').slice(1)
  return new Map(rows.map(row => { const [first, ...cells] = row.split('|').slice(1, -1).map(cell => cell.trim()); return [first!.match(/\*\*(.+?)\*\*/)![1]!, cells] }))
}
/** A cell as a number, or nothing when it's words or empty. `Never` and `Always` mean it. */
const number = (cell: string) => (cell === 'Never' ? 0 : cell === 'Always' ? 100 : /^\d+%?(?: of \d+)?$/.test(cell) ? Number.parseInt(cell, 10) : null)
/** How far a cell may be from the rules: a few points of odds or of Light, or a round. */
const room = (cell: string) => (cell === 'Never' || cell === 'Always' ? 1 : cell.endsWith('%') ? 5 : Number.parseInt(cell, 10) < 12 ? 1 : 4)

describe('the odds on the spec page', () => {
  it.each(names)('%s: what the page says is what the rules do', name => {
    const got = TABLES[name](RUNS[name]), rows = written(name)
    expect([...rows.keys()].sort()).toEqual(Object.keys(got).sort())
    for (const [row, cells] of rows) {
      const said = cells.map(cell => [cell, number(cell)] as const).filter(([, value]) => value !== null), real = got[row]!.filter(value => value !== null)
      expect(said.length, `${name}: ${row}`).toBe(real.length)
      said.forEach(([cell, value], i) => expect(Math.abs(value! - real[i]!), `${name}: ${row} says ${cell}, and it's ${real[i]!.toFixed(1)}`).toBeLessThanOrEqual(room(cell)))
    }
  }, 60_000)
  it('promises two things about every way of playing', () => {
    // Only striking never wins, and a team that thinks always gets through the first fight with all five, whoever they are.
    expect(TABLES.five(100)['Only Strike']![0]).toBe(0); expect(TABLES.night(20)['Only striking']![0]).toBe(0)
    expect(TABLES.teams(10)['All five against three']).toEqual([100, 100, 100])
  }, 60_000)
  it('makes every coven woman a real fight, and none a wall', () => { for (const [coven, odds] of Object.entries(TABLES.covens(6))) for (const won of odds) { expect(won, coven).toBeGreaterThan(60); expect(won, coven).toBeLessThan(92) } }, 60_000)
  it('keeps every flourish small', () => { for (const [flourish, points] of Object.entries(flourishes(6))) expect(Math.abs(points), flourish).toBeLessThan(15) }, 60_000)
})

if (process.env['SHOW']) it('prints them', () => {
  const lines = names.flatMap(name => [`\n${name}`, ...Object.entries(TABLES[name](RUNS[name])).map(([row, cells]) => row.padEnd(52) + cells.map(cell => (cell === null ? '-' : cell.toFixed(1)).padStart(8)).join(''))])
  const each = Object.entries(flourishes(20)).map(([name, points]) => name.padEnd(12) + points.toFixed(0).padStart(4))
  console.log([...lines, '\nwhat each flourish adds against the Herald, in points', ...each].join('\n'))
}, 600_000)
