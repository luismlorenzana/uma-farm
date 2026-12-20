import { regionalActionsLeft, regionalPhaseKey, spendRegionalActions } from '../region/turn'
import type { LanternwellEdition } from './campaign'
import type { HomeDateStory } from './home-story'
import { bondBonus, EMPTY_BOND, takeHomeLot, visitHome, type HomeBond, type LanternwellHome } from './home'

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
}

export type HomeSocialCommand =
  | { kind: 'spark-visit'; phase: string; actor: string; meal?: string; base?: string }
  | { kind: 'book-date'; actor: string; day: number; phase: string; route?: string }
  | { kind: 'start-date'; actor: string; day: number; phase: string }
  | { kind: 'answer-date'; actor: string; day: number; answer: 'accept' | 'decline' }

const weekOf = (day: number) => Math.floor((day - 1) / 7)
export const dateKey = (actor: string, day: number) => actor + ':' + day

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

export function dateBookingReason(edition: LanternwellEdition, home: LanternwellHome, actor: string, day: number,
  route?: string): string | undefined {
  const person = edition.people.find(row => row.id === actor)
  if (person?.romance !== true) return 'This resident has a friendship route.'
  const script = homeDateScript(edition, actor, route)
  if (!script) return 'Her date night awaits a released script.'
  if ((home.bonds[actor]?.romance ?? 0) < script.minRomance) return 'Build the relationship before booking.'
  if (!Number.isSafeInteger(day) || day < home.turn.day || day > home.turn.day + 6 ||
    (day === home.turn.day && home.turn.phase === 'night')) return 'Choose one of the next seven nights before it starts.'
  for (const booking of Object.values(home.dates ?? {})) {
    if (booking.actor === actor && weekOf(booking.day) === weekOf(day)) return 'She already has a date in that week.'
    if (booking.day === day) return 'That night already has a date.'
  }
}

export function dateStartReason(home: LanternwellHome, booking: DateBooking): string | undefined {
  if (booking.result) return 'This date is recorded.'
  if (home.activeDate) return 'Finish the open date first.'
  if (booking.day !== home.turn.day || home.turn.phase !== 'night') return 'Open this date on its booked night.'
  if (!regionalActionsLeft(home.turn)) return 'There are no night visits left.'
  if (home.bonds[booking.actor]?.visited === regionalPhaseKey(home.turn)) return 'You already met this phase.'
}

export function settleHomeSocial(edition: LanternwellEdition, home: LanternwellHome, command: HomeSocialCommand): LanternwellHome {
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
  if (command.kind === 'book-date') {
    const script = homeDateScript(edition, command.actor, command.route)
    const reason = dateBookingReason(edition, home, command.actor, command.day, command.route)
    if (reason || !script) throw new Error(reason ?? 'This date is unavailable.')
    spendRegionalActions(home.turn, command.phase, 0)
    return { ...home, dates: { ...bookings, [key]: {
      actor: command.actor, day: command.day, place: script.place, ...(script.id !== undefined && { route: script.id }),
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
  const accepted = command.answer === 'accept'
  return { ...home, activeDate: undefined,
    dates: { ...bookings, [key]: { ...booking, result: accepted ? 'accepted' : 'declined' } },
    bonds: accepted ? { ...home.bonds, [command.actor]: { ...bond, spark: MAX_SPARK, romance: Math.min(10, bond.romance + 1) } } : home.bonds }
}
