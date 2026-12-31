// Plays many fights, and whole nights, and says how they went.
import { prepare, step, type Fight, type HeroSpec, type Order } from '../battle/battle'
import { applyRpg, startRpg, type RpgState } from '../battle/module'
import type { Meeting, NightOrder } from '../battle/night'
import { CLEAR_MIRRORS, REGIONS, tonight, type RegionId } from '../battle/regions'
import { FIVE, order, PANES } from './five'
import type { Player } from './players'

export interface Tally { runs: number; won: number; rounds: number; blooms: number; light: number }
export function play(player: Player, given: Order, limit = 400): Fight {
  let fight = prepare(given), n = 0
  while (!fight.over && n++ < limit) fight = step(fight, player(fight))
  return fight
}
/** How often this player wins this fight, in how many rounds. */
export function rate(player: Player, encounter: string, runs: number, more: Partial<Order> = {}): Tally {
  const all = Array.from({ length: runs }, (_, seed) => play(player, order(encounter, { seed: seed + 1, ...more }))), won = all.filter(one => one.over === 'won')
  const mean = (list: Fight[], of: (fight: Fight) => number) => (list.length ? list.reduce((sum, one) => sum + of(one), 0) / list.length : 0)
  return { runs, won: won.length / runs, rounds: mean(won.length ? won : all, one => one.round), blooms: mean(all, one => Number(one.moments.some(moment => moment.kind === 'full-bloom'))), light: mean(won, one => one.light.now) }
}

export interface NightTally { reach: number; light: number; heart: number }
/** A whole night: three streets of two fights with a lamp after each, then the Herald. `how` picks how each fight starts. In
 * another region than the home crossing's, the lantern is at that region's rank unless `more` says otherwise. */
export function night(player: Player, seed: number, how: (n: number) => Meeting = () => 'met', more: Partial<NightOrder> = {}, region: RegionId = 'well'): { light: number; won: boolean } | null {
  const heroes: HeroSpec[] = more.heroes ?? [...FIVE]
  let state: RpgState = applyRpg(region === 'deep' ? { ...startRpg(), mirrors: { ...CLEAR_MIRRORS } } : startRpg(), { type: 'rpg/night', region, order: { party: heroes.map(one => one.id), bonds: [], seed, panes: [...PANES], rank: REGIONS[region].rank, ...more, heroes } })
  const fight = (foe: string, start: Meeting): boolean => {
    state = applyRpg(state, { type: 'rpg/meet', foe, how: start, at: [12, 0] })
    if (!state.fight) return true
    let now = state.fight.now, n = 0
    while (!now.over && n++ < 400) now = step(now, player(now))
    state = applyRpg({ ...state, fight: { ...state.fight, now: now.over ? now : { ...now, over: 'lost' } } }, { type: 'rpg/leave' })
    return now.over === 'won'
  }
  for (let n = 0; n < 6; n++) {
    const next = tonight(state.night!.order.seed, state.night!.street, region).out.find(one => !state.night!.clear.includes(state.night!.street + ':' + one.id))!
    if (!fight(next.id, how(n))) return null
    if (n % 2) for (const command of [{ type: 'rpg/lamp', at: [43, 0] }, { type: 'rpg/cross' }] as const) state = applyRpg(state, command)
  }
  const { now: light } = state.night!.light
  return { light, won: fight('herald', 'met') }
}
export function nights(player: Player, runs: number, how?: (n: number) => Meeting, more: Partial<NightOrder> = {}, region: RegionId = 'well'): NightTally {
  const got = Array.from({ length: runs }, (_, seed) => night(player, seed + 1, how, more, region)).filter(one => one !== null)
  return { reach: got.length / runs, light: got.length ? got.reduce((sum, one) => sum + one.light, 0) / got.length : 0, heart: got.length ? got.filter(one => one.won).length / got.length : 0 }
}
