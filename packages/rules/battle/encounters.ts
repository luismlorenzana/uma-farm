import { refuse } from './contracts'
import { ELEMENTS, OPPOSITE, type Element, type Part } from './elements'
import { elementOf, type Pane } from './glass'
import { leadFoe, type How, type Lead, type Twist } from './covens'
import { FIRST_FIGHT, FIVE_FIGHT, LEADS, NIGHT, STREET_FIGHTS } from './numbers'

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
/** What's in each ordinary fight, by where it stands (HR33: never one alone). A foe takes its colour from who's meant to answer
 * it, so a fight is the same puzzle for any five of the 200. */
const STREET: Record<string, readonly (readonly [Seat, 'umbrella' | 'suitcase' | 'clock', Answers, Plan])[]> = {
  /** Your five can answer all three: it's about the order. */
  chain: [['small', 'umbrella', 'trickster', 'nip'], ['hunter', 'clock', 'striker', 'nip'], ['big', 'umbrella', 'guard', 'nip']],
  /** Two of them, and quick. */
  quick: [['small', 'umbrella', 'blaster', 'nip'], ['hunter', 'clock', 'guard', 'nip']],
  /** Nobody has the suitcase's opposite. Your glass does. */
  glass: [['small', 'umbrella', 'striker', 'nip'], ['hunter', 'clock', 'support', 'nip'], ['big', 'suitcase', 'glass', 'swing']],
  /** Two that go for the lantern. */
  hunt: [['small', 'suitcase', 'trickster', 'swing'], ['big', 'suitcase', 'more-glass', 'swing']],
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
/** An encounter by its id. `first` takes the opposite of whatever colour she has, so any Heroine can open the game. */
export function encounter(id: string, going: Going, leads: readonly Lead[] = []): Encounter {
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
  if (street) return { id, light: NIGHT.light, foes: street.map(([seat, thing, who, plan]) => ({ id: seat, thing, element: of(who), plan, ...STREET_FIGHTS[plan === 'swing' ? 'big' : thing === 'clock' ? 'hunter' : 'small'] })) }
  if (id === 'masks') {
    // A Storm Herald, for a night with nobody else at its heart.
    const { slot: _, ...herald } = leadFoe({ slot: '', coven: 'storm', rank: 'herald' }, going, 0)[0]!
    return { id, light: LEADS.light, foes: [{ ...herald, id: 'herald' }] }
  }
  return refuse('There\'s no fight called ' + id + '.')
}
