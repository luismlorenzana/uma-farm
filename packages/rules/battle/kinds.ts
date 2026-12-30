// The kinds of lost thing (docs/foes.md, "Lost things"): the canon's sixteen (`games/farm/battle.md`, "The hollowborn"), each
// a habit several teams would know. Here each is a plan for its turn, one habit as a rule, the mood you talk it down by, and the
// picture it has until its own art comes. Their ids say what they do in a fight; what they're called is the pack's
// (`thing/<kind>/name`), never the code's. Each creature is of one element, and a street takes it from whoever's meant to
// answer it (HR33), so a kind has no element of its own.
import type { Mood } from './elements'
import type { Plan } from './encounters'

/** What a kind does besides its plan, as one rule (docs/foes.md, "The kinds"). */
export type KindHabit =
  /** Nothing more than its plan. */
  | 'none'
  /** It hands its turn on: after it moves, the next of them is Swift. */
  | 'handoff'
  /** It keeps time: each move in a row it isn't knocked down, it hits harder. A pause everyone takes breaks it. */
  | 'rhythm'
  /** It waits for a gap: it always looks past whoever's in front, at somebody nobody's covering. */
  | 'gap'
  /** It blows out the lantern a little: each move takes Light, whoever it hits. */
  | 'drain'
  /** Whoever it hits is Slow, Bare or Dim. */
  | 'slows' | 'bares' | 'dims'
  /** It swings round a group: its hit lands on two of them, softer. */
  | 'spreads'
  /** It goes for whoever's at the head: whoever last held the light. */
  | 'leader'
  /** It calls one of them, and keeps on at her: its hits on her land harder, unless somebody's in front of her. */
  | 'calls'
  /** They come in twos: knock one down and the other is Bright. */
  | 'pairs'

export interface Kind { plan: Exclude<Plan, 'lead' | 'double' | 'root'>; habit: KindHabit; mood: Mood; thing: 'umbrella' | 'suitcase' | 'clock' }
/** The sixteen, in the order of the canon's table, each by what it does. */
export const KINDS = {
  blocker: { plan: 'shelter', habit: 'none', mood: 'shy', thing: 'suitcase' },
  relay: { plan: 'nip', habit: 'handoff', mood: 'proud', thing: 'umbrella' },
  tempo: { plan: 'nip', habit: 'rhythm', mood: 'proud', thing: 'umbrella' },
  flanker: { plan: 'nip', habit: 'gap', mood: 'shy', thing: 'clock' },
  sapper: { plan: 'sap', habit: 'none', mood: 'shy', thing: 'suitcase' },
  drainer: { plan: 'nip', habit: 'drain', mood: 'cross', thing: 'umbrella' },
  mender: { plan: 'mend', habit: 'none', mood: 'wistful', thing: 'clock' },
  slower: { plan: 'nip', habit: 'slows', mood: 'shy', thing: 'clock' },
  swinger: { plan: 'swing', habit: 'none', mood: 'cross', thing: 'suitcase' },
  pair: { plan: 'nip', habit: 'pairs', mood: 'wistful', thing: 'umbrella' },
  marker: { plan: 'nip', habit: 'calls', mood: 'cross', thing: 'clock' },
  breaker: { plan: 'swing', habit: 'bares', mood: 'proud', thing: 'suitcase' },
  sweeper: { plan: 'nip', habit: 'spreads', mood: 'wistful', thing: 'umbrella' },
  dimmer: { plan: 'nip', habit: 'dims', mood: 'cross', thing: 'clock' },
  stalker: { plan: 'nip', habit: 'leader', mood: 'proud', thing: 'clock' },
  leech: { plan: 'sap', habit: 'drain', mood: 'wistful', thing: 'suitcase' },
} as const satisfies Record<string, Kind>
export type KindId = keyof typeof KINDS
export const KIND_IDS = Object.keys(KINDS) as KindId[]
export const isKind = (id: unknown): id is KindId => typeof id === 'string' && Object.hasOwn(KINDS, id)
