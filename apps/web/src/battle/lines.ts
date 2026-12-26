// What people say in a fight, from the pack, read once as it opens. A line the pack hasn't got is `words.ts`'s plain one, or
// nothing at all. The ids are in docs/rpg/definition.md, "What people say".
import type { Answer, Mood, whatHappened } from '@farm/rules/battle'
import type { Library } from '@luismlorenzana/uma-engine'
import { WORDS, type Idea } from './words'

/** Her lines, by when she says them: `heroine/<id>/battle/<when>/<n>`. */
export const WHEN = ['strike', 'pass', 'fall', 'rise', 'together'] as const
export type When = (typeof WHEN)[number]
/** The first fight's own, one each. */
export type First = 'first-bloom' | 'first-again' | 'first-hint'
/** A coven woman's: before she has said anything else, her offer, how she takes your answer, what she lost, and going home. */
const RIVAL = ['talk', 'offer', 'answer/take', 'answer/refuse', 'lost', 'home'] as const
export type RivalSays = (typeof RIVAL)[number]
export interface Lines {
  /** One of hers for this moment, a different one each time, or nothing. */
  hers(id: string, when: When): string | undefined
  first(id: string, which: First): string | undefined
  /** An idea, the first time it matters. */
  teaches(id: string, idea: Idea): string
  rival(slot: string | undefined, says: RivalSays): string | undefined
  /** What a lost thing says once it's on the floor, and what you can say back. */
  asks(mood: Mood, thing: 'umbrella' | 'suitcase' | 'clock'): string
  answers(mood: Mood): Record<Answer, string>
  /** How it takes your answer. */
  takes(mood: Mood, well: boolean): string
  /** What somebody saw go wrong. */
  hint(what: ReturnType<typeof whatHappened>): string
}

const ANSWERS = { kind: 'kind', cheeky: 'cheeky', plain: 'practical' } as const
/** Every line this fight could want. `say` fills in names and pronouns. */
export async function readLines(library: Library, ids: readonly string[], slots: readonly string[], say: (line: string) => string): Promise<Lines> {
  const found = new Map<string, string[]>()
  /** `…/strike/1`, `…/strike/2`, until there are no more. */
  const all = async (at: string) => {
    const lines: string[] = []
    for (let n = 1; n < 9; n++) {
      const id = `${at}/${n}`, line = (await library.find(id, 'line').catch(() => undefined))?.data.line ?? narrated(await library.find(id, 'scene').catch(() => undefined))
      if (!line) break
      lines.push(say(line))
    }
    found.set(at, lines)
  }
  const one = async (id: string) => { const line = (await library.find(id, 'line').catch(() => undefined))?.data.line; if (line) found.set(id, [say(line)]) }
  await Promise.all([
    ...ids.flatMap((id) => WHEN.map((when) => all(`heroine/${id}/battle/${when}`))),
    ...(ids.length === 1 ? (['first-bloom', 'first-again', 'first-hint'] as const).map((which) => one(`heroine/${ids[0]}/battle/${which}`)) : []),
    ...ids.flatMap((id) => (Object.keys(WORDS.says) as Idea[]).map((idea) => one(`heroine/${id}/battle/teach/${idea}`))),
    ...slots.flatMap((slot) => RIVAL.map((says) => all(`foe/${slot}/${says}`))),
    ...(ids.length > 1 ? (['proud', 'shy', 'cross', 'wistful'] as const).flatMap((mood) => ['ask', ...Object.values(ANSWERS), 'well', 'badly'].map((what) => all(`thing/${mood}/${what}`))) : []),
    ...(Object.keys(WORDS.lost.hint) as (keyof typeof WORDS.lost.hint)[]).map((what) => all(`hint/${what}`)),
  ])
  const turns = new Map<string, number>()
  /** They come round in order, so nobody says the same thing twice running. */
  const starred = (at: string) => { const lines = found.get(at) ?? [], n = turns.get(at) ?? 0; turns.set(at, n + 1); return lines[n % lines.length] }
  /** Only a hint leans on a word. Everywhere else it's plain. */
  const plain = (line: string | undefined) => line?.replaceAll('*', ''), next = (at: string) => plain(starred(at))
  return {
    hers: (id, when) => next(`heroine/${id}/battle/${when}`),
    first: (id, which) => (which === 'first-hint' ? found.get(`heroine/${id}/battle/${which}`)?.[0] : plain(found.get(`heroine/${id}/battle/${which}`)?.[0])),
    teaches: (id, idea) => plain(found.get(`heroine/${id}/battle/teach/${idea}`)?.[0]) ?? WORDS.says[idea],
    rival: (slot, says) => (slot ? next(`foe/${slot}/${says}`) : undefined),
    asks: (mood, thing) => next(`thing/${mood}/ask`) ?? WORDS.ask[mood][thing],
    answers: (mood) => ({ kind: next(`thing/${mood}/kind`) ?? WORDS.ask[mood].kind, cheeky: next(`thing/${mood}/cheeky`) ?? WORDS.ask[mood].cheeky, plain: next(`thing/${mood}/practical`) ?? WORDS.ask[mood].plain }),
    takes: (mood, well) => next(`thing/${mood}/${well ? 'well' : 'badly'}`) ?? WORDS.ask[mood][well ? 'well' : 'badly'],
    hint: (what) => starred(`hint/${what}`) ?? WORDS.lost.hint[what],
  }
}
/** The world's lines are written as a scene with one step. */
const narrated = (piece: { data: { steps: readonly object[] } } | undefined): string | undefined => {
  const step = piece?.data.steps[0]
  return step && 'narrate' in step && typeof step.narrate === 'string' ? step.narrate : undefined
}
/** With no pack: only the words the game has itself. */
export const NO_LINES: Lines = {
  hers: () => undefined, first: () => undefined, rival: () => undefined, teaches: (_id, idea) => WORDS.says[idea], takes: (mood, well) => WORDS.ask[mood][well ? 'well' : 'badly'], hint: (what) => WORDS.lost.hint[what],
  asks: (mood, thing) => WORDS.ask[mood][thing], answers: (mood) => ({ kind: WORDS.ask[mood].kind, cheeky: WORDS.ask[mood].cheeky, plain: WORDS.ask[mood].plain }),
}
