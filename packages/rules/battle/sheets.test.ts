import { expect, it } from 'vitest'
import { cast } from '../sim/five'
import { FLOURISHES, PARTS } from './elements'
import { NUMBERS } from './numbers'
import { aloneOf, castProblems, dealSheets, fighterOf, sheetProblem, type HeroineSheet } from './sheets'

const sheet: HeroineSheet = { element: 'gale', style: 'blade', part: 'striker', habit: 'held', flourish: 'finisher' }

it('reads a Heroine from five choices, and nothing else', () => {
  expect(sheetProblem(sheet)).toBeNull()
  expect(fighterOf('her', sheet)).toEqual({ id: 'her', ...sheet, breath: NUMBERS.hero.breath, ...NUMBERS.parts.striker })
  expect(fighterOf('her', sheet, { petals: [1, 0], keepsakes: ['quick'] })).toMatchObject({ petals: ['through', 'long'], keepsakes: ['quick'] })
})
it('says what\'s wrong with a sheet it can\'t read', () => {
  expect(sheetProblem({ ...sheet, element: 'jam' })).toContain('element is "jam"'); expect(sheetProblem({ ...sheet, part: 'star' })).toContain('striker, guard')
  // A flourish belongs to its part.
  expect(sheetProblem({ ...sheet, flourish: 'feeds' })).toContain('flourish is "feeds"'); expect(sheetProblem(undefined)).toContain('element')
})
it('passes 200 of them in forty teams', () => {
  const { sheets, teams } = cast(3), rows = Object.values(sheets)
  expect(rows).toHaveLength(200); expect(castProblems(sheets, teams)).toEqual([])
  for (const part of PARTS) for (const flourish of FLOURISHES[part]) expect(rows.filter(row => row.flourish === flourish).length).toBeGreaterThan(0)
})
it('finds twins, a team without five elements, one without all five parts, and somebody missing', () => {
  const { sheets, teams } = cast(3), [a, b, c] = teams[0]!, ids = [...teams[0]!], given = { ...sheets }
  const check = (change: Record<string, HeroineSheet>) => castProblems({ ...given, ...change }, [ids])
  expect(check({ [b!]: { ...given[b!]!, element: given[a!]!.element } }).join()).toContain('five elements')
  expect(check({ [b!]: { ...given[a!]!, element: given[b!]!.element, habit: 'alone' } }).join()).toContain('all five parts')
  expect(check({ extra: given[c!]! }).join()).toContain('the same sheet')
  expect(castProblems({ one: sheet, two: { ...sheet, habit: 'pass' } }, []).join()).toContain('share an element, a way of fighting and a flourish')
  expect(castProblems(given, [['nobody', ...ids.slice(1)]]).join()).toContain('without a sheet')
})
it('deals a sheet to whoever has none, the same every time, and keeps every team whole', () => {
  const { sheets, teams } = cast(3), dealt: Record<string, HeroineSheet> = {}
  // The pack knows everybody's element before her sheet is written, and here some of the sheets are.
  for (const [n, team] of teams.entries()) {
    const five = team.map((id, i) => ({ id, element: sheets[id]!.element, ...(i < n % 6 && { sheet: sheets[id] }) })), given = dealSheets(five)
    team.forEach((id, i) => { dealt[id] = given[i]!; expect(given[i]!.element).toBe(sheets[id]!.element); if (i < n % 6) expect(given[i]).toEqual(sheets[id]) })
    expect(dealSheets(five)).toEqual(given)
  }
  // Two who were dealt theirs may be twins. Nobody's team is short of anything.
  expect(castProblems(dealt, teams).filter(one => one.startsWith('team'))).toEqual([])
  expect(Object.values(dealt).every(one => sheetProblem(one) === null)).toBe(true)
  // A sheet nobody can read is no sheet, and a pack that doesn't know her element still gives her one.
  const odd = dealSheets([{ id: 'one', sheet: { element: 'jam' } }, { id: 'two', element: 'jam' }])
  expect(odd.every(one => sheetProblem(one) === null)).toBe(true); expect(new Set(odd.map(one => one.element)).size).toBe(2)
})
it('makes everybody the same alone, but for her colour and what she\'s like', () => {
  expect(aloneOf('her', sheet)).toEqual({ id: 'her', element: 'gale', style: 'blade', part: 'striker', habit: 'held', ...NUMBERS.hero })
})
