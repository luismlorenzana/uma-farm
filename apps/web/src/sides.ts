// docs/story.md, "The two sides of the shared record". Read the current save without changing it.
import type { Sides } from '@luismlorenzana/uma-kit/game'
import { closestShare, isFree, type LifeState } from '@luismlorenzana/uma-life'
import type { RpgState } from '@farm/rules/battle'
import type { RoadState } from '@farm/rules/road'

export default {
  heart: ({ state }) => closestShare(state.life as LifeState, 1),
  deed: ({ state }) => {
    const { won } = state.rpg as RpgState
    const wins = Object.values(won).filter(count => count > 0).length
    return Math.min(1, wins / 3)
  },
  free: ({ state }) => isFree(state.life as LifeState) && !(state.rpg as RpgState).fight && !(state.rpg as RpgState).night && !(state.road as RoadState | undefined)?.trip,
} satisfies Sides
