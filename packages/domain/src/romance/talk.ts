// Talk that knows the day: a chat (on the farm or in town) opens with her greeting, then her line, or a small talk.
//
//   her greeting   from her bible's sets (`greetings`): on her birthday, her birthday's alone (when it holds lines);
//                  otherwise one drawn from every set that applies now, their lines together:
//                  - the place where you're talking, `places.<id>`: her location in town (else `places.town`), or the
//                    farm's place where she works today (her board's first task's);
//                  - the season's;
//                  - the hour's: `morning` by day, `evening` once you've spent an evening with her today, `night` after
//                    a night in with her or once she's tonight's companion.
//                  So every set plays over time. None with no line: the talk opens on her line. Her `weather` is read
//                  and kept: it plays once the game has weather
//   her line       one of her stage's lines (`chatLineV4`'s: her bible's set, else the default story's talks) or one of
//                  her small talks that fit the moment, drawn together: a small talk fits when every tag it carries
//                  matches (`at` the place, or `town` anywhere in town; `season`; `stage` her chat set)
//   a small talk   plays as its lines on the dialogue engine, hers and yours (`you`, the farmer)
//
// Each is drawn by the account, the day and her id, so it holds all day. Pure; loaded with the chat's screens.
import { dateOf } from '../farm/calendar'
import { draw } from '../farm/draw'
import { taskPlace } from '../farm/farmhands'
import type { Temperament } from '../farm/talents'
import type { SaveV4 } from '../save/v4'
import { YOU, type GreetingTime, type SmallTalk, type Step } from '../story/authored'
import type { StoryPack } from '../story/pack'
import { chatLinesOf, defaultTalksOf, greetingsOf, smallTalkOf, talkStageOf } from '../story/placeholders'
import { whereYouMeet, withSpouseAddress, type SchedulePack } from '../town/town'
import { chatSet } from './acts'
import { isBirthday, NO_BIRTHDAYS, type Birthdays } from './days'
import { isFarmhand } from './loop'

/** Where you're talking with her, and when: the place (a town location, else a farm place; null when there's none to
 * name), whether it's in town, and the hour. */
export interface TalkAt { place: string | null; town: boolean; hour: GreetingTime }

/** The hour of a talk with her: `night` once she's tonight's companion or after a night in with her today, `evening`
 * after an evening with her today, else `morning` (by day). */
export function talkHour(save: Pick<SaveV4, 'today' | 'homestead'>, id: string): GreetingTime {
  const evenings = save.today.evenings.filter((e) => e.with === id)
  if (save.homestead.companion === id || evenings.some((e) => e.kind === 'night-in')) return 'night'
  return evenings.length > 0 ? 'evening' : 'morning'
}

/** The farm's place where she is by day: her work board's first task's place (a farmhand's); null with none (a spouse
 * in her house, or a farmhand with an empty board). */
export function farmPlaceOf(save: Pick<SaveV4, 'roster'>, id: string): string | null {
  const task = save.roster[id]?.farmhand !== undefined ? save.roster[id]?.tasks?.[0] : undefined
  return task ? taskPlace(task) : null
}

/** Where you'd talk with her now (`whereYouMeet`): on the farm at her farm place, or in town at her location today. */
export function talkAt(save: Pick<SaveV4, 'calendar' | 'roster' | 'love' | 'today' | 'homestead'> & Partial<Pick<SaveV4, 'regionalView'>>, pack: SchedulePack, id: string): TalkAt {
  const meet = whereYouMeet(save, pack, id)
  const hour = talkHour(save, id)
  const at = save.regionalView?.location(id, save.calendar.day)?.place ?? meet.at
  return meet.farm ? { place: farmPlaceOf(save, id), town: false, hour } : { place: at, town: at !== null, hour }
}

/** One of a list, drawn by the account, the day and what's drawn: the same all day. */
const pick = <T>(save: Pick<SaveV4, 'account' | 'calendar'>, what: string, list: readonly T[]): T | null =>
  list.length === 0 ? null : list[Math.min(list.length - 1, Math.floor(draw(save.account.uid, save.calendar.day, what, 0) * list.length))]!

/** Her greeting's lines for this talk: on her birthday her birthday's alone, when it holds any; otherwise every line of
 * the sets that apply now, together: the place's (in town, her location's, else the town's), the season's and the
 * hour's. None when no set holds any. */
export function greetingLines(save: Pick<SaveV4, 'calendar'>, pack: Pick<StoryPack, 'bibles'>, id: string, at: TalkAt, birthday: boolean): readonly string[] {
  const g = greetingsOf(pack, id)
  if (birthday && (g.birthday?.length ?? 0) > 0) return g.birthday!
  const own = at.place !== null ? g.places?.[at.place] ?? [] : []
  const place = own.length > 0 ? own : at.town ? g.places?.town ?? [] : []
  return [...place, ...(g.seasons?.[dateOf(save.calendar.day, save.calendar).season] ?? []), ...(g.times?.[at.hour] ?? [])]
}

/** Her greeting for this talk, or null: one of `greetingLines`, drawn by the account, the day and her id. */
export const greetingOf = (save: Pick<SaveV4, 'account' | 'calendar'>, pack: Pick<StoryPack, 'bibles'>, id: string, at: TalkAt, birthday: boolean): string | null =>
  pick(save, `greeting:${id}`, greetingLines(save, pack, id, at, birthday))

/** Whether a small talk fits this talk: every tag it carries matches (its place, or `town` anywhere in town; the season;
 * her chat set). */
export function smallTalkFits(talk: Pick<SmallTalk, 'at' | 'season' | 'stage'>, at: TalkAt, season: string, set: string | null): boolean {
  if (talk.at !== undefined && talk.at !== at.place && !(talk.at === 'town' && at.town)) return false
  if (talk.season !== undefined && talk.season !== season) return false
  return talk.stage === undefined || talk.stage === set
}

/** A chat as it plays: her greeting (or none), and her line or a small talk, on the dialogue engine. */
export interface Talk {
  greeting: string | null
  /** The steps, the greeting first: her lines say as her, your lines as `you`. */
  steps: Step[]
  /** The small talk drawn, or null for her line. */
  small: SmallTalk | null
}

/** Her chat today: her greeting, then one of her stage's lines and the small talks that fit, drawn together by the
 * account, the day and her id (her stage's lines are `chatLineV4`'s). The app fills `{farmer}` and `{name}`. */
export function talkOf(
  save: Pick<SaveV4, 'account' | 'calendar' | 'love'>, pack: Pick<StoryPack, 'bibles'> & Partial<Pick<StoryPack, 'cast' | 'master'>>, id: string, temperament: Temperament,
  at: TalkAt, options: { farmhand?: boolean; birthday?: boolean } = {},
): Talk {
  const love = save.love[id]
  const set = love ? chatSet(love) : null
  const own = set ? chatLinesOf(pack, id, set) : []
  const lines = own.length > 0 ? own : defaultTalksOf(pack, id, talkStageOf(love ?? { stage: 'friendship', level: 0 }, options.farmhand ?? false), temperament)
  const season = dateOf(save.calendar.day, save.calendar).season
  const small = smallTalkOf(pack, id).filter((t) => smallTalkFits(t, at, season, set))
  const drawn = pick<string | SmallTalk>(save, `chat:${id}`, [...lines, ...small])!
  const greeting = greetingOf(save, pack, id, at, options.birthday ?? false)
  const her = (line: string): Step => ({ say: id, line: withSpouseAddress(line, love?.stage), emote: 'happy' })
  const body: Step[] = typeof drawn === 'string' ? [her(drawn)] : drawn.lines.map(([who, line]) => (who === YOU ? { say: YOU, line } : her(line)))
  return { greeting, steps: [...(greeting ? [her(greeting)] : []), ...body], small: typeof drawn === 'string' ? null : drawn }
}

/** Today's talk with her, as you'd have it now: where you meet her (`talkAt`), a farmhand's talks once she works the farm,
 * and her birthday's greeting on her birthday. */
export function todaysTalk(
  save: SaveV4, pack: Pick<StoryPack, 'bibles' | 'cast'> & Partial<Pick<StoryPack, 'town' | 'master'>>, id: string, temperament: Temperament, birthdays: Birthdays = NO_BIRTHDAYS,
): Talk {
  return talkOf(save, pack, id, temperament, talkAt(save, pack, id), { farmhand: isFarmhand(save, id), birthday: isBirthday(birthdays, id, save.calendar.day, save.calendar) })
}
