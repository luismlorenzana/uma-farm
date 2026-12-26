// What the Hollow needs from whoever's running it: its slice of the save, a way to change it, what the day brought, and
// sound. `harvest/next/hollow.tsx` is the adapter that gives it all but the day, over the shared shell.
import type * as rpg from '@farm/rules/battle'
import { createContext, useCallback, useContext } from 'react'
import { fighterOf, type Fighter } from './cast'
import type { HollowSound } from './sound'

export type Reply = { ok: true; state: rpg.RpgState } | { ok: false; why: string }
/** What the day brings down with it. Life says: each one's bond, and whether you noticed by day what a coven woman lost. */
export interface Tonight { bonds: rpg.BondView[]; noticed: boolean }
export const NOTHING_YET: Tonight = { bonds: [], noticed: false }
export interface Host {
  state: rpg.RpgState
  send(command: rpg.RpgCommand): Reply
  sound: HollowSound
  /** Whether anything can be heard at all. The mute button only shows when it can. */
  hasSound?: boolean
  /** What a Heroine's called, from the game's own content. Without it, or for a stand-in, the Hollow uses its own names. */
  name?(id: string): string | undefined
  /** Without it, nobody has a bond with you yet. */
  tonight?: Tonight
  muted: boolean
  mute(on: boolean): void
  /** Less movement: no shakes, tilts or drift. */
  still: boolean
  /** The frame is turned a quarter, because the phone is held upright. */
  turned: boolean
}
const HostContext = createContext<Host | null>(null)
export const HostProvider = HostContext.Provider
export function useHost(): Host {
  const host = useContext(HostContext)
  if (!host) throw new Error('The Hollow needs a host around it')
  return host
}
/** Finds a Heroine by id, with the name the game gives her. */
export function useFighter(): (id: string) => Fighter {
  const { name } = useHost()
  return useCallback((id: string) => fighterOf(id, name?.(id)), [name])
}
