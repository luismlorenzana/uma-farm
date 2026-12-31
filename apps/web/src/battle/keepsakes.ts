// A keepsake's name is the pack's (docs/night.md, "The night's extras"; the battle spec, HR26): `keepsake/<id>/name`, a world piece
// the story writes, as a kind's name is (`thing/<kind>/name`): a scene with one narrate step, made plain. Until the pack has one, the
// game's own word for it stands, and the screen says what it does beside it.
import * as rpg from '@farm/rules/battle'
import type { Library } from '@luismlorenzana/uma-engine'
import { useEffect, useState } from 'react'
import { narrated } from './lines'
import { WORDS } from './words'

export const keepsakePiece = (id: rpg.Keepsake): string => `keepsake/${id}/name`
/** The pack's names for the keepsakes it names. */
export async function readKeepsakeNames(library: Library): Promise<Partial<Record<rpg.Keepsake, string>>> {
  const named = await Promise.all(rpg.KEEPSAKES.map(async (id) => [id, narrated(await library.find(keepsakePiece(id), 'scene').catch(() => undefined))?.replaceAll('*', '').trim()] as const))
  return Object.fromEntries(named.filter(([, name]) => !!name))
}
/** Every keepsake's name: the pack's, or the game's own word. */
export function useKeepsakeNames(library: Library): (id: rpg.Keepsake) => string {
  const [named, setNamed] = useState<Partial<Record<rpg.Keepsake, string>>>({})
  useEffect(() => { let live = true; void readKeepsakeNames(library).then((found) => { if (live) setNamed(found) }, () => undefined); return () => { live = false } }, [library])
  return (id) => named[id] ?? WORDS.keepsake[id]
}
