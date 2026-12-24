import { regionalActionsLeft, regionalPhaseKey, spendRegionalActions } from '../region/turn'
import type { LanternwellEdition } from './campaign'
import type { HomeDateStory } from './home-story'
import { homeScheduledPlace } from './home-schedule'
import { activeQuarter, bondBonus, COURTSHIP_UNAVAILABLE, EMPTY_BOND, takeHomeLot, visitHome, type HomeBond, type LanternwellHome } from './home'

export const MAX_SPARK = 100
export const FRONT_SPARK = 25
export const talkSpark = (bond: HomeBond, meal: boolean) => Math.min(MAX_SPARK, (bond.spark ?? 0) + (meal ? 20 : 10))
export const BOND_RANKS = ['early', 'middle', 'romance', 'top'] as const
export type BondRank = typeof BOND_RANKS[number]

export interface HomeDateScript {
  actor: string
  id?: string
  label?: string
  story?: HomeDateStory
  place: string
  minRomance: number
  daily?: 'local' | 'evening'
  invitation: string
  accept: string
  decline: string
}

export interface HomePerks {
  actor: string
  lines: Record<BondRank, string>
}

export interface DateBooking {
  actor: string
  route?: string
  day: number
  place: string
  result?: 'accepted' | 'declined'
  instance?: number
  visuals?: string
  phase?: string
  daily?: true
  reservation?: number
}

export type HomeSocialCommand =
  | { kind: 'spark-visit'; phase: string; actor: string; meal?: string; base?: string }
  | { kind: 'book-date'; actor: string; day: number; phase: string; route?: string; calendar?: 2; reservation?: number }
  | { kind: 'cancel-date'; actor: string; day: number; phase: string; reservation: number }
  | { kind: 'start-date'; actor: string; day: number; phase: string }
  | { kind: 'answer-date'; actor: string; day: number; answer: 'accept' | 'decline' }

const weekOf = (day: number) => Math.floor((day - 1) / 7)
export const dateKey = (actor: string, day: number) => actor + ':' + day
export const selectedDateKey = (instance: number) => 'chosen:' + instance
export const dateBookingKey = (booking: DateBooking) => booking.instance === undefined ?
  dateKey(booking.actor, booking.day) : selectedDateKey(booking.instance)


export function bondReadiness(bond: HomeBond) {
  const rank: BondRank | undefined = bond.spouse >= 3 || bond.romance >= 8 ? 'top' :
    bond.romance > 0 ? 'romance' : bond.trust >= 3 ? 'middle' : bond.trust > 0 ? 'early' : undefined
  const spark = bond.spark ?? 0
  const cost = rank && rank !== 'early' && spark >= FRONT_SPARK ? FRONT_SPARK : 0
  const bonus = cost ? bondBonus(bond) : { hp: 0, guard: 0 }
  return { rank, spark, cost, ...bonus }
}

export const dateScope = (date: Pick<HomeDateScript, 'actor' | 'id'>) => date.id === undefined ? date.actor : date.actor + '/' + date.id

function rehearsalDate(edition: LanternwellEdition, actor: string): HomeDateScript | undefined {
  if (edition.source === 'accepted') return undefined
  const place = edition.places.find(row => row.area === 'lantern-house' && row.kind === 'cafe') ??
    edition.places.find(row => row.area === 'lantern-house' && row.kind === 'well')
  return place && { actor, place: place.id, minRomance: 1, invitation: 'Would you like to stay a little longer?',
    accept: 'You spend the rest of the evening together.', decline: 'She smiles and says goodnight.' }
}

export function homeDateScript(edition: LanternwellEdition, actor: string, route?: string): HomeDateScript | undefined {
  const dates = edition.campaign?.dates
  const authored = dates?.find(script => script.actor === actor && script.id === route)
  return authored ?? (route === undefined && !dates?.some(script => script.actor === actor) ? rehearsalDate(edition, actor) : undefined)
}

export function homeDateScripts(edition: LanternwellEdition, actor: string): HomeDateScript[] {
  const authored = edition.campaign?.dates?.filter(date => date.actor === actor)
  if (authored?.length) return authored
  const rehearsal = rehearsalDate(edition, actor)
  return rehearsal ? [rehearsal] : []
}

export function homeDateSlotConflict(home: LanternwellHome, actor: string, day: number, canon = false, daily = false) {
  for (const booking of Object.values(home.dates ?? {})) {
    if (!canon && booking.instance !== undefined) continue
    if (!daily && booking.actor === actor && weekOf(booking.day) === weekOf(day)) return 'She already has a date in that week.'
    if (booking.day === day) return canon ? 'That day already has a date.' : 'That night already has a date.'
  }
}

export function dateBookingReason(edition: LanternwellEdition, home: LanternwellHome, actor: string, day: number,
  route?: string, canon = false, daily = false): string | undefined {
  const person = edition.people.find(row => row.id === actor)
  if (person?.romance !== true) return COURTSHIP_UNAVAILABLE
  const script = homeDateScript(edition, actor, route)
  if (!script) return 'Her date night awaits a released script.'
  if ((home.bonds[actor]?.romance ?? 0) < script.minRomance) return 'Build the relationship before booking.'
  if (!Number.isSafeInteger(day) || day < home.turn.day || day > home.turn.day + 6 ||
    (day === home.turn.day && home.turn.phase === 'night')) return 'Choose one of the next seven nights before it starts.'
  if (daily && (!canon || script.daily !== 'evening')) return 'Choose a date with an evening window to book.'
  return homeDateSlotConflict(home, actor, day, canon, daily)
}

export function dailyDateWindowReason(edition: LanternwellEdition, home: LanternwellHome, script: HomeDateScript) {
  if (script.daily === 'evening') return home.turn.phase === 'night' ? undefined : 'Available tonight.'
  if (script.daily !== 'local') return 'This route has no daily window.'
  const place = edition.places.find(row => row.id === script.place)
  if (home.turn.phase === 'night' || place?.area !== activeQuarter(edition, home.turn) ||
    script.place !== homeScheduledPlace(edition, script.actor, home.turn.day)) return 'Available when her schedule brings her here.'
}

export function canCancelHomeDate(home: LanternwellHome, booking: DateBooking) {
  return booking.reservation !== undefined && booking.instance === undefined && !booking.result && booking.day >= home.turn.day &&
    home.activeDate !== dateBookingKey(booking)
}

export function dateStartReason(home: LanternwellHome, booking: DateBooking): string | undefined {
  if (booking.result) return 'This date is recorded.'
  if (home.activeDate) return 'Finish the open date first.'
  if (booking.instance !== undefined) return 'Resume the selected date.'
  if (booking.day !== home.turn.day || home.turn.phase !== 'night') return 'Open this date on its booked night.'
  if (!regionalActionsLeft(home.turn)) return 'There are no night visits left.'
  if (home.bonds[booking.actor]?.visited === regionalPhaseKey(home.turn)) return 'You already met this phase.'
}

export function settleHomeSocial(edition: LanternwellEdition, home: LanternwellHome, command: HomeSocialCommand, canon = false): LanternwellHome {
  const bond = Object.hasOwn(home.bonds, command.actor) ? home.bonds[command.actor]! : EMPTY_BOND
  if (command.kind === 'spark-visit') {
    if (home.activeDate) throw new Error('Finish the open date first.')
    const stocked = command.meal ? takeHomeLot(home, command.meal, 'ration') : home
    const next = visitHome(edition, stocked, command.phase, command.actor, 'talk', !!command.base)
    const spark = talkSpark(bond, !!command.meal)
    return { ...next, bonds: { ...next.bonds, [command.actor]: { ...next.bonds[command.actor]!, spark } } }
  }

  const key = dateKey(command.actor, command.day)
  const bookings = home.dates ?? {}
  const booking = Object.hasOwn(bookings, key) ? bookings[key] : undefined
  if (command.kind === 'cancel-date') {
    if (!canon || !booking || booking.reservation !== command.reservation || !canCancelHomeDate(home, booking)) {
      throw new Error('This reservation cannot be cancelled.')
    }
    spendRegionalActions(home.turn, command.phase, 0)
    const remaining = { ...bookings }
    delete remaining[key]
    return { ...home, dates: remaining }
  }
  if (command.kind === 'book-date') {
    const daily = command.calendar === 2
    const reservation = command.reservation
    spendRegionalActions(home.turn, command.phase, 0)
    if (daily && booking?.reservation !== undefined && booking.reservation === reservation && booking.route === command.route) return home
    if (daily && (!Number.isSafeInteger(reservation) || reservation !== (home.dateSerial ?? 0) + 1)) {
      throw new Error('This date reservation has expired.')
    }
    const script = homeDateScript(edition, command.actor, command.route)
    const reason = dateBookingReason(edition, home, command.actor, command.day, command.route, canon, daily)
    if (reason || !script) throw new Error(reason ?? 'This date is unavailable.')
    return { ...home, ...(daily && { dateSerial: reservation }), dates: { ...bookings, [key]: {
      actor: command.actor, day: command.day, place: script.place, ...(script.id !== undefined && { route: script.id }),
      ...(daily && { daily: true, reservation }),
    } } }
  }
  const script = booking && homeDateScript(edition, command.actor, booking.route)
  if (!booking || !script || booking.result) throw new Error('This date is unavailable.')
  if (command.kind === 'start-date') {
    const reason = dateStartReason(home, booking)
    if (reason) throw new Error(reason)
    const turn = spendRegionalActions(home.turn, command.phase, 1)
    return { ...home, turn, activeDate: key, bonds: { ...home.bonds, [command.actor]: { ...bond, visited: command.phase } } }
  }
  if (home.activeDate !== key || (command.answer !== 'accept' && command.answer !== 'decline')) {
    throw new Error('This date choice is unavailable.')
  }
  return completeHomeDate(home, booking, command.answer === 'accept')
}

export function completeHomeDate(home: LanternwellHome, booking: DateBooking, accepted: boolean): LanternwellHome {
  const key = dateBookingKey(booking)
  if (home.activeDate !== key || booking.result) throw new Error('This date has already ended.')
  const bond = home.bonds[booking.actor] ?? EMPTY_BOND
  const turn = booking.phase === undefined ? home.turn : spendRegionalActions(home.turn, booking.phase, 1)
  const visited = booking.phase === undefined ? bond : { ...bond, visited: booking.phase }
  const reward = accepted ? { ...visited, spark: MAX_SPARK, romance: Math.min(10, bond.romance + 1) } : visited
  const bonds = accepted || booking.phase !== undefined ? { ...home.bonds, [booking.actor]: reward } : home.bonds
  return { ...home, turn, activeDate: undefined, dates: { ...home.dates,
    [key]: { ...booking, result: accepted ? 'accepted' : 'declined' } }, bonds }
}
