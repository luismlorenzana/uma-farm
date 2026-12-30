import { datesWith, TUNINGS, type LifeState } from '@luismlorenzana/uma-life'

/** A second-part visit can spend the rest of the day. Life owns every activity restriction. */
export function earlyDates(life: LifeState, her: string) {
  const dates = life.cast[her]?.dates
  if (!dates?.length || life.part !== 'second' || life.visitsLeft !== TUNINGS.farm.visits || life.fair || life.visited.includes(her)) return []
  return datesWith(life, 'farm', her, dates.length)
}
