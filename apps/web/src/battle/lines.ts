// What people say in a fight, from the pack, read once as it opens. A line the pack hasn't got is `words.ts`'s plain one, or
// nothing at all. The ids are in docs/rpg/definition.md, "What people say".
import { KIND_IDS, type Answer, type KindId, type Mood, type whatHappened } from '@farm/rules/battle'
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
  /** What a lost thing says once it's on the floor, and what you can say back: its kind's lines, else its mood's. */
  asks(mood: Mood, thing: 'umbrella' | 'suitcase' | 'clock', kind?: KindId): string
  answers(mood: Mood, kind?: KindId): Record<Answer, string>
  /** How it takes your answer. */
  takes(mood: Mood, well: boolean, kind?: KindId): string
  /** What a kind of lost thing is called, when the pack says (`thing/<kind>/name`). */
  named(kind: KindId): string | undefined
  /** What somebody saw go wrong. */
  hint(what: ReturnType<typeof whatHappened>): string
}

const ANSWERS = { kind: 'kind', cheeky: 'cheeky', plain: 'practical' } as const
/** Every line this fight could want. `say` fills in names. */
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
  /** One line, as a `line` piece or as a scene of one step told by nobody, the way the world's lines come. */
  const one = async (id: string) => { const line = (await library.find(id, 'line').catch(() => undefined))?.data.line ?? narrated(await library.find(id, 'scene').catch(() => undefined)); if (line) found.set(id, [say(line)]) }
  await Promise.all([
    ...ids.flatMap((id) => WHEN.map((when) => all(`heroine/${id}/battle/${when}`))),
    ...(ids.length === 1 ? (['first-bloom', 'first-again', 'first-hint'] as const).map((which) => one(`heroine/${ids[0]}/battle/${which}`)) : []),
    ...ids.flatMap((id) => (Object.keys(WORDS.says) as Idea[]).map((idea) => one(`heroine/${id}/battle/teach/${idea}`))),
    ...slots.flatMap((slot) => RIVAL.map((says) => all(`foe/${slot}/${says}`))),
    ...(ids.length > 1 ? (['proud', 'shy', 'cross', 'wistful'] as const).flatMap((mood) => ['ask', ...Object.values(ANSWERS), 'well', 'badly'].map((what) => all(`thing/${mood}/${what}`))) : []),
    // Each kind's own, and its name (docs/foes.md, "The kinds").
    ...(ids.length > 1 ? KIND_IDS.flatMap((kind) => [...['ask', ...Object.values(ANSWERS), 'well', 'badly'].map((what) => all(`thing/${kind}/${what}`)), one(`thing/${kind}/name`)]) : []),
    ...(Object.keys(WORDS.lost.hint) as (keyof typeof WORDS.lost.hint)[]).map((what) => all(`hint/${what}`)),
    // The plain hints the Farm asks for (`hint/<n>`), for a loss whose own hint isn't written.
    all('hint'),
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
    asks: (mood, thing, kind) => (kind && next(`thing/${kind}/ask`)) || next(`thing/${mood}/ask`) || WORDS.ask[mood][thing],
    answers: (mood, kind) => {
      const say = (what: string, plain: string) => (kind && next(`thing/${kind}/${what}`)) || next(`thing/${mood}/${what}`) || plain
      return { kind: say('kind', WORDS.ask[mood].kind), cheeky: say('cheeky', WORDS.ask[mood].cheeky), plain: say('practical', WORDS.ask[mood].plain) }
    },
    takes: (mood, well, kind) => { const what = well ? 'well' : 'badly'; return (kind && next(`thing/${kind}/${what}`)) || next(`thing/${mood}/${what}`) || WORDS.ask[mood][what] },
    named: (kind) => plain(found.get(`thing/${kind}/name`)?.[0]),
    hint: (what) => starred(`hint/${what}`) ?? starred('hint') ?? WORDS.lost.hint[what],
  }
}
/** The world's lines are written as a scene with one step. */
export const narrated = (piece: { data: { steps: readonly object[] } } | undefined): string | undefined => {
  const step = piece?.data.steps[0]
  return step && 'narrate' in step && typeof step.narrate === 'string' ? step.narrate : undefined
}
/** With no pack: only the words the game has itself. */
export const NO_LINES: Lines = {
  hers: () => undefined, first: () => undefined, rival: () => undefined, teaches: (_id, idea) => WORDS.says[idea], takes: (mood, well) => WORDS.ask[mood][well ? 'well' : 'badly'], hint: (what) => WORDS.lost.hint[what],
  asks: (mood, thing) => WORDS.ask[mood][thing], answers: (mood) => ({ kind: WORDS.ask[mood].kind, cheeky: WORDS.ask[mood].cheeky, plain: WORDS.ask[mood].plain }), named: () => undefined,
}
