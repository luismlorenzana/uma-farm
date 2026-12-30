// What a fight needs from whoever's running it: its slice of the save, a way to change it, who's in it, and what they say.
// `extension.tsx` gives it all over the shared shell, and the tests give it by hand.
import type * as rpg from '@farm/rules/battle'
import type { Art, ArtSlot } from '@luismlorenzana/uma-engine'
import { createContext, useContext, type ReactNode } from 'react'
import type { Cast } from './cast'
import type { Lines } from './lines'
import type { HollowSound } from './sound'

export type Reply = { ok: true; state: rpg.RpgState } | { ok: false; why: string }
export interface Host {
  state: rpg.RpgState
  send(command: rpg.RpgCommand): Reply
  sound: HollowSound
  /** Less movement: no shakes, tilts or drift, and nothing that goes on for ever. */
  still: boolean
  /** Leaves the fight as it is, to come back to. */
  leave?: () => void
}
export interface Table extends Host {
  cast: Cast; lines: Lines
  /** Her picture, by who she is and how she's doing. */
  face(id: string, down: boolean): ReactNode
  /** The game's art for a slot, and the picture of it: where a foe's published picture comes from (docs/foes.md, "Their
   * pictures"). Without them, every foe is the stage's own paper drawing. */
  art?: (slot: ArtSlot) => Art
  picture?: (slot: ArtSlot) => ReactNode
}
const TableContext = createContext<Table | null>(null)
export const TableProvider = TableContext.Provider
export function useTable(): Table {
  const table = useContext(TableContext)
  if (!table) throw new Error('A fight needs a table around it')
  return table
}
