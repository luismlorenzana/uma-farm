// A Heroine's sheet: four choices from shared lists and a flourish (HR22). The pack holds all 200, as a `sheet` piece at
// `heroine/<id>/sheet`. Nothing about any one of them is written in code.
import { ELEMENTS, FLOURISHES, HABITS, PARTS, petalsOf, STYLES, type Element, type Flourish, type Habit, type Keepsake, type Part, type Petals, type Style } from './elements'
import type { HeroSpec } from './fight'
import { NUMBERS } from './numbers'

export interface HeroineSheet { element: Element; style: Style; part: Part; habit: Habit; flourish: Flourish }
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { sheet: HeroineSheet }
}

/** Her sheet from the pack, or what's wrong with it in plain words. */
export function sheetProblem(data: unknown): string | null {
  const row = (data ?? {}) as Record<string, unknown>, among = (list: readonly string[], key: string) => (list.includes(row[key] as string) ? null : `${key} is ${JSON.stringify(row[key])}, and should be one of ${list.join(', ')}`)
  const wrong = among(ELEMENTS, 'element') ?? among(STYLES, 'style') ?? among(PARTS, 'part') ?? among(HABITS, 'habit')
  return wrong ?? among(FLOURISHES[row['part'] as Part], 'flourish')
}

/** She, ready for a fight: her body and speed from her part, and what you two have made of her since. */
export const fighterOf = (id: string, sheet: HeroineSheet, more: { petals?: Petals; keepsakes?: readonly Keepsake[] } = {}): HeroSpec => ({
  id, ...sheet, breath: NUMBERS.hero.breath, ...NUMBERS.parts[sheet.part],
  ...(more.petals?.length && { petals: petalsOf(sheet.style, sheet.part, more.petals) }), ...(more.keepsakes?.length && { keepsakes: [...more.keepsakes] }),
})

/** Everything wrong with a whole cast, for the check before a pack is released. Every sheet can be read and no two are the same;
 * two who share an element and a flourish at least fight differently; and every team has five elements and all five parts. */
export function castProblems(sheets: Readonly<Record<string, unknown>>, teams: readonly (readonly string[])[]): string[] {
  const problems: string[] = [], rows = new Map<string, string>(), twins = new Map<string, string>()
  const same = (seen: Map<string, string>, key: string, id: string, why: string) => { const first = seen.get(key); if (first) problems.push(`${first} and ${id} ${why}`); else seen.set(key, id) }
  for (const [id, data] of Object.entries(sheets)) {
    const wrong = sheetProblem(data)
    if (wrong) { problems.push(`${id}: ${wrong}`); continue }
    const { element, style, part, habit, flourish } = data as HeroineSheet
    same(rows, [element, style, part, habit, flourish].join(), id, 'have the same sheet')
    same(twins, [element, style, flourish].join(), id, 'share an element, a way of fighting and a flourish')
  }
  for (const [i, team] of teams.entries()) {
    const five = team.map(id => sheets[id] as HeroineSheet | undefined), kinds = (key: 'element' | 'part') => new Set(five.map(one => one?.[key])).size
    if (five.some(one => !one || sheetProblem(one))) { problems.push(`team ${i + 1} has somebody without a sheet`); continue }
    if (team.length !== 5 || kinds('element') !== 5) problems.push(`team ${i + 1} doesn't have five elements`)
    if (kinds('part') !== PARTS.length) problems.push(`team ${i + 1} doesn't have all five parts`)
  }
  return problems
}
