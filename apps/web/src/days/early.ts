import { datesWith, TUNINGS, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'

/** A second-part visit can spend the rest of the day. Life owns every activity restriction. */
export function earlyDates(life: LifeState, her: string) {
  const dates = life.cast[her]?.dates
  if (!dates?.length || life.part !== 'second' || life.visitsLeft !== TUNINGS.farm.visits || life.fair || life.visited.includes(her)) return []
  return datesWith(life, 'farm', her, dates.length)
}

/** Confirm the activity that was offered, even if several offers share a kind or a look. */
export function startEarly(life: LifeState, her: string, selected: number): LifeCommand | undefined {
  const date = earlyDates(life, her).find((offer) => offer.n === selected)
  if (date) return { type: 'life/evening', as: 'date', with: [her], date: date.n, early: true }
}
