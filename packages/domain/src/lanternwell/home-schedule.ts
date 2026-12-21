import { birthdaySlots, dateOf, DAYS_PER_SEASON, DAYS_PER_YEAR, SEASONS, type Season } from '../farm/calendar'
import type { LanternwellEdition } from './campaign'
import type { LanternwellCatalog } from './catalog'

interface Stop { at: string; days?: number[]; seasons?: Season[] }
export interface HomeSchedule {
  actor: string
  home: string
  job: Stop
  routine: Stop[]
}

const fail = (): never => { throw new Error('Invalid Lanternwell Home schedule.') }
const place = (catalog: LanternwellCatalog, value: unknown) =>
  typeof value === 'string' && catalog.places.some(row => row.id === value) ? value : fail()

export function parseHomeSchedules(value: unknown, catalog: LanternwellCatalog): HomeSchedule[] {
  if (!Array.isArray(value) || value.length > catalog.people.length) return fail()
  const seen = new Set<string>()
  const stop = (input: unknown, job = false): Stop => {
    const row = input as Partial<Stop> | null
    if (!row || typeof row !== 'object') return fail()
    const { days, seasons } = row
    if ((job || days !== undefined) && (!Array.isArray(days) || !days.length || new Set(days).size !== days.length ||
        !days.every(day => Number.isInteger(day) && day >= 1 && day <= DAYS_PER_SEASON))) return fail()
    if ((job || seasons !== undefined) && (!Array.isArray(seasons) || !seasons.length || new Set(seasons).size !== seasons.length ||
        !seasons.every(season => SEASONS.includes(season)))) return fail()
    if (!job && !days?.length) return fail()
    return { at: place(catalog, row.at), ...(days && { days }), ...(seasons && { seasons }) }
  }
  return value.map((input: unknown) => {
    const row = input as Partial<HomeSchedule> | null
    if (!row || typeof row.actor !== 'string' || seen.has(row.actor) || !catalog.people.some(actor => actor.id === row.actor) ||
        !Array.isArray(row.routine) || row.routine.length > 4) return fail()
    seen.add(row.actor)
    return { actor: row.actor, home: place(catalog, row.home), job: stop(row.job, true), routine: row.routine.map(item => stop(item)) }
  })
}

// W134's annual public observances, as calendar ordinals. Archived W134 books
// did not need to serialize calendar observances before household occasions used them.
export const LANTERNWELL_PUBLIC_DAYS = [10, 22, 37, 43, 56, 68, 80, 84, 95, 109, 114, 119] as const
const slots = birthdaySlots(LANTERNWELL_PUBLIC_DAYS)
// Spread each pass through the year before assigning the intervening slots.
const birthdays = [...slots.filter((_, index) => index % 2 === 0), ...slots.filter((_, index) => index % 2 === 1)]

export function homeBirthday(edition: LanternwellEdition, actor: string) {
  const roster = edition.people.slice().sort((a, b) => a.team - b.team || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  const seat = roster.findIndex(person => person.id === actor)
  return seat < 0 ? undefined : birthdays[seat % birthdays.length]
}

export function homeScheduledPlace(edition: LanternwellEdition, actor: string, day: number) {
  const schedule = edition.campaign?.homeSchedules?.find(row => row.actor === actor)
  if (!schedule) return
  const date = dateOf(day)
  const available = (stop: Stop) => (!stop.days || stop.days.includes(date.day)) &&
    (!stop.seasons || stop.seasons.includes(date.season))
  return schedule.routine.find(available)?.at ?? (available(schedule.job) ? schedule.job.at : schedule.home)
}

export function nextHomeMeeting(edition: LanternwellEdition, actor: string, placeId: string, day: number) {
  for (let next = day; next < day + DAYS_PER_YEAR; next++) if (homeScheduledPlace(edition, actor, next) === placeId) return next
}
