import { refuse } from './contracts'
import { ELEMENTS, OPPOSITE, type Element, type Mood, type Part, type Twist } from './elements'
import { elementOf, type Pane } from './glass'
import { leadFoe, type How, type Lead } from './covens'
import { KINDS, type KindHabit, type KindId } from './kinds'
import { FIRST_FIGHT, FIVE_FIGHT, LEADS, NIGHT, STREET_FIGHTS } from './numbers'
import { REGIONS, type RegionId } from './regions'

/** What a foe does with its turn (docs/foes.md). A nipper hits something each time. A swinger takes one turn to swing back at the
 * lantern, in plain sight, and lands it on the next. A sapper hits softly and takes Breath, a shelter stands in front of the
 * weakest, and a mender mends. A coven woman leads. Her doubles and her roots only stand there. */
export type Plan = 'nip' | 'swing' | 'sap' | 'shelter' | 'mend' | 'lead' | 'double' | 'root'
/** One of a coven woman's masks: a phase with its own colour and strength, and a rule that teaches, is whole, or has broken
 * down (HR30). */
export interface Mask { element: Element; rule: Element; how: How; health: number; power: number; bolt: number }
export interface FoeSpec {
  id: string
  /** What it was before somebody lost it: which picture it gets. */
  thing: 'umbrella' | 'suitcase' | 'clock' | 'herald'
  element: Element
  health: number
  power: number
  pace: number
  /** How often it goes for the lantern and not for somebody. */
  greed: number
  plan: Plan
  /** A coven woman's place on the shared ladder, so the story and Life know who was freed. */
  slot?: string
  /** Moves a round. */
  turns?: 2
  /** A lost thing's kind, its habit, and its mood for asking (docs/foes.md, "The kinds"). */
  kind?: KindId
  habit?: KindHabit
  mood?: Mood
  masks?: Mask[]
  twist?: Twist
}
export interface Encounter {
  id: string
  light: number
  foes: FoeSpec[]
  /** Her opening: she hits one foe at a time whatever her way of fighting, and theirs carry no colour (HR31). */
  gentle?: true
}

/** Who can answer this foe: whoever has that part, or a pane in your lantern that nobody's own colour covers. */
type Answers = Part | 'glass' | 'more-glass'
type Seat = 'small' | 'hunter' | 'big'
type Thing = 'umbrella' | 'suitcase' | 'clock'
/** What's in each ordinary fight, by where it stands (HR33: never one alone): its seat, how strong it is, what it is when it's
 * plain, who's meant to answer it, and whether it has to go for the lantern. A foe takes its colour from who's meant to answer
 * it, so a fight is the same puzzle for any five of the 200. Out on a region's streets, its kinds fill the seats (docs/foes.md,
 * "The kinds"). A story's own fights stay plain: they teach one thing at a time (HR32). */
const STREET: Record<string, readonly (readonly [Seat, keyof typeof STREET_FIGHTS, Thing, Answers, 'swing'?])[]> = {
  /** Your five can answer all three: it's about the order. */
  chain: [['small', 'small', 'umbrella', 'trickster'], ['hunter', 'hunter', 'clock', 'striker'], ['big', 'small', 'umbrella', 'guard']],
  /** Two of them, and quick. */
  quick: [['small', 'small', 'umbrella', 'blaster'], ['hunter', 'hunter', 'clock', 'guard']],
  /** Nobody has the big one's opposite. Your glass does. */
  glass: [['small', 'small', 'umbrella', 'striker'], ['hunter', 'hunter', 'clock', 'support'], ['big', 'big', 'suitcase', 'glass', 'swing']],
  /** Two that go for the lantern. */
  hunt: [['small', 'big', 'suitcase', 'trickster', 'swing'], ['big', 'big', 'suitcase', 'more-glass', 'swing']],
}
/** The street fights' names. */
export const STREET_FIGHT_IDS = Object.keys(STREET)
/** The first seat of a street's fight: who's met first. */
export const firstSeat = (id: string): string | undefined => STREET[id]?.[0]?.[0]
const mixed = (seed: number) => (Math.imul((seed ^ 0x5bd1e995) >>> 0, 0x9e3779b1) >>> 0) / 4294967296
/** Which of the region's kinds sits in each seat tonight: round the region's list from a place the seed picks, a swinger where
 * the seat has to go for the lantern and the region has one, and a pair's other half beside it. */
export function kindsFor(id: string, region: RegionId = 'well', seed = 1): KindId[] {
  const seats = STREET[id] ?? [], kinds = REGIONS[region].kinds, swingers = kinds.filter(kind => KINDS[kind].plan === 'swing'), start = Math.floor(mixed(seed) * kinds.length)
  const chosen: KindId[] = []
  seats.forEach((seat, i) => {
    const before = chosen[i - 1], from = seat[4] && swingers.length ? swingers : kinds
    chosen.push(before && KINDS[before].habit === 'pairs' && !seat[4] && chosen.filter(one => one === before).length < 2 ? before : from[(start + i) % from.length]!)
  })
  return chosen
}
/** Who's going down, as far as the foes' colours care. */
export interface Going { heroes: readonly { element: Element; part: Part }[]; panes: readonly Pane[] }
/** The colour a foe has to be for this answer to fit it. */
export function answeredBy({ heroes, panes }: Going, who: Answers): Element {
  const hers = heroes.find(one => one.part === who)
  if (hers) return OPPOSITE[hers.element]
  const nobodys = (element: Element) => !heroes.some(one => one.element === element), glass = [...new Set(panes.map(elementOf))].filter(nobodys), other = ELEMENTS.filter(nobodys)
  return OPPOSITE[(who === 'more-glass' ? glass.at(-1) : glass[0]) ?? other[0] ?? heroes[0]!.element]
}
/** An encounter by its id. `first` takes the opposite of whatever colour she has, so any Heroine can open the game. A street's
 * fight takes its kinds from the region it's in, by the fight's seed. */
export function encounter(id: string, going: Going, leads: readonly Lead[] = [], where: { region?: RegionId | undefined; seed?: number } = {}): Encounter {
  if (leads.length) return { id, light: LEADS.light, foes: leads.flatMap((lead, seat) => leadFoe(lead, going, seat, leads.length > 1)) }
  const of = (who: Answers) => answeredBy(going, who)
  if (id === 'first') {
    const element = OPPOSITE[going.heroes[0]!.element], { light, small, big } = FIRST_FIGHT
    return { id, light, gentle: true, foes: [
      { id: 'small', thing: 'umbrella', element, plan: 'nip', ...small },
      { id: 'big', thing: 'suitcase', element, plan: 'swing', ...big },
    ] }
  }
  if (id === 'five') {
    const { light, small, big, hunter } = FIVE_FIGHT
    return { id, light, foes: [
      { id: 'small', thing: 'umbrella', element: of('trickster'), plan: 'nip', ...small },
      { id: 'big', thing: 'suitcase', element: of('glass'), plan: 'swing', ...big },
      { id: 'hunter', thing: 'clock', element: of('striker'), plan: 'nip', ...hunter },
    ] }
  }
  const street = STREET[id]
  if (street) {
    if (!where.region) return { id, light: NIGHT.light, foes: street.map(([seat, size, thing, who, swing]) => ({ id: seat, thing, element: of(who), plan: swing ?? 'nip', ...STREET_FIGHTS[size] })) }
    const kinds = kindsFor(id, where.region, where.seed)
    return { id, light: NIGHT.light, foes: street.map(([seat, size, , who, swing], i) => {
      const kind = kinds[i]!, { plan, habit, mood, thing } = KINDS[kind]
      return { id: seat, thing, kind, habit, mood, element: of(who), plan: swing ?? plan, ...STREET_FIGHTS[size] }
    }) }
  }
  if (id === 'masks') {
    // A Storm Herald, for a night with nobody else at its heart.
    const { slot: _, ...herald } = leadFoe({ slot: '', coven: 'storm', rank: 'herald' }, going, 0)[0]!
    return { id, light: LEADS.light, foes: [{ ...herald, id: 'herald' }] }
  }
  return refuse('There\'s no fight called ' + id + '.')
}
