// Who can go down, and what a night reads from the pack (docs/night.md, "Going down"). Nothing here is written: the teams and
// their talk are the pack's.
import type * as rpg from '@farm/rules/battle'
import { isDone, partyPiece, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'

/** What's waiting to be given back today: anything that came up on a night before this one (docs/night.md). */
export const waiting = (state: rpg.RpgState | undefined, day: number | undefined): rpg.Carrying[] => (day === undefined ? [] : (state?.back ?? []).filter((one) => one.day < day))

/** Every team whose party chat you've had, in the pack's order. The well opens with the first. */
export async function teamsReady(library: Library, story: StoryState | undefined): Promise<Party[]> {
  if (!story?.played.length) return []
  const numbers = [...new Set(await Promise.all(library.heroines().map(async (id) => (await library.person(id).catch(() => undefined))?.party)))]
  const parties = await Promise.all(numbers.map(async (n) => (n === undefined ? undefined : (await library.find(partyPiece(n), 'party').catch(() => undefined))?.data)))
  const ready = await Promise.all(parties.map(async (party) => (party && party.members.length === 5 && await isDone(library, story, `party/${party.number}/chat`) ? party : undefined)))
  return ready.filter((party): party is Party => !!party).sort((a, b) => a.number - b.number)
}

/** The same streets for the same evening in the same city. */
export const nightSeed = (seed: number, day: number) => (Math.imul(Math.abs(Math.trunc(seed)) + 1, 2654435761) + day * 7919) >>> 0 || 1

/** One of the pack's lines for the place by day (`street/<n>`), the same one all evening. */
export async function streetLine(library: Library, day: number): Promise<string | undefined> {
  const rows = (await library.list('street').catch(() => [])).filter((row) => /^street\/\d+$/.test(row.id))
  if (!rows.length) return undefined
  const row = rows.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))[day % rows.length]!
  const piece = await library.find(row.id, 'scene').catch(() => undefined) ?? await library.find(row.id, 'line').catch(() => undefined)
  return said(piece?.data)
}

/** A world line is written as a scene with one step, or as a line. */
export function said(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined
  if ('line' in data && typeof data.line === 'string') return data.line
  const step = 'steps' in data && Array.isArray(data.steps) ? data.steps[0] as Record<string, unknown> | undefined : undefined
  return typeof step?.['narrate'] === 'string' ? step['narrate'] : typeof step?.['line'] === 'string' ? step['line'] : undefined
}

/** Two of the five talking at a lamp: the first two lines of the team's lamp talk (`party/<n>/chat/lamp/<n>`), one they haven't
 * had if there is one, and which talk it was, so the save can keep it heard. Whoever says them is one of the five. */
export async function lampTalk(library: Library, party: number, five: readonly string[], heard: (scene: string) => boolean, nth: number): Promise<{ scene?: string; lines: { who: string; line: string }[] }> {
  const rows = (await library.list(`party/${party}/chat/lamp`).catch(() => [])).filter((row) => row.kind === 'scene').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  if (!rows.length) return { lines: [] }
  const fresh = rows.filter((row) => !heard(row.id)), row = (fresh.length ? fresh : rows)[nth % (fresh.length || rows.length)]!
  const scene = (await library.find(row.id, 'scene').catch(() => undefined))?.data
  if (!scene) return { lines: [] }
  const cast = scene.cast.filter((id) => five.includes(id)), stand = (who: string) => (five.includes(who) ? who : who === 'b' ? cast[1] ?? five[1]! : cast[0] ?? five[0]!)
  return { scene: row.id, lines: scene.steps.flatMap((step) => ('say' in step && typeof step.say === 'string' && 'line' in step && typeof step.line === 'string' ? [{ who: stand(step.say), line: step.line }] : [])).slice(0, 2) }
}
