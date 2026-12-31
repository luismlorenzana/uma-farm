// The Hollow's slice of a save: the fight in progress, your lantern and its glass, and what each of them carries in her charm.
// `rpg` is what the shell takes. A fight is kept whole, so closing the game in the middle loses nothing.
import type { GameEvent, Module, World } from '@luismlorenzana/uma-engine'
import { refuse, type BattleReport } from './contracts'
import { lastMask, prepare, result, step, type Fight, type HeroSpec, type Move, type Order } from './battle'
import { KEEPSAKES, OPPOSITE, PETAL_COUNT, type Element, type Keepsake, type Petals } from './elements'
import { elementOf, holds, melt, type Pane } from './glass'
import { bossKey, panesFreed } from './covens'
import { goodsOn, type Good } from '../world/farms'
import { baseEffects, boonsOf, givenOn, LANTERN_NIGHT, lanternLight, levels, type Boons, type City } from '../world/city'
import type { Quarter } from '../world'
import { GATHER, shortfallOf, type Shortfall, type StoresView } from '../world/upkeep'
import { applyNight, backOut, beginNight, farBelow, meet, nightReport, wallGlass, type Night, type NightCommand } from './night'
import { beginOp, carry, link, mayCarry, opLost, opTold, opWon, stepIn, type Op } from './op'
import { NIGHT, NUMBERS as N, type Difficulty } from './numbers'
import { deepOpen, holderOf, isRegion, REGION, REGIONS, squareTonight, type RegionId } from './regions'
import { fighterOf, type HeroineSheet } from './sheets'
import { LOST, type Lost } from './streets'

/** A lost thing you brought home, who carried it, and the day it came up (docs/night.md, "Lost things, and the Lost"). */
export interface Carrying { id: Lost; by: string; day: number }
/** What the rules need to know about the day above, from Life: which day it is, and the save's seed for the carts. */
export interface Today { day: number; seed: number; /** What the city's finished projects give (docs/city.md). */ boons?: Boons; /** Which of the city's stores are short (docs/city.md, "Upkeep"). */ short?: Shortfall; /** You ate from the garden menu with her today (docs/city.md, "Gathering"). */ menu?: boolean; /** Lantern night, once your light's lowered: how many lowered beside you (docs/city.md, "Lantern night"). */ lantern?: number; /** The farms whose carts bring two this season (docs/city.md, "The green belt's agreements"). */ given?: readonly Quarter[]; /** The covens you noticed by day. */ noticed?: readonly Element[]; /** The part of Life's day: the well opens in the evening. */ part?: string }
/** Days between keepsakes at your bench: a week, less what the city's workshops give (docs/city.md, "Bench"). */
export const benchDays = (today?: Pick<Today, 'boons'>): number => N.make - (today?.boons?.bench ?? 0)

export interface RpgState {
  fight?: { order: Order; now: Fight; moves: Move[]; tries: number; /** The story's own name for it, when the story asked. */ of?: string }
  /** A chapter's fight that comes in parts, such as a city's two Queens: how many of them are won. */
  front?: { id: string; won: number }
  /** A city's op on two fronts (docs/op.md): the front the lantern isn't at. `fight` is the one it is. */
  op?: Op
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
  /** What's waiting to be given back, the day after a night (docs/night.md). */
  back?: Carrying[]
  /** The chapters whose lost thing has come home (docs/night.md, "Lost things, and the Lost"): one each, the first time its fight's won. */
  brought?: string[]
  /** The day of the last night you went down: one an evening. */
  lastNight?: number
  /** The coven last night's square at the well was, so tonight's is another (docs/night.md, "The well's square, and the run"). */
  lastSquare?: Element
  /** The street lamps you've mended by day, for good, and the day you last mended one (docs/night.md, "The night's extras"). */
  mended?: number[]
  mendedOn?: number
  /** The day the café last packed supper, and the day you last made a keepsake at your workbench. */
  packed?: number
  madeOn?: number
  /** The lamp talks you've heard (docs/night.md, "The night's extras"), so the next lamp has one they haven't had. */
  talked?: string[]
  /** How many times each coven woman has beaten you, by `bossKey`: the hint comes on the second (the battle spec, HR32). */
  losses?: Record<string, number>
  /** How many nights out you've come home from: the first night and the third teach their own idea (the battle spec, HR32). */
  nightsOut?: number
  /** The days a festival contest's prize was made: the next keepsake, at once, with the win (docs/contests.md). With all twelve the
   * prize is the ribbon and the glory, and no day is kept. */
  prizes?: number[]
  /** How hard, and whether easy fights rush themselves. Chosen before you go down, or at a lamp. */
  setting?: { difficulty?: Difficulty; rush?: boolean }
  /** How many of each city's mirror's coven women you've freed by night: each stays freed (docs/foes.md, "Who meets whom"). */
  mirrors?: Partial<Record<RegionId, number>>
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
  /** At the Lantern House: two panes melted into a third. `at` is where you're standing, one of the house's own rooms. */
  | { type: 'rpg/melt'; of: readonly [Pane, Pane]; cut: 'wide' | 'ward' | 'deep'; at: string }
  /** What goes in her charm. A keepsake somebody else has moves over. */
  | { type: 'rpg/charm'; who: string; keepsakes: Keepsake[] }
  /** Something for a charm, found below or made in the city. */
  | { type: 'rpg/keepsake'; id: Keepsake }
  /** Puts away a fight that's over, or a night that is. On an op's second front, carries the lantern back to the first. */
  | { type: 'rpg/leave' }
  /** A city's op: the Leaders' front and your team's, both at once (docs/op.md). */
  /** `more` are the second front's later waves, one for each team after the first (docs/op.md). */
  | { type: 'rpg/op'; of: string; first: Order; second: Order; more?: Order[] }
  /** Carries the lantern to the op's other front. */
  | { type: 'rpg/carry' }
  /** Somebody gives back what she carried home, the next day or after. */
  | { type: 'rpg/return'; id: Lost }
  /** How hard, and rush. At home, or at a lamp you've mended. */
  | { type: 'rpg/setting'; difficulty?: Difficulty; rush?: boolean }
  /** By day: mend one of the three street lamps, one a day. */
  | { type: 'rpg/mend'; street: number }
  /** By day: the café packs supper for tonight. */
  | { type: 'rpg/pack' }
  /** By day, at your workbench: the next keepsake you haven't got, once a week. */
  | { type: 'rpg/make' }
  /** A lamp talk heard, by its scene: the next one is one they haven't had. */
  | { type: 'rpg/talked'; scene: string }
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
/** The Lantern House: your own house's rooms, the canon's (docs/rpg/definition.md, HR18). Glass is melted here. */
export const LANTERN_HOUSE = ['house', 'cafe', 'upstairs', 'yard'] as const
/** Whether you've had a night out: one gone down and come home from, with anybody. Rush is offered from then on (docs/night.md). */
export const hadANight = (state: Pick<RpgState, 'downs'>): boolean => Object.keys(state.downs ?? {}).length > 0
/** Nights out come home from. A save from before kept no count: one that's been down is taken as past its teaching nights. */
export const nightsOutOf = (state: Pick<RpgState, 'nightsOut' | 'downs'>): number => state.nightsOut ?? (Object.keys(state.downs ?? {}).length ? 3 : 0)
/** A night about to begin, with what it teaches: your first night out, or your third (the battle spec, HR32). */
function teaching(before: RpgState, after: RpgState): RpgState {
  const n = nightsOutOf(before), teach = n === 0 ? 'first' : n === 2 ? 'third' : undefined
  return teach && after.night ? { ...after, night: { ...after.night, teach } } : after
}
/** The keepsake you'd find or make next: the first you haven't got, in the battle spec's order (HR26). */
export const nextKeepsake = (state: RpgState): Keepsake | undefined => KEEPSAKES.find(one => !state.keepsakes?.includes(one))
/** A won contest's prize (docs/contests.md, "Winning and losing"): the next keepsake you haven't got, made at once with the win, with
 * no week's wait. Once a festival day. */
export function prized(state: RpgState, day: number): RpgState {
  const made = !state.prizes?.includes(day) && nextKeepsake(state)
  return made ? { ...state, keepsakes: [...(state.keepsakes ?? []), made], prizes: [...(state.prizes ?? []), day] } : state
}
declare module '@luismlorenzana/uma-engine' {
  interface GameEvents {
    /** A festival's contest was won today (docs/contests.md): the rpg module makes its prize in the same command. */
    'farm/prize': { day: number }
  }
}
/** She, as she goes down tonight: her sheet, and everything you two have made of her. */
export const readyFor = (state: RpgState, who: string, sheet: HeroineSheet): HeroSpec => fighterOf(who, sheet, { petals: petalsUp(state, who), keepsakes: state.charms?.[who] ?? [] })

/** Whether a night's easy fights play themselves: when you've said so, or when the place is far below your lantern (HR24). */
export const rushes = (state: RpgState): boolean => !!state.night && (!!state.setting?.rush || farBelow(state.night))

/** The lantern's rank after what you did. */
function glow(state: RpgState, more: number): RpgState {
  let { now, glow } = state.rank ?? { now: 1, glow: 0 }
  glow += more
  while (now < N.rank.most && glow >= toNext(now)) glow -= toNext(now++)
  return { ...state, rank: { now, glow: now === N.rank.most ? 0 : glow } }
}

/** A save with no op in it, once a story's own fight has begun. */
const withoutOp = ({ op: _, ...rest }: RpgState): RpgState => rest
/** Whoever carries each thing home: the team's first the first thing, and so on round. */
/** The chapter a story's fight belongs to (docs/story.md: every chapter with a fight brings one thing home): a team's
 * `party/<n>/<chapter>`, a city's `home/<city>/<chapter>`, a pair's `pair/<n>/<chapter>`, or the story's own `story/<chapter>`. A
 * heroine's opening is no chapter. */
export const chapterOf = (of: string | undefined): string | undefined =>
  (of && (/^(party|home|pair)\/[^/]+\/[^/]+\/[^/]+$/.test(of) || /^story\/[^/]+\/[^/]+$/.test(of)) ? of.split('/').slice(0, -1).join('/') : undefined)
/** Which of the lost things a chapter brings home: the same for a chapter every time. */
export const lostOf = (chapter: string): Lost => LOST[[...chapter].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % LOST.length]!
const carried = (night: Night, day: number): Carrying[] => night.found.map((id, i) => ({ id, by: night.order.party[i % night.order.party.length]!, day }))

/** The rules with no calendar above: nothing waits for tomorrow. */
export const applyRpg = (state: RpgState, command: RpgCommand): RpgState => playRpg(state, command)
/** `today` is Life's day, when there's a Life to ask. Without one, nothing waits on the calendar. */
export function playRpg(state: RpgState, command: RpgCommand, today?: Today): RpgState {
  const { fight, night } = state, home = () => { if (fight || night) refuse('Do that at home, before you go down.') }
  switch (command.type) {
    case 'rpg/begin':
      // A story opens its own fight, whatever another one left in the middle. Nothing else can.
      if (fight && !fight.now.over && (!command.of || !fight.of || command.of === fight.of)) return refuse('There\'s a fight on already.')
      return { ...withoutOp(state), fight: { order: command.order, now: prepare(command.order), moves: [], tries: 1, ...(command.of && { of: command.of }) } }
    case 'rpg/op': {
      if (fight && !fight.now.over && fight.of === command.of) return refuse('There\'s a fight on already.')
      const begun = beginOp(command.of, command.first, command.second, command.more ?? [])
      return { ...state, fight: { ...begun.fight, of: command.of }, op: begun.op }
    }
    case 'rpg/carry': {
      if (!fight || !state.op) return refuse('There\'s only the one front.')
      if (!mayCarry(fight.now) || opWon(fight, state.op)) return refuse('Not now: finish what you\'re doing.')
      const carried = carry(fight, state.op)
      return { ...state, fight: { ...carried.fight, of: state.op.of }, op: carried.op }
    }
    case 'rpg/met': {
      const fresh = command.ideas.filter((idea, i) => command.ideas.indexOf(idea) === i && !state.met?.includes(idea))
      return fresh.length ? { ...state, met: [...(state.met ?? []), ...fresh] } : state
    }
    case 'rpg/move': {
      if (!fight) return refuse('There\'s no fight on.')
      const now = step(fight.now, command.move), moved = { ...fight, now, moves: [...fight.moves, command.move] }
      // Lost to a coven woman: the save counts it, by her, so the hint comes on the second loss to the same one (HR32).
      const boss = now.over === 'lost' && !fight.now.over ? now.foes.find(foe => foe.masks) : undefined, key = boss && bossKey(boss)
      const next = { ...state, fight: moved, ...(command.move.do === 'bloom' && { blooms: (state.blooms ?? 0) + 1 }), ...(state.op && { op: link(fight.now, moved, state.op) }), ...(key && { losses: { ...state.losses, [key]: (state.losses?.[key] ?? 0) + 1 } }) }
      // Out on the streets, glass is something you find.
      if (now.over !== 'won' || (night && now.encounter !== 'masks')) return next
      // Whoever you've freed gives you a pane of her own, named or not. Anybody else leaves the colour she fought in.
      const freed = panesFreed(now.foes, now.seed), left = now.foes.find(foe => foe.masks)?.masks![0]!.element ?? now.foes[0]!.element
      return { ...next, won: { ...state.won, [now.encounter]: (state.won[now.encounter] ?? 0) + 1 }, glass: [...new Set([...state.glass, ...(freed.length ? freed : [left])])] }
    }
    case 'rpg/again': {
      const { op } = state
      if (fight?.now.over !== 'lost') return refuse('You can only try again after a loss.')
      if (op && opLost(fight, op)) { const again = beginOp(op.of, op.orders[0], op.orders[1], op.all?.slice(1) ?? []); return { ...state, fight: { ...again.fight, of: op.of, tries: fight.tries + 1 }, op: again.op } }
      // Your team's front lost by itself: straight back in, on the Light that's left.
      if (op) { const order = { ...fight.order, light: { ...fight.now.light } }; return { ...state, fight: { ...fight, order, now: prepare(order), moves: [], tries: fight.tries + 1 } } }
      return { ...state, fight: { ...fight, ...((command.from === 'mask' && lastMask(fight.order, fight.moves)) || { now: prepare(fight.order), moves: [] }), tries: fight.tries + 1 } }
    }
    case 'rpg/leave': {
      // On the op's second front, putting it away carries the lantern back to the first.
      if (fight && state.op && state.op.at === 1 && !opLost(fight, state.op)) {
        if (!fight.now.over) return refuse('Finish the fight first.')
        // Another team still to come steps in against the next wave, won or lost.
        const next = stepIn(fight, state.op)
        if (next) return { ...state, fight: { ...next.fight, of: state.op.of }, op: next.op }
        const carried = carry(fight, state.op)
        return { ...state, fight: { ...carried.fight, of: state.op.of }, op: carried.op }
      }
      const { fight: _, night: __, op: ___, ...rest } = state
      if (!fight && night?.over) {
        // A night with you is what opens her petals, however it went.
        const downs = { ...state.downs }
        for (const one of Object.keys(night.team)) downs[one] = (downs[one] ?? 0) + 1
        // The save counts nights out: the first and the third each teach something of their own (HR32).
        rest.nightsOut = nightsOutOf(state) + 1
        const back = [...(state.back ?? []), ...carried(night, today?.day ?? state.lastNight ?? 0)]
        // Freed, she leaves something behind: the next keepsake you haven't got. A city's coven woman stays freed.
        const left = night.over === 'freed' ? nextKeepsake(state) : undefined, mirror = night.over === 'freed' && night.holder && night.region
        const mirrors = mirror ? { mirrors: { ...state.mirrors, [mirror]: (state.mirrors?.[mirror] ?? 0) + 1 } } : {}
        return glow({ ...rest, downs, ...(back.length && { back }), ...(left && { keepsakes: [...(state.keepsakes ?? []), left] }), ...mirrors }, night.found.reduce((sum, id) => sum + N.rank.gives.lost + NIGHT.run * (night.finds?.[id] ?? 0), 0))
      }
      if (!fight?.now.over) return refuse('Finish the fight first.')
      const won = fight.now.over === 'won' ? N.rank.gives[fight.now.foes.some(foe => foe.masks) ? 'boss' : 'fight'] : 0
      const { of } = fight, front = of && fight.now.over === 'won' ? { id: of, won: (state.front?.id === of ? state.front.won : 0) + 1 } : state.front
      const fought = [...new Set([...(state.fought ?? []), ...fight.order.party])]
      // A chapter's fight won brings one lost thing home, once a chapter, carried by its first and given back the next day
      // (docs/night.md, "Lost things, and the Lost").
      const chapter = fight.now.over === 'won' && !night ? chapterOf(of) : undefined
      const bring = chapter && !state.brought?.includes(chapter) ? { brought: [...(state.brought ?? []), chapter], back: [...(state.back ?? []), { id: lostOf(chapter), by: fight.order.party[0]!, day: today?.day ?? 0 }] } : {}
      return glow({ ...rest, fought, ...(front && { front }), ...bring, ...(night && { night: night.meeting ? backOut(night, fight.now) : night }) }, won)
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
    case 'rpg/melt': {
      home()
      if (!(LANTERN_HOUSE as readonly string[]).includes(command.at)) return refuse('Glass is melted at the Lantern House.')
      const glass = melt(state.glass, command.of, command.cut)
      return { ...state, glass, ...(state.held && { held: state.held.filter(pane => glass.includes(pane)) }) }
    }
    case 'rpg/talked':
      if (typeof command.scene !== 'string' || !command.scene) return refuse('There\'s no such talk.')
      return state.talked?.includes(command.scene) ? state : { ...state, talked: [...(state.talked ?? []), command.scene] }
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
    case 'rpg/night': {
      if (fight || (night && !night.over)) return refuse('You\'re out already.')
      if (today && state.lastNight === today.day) return refuse('Tomorrow night.')
      const difficulty = command.order.difficulty ?? state.setting?.difficulty, region = command.region ?? 'well'
      if (!isRegion(region)) return refuse('There\'s no way down there.')
      if (region === 'deep' && !deepOpen(state.mirrors)) return refuse('The deep isn\'t open yet: every city\'s mirror has to be clear first.')
      // The well opens after dark (docs/night.md, "Going down"): by day it's only a well. A city's mirror keeps its trip's own night.
      if ((region === 'well' || region === 'deep') && today?.part !== undefined && today.part !== 'evening') return refuse('It\'s only a well by daylight. Come back after dark.')
      if (command.from !== undefined && (region !== 'well' || !state.mended?.includes(command.from))) return refuse('You can only ride to a lamp you\'ve mended.')
      // Short of power, the lamps mended by day don't light as you come in; short of fuel, a lamp gives half and there's no camp fire.
      const short = today?.short
      if (command.from !== undefined && short?.power) return refuse('The grid can\'t keep that lamp lit. Go in by the well.')
      // Lantern night (docs/city.md): the city's lowered lights light every lamp of the home crossing and the lantern besides, and the
      // café packs supper whatever the budget, and one more.
      const lantern = region === 'well' ? today?.lantern : undefined, lit = lantern !== undefined
      const boons = today?.boons, suppers = ((lit || (state.packed !== undefined && (!today || state.packed === today.day))) ? NIGHT.supper.carried + (boons?.suppers ?? 0) : 0) + (today?.menu ? GATHER.menu.suppers : 0) + (lit ? LANTERN_NIGHT.suppers : 0)
      // The place's own rank against your lantern's is what changes its fights (HR24).
      // Whoever holds its heart tonight: the next of its city's coven women you haven't freed. Until you've chosen your glass, it
      // packs what answers her (HR18).
      const holder = region === 'well' ? squareTonight(command.order.seed, rankOf(state), state.lastSquare) : holderOf(region, state.mirrors?.[region] ?? 0, command.op)
      const order = { ...command.order, ...(difficulty && { difficulty }), rank: command.order.rank ?? rankOf(state), depth: command.order.depth ?? REGIONS[region].rank, panes: command.order.panes ?? lanternPanes(state, { heroes: command.order.heroes, meeting: holder ? [holder.coven] : [] }) }
      // Whoever holds its heart: if you noticed by day what her coven misses, her offer has the third answer.
      if (holder && today?.noticed?.includes(holder.coven)) order.noticed = true
      return teaching(state, { ...state, ...(today && { lastNight: today.day }), ...(region === 'well' && holder && { lastSquare: holder.coven }), night: beginNight(order, { ...(lit ? { mended: REGION.flatMap((street, i) => (street.lamp ? [i] : [])), light: lanternLight(lantern ?? 0) } : state.mended && !short?.power && { mended: state.mended }), suppers, ...(command.from !== undefined && { from: command.from }), ...((boons || short?.fuel) && { ways: boons?.ways ?? 0, boons: { ...(boons?.lampLight && { lampLight: boons.lampLight }), ...(short?.fuel ? { camps: 0, half: true } : boons && boons.camps > 1 ? { camps: boons.camps } : {}), ...(boons?.campLight && { campLight: boons.campLight }) } }) }, region, holder) })
    }
    case 'rpg/mend': {
      home()
      if (today && state.mendedOn === today.day) return refuse('One lamp a day.')
      if (!Number.isInteger(command.street) || !REGION[command.street]?.lamp) return refuse('There\'s no lamp there.')
      if (state.mended?.includes(command.street)) return refuse('That one\'s mended already.')
      return { ...state, mended: [...(state.mended ?? []), command.street].sort(), ...(today && { mendedOn: today.day }) }
    }
    case 'rpg/pack':
      home()
      if (state.packed !== undefined && (!today || state.packed === today.day)) return refuse('Supper\'s packed already.')
      if (today?.short?.budget && today.lantern === undefined) return refuse('The budget\'s run dry: the café can\'t pack supper today.')
      return { ...state, packed: today?.day ?? 0 }
    case 'rpg/make': {
      home()
      if (today && state.madeOn !== undefined && today.day - state.madeOn < benchDays(today)) return refuse('Your bench needs a week between them.')
      const made = nextKeepsake(state)
      if (!made) return refuse('You\'ve all twelve already.')
      return { ...state, keepsakes: [...(state.keepsakes ?? []), made], ...(today && { madeOn: today.day }) }
    }
    case 'rpg/return': {
      home()
      const at = state.back?.findIndex(one => one.id === command.id) ?? -1, one = state.back?.[at]
      if (!one) return refuse('Nobody has that.')
      if (today && one.day >= today.day) return refuse('Tomorrow.')
      const back = state.back!.filter((_, i) => i !== at), { back: _, ...rest } = state
      return back.length ? { ...rest, back } : rest
    }
    case 'rpg/setting': {
      if (fight || (night && !night.over && !night.lamps.includes(night.street))) return refuse('At a lamp, or before you go down.')
      const setting = { ...state.setting, ...(command.difficulty && { difficulty: command.difficulty }), ...(command.rush !== undefined && { rush: command.rush }) }
      return { ...state, setting, ...(night && !night.over && command.difficulty && { night: { ...night, order: { ...night.order, difficulty: command.difficulty } } }) }
    }
    case 'rpg/meet': {
      if (!night || night.over || fight) return refuse('You\'re not out on the streets.')
      const met = meet(night, command.foe, command.how, command.at)
      return { ...state, night: met.night, ...(met.order && { fight: { order: met.order, now: prepare(met.order), moves: [], tries: 1 } }) }
    }
    default: {
      if (!night || night.over || fight) return refuse('You\'re not out on the streets.')
      const pane = wallGlass(night), glass = command.type === 'rpg/find' && command.what === 'glass' && !state.glass.includes(pane) ? [...state.glass, pane] : state.glass
      const goods: Good[] | undefined = today && goodsOn(today.seed, today.day, today.given)
      return { ...state, night: applyNight(night, command, goods), glass }
    }
  }
}

/** What Life should hear about: a fight of its own once it's put away, or a whole night at once. */
function told(before: RpgState, command: RpgCommand): BattleReport | null {
  if (command.type !== 'rpg/leave') return null
  // An op tells once, when it's decided, for both fronts. Its second front carries the lantern back and tells nothing.
  if (before.fight && before.op) return before.op.at === 0 || opLost(before.fight, before.op) ? opTold(before.fight, before.op) : null
  if (before.fight) return before.night ? null : result(before.fight.now)
  return before.night?.over ? nightReport(before.night) : null
}
/** The bases whose business is open, in the order each was first worked on: all three jobs done (docs/night.md, "The base"). */
export const openBases = (jobs: Record<string, string[]> | undefined): string[] => Object.entries(jobs ?? {}).filter(([, done]) => ['weather', 'home', 'business'].every(job => done.includes(job))).map(([city]) => city)
/** The covens whose women you noticed missing something, by day (the road's part of the save). */
const noticedOf = (world: World): readonly Element[] => world.read<{ noticed?: Element[] }>('road')?.noticed ?? []
/** Who's going down is the player's choice. What she is to you isn't: that comes from Life, through the world. An op's two fronts
 * are fights like any other, so both read it (docs/op.md, "Both fronts fight with their bonds lit"). */
const known = (command: RpgCommand, world: World): RpgCommand => {
  const lit = <O extends Pick<Order, 'party' | 'bonds'>>(order: O): O => ({ ...order, bonds: order.party.map(world.bond) })
  // What you noticed by day is the save's, never the screen's say (docs/night.md, "What you noticed by day").
  const seen = noticedOf(world), noticed = <O extends Order>(order: O): O => ({ ...order, noticed: !!order.leads?.some(lead => seen.includes(lead.coven)) })
  if (command.type === 'rpg/begin') return { ...command, order: noticed(lit(command.order)) }
  if (command.type === 'rpg/night') return { ...command, order: lit(command.order) }
  if (command.type === 'rpg/op') return { ...command, first: noticed(lit(command.first)), second: lit(command.second), ...(command.more && { more: command.more.map(lit) }) }
  return command.type === 'rpg/five' ? { ...command, bonds: command.party.map(world.bond) } : command
}

export const rpg: Module<RpgState, RpgCommand> = {
  id: 'rpg',
  version: 1,
  start: startRpg,
  apply(state, command, world) {
    const life = world.read<Partial<Today> & { part?: string; city?: City; contests?: Record<number, { won: boolean }>; menu?: number; lantern?: { day: number; with: string[]; lowered?: number } }>('life'), bases = openBases(world.read<{ jobs?: Record<string, string[]> }>('road')?.jobs)
    const today = life && typeof life.day === 'number' && typeof life.seed === 'number' ? { day: life.day, seed: life.seed, ...((life.city || bases.length) && { boons: boonsOf(levels(life.city, baseEffects(bases))) }), ...(life.menu === life.day && { menu: true }), ...(life.lantern?.lowered === life.day && { lantern: life.lantern.with.length }), ...(givenOn(life.city, life.day).length && { given: givenOn(life.city, life.day) }), noticed: noticedOf(world), short: shortfallOf(world.read<StoresView>('stores')), ...(typeof life.part === 'string' && { part: life.part }) } : undefined
    const next = playRpg(state, known(command, world), today), report = told(state, command), events: GameEvent[] = report ? [{ type: 'battle/done', report }] : []
    // What the Hollow gives back, burning bright: a lost thing returned brings the city lamp fuel (docs/city.md, "Gathering").
    if (command.type === 'rpg/return') events.push({ type: 'farm/stores', add: { fuel: GATHER.back.fuel } })
    return { state: next, events }
  },
  /** Her own story opens two of her petals: when she's your Friend, and when she trusts you. Only her trust scene makes her
   * Trusted, in every game (uma-canon `pages/bonds.md`), so a `tier/trusted` anywhere else opens nothing, as Life gives nothing. */
  hear(state, event) {
    if (event.type === 'farm/prize') return prized(state, event.day)
    if (event.type !== 'story/done' || !event.heroine || event.again) return state
    const trust = event.scene === `heroine/${event.heroine}/trusted`
    const opens = event.earned.filter(one => N.petals.tiers.some(tier => one === `tier/${tier}`) && (one !== 'tier/trusted' || trust)).length
    return opens ? { ...state, tiers: { ...state.tiers, [event.heroine]: Math.min(N.petals.tiers.length, (state.tiers?.[event.heroine] ?? 0) + opens) } } : state
  },
}
