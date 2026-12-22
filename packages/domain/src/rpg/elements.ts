/** Five opposed pairs. Each element is the weakness of its opposite (UC31). */
export const OPPOSITE = {
  flame: 'frost', frost: 'flame', radiance: 'shade', shade: 'radiance', storm: 'tide', tide: 'storm',
  gale: 'thorn', thorn: 'gale', steel: 'dream', dream: 'steel',
} as const
export type Element = keyof typeof OPPOSITE
export const ELEMENTS = Object.keys(OPPOSITE) as Element[]

/** How she fights: one foe hard, one foe twice, or all of them softer. It's also which troubles she can open. */
export type Style = 'blade' | 'shot' | 'spell'
/** What she does for the others. */
export type Part = 'star' | 'trickster' | 'shield' | 'healer' | 'muse'

/** What fills her Colour: what she's like, as a rule (HR23). */
export type Habit = 'held' | 'weak' | 'lift' | 'cover' | 'heal'

/** One rule that's hers alone (HR22). One for each part so far, of the eight there'll be. */
export type Flourish = 'finisher' | 'jumps' | 'lends' | 'feeds' | 'lowlight'
/** Each petal is a choice between two changes to one of her skills (HR25): her colour's, by how she fights, and her part's.
 * The first is how she starts, and leaves the skill working the way you learned it. */
export const PETALS = {
  blade: ['through', 'thrift'], shot: ['split', 'thrift'], spell: ['focus', 'warm'],
  star: ['long', 'steady'], trickster: ['spread', 'deep'], shield: ['thorns', 'wall'], healer: ['lift', 'all'], muse: ['two', 'swift'],
} as const satisfies Record<Style | Part, readonly [string, string]>
export type Petal = (typeof PETALS)[Style | Part][number]
/** Which side of each petal you've turned up for her: her colour's, then her part's. */
export type Petals = readonly [0 | 1, 0 | 1]
export const petalsOf = (style: Style, part: Part, [colour, gift]: Petals = [0, 0]): Petal[] => [PETALS[style][colour], PETALS[part][gift]]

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
