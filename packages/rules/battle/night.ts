// A night out: what you carry from fight to fight, and what the streets, the lamps and a loss do to it (HR3 to HR7). The
// walking itself is in streets.ts. Only what happened is kept, never every step, so closing the game puts you back where
// you last did something.
import { GOODS, type Good } from '../world/farms'
import { SHORT } from '../world/upkeep'
import { lineUp, result, type Carried, type Fight, type HeroSpec, type Order } from './battle'
import type { Keepsake } from './elements'
import type { Pane } from './glass'
import { refuse, type BondView, type Moment } from './contracts'
import { DIFFICULTY, HALVES, NIGHT as N, NUMBERS } from './numbers'
import type { Lead } from './covens'
import { firstSeat } from './encounters'
import { halfOf, priceHere, rootsOf } from './halves'
import { REGIONS, tonight, type Region, type RegionId, type Tonight } from './regions'
import { planNow, type Lost, type Spot, type Stop, type StreetPlan } from './streets'

/** Everything about a night that doesn't change once you're down there. */
export type NightOrder = Omit<Order, 'encounter' | 'start' | 'light' | 'carried'>
export interface Night {
  order: NightOrder
  /** Which region of the Hollow (docs/night.md, "The regions"). Left out, it's the home crossing's, as every night was before. */
  region?: RegionId
  /** What this night teaches of its own: your first night out, or your third (the battle spec, HR32). */
  teach?: 'first' | 'third'
  /** Who holds its heart tonight: one of its city's coven women, or nobody, now they're all freed. Left out, the rules' own coven
   * woman, as in the home crossing's (docs/foes.md, "Who meets whom"). */
  holder?: Lead | null
  light: { now: number; most: number }
  team: Record<string, Carried>
  panes: Pane[]
  /** Which street, and where in it. 3 is the heart. */
  street: number
  at: Spot
  /** Fights won, as `street:beat`, and what you've picked up. */
  clear: string[]
  found: Lost[]
  /** How many lamps were lit tonight when each thing was found: the run makes it worth more (HR6). */
  finds?: Partial<Record<Lost, number>>
  /** What you've stopped for that wasn't a fight. */
  stops?: Stop[]
  /** Streets whose lamp you've lit. */
  lamps: number[]
  /** The farm good last worked into one of their charms at camp (docs/night.md, "Camp"). */
  camp?: { who: string; good: Good }
  /** Every camp made tonight, one a lamp. Once a night, until the city's projects give more (docs/city.md, "Camp"). */
  camps?: Camp[]
  /** What the city's finished projects give tonight (docs/city.md, "What a finished project changes"). */
  boons?: NightBoons
  /** Streets whose lamp you mended by day: lit as you come in (docs/night.md, "The night's extras"). */
  mended?: number[]
  /** Suppers the café packed, still to eat. */
  suppers?: number
  /** Thorn's roots a raised lantern has withered tonight, as `street:root` (docs/night.md, "The covens' halves"). */
  withered?: string[]
  /** Streets whose side door you've found tonight. */
  doors?: number[]
  /** Who you've run into. The fight's in the save beside this. */
  meeting: { foe: string; how: Meeting } | null
  /** Where you'd wake: the last lamp, or the way in. */
  wake: { street: number; at: Spot; light: number; team: Record<string, Carried> }
  over: 'home' | 'freed' | null
  /** For Uma Life, when you're home. */
  spent: Record<string, number>
  moments: Moment[]
  fights: number
}
/** You flashed them, they caught you from behind, or you met head on. */
export type Meeting = 'flash' | 'caught' | 'met'
export type NightCommand =
  /** Down the well, or into a city's mirror (`region`). `from` rides you straight to a street whose lamp you mended by day. `op`
   * says that city's op is won, so its Heralds hold its mirror too. */
  | { type: 'rpg/night'; order: NightOrder; from?: number; region?: RegionId; op?: boolean }
  /** Where you are, now and then, so you come back to the same spot. */
  | { type: 'rpg/at'; at: Spot }
  | { type: 'rpg/meet'; foe: string; how: Meeting; at: Spot }
  /** Something found: a thing on tonight's list, the wall's pane or a side door. Only a raised lantern finds them (HR3), so the walk says
   * whether it's raised; on paper it's raised for you. */
  | { type: 'rpg/find'; what: 'lost' | 'glass' | 'door'; at: Spot; raised: boolean }
  /** Through the side door you've found, to this street's lamp. */
  | { type: 'rpg/door' }
  /** One of the suppers the café packed: some Light back. */
  | { type: 'rpg/eat' }
  /** At a lamp you've lit: anybody whose party chat you've had, up to five. Their bonds come from Life, as a night's do. */
  | { type: 'rpg/five'; party: string[]; heroes: HeroSpec[]; bonds?: BondView[] }
  | { type: 'rpg/lamp'; at: Spot }
  /** Sees the shy one home, rings the tram's bell, or sits down at the table with one of them. */
  | { type: 'rpg/stop'; at: Spot; with?: string }
  | { type: 'rpg/cross' }
  | { type: 'rpg/home' }
  /** Camp, at a lamp you've lit: one of this morning's goods, worked into her charm until you're home. */
  | { type: 'rpg/camp'; who: string; good: Good }
  /** A coven's half of its city's mirror (docs/night.md, "The covens' halves"): Storm's lightning on a lantern held up too long,
   * a flash wasted on one of Dream's reflections, and one of Thorn's roots withered by a raised lantern. */
  | { type: 'rpg/struck' }
  | { type: 'rpg/wasted' }
  | { type: 'rpg/wither'; root: number }

/** What each farm's good does in a charm, as the keepsake whose rule is nearest (docs/night.md, "Camp"). By the quarter it's
 * grown beyond. */
export const CAMP = { market: 'tinted', hill: 'kindled', river: 'breather', works: 'footing', shore: 'clings' } as const satisfies Record<(typeof GOODS)[Good], Keepsake>
export const campKeepsake = (good: Good): Keepsake => CAMP[GOODS[good]]
export interface Camp { who: string; good: Good; street: number }
/** What the city gives a night: a lamp's extra Light, how many camps, and the Light each camp gives back. */
export interface NightBoons { lampLight?: number; camps?: number; campLight?: number; /** Short of lamp fuel: a lamp gives half its Light (docs/city.md, "Upkeep"). */ half?: boolean }
/** Tonight's camps. A night saved before there could be more than one has only `camp`. */
export const campsOf = (night: Pick<Night, 'camp' | 'camps'>): Camp[] => night.camps ?? (night.camp ? [{ ...night.camp, street: -1 }] : [])
/** Whether you can make camp here: at a lamp you've lit, one camp a lamp, as many a night as the city allows. */
export const mayCamp = (night: Night): boolean => night.lamps.includes(night.street) && campsOf(night).length < (night.boons?.camps ?? 1) && !campsOf(night).some(one => one.street === night.street)
/** Her, as she goes into a fight tonight: with whatever camp worked into her charm. Nothing doubles up. */
const camped = (night: Night) => night.order.heroes.map(one => {
  const extra = campsOf(night).filter(camp => camp.who === one.id).map(camp => campKeepsake(camp.good)).filter((keepsake, i, all) => all.indexOf(keepsake) === i && !one.keepsakes?.includes(keepsake))
  return extra.length ? { ...one, keepsakes: [...(one.keepsakes ?? []), ...extra] } : one
})

const START: Spot = [1.4, 0.4]
const lineOf = (order: NightOrder) => ({ ...order, encounter: 'masks' })
/** Everyone rested, as they'd be at the start of a night. */
const rested = (order: NightOrder): Record<string, Carried> => Object.fromEntries(lineUp(lineOf(order)).heroes.map(one => [one.id, { health: one.health, breath: one.breath, ring: 0 }]))
const most = (night: Night, id: string) => lineUp(lineOf(night.order)).heroes.find(one => one.id === id)!.most

/** The region a night is in, its streets, and the pane in its wall. */
export const regionOf = (night: Pick<Night, 'region'>): Region => REGIONS[night.region ?? 'well']
export const streetsOf = (night: Pick<Night, 'region'>): readonly StreetPlan[] => regionOf(night).streets
export const wallGlass = (night: Pick<Night, 'region'>): Pane => regionOf(night).glass
/** What tonight has in the street you're on. */
export function tonightHere(night: Pick<Night, 'region' | 'order' | 'street' | 'holder' | 'teach'>): Tonight {
  const found = tonight(night.order.seed, night.street, night.region), first = found.out[0]
  // Your first night out: the first street's first lost thing walks away from where you come in, its back to you (HR32).
  const here = night.teach === 'first' && night.street === 0 && first && first.beat.from[0] > first.beat.to[0]
    ? { ...found, out: [{ ...first, beat: { ...first.beat, from: first.beat.to, to: first.beat.from } }, ...found.out.slice(1)] } : found
  // Thorn's roots have closed its half's side door.
  return halfOf(night) === 'thorn' ? { ...here, door: null } : here
}
/** The foe asleep when you meet her: the first street's first, on your third night out (HR32: troubles and openings). */
export const dozingHere = (night: Pick<Night, 'region' | 'order' | 'street' | 'holder' | 'teach'>): string | undefined => (night.teach === 'third' && night.street === 0 ? tonightHere(night).out[0]?.id : undefined)
/** The street as it stands tonight: once the tram's bell has been rung it's gone, and in Thorn's half its roots grow across the
 * lanes until a raised lantern withers them. */
export function planTonight(night: Pick<Night, 'region' | 'street' | 'holder' | 'stops' | 'withered'>): StreetPlan {
  const plan = planNow(streetsOf(night)[night.street]!, night.stops ?? [])
  if (halfOf(night) !== 'thorn') return plan
  const roots = rootsOf(plan).flatMap((at, i) => (night.withered?.includes(`${night.street}:${i}`) ? [] : [{ kind: 'bramble' as const, at }]))
  return { ...plan, props: [...plan.props, ...roots] }
}
/** What something here costs in Light, outside a fight: never the last of it. */
const pay = (night: Night, amount: number): Night => (amount ? { ...night, light: { ...night.light, now: Math.max(1, night.light.now - amount) } } : night)

/** What the day sends down with you: the lamps you've mended, the suppers the café packed, and where you ride to. Lamps are
 * mended, and ridden to, only in the home crossing's region: the well is in your own yard. */
export interface FromTheDay { mended?: readonly number[]; suppers?: number; from?: number; /** Light more to start the home crossing on: lantern night's lowered lights (docs/city.md, "Lantern night"). */ light?: number; /** The city's projects (docs/city.md): side doors already found in the home crossing's first streets, and what a lamp and a camp give. */ ways?: number; boons?: NightBoons }
export function beginNight(order: NightOrder, day: FromTheDay = {}, region: RegionId = 'well', holder?: Lead | null): Night {
  const home = region === 'well', light = Math.round(N.light * DIFFICULTY[order.difficulty ?? 'normal'].light) + (home ? day.light ?? 0 : 0), team = rested(order), street = (home && day.from) || 0
  const night: Night = { order, ...(!home && { region }), ...(holder !== undefined && { holder }), light: { now: light, most: light }, team, panes: order.panes ?? [], street, at: START, clear: [], found: [], stops: [], lamps: [], meeting: null, wake: { street, at: START, light, team }, over: null, spent: {}, moments: [], fights: 0, ...(home && day.mended?.length && { mended: [...day.mended] }), ...(day.suppers && { suppers: day.suppers }), ...(home && day.ways && { doors: Array.from({ length: Math.min(day.ways, REGIONS.well.streets.length) }, (_, i) => i) }), ...(day.boons && Object.keys(day.boons).length && { boons: day.boons }) }
  return arrive(night)
}
/** A lamp, lit: Light, health and Breath back, once a night, and it's where you'd wake (HR5, HR7). */
function lit(night: Night, at: Spot): Night {
  const gives = Math.round((N.lamp.light + (night.boons?.lampLight ?? 0)) * (night.boons?.half ? SHORT.lamp : 1)), light = { ...night.light, now: Math.min(night.light.most, night.light.now + gives) }
  const team = Object.fromEntries(lineUp(lineOf(night.order)).heroes.map(one => { const had = night.team[one.id]!; return [one.id, { health: Math.min(one.most.health, Math.round(had.health + one.most.health * N.lamp.health)), breath: Math.min(one.most.breath, had.breath + N.lamp.breath), ring: had.ring }] }))
  return { ...night, at, light, team, lamps: [...night.lamps, night.street], wake: { street: night.street, at, light: light.now, team } }
}
/** Coming into a street: a lamp you mended by day is lit already. */
const arrive = (night: Night): Night => (streetsOf(night)[night.street]?.lamp && night.mended?.includes(night.street) && !night.lamps.includes(night.street) ? lit(night, night.at) : night)
/** Whether the place is so far below your lantern that a flash is all it takes (HR3), and its fights rush themselves (HR24). */
export const farBelow = ({ order }: Pick<Night, 'order'>): boolean => order.depth !== undefined && (order.rank ?? 1) - order.depth >= NUMBERS.rank.far
/** The fight you've just run into, with everything you brought. Or none: a lost thing far below your lantern goes home the
 * moment it's caught in a flash. */
export function meet(night: Night, foe: string, how: Meeting, at: Spot): { night: Night; order: Order | null } {
  const heart = night.street === streetsOf(night).length - 1, one = tonightHere(night).out.find(out => out.id === foe)
  if (heart ? foe !== 'herald' || night.holder === null : !one || night.clear.includes(night.street + ':' + foe)) return refuse('There\'s nobody there.')
  if (how === 'flash' && !heart && farBelow(night)) return { night: { ...night, at, light: { ...night.light, now: Math.min(night.light.most, night.light.now - N.flash + N.freed) }, clear: [...night.clear, night.street + ':' + foe] }, order: null }
  const now = night.light.now - (how === 'flash' ? N.flash : how === 'caught' ? N.caught : 0), light = { ...night.light, now: Math.max(1, now) }
  return {
    night: { ...night, at, light, meeting: { foe, how } },
    order: { ...night.order, heroes: camped(night), encounter: heart ? 'masks' : one!.fight, region: night.region ?? 'well', ...(heart && night.holder && { leads: [night.holder] }), seed: heart ? night.order.seed : one!.seed, panes: night.panes, light, carried: night.team, ...(how !== 'met' && !heart && { start: how }), ...(!heart && dozingHere(night) === foe && firstSeat(one!.fight) && { dozing: firstSeat(one!.fight)! }) },
  }
}
/** After a fight, won or lost, back on the street. */
export function backOut(night: Night, fight: Fight): Night {
  const report = result(fight)!, spent = { ...night.spent }
  for (const [id, cost] of Object.entries(report.barSpent)) spent[id] = (spent[id] ?? 0) + cost
  const after = { ...night, meeting: null, spent, moments: [...night.moments, ...report.moments], fights: night.fights + 1 }
  if (!report.won) {
    // Everything you've found and everybody you've sent home stays that way. Only the way since the lamp is lost.
    const { wake } = night, team = Object.fromEntries(Object.entries(wake.team).map(([id, one]) => [id, { ...one, health: Math.max(one.health, Math.round(most(night, id).health * 0.5)) }]))
    return { ...after, street: wake.street, at: wake.at, light: { ...night.light, now: Math.min(night.light.most, Math.max(wake.light, N.wake)) }, team }
  }
  const team = Object.fromEntries(fight.heroes.map(one => [one.id, { health: Math.max(one.health, Math.round(one.most.health * N.stands)), breath: one.breath, ring: one.ring }]))
  return { ...after, light: { ...fight.light }, team, ...(!fight.foes.some(foe => foe.masks) && { panes: fight.panes }), clear: [...night.clear, night.street + ':' + night.meeting!.foe], over: fight.foes.some(foe => foe.masks) ? 'freed' : null }
}
/** `goods` is what this morning's carts brought, when the game knows. */
export function applyNight(night: Night, command: Exclude<NightCommand, { type: 'rpg/night' | 'rpg/meet' }>, goods?: readonly Good[]): Night {
  const plan = streetsOf(night)[night.street]!, what = tonightHere(night), pane = wallGlass(night), half = halfOf(night), price = priceHere(half)
  switch (command.type) {
    case 'rpg/at': return { ...night, at: command.at }
    // In Steel's half everything has a price: a find or a lamp costs Light (docs/night.md, "The covens' halves").
    case 'rpg/find':
      if (!command.raised) return refuse('Raise the lantern to see it.')
      if (command.what === 'glass') {
        if (!what.glass || night.panes.includes(pane)) return refuse('There\'s no glass here.')
        return pay({ ...night, at: command.at, panes: [...night.panes, pane] }, price)
      }
      if (command.what === 'door') {
        if (!what.door || night.doors?.includes(night.street)) return refuse('There\'s no way round here.')
        return pay({ ...night, at: command.at, doors: [...(night.doors ?? []), night.street] }, price)
      }
      if (!what.find || night.found.includes(what.find.id)) return refuse('There\'s nothing here.')
      return pay({ ...night, at: command.at, found: [...night.found, what.find.id], finds: { ...night.finds, [what.find.id]: night.lamps.length } }, price)
    case 'rpg/lamp':
      if (!plan.lamp || night.lamps.includes(night.street)) return refuse('That lamp\'s lit already.')
      return pay(lit(night, command.at), price)
    case 'rpg/struck':
      if (half !== 'storm') return refuse('There\'s no lightning here.')
      return pay(night, HALVES.storm.light)
    case 'rpg/wasted':
      if (half !== 'dream') return refuse('There\'s nothing to flash at here.')
      return pay(night, N.flash)
    case 'rpg/wither': {
      const key = `${night.street}:${command.root}`
      if (half !== 'thorn' || !Number.isInteger(command.root) || !rootsOf(plan)[command.root] || night.withered?.includes(key)) return refuse('There\'s no root there.')
      return { ...night, withered: [...(night.withered ?? []), key] }
    }
    case 'rpg/door': {
      if (!plan.lamp || !night.doors?.includes(night.street)) return refuse('You haven\'t found a way round.')
      // Out the side door and round the back, to the lamp.
      return night.lamps.includes(night.street) ? { ...night, at: plan.lamp } : lit(night, plan.lamp)
    }
    case 'rpg/eat':
      if (!night.suppers) return refuse('There\'s no supper left.')
      return { ...night, suppers: night.suppers - 1, light: { ...night.light, now: Math.min(night.light.most, night.light.now + N.supper.light) } }
    case 'rpg/five': {
      if (!night.lamps.includes(night.street)) return refuse('Change who\'s with you at a lamp you\'ve mended.')
      const { party, heroes } = command
      if (!party.length || party.length > 5 || new Set(party).size !== party.length || heroes.length !== party.length || heroes.some((one, i) => one.id !== party[i])) return refuse('One to five of them, each once.')
      // Whoever stays is as she was. Whoever comes in is rested.
      const order = { ...night.order, party: [...party], heroes: [...heroes], bonds: command.bonds ?? night.order.bonds.filter(one => party.includes(one.heroine)) }, fresh = rested(order)
      const team = Object.fromEntries(party.map(id => [id, night.team[id] ?? fresh[id]!]))
      return { ...night, order, team, wake: { ...night.wake, team: Object.fromEntries(party.map(id => [id, night.wake.team[id] ?? fresh[id]!])) } }
    }
    case 'rpg/stop': {
      const kind = plan.stop?.kind
      if (!kind || (night.stops ?? []).includes(kind)) return refuse('There\'s nothing to stop for here.')
      const after = { ...night, at: command.at, stops: [...(night.stops ?? []), kind] }
      if (kind === 'shy') return { ...after, light: { ...night.light, now: Math.min(night.light.most, night.light.now + N.shy) }, moments: [...night.moments, { kind: 'coaxed-out', by: night.order.party[0]! }] }
      if (kind === 'tram') return after
      // Ten minutes at a table with you: she's rested, and as much herself as she'll ever be.
      const her = command.with ? night.team[command.with] : undefined
      if (!command.with || !her) return refuse('Sit down with one of them.')
      const { most } = lineUp(lineOf(night.order)).heroes.find(one => one.id === command.with)!
      return { ...after, team: { ...night.team, [command.with]: { health: Math.max(her.health, Math.round(most.health * 0.8)), breath: most.breath, ring: 100 } }, moments: [...night.moments, { kind: 'sat-with', by: command.with }] }
    }
    case 'rpg/cross':
      if (!night.lamps.includes(night.street)) return refuse('Light the lamp first.')
      return arrive({ ...night, street: night.street + 1, at: START })
    case 'rpg/home': return { ...night, over: 'home' }
    case 'rpg/camp': {
      if (!night.lamps.includes(night.street)) return refuse('Camp by a lamp you\'ve mended.')
      if (!mayCamp(night)) return refuse(campsOf(night).length >= (night.boons?.camps ?? 1) ? 'You\'ve made camp tonight already.' : 'You\'ve made camp at this lamp already.')
      if (!night.order.party.includes(command.who)) return refuse('Sit down with one of them.')
      if (!Object.hasOwn(GOODS, command.good) || (goods && !goods.includes(command.good))) return refuse('That didn\'t come in this morning.')
      const camp = { who: command.who, good: command.good }, back = night.boons?.campLight ?? 0
      return { ...night, camp, camps: [...campsOf(night), { ...camp, street: night.street }], ...(back && { light: { ...night.light, now: Math.min(night.light.most, night.light.now + back) } }), moments: [...night.moments, { kind: 'camp', by: command.who }] }
    }
  }
}
/** What you bring home, for the game around this one. */
export const nightReport = (night: Night) => ({
  encounter: 'night', won: night.over === 'freed', fought: Object.keys(night.team), barSpent: night.spent, moments: night.moments,
  found: [...night.found, ...(night.panes.includes(wallGlass(night)) && !(night.order.panes ?? []).includes(wallGlass(night)) ? ['glass:' + wallGlass(night)] : [])].map(id => ({ id, count: 1 })),
  // The home crossing's streets cleared tonight: their real places get their colour back by day (docs/city.md).
  ...(!night.region && { cleared: clearedStreets(night) }),
  // A city's coven woman freed in its mirror (HR29: the city changes, and so does she; docs/foes.md, "Freed").
  ...(night.over === 'freed' && night.region && night.holder && { holderFreed: { region: night.region, coven: night.holder.coven, rank: night.holder.rank, slot: night.holder.slot } }),
})
/** The streets you cleared tonight: both of its lost things sent home or freed, and its lamp lit (HR29). */
export const clearedStreets = (night: Pick<Night, 'order' | 'region' | 'clear' | 'lamps'>): number[] =>
  streetsOf(night).flatMap((_, street) => (night.lamps.includes(street) && tonight(night.order.seed, street, night.region).out.every(one => night.clear.includes(`${street}:${one.id}`)) ? [street] : []))
