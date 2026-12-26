// The Hollow's slice of a save: the fight in progress, your lantern and its glass, and what each of them carries in her charm.
// `rpg` is what the shell takes. A fight is kept whole, so closing the game in the middle loses nothing.
import type { GameEvent, Module, World } from '@luismlorenzana/uma-engine'
import { refuse, type BattleReport } from './contracts'
import { lastMask, prepare, result, step, type Fight, type HeroSpec, type Move, type Order } from './battle'
import { KEEPSAKES, OPPOSITE, PETAL_COUNT, type Element, type Keepsake, type Petals } from './elements'
import { elementOf, herPane, holds, melt, type Pane } from './glass'
import { applyNight, backOut, beginNight, meet, nightReport, type Night, type NightCommand } from './night'
import { NUMBERS as N } from './numbers'
import { fighterOf, type HeroineSheet } from './sheets'
import { WALL_GLASS } from './streets'

export interface RpgState {
  fight?: { order: Order; now: Fight; moves: Move[]; tries: number; /** The story's own name for it, when the story asked. */ of?: string }
  /** A chapter's fight that comes in parts, such as a city's two Queens: how many of them are won. */
  front?: { id: string; won: number }
  /** What's been taught, once and for good, and how many Full Blooms there have been (HR32). */
  met?: string[]
  blooms?: number
  /** Whoever has gone down with you, so you know how she fights. */
  fought?: string[]
  /** The night you're on, from the first street to home. */
  night?: Night
  /** Each encounter's wins. */
  won: Record<string, number>
  /** Your lantern's rank, and how far along it is to the next. The women don't have one (HR24). */
  rank?: { now: number; glow: number }
  /** The panes you've collected, and the ones in the lantern when you've chosen. */
  glass: Pane[]
  held?: Pane[]
  /** Nights each of them has gone down with you, and how far her own story has opened her petals. */
  downs?: Record<string, number>
  tiers?: Record<string, number>
  /** Which side of each petal you've turned up, for whoever you've changed. */
  petals?: Record<string, Petals>
  /** The keepsakes you've found, and whose charm each is in. */
  keepsakes?: Keepsake[]
  charms?: Record<string, Keepsake[]>
}
export type RpgCommand =
  | { type: 'rpg/begin'; order: Order; of?: string }
  /** Somebody has just said what these are, or they've just been seen for the first time. */
  | { type: 'rpg/met'; ideas: string[] }
  | { type: 'rpg/move'; move: Move }
  /** After a loss: from the start, or from the mask you'd reached. */
  | { type: 'rpg/again'; from?: 'start' | 'mask' }
  /** Turns a petal over. Only between nights, and only one that's open. */
  | { type: 'rpg/petal'; who: string; petals: Petals }
  /** Chooses which panes go in the lantern, and melts two into a third. Both at home. */
  | { type: 'rpg/hold'; panes: Pane[] }
  | { type: 'rpg/melt'; of: readonly [Pane, Pane]; cut: 'wide' | 'ward' | 'deep' }
  /** What goes in her charm. A keepsake somebody else has moves over. */
  | { type: 'rpg/charm'; who: string; keepsakes: Keepsake[] }
  /** Something for a charm, found below or made in the city. */
  | { type: 'rpg/keepsake'; id: Keepsake }
  /** Puts away a fight that's over, or a night that is. */
  | { type: 'rpg/leave' }
  | NightCommand

export const startRpg = (): RpgState => ({ won: {}, glass: [] })
export const rankOf = (state: RpgState): number => state.rank?.now ?? 1
/** How much more your lantern needs for its next rank. */
export const toNext = (rank: number): number => N.rank.next.from + N.rank.next.each * rank
/** What goes down with you: your choice, up to what the lantern carries. Until you've chosen, it packs itself: what answers whoever
 * you're going to meet, then any colour none of the five has, then the rest in the order you found them. */
export function lanternPanes(state: RpgState, going: { heroes: readonly { element: Element }[]; meeting?: readonly Element[] } = { heroes: [] }): Pane[] {
  const covered = (element: Element) => going.heroes.some(one => one.element === element), worth = (pane: Pane) => { const element = elementOf(pane); return covered(element) ? 0 : going.meeting?.some(foe => OPPOSITE[foe] === element) ? 2 : 1 }
  const all = state.held ?? [...state.glass].sort((a, b) => worth(b) - worth(a))
  return all.filter(pane => state.glass.includes(pane)).slice(0, holds(rankOf(state)))
}
/** How many of her petals are open: three by going down with you, and two in her own story (HR25). */
export const petalsOpen = (state: RpgState, who: string): number => Math.min(PETAL_COUNT, N.petals.nights.filter(nights => (state.downs?.[who] ?? 0) >= nights).length + (state.tiers?.[who] ?? 0))
/** Her petals as they are: the side you turned up, or the first. */
export const petalsUp = (state: RpgState, who: string): Petals => Array.from({ length: petalsOpen(state, who) }, (_, i) => state.petals?.[who]?.[i] ?? 0)
export const charmHolds = (state: RpgState): number => (rankOf(state) >= N.rank.charm ? N.charm.more : N.charm.few)
/** She, as she goes down tonight: her sheet, and everything you two have made of her. */
export const readyFor = (state: RpgState, who: string, sheet: HeroineSheet): HeroSpec => fighterOf(who, sheet, { petals: petalsUp(state, who), keepsakes: state.charms?.[who] ?? [] })

/** The lantern's rank after what you did. */
function glow(state: RpgState, more: number): RpgState {
  let { now, glow } = state.rank ?? { now: 1, glow: 0 }
  glow += more
  while (now < N.rank.most && glow >= toNext(now)) glow -= toNext(now++)
  return { ...state, rank: { now, glow: now === N.rank.most ? 0 : glow } }
}

export function applyRpg(state: RpgState, command: RpgCommand): RpgState {
  const { fight, night } = state, home = () => { if (fight || night) refuse('Do that at home, before you go down.') }
  switch (command.type) {
    case 'rpg/begin':
      // A story opens its own fight, whatever another one left in the middle. Nothing else can.
      if (fight && !fight.now.over && (!command.of || !fight.of || command.of === fight.of)) return refuse('There\'s a fight on already.')
      return { ...state, fight: { order: command.order, now: prepare(command.order), moves: [], tries: 1, ...(command.of && { of: command.of }) } }
    case 'rpg/met': {
      const fresh = command.ideas.filter((idea, i) => command.ideas.indexOf(idea) === i && !state.met?.includes(idea))
      return fresh.length ? { ...state, met: [...(state.met ?? []), ...fresh] } : state
    }
    case 'rpg/move': {
      if (!fight) return refuse('There\'s no fight on.')
      const now = step(fight.now, command.move), next = { ...state, fight: { ...fight, now, moves: [...fight.moves, command.move] }, ...(command.move.do === 'bloom' && { blooms: (state.blooms ?? 0) + 1 }) }
      // Out on the streets, glass is something you find.
      if (now.over !== 'won' || (night && now.encounter !== 'masks')) return next
      // Whoever you've freed gives you a pane of her own. Anybody else leaves the colour she fought in.
      const freed = now.foes.filter(foe => foe.slot && foe.masks).map(foe => herPane(foe.masks![0]!.rule, foe.twist)), left = now.foes.find(foe => foe.masks)?.masks![0]!.element ?? now.foes[0]!.element
      return { ...next, won: { ...state.won, [now.encounter]: (state.won[now.encounter] ?? 0) + 1 }, glass: [...new Set([...state.glass, ...(freed.length ? freed : [left])])] }
    }
    case 'rpg/again':
      if (fight?.now.over !== 'lost') return refuse('You can only try again after a loss.')
      return { ...state, fight: { ...fight, ...((command.from === 'mask' && lastMask(fight.order, fight.moves)) || { now: prepare(fight.order), moves: [] }), tries: fight.tries + 1 } }
    case 'rpg/leave': {
      const { fight: _, night: __, ...rest } = state
      if (!fight && night?.over) {
        // A night with you is what opens her petals, however it went.
        const downs = { ...state.downs }
        for (const one of Object.keys(night.team)) downs[one] = (downs[one] ?? 0) + 1
        return glow({ ...rest, downs }, N.rank.gives.lost * night.found.length)
      }
      if (!fight?.now.over) return refuse('Finish the fight first.')
      const won = fight.now.over === 'won' ? N.rank.gives[fight.now.foes.some(foe => foe.masks) ? 'boss' : 'fight'] : 0
      const { of } = fight, front = of && fight.now.over === 'won' ? { id: of, won: (state.front?.id === of ? state.front.won : 0) + 1 } : state.front
      const fought = [...new Set([...(state.fought ?? []), ...fight.order.party])]
      return glow({ ...rest, fought, ...(front && { front }), ...(night && { night: night.meeting ? backOut(night, fight.now) : night }) }, won)
    }
    case 'rpg/petal':
      home()
      if (command.petals.length > petalsOpen(state, command.who)) return refuse('That petal hasn\'t opened yet.')
      return { ...state, petals: { ...state.petals, [command.who]: command.petals } }
    case 'rpg/hold':
      home()
      if (new Set(command.panes).size !== command.panes.length || command.panes.some(pane => !state.glass.includes(pane))) return refuse('You haven\'t got that glass.')
      if (command.panes.length > holds(rankOf(state))) return refuse('Your lantern doesn\'t hold that many yet.')
      return { ...state, held: command.panes }
    case 'rpg/melt': { home(); const glass = melt(state.glass, command.of, command.cut); return { ...state, glass, ...(state.held && { held: state.held.filter(pane => glass.includes(pane)) }) } }
    case 'rpg/keepsake':
      if (!KEEPSAKES.includes(command.id) || state.keepsakes?.includes(command.id)) return refuse('You have that one already.')
      return { ...state, keepsakes: [...(state.keepsakes ?? []), command.id] }
    case 'rpg/charm': {
      home()
      const { who, keepsakes } = command
      if (new Set(keepsakes).size !== keepsakes.length || keepsakes.some(one => !state.keepsakes?.includes(one))) return refuse('You haven\'t got that one.')
      if (keepsakes.length > charmHolds(state)) return refuse('Her charm doesn\'t hold that many yet.')
      const others = Object.entries(state.charms ?? {}).filter(([id]) => id !== who).map(([id, has]) => [id, has.filter(one => !keepsakes.includes(one))] as const)
      return { ...state, charms: Object.fromEntries([...others, [who, keepsakes] as const].filter(([, has]) => has.length)) }
    }
    case 'rpg/night':
      if (fight || (night && !night.over)) return refuse('You\'re out already.')
      return { ...state, night: beginNight({ ...command.order, rank: command.order.rank ?? rankOf(state), panes: command.order.panes ?? lanternPanes(state, command.order) }) }
    case 'rpg/meet': {
      if (!night || night.over || fight) return refuse('You\'re not out on the streets.')
      const met = meet(night, command.foe, command.how, command.at)
      return { ...state, night: met.night, ...(met.order && { fight: { order: met.order, now: prepare(met.order), moves: [], tries: 1 } }) }
    }
    default: {
      if (!night || night.over || fight) return refuse('You\'re not out on the streets.')
      const glass = command.type === 'rpg/find' && command.what === 'glass' && !state.glass.includes(WALL_GLASS) ? [...state.glass, WALL_GLASS] : state.glass
      return { ...state, night: applyNight(night, command), glass }
    }
  }
}

/** What Life should hear about: a fight of its own once it's put away, or a whole night at once. */
function told(before: RpgState, command: RpgCommand): BattleReport | null {
  if (command.type !== 'rpg/leave') return null
  if (before.fight) return before.night ? null : result(before.fight.now)
  return before.night?.over ? nightReport(before.night) : null
}
/** Who's going down is the player's choice. What she is to you isn't: that comes from Life, through the world. */
const known = (command: RpgCommand, world: World): RpgCommand =>
  (command.type === 'rpg/begin' || command.type === 'rpg/night' ? { ...command, order: { ...command.order, bonds: command.order.party.map(world.bond) } } as RpgCommand : command)

export const rpg: Module<RpgState, RpgCommand> = {
  id: 'rpg',
  version: 1,
  start: startRpg,
  apply(state, command, world) {
    const next = applyRpg(state, known(command, world)), report = told(state, command), events: GameEvent[] = report ? [{ type: 'battle/done', report }] : []
    return { state: next, events }
  },
  /** Her own story opens two of her petals. */
  hear(state, event) {
    if (event.type !== 'story/done' || !event.heroine || event.again) return state
    const opens = event.earned.filter(one => N.petals.tiers.some(tier => one === `tier/${tier}`)).length
    return opens ? { ...state, tiers: { ...state.tiers, [event.heroine]: Math.min(N.petals.tiers.length, (state.tiers?.[event.heroine] ?? 0) + opens) } } : state
  },
}
