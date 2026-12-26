// Who's in a fight, from the pack: her name, her sheet, and how she's drawn until her battle pictures are. Nobody is written here.
import * as rpg from '@farm/rules/battle'
import type { Library } from '@luismlorenzana/uma-engine'
import type { Look } from './art/paper'
import { GLASS } from './theme'

/** One of your women, as a fight needs her. */
export interface Fighter { id: string; name: string; sheet: rpg.HeroineSheet; look: Look }
/** A coven woman, by her place on the ladder. */
export interface Rival { slot: string; name: string; sheet: rpg.LeadSheet; hair: string; cut: Look['cut'] }
/** Everybody in this fight, and what the screens call them. */
export interface Cast { fighter(id: string): Fighter; rival(slot: string | undefined): Rival | undefined }

const HOLDS = { blade: 'sword', shot: 'bow', spell: 'staff' } as const
type Cut = NonNullable<Look['cut']>
const CUTS: Record<string, Cut> = { long: 'long', twin: 'long', bob: 'short', short: 'short', ponytail: 'high', bun: 'high', wavy: 'wave', braid: 'wave' }
/** A colour moved towards black or white. */
export function shade(hex: string, much: number): string {
  const to = much < 0 ? 0 : 255, k = Math.abs(much), part = (at: number) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')
  return '#' + part(1) + part(3) + part(5)
}
/** Her hair is the one she has in every other picture. What she wears in Bloom is her own colour. */
export function lookOf(sheet: rpg.HeroineSheet, hair: string, cut: Cut): Look {
  const { hue } = GLASS[sheet.element]
  return { hair, hairDark: shade(hair, -0.35), eyes: shade(hue, -0.45), dress: hue, dressDark: shade(hue, -0.24), trim: '#fff7e6', cut, holds: HOLDS[sheet.style] }
}
/** A coven woman by the mask she's wearing. Her gown is the Hollow's; the mask is the colour she fights in now. */
export function rivalLook(rival: Rival | undefined, element: rpg.Element, mask: number, masks: number): Look {
  const hair = rival?.hair ?? '#2f2b3a', last = mask >= masks - 1, { hue } = GLASS[element]
  // Behind her own face her hair has its own colour back.
  return { hair: last ? shade(hair, 0.12) : shade(hair, -0.4), hairDark: shade(hair, last ? -0.2 : -0.6), eyes: '#6b4a3a', dress: '#4b4658', dressDark: '#332f3f', trim: hue, cut: rival?.cut ?? 'wave', holds: 'staff', masked: { mask: last ? 2 : mask ? 1 : 0, hue } }
}

/** The five she belongs with, and their sheets. Whoever has none in the pack is dealt one, always with her whole team, so she
 * fights the same wherever she's met. */
async function sheetsFor(library: Library, id: string): Promise<Map<string, rpg.HeroineSheet>> {
  const party = (await library.person(id))?.party, team = party === undefined ? undefined : (await library.find(`party/${party}`, 'party'))?.data.members
  const ids = team?.includes(id) ? team : [id]
  const five = await Promise.all(ids.map(async (one): Promise<rpg.Dealt> => {
    const [person, sheet] = await Promise.all([library.person(one), library.find(rpg.sheetPiece(one), 'sheet').catch(() => undefined)])
    // The shared register gives everybody's element with her name.
    return { id: one, element: (person as { element?: string } | undefined)?.element, ...(sheet && { sheet: sheet.data }) }
  }))
  const sheets = rpg.dealSheets(five)
  return new Map(ids.map((one, i) => [one, sheets[i]!]))
}

/** Everybody's names, sheets and looks, read once as a fight opens. */
export async function readCast(library: Library, ids: readonly string[], foes: readonly string[] = []): Promise<Cast> {
  const [{ personOf }, { foeLook }] = await Promise.all([import('@luismlorenzana/uma-stand-in-art'), import('@luismlorenzana/uma-stand-in-art/foes')])
  const known = new Map<string, rpg.HeroineSheet>()
  for (const id of ids) if (!known.has(id)) for (const [one, sheet] of await sheetsFor(library, id)) known.set(one, sheet)
  const fighters = new Map(await Promise.all(ids.map(async (id): Promise<[string, Fighter]> => {
    const person = await library.person(id), sheet = known.get(id)!, drawn = personOf(id, person?.colour ? { main: person.colour } : undefined)
    return [id, { id, name: person?.short ?? person?.name.split(' ')[0] ?? 'Somebody', sheet, look: lookOf(sheet, drawn.hairColour, CUTS[drawn.hair] ?? 'long') }]
  })))
  const rivals = new Map((await Promise.all(foes.map(async (slot): Promise<[string, Rival] | null> => {
    const [foe, sheet] = await Promise.all([library.find(`foe/${slot}`, 'foe'), library.find(`foe/${slot}/sheet`, 'lead')])
    if (!sheet || rpg.leadProblem(sheet.data)) return null
    const look = foeLook('farm', slot)
    return [slot, { slot, name: foe?.data.name ?? 'Somebody', sheet: sheet.data, hair: (look.kind === 'woman' ? look.colours.hair : undefined) ?? '#5b4a5e', cut: CUTS[(look.kind === 'woman' ? look.spec.traits.hair : undefined) ?? 'wavy'] ?? 'wave' }]
  }))).filter((one) => one !== null))
  return { fighter: (id) => fighters.get(id) ?? [...fighters.values()][0]!, rival: (slot) => (slot ? rivals.get(slot) : undefined) }
}
