// The road's part of a save (docs/night.md, "The road"): the trip you're on, and the jobs done at each city's base. A trip runs on
// adventure time, so nothing here touches the calendar. `road` is the uma-engine Module the shell takes.
import { refuse, type Module } from '@luismlorenzana/uma-engine'
import { ELEMENTS, type Element } from '../battle/elements'

export * from './bout'

/** A base's three jobs: keeping the weather out, somewhere to live, and its business open. */
export const JOBS = ['weather', 'home', 'business'] as const
export type Job = (typeof JOBS)[number]

export interface RoadState {
  /** The city you're in, from the train there to the train home. */
  trip?: string
  /** What's done at each city's base. */
  jobs?: Record<string, Job[]>
  /** The covens whose women you've noticed missing something, by day in a street's bout (docs/night.md, "What you noticed by day"). */
  noticed?: Element[]
}
export type RoadCommand =
  | { type: 'road/go'; city: string }
  | { type: 'road/home' }
  | { type: 'road/job'; city: string; job: Job }
  /** A street's public face read right every round: what that coven's women miss is noticed, for good. */
  | { type: 'road/notice'; coven: Element }

/** Whether a base has everything done, so its business is open. */
export const fixed = (state: RoadState, city: string): boolean => JOBS.every((job) => state.jobs?.[city]?.includes(job))

export function applyRoad(state: RoadState, command: RoadCommand): RoadState {
  switch (command.type) {
    case 'road/go':
      if (!command.city) return refuse('Which city?')
      return { ...state, trip: command.city }
    case 'road/home': {
      if (!state.trip) return refuse('You’re home already.')
      const { trip: _, ...rest } = state
      return rest
    }
    case 'road/job': {
      if (state.trip !== command.city) return refuse('Take the train there first.')
      if (!JOBS.includes(command.job)) return refuse('That isn’t a job here.')
      const done = state.jobs?.[command.city] ?? []
      if (done.includes(command.job)) return refuse('That’s done already.')
      return { ...state, jobs: { ...state.jobs, [command.city]: [...done, command.job] } }
    }
    case 'road/notice':
      if (!state.trip) return refuse('That happens on a trip.')
      if (!(ELEMENTS as readonly string[]).includes(command.coven)) return refuse('There’s no such coven.')
      return state.noticed?.includes(command.coven) ? state : { ...state, noticed: [...(state.noticed ?? []), command.coven] }
  }
}

export const road: Module<RoadState, RoadCommand> = {
  id: 'road',
  version: 1,
  start: () => ({}),
  apply: (state, command) => ({ state: applyRoad(state, command) }),
}
