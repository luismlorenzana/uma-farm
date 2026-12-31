// What the city brings to a breach and what a breach brings the city (docs/defence.md, "The ledger", "When shadows come" and
// "Holding and losing"): towers only from active facilities, power, fuel and the budget as the ledger shows them, which quarter is
// attacked and when, and what holding or losing does. Never a bond, never the game.
import { ELEMENTS, type Element } from '../battle/elements'
import { effectOf, type City } from '../world/city'
import { activeOf } from '../world/facilities'
import { QUARTERS, type Quarter } from '../world/index'
import { dimmed, type StoresView } from '../world/upkeep'
import type { Arms } from './fight'
import { MAPS_OF } from './map'
import { DEFENCE as D } from './numbers'

/** The ledger before a breach: each store, what the fight would use of it and what the city has. */
export interface Ledger { rows: { store: 'power' | 'fuel' | 'budget'; need: number; have: number }[]; arms: Arms; spend: { power: number; fuel: number } }
/** What the city sends to hold `quarter`: the substation if the grid can run it, then a tower for each active facility, the oldest
 * first, while power lasts; as many street lamps lit as the fuel allows; and as many repairs as the budget buys. */
export function ledgerOf(city: City | undefined, day: number, quarter: Quarter, view: StoresView | undefined): Ledger {
  const have = { power: view?.have.power ?? 0, fuel: view?.have.fuel ?? 0, budget: view?.have.budget ?? 0 }
  const facilities = activeOf(city, day).flatMap((one) => { const kind = effectOf(one); return kind ? [{ id: one.id, kind }] : [] })
  const lampPads = MAPS_OF()[quarter].pads.filter((pad) => pad.kind === 'lamp').length
  const substation = have.power >= D.ledger.substation, left = have.power - (substation ? D.ledger.substation : 0)
  const towers = facilities.slice(0, Math.max(0, Math.floor(left / D.ledger.power)))
  const lamps = Math.min(lampPads, Math.floor(have.fuel / D.ledger.fuel)), repairs = Math.floor(have.budget / D.ledger.repair)
  return {
    rows: [
      { store: 'power', need: D.ledger.substation + facilities.length * D.ledger.power, have: have.power },
      { store: 'fuel', need: lampPads * D.ledger.fuel, have: have.fuel },
      { store: 'budget', need: 0, have: have.budget },
    ],
    arms: { towers, substation, lamps, repairs },
    spend: { power: (substation ? D.ledger.substation : 0) + towers.length * D.ledger.power, fuel: lamps * D.ledger.fuel },
  }
}

/** A breach open in a quarter, and why: due by the calendar, or the quarter ran short of power. */
export interface Breach { day: number; quarter: Quarter; why: 'due' | 'short' }
/** The dimmest quarter: the lowest standing, in `QUARTERS`' order. */
const dimmest = (standing: Readonly<Record<Quarter, number>>): Quarter => [...QUARTERS].sort((a, b) => standing[a] - standing[b] || QUARTERS.indexOf(a) - QUARTERS.indexOf(b))[0]!
/** Whether shadows break in on `day`, and where (docs/defence.md, "When shadows come"): every few days from the first, at the quarter
 * the grid can't keep lit or else the dimmest; and on any day a quarter's short of power, unless one came within the last few
 * days. None while one's still open. */
export function breachOn(day: number, standing: Readonly<Record<Quarter, number>>, view: StoresView | undefined, open: Breach | undefined, last: number | undefined): Breach | undefined {
  if (open) return undefined
  const dark = dimmed(view, standing)[0]
  if (day >= D.schedule.first && (day - D.schedule.first) % D.schedule.every === 0) return { day, quarter: dark ?? dimmest(standing), why: 'due' }
  if (dark && day >= D.schedule.first && (last === undefined || day - last > D.schedule.lull)) return { day, quarter: dark, why: 'short' }
  return undefined
}
/** The coven woman at the last wave's heart: her coven dealt from the save and the day, her rank by the year's season. */
export function covenOf(seed: number, day: number): { element: Element; rank: 0 | 1 | 2 } {
  const season = Math.floor(((day - 1) % 120) / 30)
  return { element: ELEMENTS[Math.abs(Math.trunc(seed) * 31 + day * 7) % ELEMENTS.length]!, rank: season < 2 ? 0 : season < 3 ? 1 : 2 }
}
/** The quarters a lost breach has dimmed today: each for so many days after it was lost. */
export const breachDimmed = (lost: Readonly<Partial<Record<Quarter, number>>> | undefined, day: number): Quarter[] =>
  QUARTERS.filter((quarter) => { const on = lost?.[quarter]; return on !== undefined && day > on && day <= on + D.lost.days })
