// docs/story.md, "The two sides of the shared record". Read the current save without changing it, so an older save counts what it's
// done; the shared shell keeps the best each side has reached, so a side only ever fills.
import type { Sides } from '@luismlorenzana/uma-kit/game'
import { closestShare, isFree, type LifeState } from '@luismlorenzana/uma-life'
import type { StoryState } from '@luismlorenzana/uma-engine'
import { CLEAR_MIRRORS, type RpgState } from '@farm/rules/battle'
import type { RoadState } from '@farm/rules/road'

/** The deed's two halves (uma-canon `pages/soul.md`: the night's battles and the city's quests). Half is the five cities' mirrors,
 * a tenth each by how far it's cleared; half is the four acts, an eighth each. */
export const DEED = { mirrors: 0.5, acts: 0.5 } as const
/** The acts the deed counts, each read from the save as it stands: Act I, a city's arc begun (the road opens one only once one of its
 * teams has played its Act I); Act II, the reveal; Act III, any pair's homecoming; Act IV, the first city's node freed. */
export function actsDone(state: Readonly<Record<string, unknown>>): boolean[] {
  const scenes = (state.story as StoryState | undefined)?.played.map((one) => one.scene) ?? [], road = state.road as RoadState | undefined
  return [
    scenes.some((scene) => scene.startsWith('home/')) || !!road?.trip || Object.keys(road?.jobs ?? {}).length > 0,
    scenes.some((scene) => scene.startsWith('story/reveal/')),
    scenes.some((scene) => /^pair\/[^/]+\/homecoming\//.test(scene)),
    scenes.some((scene) => /^home\/[^/]+\/node\//.test(scene)),
  ]
}
/** How far the cities' mirrors are cleared, 0 to 1: each a fifth of it, by its count against what clears it. */
export function mirrorsCleared(rpg: RpgState | undefined): number {
  const ids = Object.keys(CLEAR_MIRRORS)
  return ids.reduce((sum, id) => sum + Math.min(1, ((rpg?.mirrors as Record<string, number> | undefined)?.[id] ?? 0) / CLEAR_MIRRORS[id]!), 0) / ids.length
}

export default {
  heart: ({ state }) => closestShare(state.life as LifeState, 1),
  deed: ({ state }) => Math.min(1, DEED.mirrors * mirrorsCleared(state.rpg as RpgState | undefined) + DEED.acts * actsDone(state).filter(Boolean).length / 4),
  free: ({ state }) => isFree(state.life as LifeState) && !(state.rpg as RpgState).fight && !(state.rpg as RpgState).night && !(state.road as RoadState | undefined)?.trip,
} satisfies Sides
