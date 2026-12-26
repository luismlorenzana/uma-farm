// A Heroine's sheet: four choices from shared lists and a flourish (HR22). The pack holds each as a `sheet` piece, `sheet/<id>`.
// Nothing about any one of them is written in code: whoever has none yet is dealt one, the same every time.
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

/** Where the pack keeps her sheet. */
export const sheetPiece = (id: string) => `sheet/${id}`
/** One of a team, as the pack has her: her element is in the shared register, and her sheet may not be written yet. */
export interface Dealt { id: string; element?: string | undefined; sheet?: unknown }
/** The five's sheets, in their order. Hers from the pack if it can be read. Whoever has none is dealt one from her id: her own
 * element if the pack knows it, a part nobody else has, and the rest by chance. Always ask for her whole team, so she's the same
 * wherever she's seen. */
export function dealSheets(team: readonly Dealt[]): HeroineSheet[] {
  const written = team.map(one => (one.sheet !== undefined && !sheetProblem(one.sheet) ? one.sheet as HeroineSheet : null))
  const isElement = (name: string | undefined): name is Element => (ELEMENTS as readonly string[]).includes(name ?? '')
  const taken = new Set(written.flatMap((sheet, i) => sheet?.element ?? (isElement(team[i]!.element) ? team[i]!.element as Element : [])))
  const parts = PARTS.filter(part => !written.some(sheet => sheet?.part === part)), first = chance(team.map(one => one.id).join())()
  let seat = Math.floor(first * parts.length)
  return team.map((one, i) => {
    const sheet = written[i]
    if (sheet) return sheet
    const next = chance(one.id), any = <T>(list: readonly T[]) => list[Math.floor(next() * list.length)]!
    const element = isElement(one.element) ? one.element : any(ELEMENTS.filter(name => !taken.has(name))), part = parts.length ? parts[seat++ % parts.length]! : any(PARTS)
    taken.add(element)
    return { element, style: any(STYLES), part, habit: any(HABITS), flourish: any(FLOURISHES[part]) }
  })
}
/** The same numbers for the same words, on every device. */
function chance(words: string): () => number {
  let a = 2166136261
  for (let i = 0; i < words.length; i++) a = Math.imul(a ^ words.charCodeAt(i), 16777619)
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** She, ready for a fight: her body and speed from her part, and what you two have made of her since. */
export const fighterOf = (id: string, sheet: HeroineSheet, more: { petals?: Petals; keepsakes?: readonly Keepsake[] } = {}): HeroSpec => ({
  id, ...sheet, breath: NUMBERS.hero.breath, ...NUMBERS.parts[sheet.part],
  ...(more.petals?.length && { petals: petalsOf(sheet.style, sheet.part, more.petals) }), ...(more.keepsakes?.length && { keepsakes: [...more.keepsakes] }),
})

/** Alone, in her opening, everybody has the same body, and nothing of her own yet but her colour and what she's like (HR31). */
export const aloneOf = (id: string, { element, style, part, habit }: HeroineSheet): HeroSpec => ({ id, element, style, part, habit, ...NUMBERS.hero })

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
