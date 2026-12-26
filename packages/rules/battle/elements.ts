// The shared lists a Heroine is made from (docs/rpg/definition.md, "What each Heroine brings"): ten elements, three ways of
// fighting, five parts, twelve habits, forty flourishes and five petals. `sheets.ts` puts one of her together.

/** Five opposed pairs. Each element is the weakness of its opposite. */
export const OPPOSITE = {
  flame: 'frost', frost: 'flame', radiance: 'shade', shade: 'radiance', storm: 'tide', tide: 'storm',
  gale: 'thorn', thorn: 'gale', steel: 'dream', dream: 'steel',
} as const
export type Element = keyof typeof OPPOSITE
export const ELEMENTS = Object.keys(OPPOSITE) as Element[]

/** How she fights: one foe hard, one foe twice, or all of them softer. It's also which troubles she can open. */
export const STYLES = ['blade', 'shot', 'spell'] as const
export type Style = (typeof STYLES)[number]
/** What she does for the others: the canon's five. Each of a team's five has a different one. */
export const PARTS = ['striker', 'guard', 'blaster', 'support', 'trickster'] as const
export type Part = (typeof PARTS)[number]

/** Three lifts, and the drop that undoes each: how hard she hits, how much she takes, and where she is in the line (HR15). */
export const LIFTS = { bright: 'dim', veiled: 'bare', swift: 'slow' } as const
export type Lift = keyof typeof LIFTS
export type Drop = (typeof LIFTS)[Lift]
export type State = Lift | Drop
export const UNDOES = { ...LIFTS, dim: 'bright', bare: 'veiled', slow: 'swift' } as const satisfies Record<State, State>
/** Which lift a Support gives and which drop a Blaster leaves follows from how she fights. */
export const LIFT_OF = { blade: 'bright', shot: 'swift', spell: 'veiled' } as const satisfies Record<Style, Lift>
export const DROP_OF = { blade: 'bare', shot: 'slow', spell: 'dim' } as const satisfies Record<Style, Drop>

/** What fills her Colour: what she's like, as a rule (HR23). Being passed to, passing, dazzling a foe, sending one home, using
 * an opening, leaving a trouble or a drop, giving a lift, healing, covering, being hurt, going last, and standing alone. */
export const HABITS = ['held', 'pass', 'weak', 'finish', 'open', 'trouble', 'lift', 'heal', 'cover', 'hurt', 'last', 'alone'] as const
export type Habit = (typeof HABITS)[number]

/** One rule that's hers (HR22): eight for each part. What each does is beside its number, in numbers.ts. */
export const FLOURISHES = {
  striker: ['finisher', 'encore', 'avenger', 'opener', 'duel', 'breathes', 'reckless', 'cut-in'],
  guard: ['feeds', 'anchored', 'paned', 'ready', 'exposes', 'shelters', 'steps-in', 'rampart'],
  blaster: ['sticks', 'strips', 'steals', 'scatters', 'stings', 'spots', 'overheats', 'longshot'],
  support: ['lowlight', 'overflows', 'revives', 'lends', 'pairs', 'lingers', 'hums', 'steadies'],
  trickster: ['jumps', 'keeps', 'lullaby', 'unseen', 'pickpocket', 'echoes', 'confuses', 'outlasts'],
} as const satisfies Record<Part, readonly string[]>
export type Flourish = (typeof FLOURISHES)[Part][number]

/** Each petal is a choice between two changes to one of the five things she does (HR25): her colour's, by how she fights; her
 * part's; her Strike's; her Guard's; and what her full Colour leaves behind. The first side is how she starts. */
export const PETALS = {
  blade: ['thrift', 'through'], shot: ['thrift', 'split'], spell: ['focus', 'warm'],
  striker: ['long', 'steady'], guard: ['thorns', 'hushed'], blaster: ['stains', 'presses'], support: ['lift', 'all'], trickster: ['spread', 'deep'],
  strike: ['catch', 'pry'], stand: ['share', 'answer'], full: ['glow', 'keep'],
} as const satisfies Record<Style | Part | 'strike' | 'stand' | 'full', readonly [string, string]>
export type Petal = (typeof PETALS)[keyof typeof PETALS][number]
export const PETAL_COUNT = 5
/** Which side of each petal is up, in the order above. One she hasn't opened yet isn't there. */
export type Petals = readonly (0 | 1)[]
export const petalsOf = (style: Style, part: Part, up: Petals = []): Petal[] =>
  ([style, part, 'strike', 'stand', 'full'] as const).flatMap((which, i) => (up[i] === undefined ? [] : [PETALS[which][up[i]]]))

/** What goes in her charm: a rule each, and never a bigger number (HR26). They're shared, so nobody new comes undressed. */
export const KEEPSAKES = ['quick', 'gift', 'footing', 'clings', 'kindled', 'breather', 'tinted', 'lamplight', 'patience', 'farewell', 'borrow', 'whisper'] as const
export type Keepsake = (typeof KEEPSAKES)[number]

/** One small rule that's a coven woman's own (docs/foes.md, "The twists"). */
export const TWISTS = ['quick', 'veiled', 'sure-footed', 'sly', 'hungry', 'heavy', 'company', 'spite'] as const
export type Twist = (typeof TWISTS)[number]

/** What a lost thing is like, once it's on the floor and you're talking to it, and the answer it likes (HR20). */
export const MOODS = { proud: 'cheeky', shy: 'kind', cross: 'plain', wistful: 'kind' } as const
export type Mood = keyof typeof MOODS
export type Answer = 'kind' | 'cheeky' | 'plain'

/** Each pair leaves one trouble on a foe, and one way of fighting opens it: a second way to knock her down (HR15). */
export const TROUBLES = {
  cracked: { from: ['flame', 'frost'], opens: 'blade' }, blinded: { from: ['radiance', 'shade'], opens: 'shot' }, drenched: { from: ['storm', 'tide'], opens: 'spell' },
  snared: { from: ['gale', 'thorn'], opens: 'shot' }, dozing: { from: ['steel', 'dream'], opens: 'any' },
} as const satisfies Record<string, { from: readonly Element[]; opens: Style | 'any' }>
export type Trouble = keyof typeof TROUBLES
export const troubleOf = (element: Element): Trouble => (Object.keys(TROUBLES) as Trouble[]).find(name => (TROUBLES[name].from as readonly Element[]).includes(element))!
