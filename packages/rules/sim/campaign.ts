// A whole campaign of growing (the battle spec, "Growing"; docs/night.md, "The regions"): one save carried night after night
// across the Hollow's regions by somebody who plays carefully, so the page can say where the lantern's rank stands as each
// region opens, and how many nights each rank takes. tables.ts holds the page to it.
import { step, type HeroSpec } from '../battle/battle'
import { applyRpg, rankOf, startRpg, type RpgState } from '../battle/module'
import { streetsOf, tonightHere, type Meeting } from '../battle/night'
import { REGION_IDS, REGIONS, holderOf, type RegionId } from '../battle/regions'
import { FIVE } from './five'
import { careful, type Player } from './players'

/** How the campaign goes, in the order the story takes the cities (docs/night.md, "The regions"): a week of nights at the
 * well, then each city's mirror until all four of its coven women are freed (its op is won once its two Lieutenants are), and
 * then the deep. Nobody waits: one night a day, every day. */
export const WELL_NIGHTS = 7, MIRROR_MOST = 8, DEEP_NIGHTS = 6
const MIRRORS = REGION_IDS.filter(id => REGIONS[id].covens)

export interface Campaign {
  /** For each region, the night you first go down into it (from 1), and your lantern's rank as you do. */
  arrive: Record<RegionId, { night: number; rank: number }>
  /** The night your lantern first reaches each rank. */
  reached: Record<number, number>
  nights: number
  rank: number
}

/** One night, played out: every street's lost thing and pane found, every fight met head on, every lamp lit, and whoever holds
 * the heart. A loss takes you home, with what you found. */
function playNight(state: RpgState, region: RegionId, seed: number, player: Player, heroes: readonly HeroSpec[], op: boolean): RpgState {
  state = applyRpg(state, { type: 'rpg/night', region, ...(op && { op }), order: { party: heroes.map(one => one.id), bonds: [], seed, heroes: [...heroes] } })
  const fight = (foe: string, how: Meeting): boolean => {
    state = applyRpg(state, { type: 'rpg/meet', foe, how, at: [12, 0] })
    if (!state.fight) return true
    let now = state.fight.now, n = 0
    while (!now.over && n++ < 400) now = step(now, player(now))
    state = applyRpg({ ...state, fight: { ...state.fight, now: now.over ? now : { ...now, over: 'lost' } } }, { type: 'rpg/leave' })
    return now.over === 'won'
  }
  const home = () => applyRpg(applyRpg(state, { type: 'rpg/home' }), { type: 'rpg/leave' })
  for (let street = 0; street < streetsOf(state.night!).length - 1; street++) {
    const what = tonightHere(state.night!)
    if (what.find) state = applyRpg(state, { type: 'rpg/find', raised: true, what: 'lost', at: what.find.at })
    if (what.glass && !state.night!.panes.includes(REGIONS[region].glass)) state = applyRpg(state, { type: 'rpg/find', raised: true, what: 'glass', at: what.glass })
    for (const out of what.out) if (!fight(out.id, 'met')) return home()
    state = applyRpg(applyRpg(state, { type: 'rpg/lamp', at: [43, 0] }), { type: 'rpg/cross' })
  }
  if (state.night!.holder === null) return home()
  fight('herald', 'met')
  return state.night?.over ? applyRpg(state, { type: 'rpg/leave' }) : home()
}

/** The whole campaign, for one run of nights. */
export function campaign(seed: number, player: Player = careful({ parts: true }), heroes: readonly HeroSpec[] = FIVE): Campaign {
  let state = startRpg(), nights = 0
  const arrive = {} as Campaign['arrive'], reached: Record<number, number> = {}
  const go = (region: RegionId, op = false) => {
    if (!arrive[region]) arrive[region] = { night: nights + 1, rank: rankOf(state) }
    state = playNight(state, region, seed * 1009 + nights * 7919 + 1, player, heroes, op); nights++
    for (let rank = 2; rank <= rankOf(state); rank++) reached[rank] ??= nights
  }
  for (let n = 0; n < WELL_NIGHTS; n++) go('well')
  for (const region of MIRRORS) {
    // Its two Lieutenants, and then, the op won, its two Heralds, a night each until each is freed.
    for (let n = 0; n < MIRROR_MOST && holderOf(region, state.mirrors?.[region] ?? 0, true) !== null; n++) go(region, (state.mirrors?.[region] ?? 0) >= 2)
  }
  for (let n = 0; n < DEEP_NIGHTS; n++) go('deep')
  return { arrive, reached, nights, rank: rankOf(state) }
}
