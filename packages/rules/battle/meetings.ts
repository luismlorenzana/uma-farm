// Which fight a story means (docs/rpg/definition.md, "Which fight a chapter has"). A scene names its fight by whose it is:
// `opening`, or a chapter's `road` or `objective`. This says what's there, and in how many parts.
import { RANKS, type Lead, type LeadSheet } from './covens'
import type { Tune } from './fight'

export interface StoryFight { encounter: string; leads?: Lead[]; /** What the lantern starts with, when it isn't what the fight says. */ light?: number; /** A taught fight's own set-up, seat by seat (HR32). */ tune?: Readonly<Record<string, Tune>> }
/** A coven woman in a chapter, by her slot, with her sheet from the pack. */
export type Named = LeadSheet & { slot: string }

/** A team's first chapters teach one thing at a time (HR32): the light goes round, then a colour nobody has, then being quick,
 * then two that go for the lantern at once. */
const TAUGHT: Record<string, string> = { 'strike/road': 'chain', 'strike/objective': 'five', 'lost/road': 'quick', 'lost/objective': 'hunt', 'lieutenant/road': 'glass' }
const ORDINARY = ['chain', 'glass', 'hunt', 'quick'] as const
/** The streets' fights come six in a night, on 100 Light. One alone starts with less, or only striking would win it. */
const ALONE = 40

/** What's in a story's fight, one part after another. Two of the same rank are met one at a time: two Queens at once is no fight
 * anybody wins. Whoever's below the first comes back beside her, with only her own face left. */
export function meetingsOf(id: string, foes: readonly Named[] = []): StoryFight[] {
  if (id === 'opening' || id === 'first') return [{ encounter: 'first' }]
  if (foes.length) {
    const by = (one: Named) => RANKS.indexOf(one.rank), top = Math.max(...foes.map(by)), first = foes.filter(one => by(one) === top), beside = foes.filter(one => by(one) < top)
    return first.map((one, i) => ({ encounter: id, leads: [one, ...(i ? [] : beside).slice(0, 2).map(other => ({ ...other, back: true }))] }))
  }
  const [chapter, part] = id.split('/').slice(-2)
  const encounter = TAUGHT[`${chapter}/${part}`] ?? ORDINARY[[...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % ORDINARY.length]!
  return [{ encounter, ...(encounter !== 'five' && { light: ALONE }) }]
}
