// A bout by day (docs/night.md, "A bout by day"): a city's street is won by talking, never by fighting. The other side comes at you
// in a mood, and one of your five answers it. The moods and their answers are the Hollow's own (`MOODS`), so reading a room is one
// skill by day and by night. Pure and seeded: the same bout plays the same.
import { refuse } from '@luismlorenzana/uma-engine'
import { MOODS, type Answer, type Mood } from '../battle/elements'

/** The canon's six public faces of a street (uma-canon `games/farm/homes.md`, "A city's arc"). */
export const KINDS = ['deal', 'contest', 'race', 'heist', 'exposure', 'flirt'] as const
export type Kind = (typeof KINDS)[number]
/** The two moods each kind leans on, twice as often as either of the others. Which they are is the hint. */
export const LEANS = {
  deal: ['proud', 'cross'], contest: ['proud', 'wistful'], race: ['cross', 'shy'], heist: ['shy', 'wistful'], exposure: ['cross', 'wistful'], flirt: ['shy', 'proud'],
} as const satisfies Record<Kind, readonly [Mood, Mood]>
const ALL: readonly Mood[] = ['proud', 'shy', 'cross', 'wistful']
/** How long each bout is, and how many rounds win it. */
export const BOUTS = { road: { rounds: 3, win: 2 }, objective: { rounds: 5, win: 3 } } as const

export interface Said { who: string; answer: Answer; right: boolean }
export interface Bout {
  /** The story's name for it: `home/<city>/street-<n>/road` or `…/objective`. */
  id: string
  /** The street's public face, for its objective. A road bout is plain. */
  kind: Kind | null
  moods: Mood[]
  win: number
  said: Said[]
  seed: number
}

const hash = (text: string) => [...text].reduce((sum, letter) => (Math.imul(sum, 31) + letter.charCodeAt(0)) >>> 0, 7)
/** mulberry32, as the fight rolls. */
function rolls(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
/** Whether a story's fight is one of a city's streets: those are bouts by day, never fights. */
export const isStreet = (encounter: string): boolean => /^home\/[^/]+\/street-\d+\/(road|objective)$/.test(encounter)
/** A street's public face: the same for that street of that city, every time. */
export const kindOf = (chapter: string): Kind => KINDS[hash(chapter) % KINDS.length]!

export function bout(id: string, seed: number): Bout {
  const objective = id.endsWith('/objective'), chapter = id.split('/').slice(0, -1).join('/'), { rounds, win } = BOUTS[objective ? 'objective' : 'road']
  const kind = objective ? kindOf(chapter) : null, roll = rolls(seed ^ hash(id))
  // A third of the time it's one of the two it leans on, and otherwise any of the four: so each of those two comes twice as often
  // as either of the others.
  const moods = Array.from({ length: rounds }, () => (kind && roll() < 1 / 3 ? LEANS[kind][roll() < 0.5 ? 0 : 1] : ALL[Math.floor(roll() * ALL.length)]!))
  return { id, kind, moods, win, said: [], seed }
}
/** The mood you're answering now, or none when it's over. */
export const facing = (now: Bout): Mood | null => (over(now) ? null : now.moods[now.said.length] ?? null)
export const won = (now: Bout): number => now.said.filter((one) => one.right).length
export function over(now: Bout): 'won' | 'lost' | null {
  const right = won(now), left = now.moods.length - now.said.length
  return right >= now.win ? 'won' : right + left < now.win ? 'lost' : null
}
/** What a friend would say to it: Friend and closer nod at it, as at night. */
export const whisper = (mood: Mood): Answer => MOODS[mood]

/** One of the five answers the mood in front of you. Each answers once a bout. */
export function answer(now: Bout, who: string, how: Answer): Bout {
  const mood = facing(now)
  if (!mood) return refuse('It’s over.')
  if (now.said.some((one) => one.who === who)) return refuse('She’s had her say. Somebody else.')
  return { ...now, said: [...now.said, { who, answer: how, right: MOODS[mood] === how }] }
}
/** Whether this bout noticed what its coven's women miss (docs/night.md, "What you noticed by day"): a street's public face, won
 * without a wrong answer. */
export const noticedIn = (now: Bout): boolean => now.kind !== null && over(now) === 'won' && now.said.every((one) => one.right)
/** Which street of its city a bout is: 1 is the outer coven's half, 2 the inner's. */
export const streetOf = (id: string): number | undefined => { const n = /\/street-(\d+)\//.exec(id)?.[1]; return n ? Number(n) : undefined }
/** Lost: straight back in, with the room in other moods. Nothing's taken away. */
export const again = (now: Bout): Bout => bout(now.id, now.seed + 1)
