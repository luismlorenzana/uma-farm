// The festival contest (docs/contests.md): your team at the festival's contest stop. Seat each of the five on one event, put
// your cheer where it counts, and watch it play out. By day, nothing here names the night: each part is a knack. What's played is
// the save's: the screen asks the rules for the same cheer the save uses, and shows the board the save kept, after a reload too.
import type { Part } from '@farm/rules/battle'
import { cheersOf, CONTEST, cityCheer, forecast, type EventResult } from '@farm/rules/contest'
import type { StoresView } from '@farm/rules/world'
import { fill, TIERS, type Line, type StoryState, type Tier } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { moodOf, skyOf } from '@luismlorenzana/uma-life'
import { useEffect, useMemo, useState } from 'react'
import { readCast } from '../battle/cast'
import { packId } from '../city/who'
import { plainName } from '@luismlorenzana/uma-life'
import { contestToday, type Enter, type Town } from './projects'
import './town.css'

/** Each part as a knack by day (docs/contests.md, "An event"). */
export const KNACK: Readonly<Record<Part, string>> = { striker: 'Strength', guard: 'Holding on', blaster: 'Aim', support: 'Keeping going', trickster: 'Misdirection' }
/** Her day in a word, once you know her well enough to read it. */
const MOOD: Readonly<Record<string, string>> = { sunny: 'Sunny today', 'fired-up': 'Fired up today', 'worn-out': 'Worn out today', elsewhere: 'Miles away today', restless: 'Restless today', soft: 'Soft today' }
export const W = { title: 'The contest', against: ([a, b]: string[]) => `Against ${a} and ${b}`, forecast: 'Forecast', cheer: (n: number) => `Cheer +${n}`, start: 'Start', won: 'The contest’s yours', lost: 'Everyone gets a ribbon',
  made: 'The prize is a keepsake, made for you at once', glory: 'The prize is the ribbon and the glory: you’ve all twelve keepsakes', onward: 'On to the stalls', handoff: (n: number) => `Hand-off +${n}`, pick: 'Tap one of the five, then an event',
  bright: 'Seems bright', tired: 'Seems tired' }

/** Her day as you can read it (docs/contests.md, "An event"): plainer the better you know her. A Friend or closer, in its own word;
 * anybody else only when it shows, bright or tired. */
export function dayRead(mood: string, tier: Tier | null | undefined): string {
  if (tier && TIERS.indexOf(tier) >= TIERS.indexOf('friend')) return MOOD[mood] ?? ''
  return mood === 'fired-up' ? W.bright : mood === 'worn-out' ? W.tired : ''
}
/** What a cheer on this event would add: the loud one first, and the city's second, quieter one once the loud one's placed. */
export function cheerOn(event: number, cheer: readonly number[], city: number): number {
  const { count, loud } = cheersOf(city)
  if (cheer.includes(event)) return cheer[0] === event ? loud : CONTEST.second
  return count === 1 || !cheer.length ? loud : CONTEST.second
}

export default function Contest({ life, onDone }: { life: Town; onDone: () => void }) {
  const { state, library, send, place, session, config } = useGame(), story = state<StoryState>('story'), stores = state<StoresView>('stores')
  // Played already: the board the save kept, before or after a reload, and on to the stalls.
  const played = life.contests?.[life.day]
  // The contest the screen opened on, until it's played.
  const contest = useMemo(() => contestToday(life, story), [life, story])
  const five = played?.with ?? life.fair?.with ?? [], [parts, setParts] = useState<Record<string, { part: Part; name: string }>>()
  useEffect(() => {
    let live = true
    void readCast(library, five).then((cast) => { if (live) setParts(Object.fromEntries(five.map((id) => [id, { part: cast.fighter(id).sheet.part, name: cast.fighter(id).name }]))) })
    return () => { live = false }
  }, [library, five.join()])  // eslint-disable-line react-hooks/exhaustive-deps -- the five don't change during a festival
  // What the clubs and the crowd say at each event, the story's (`fair/<id>/contest/<n>`): until it's written, the scores say it.
  const festival = played?.festival ?? contest?.festival, [crowd, setCrowd] = useState<(string | undefined)[]>([])
  useEffect(() => {
    let live = true
    const player = session.view().save?.player, say = (line: Line | undefined) => line && (player ? fill(line.line, player, { title: config.words.office }) : line.line)
    if (festival) void Promise.all(Array.from({ length: CONTEST.events }, (_, i) => library.find(`fair/${festival}/contest/${i + 1}`, 'line').catch(() => undefined))).then((lines) => { if (live) setCrowd(lines.map((one) => say(one?.data))) })
    return () => { live = false }
  }, [library, festival])  // eslint-disable-line react-hooks/exhaustive-deps -- the save's player doesn't change mid-festival
  const mood = (id: string) => moodOf(skyOf(life, 'farm'), id, life.day)
  const [seats, setSeats] = useState<string[]>(), [picked, pick] = useState<string>(), [cheer, setCheer] = useState<number[]>([])
  const city = cityCheer(life.city, stores), { count } = cheersOf(city)
  // Seat whoever's knack fits each event, in order, to start from: you choose from there.
  useEffect(() => {
    if (!contest || !parts || seats) return
    const left = [...five]
    setSeats(contest.leans.map((lean) => { const i = Math.max(0, left.findIndex((id) => parts[id]!.part === lean)); return left.splice(i, 1)[0]! }))
  }, [contest, parts, seats, five])
  const prized = state<{ prizes?: number[] }>('rpg')?.prizes?.includes(life.day)
  if (played && !(played.events && played.leans)) return <section className="ue-pick fm-paper fm-contest" aria-label={W.title}><article>
    <h2>{W.title}</h2><p role="status">{played.won ? W.won : W.lost} · {played.wins} of {CONTEST.events}</p>
    <button type="button" className="ue-button" data-main data-do="done" onClick={onDone}>{W.onward}</button>
  </article></section>
  if (!parts || (!played && (!contest || !seats))) return <div className="ue-wait" role="status"><i /></div>
  const leans = played?.leans ?? contest!.leans, against = played?.events?.map((one) => one.theirs) ?? forecast(contest!)
  const who = (i: number) => played?.events?.[i]?.who ?? seats![i]!, clubs = played?.clubs ?? contest?.clubs
  const seat = (event: number) => {
    if (!picked || !seats) return
    const from = seats.indexOf(picked), next = [...seats]; next[from] = next[event]!; next[event] = picked
    setSeats(next); pick(undefined)
  }
  const toggleCheer = (event: number) => setCheer(cheer.includes(event) ? cheer.filter((one) => one !== event) : [...cheer, event].slice(-count))
  const begin = () => {
    const command: Enter = { type: 'life/contest', seats: seats!.map((id) => ({ who: id, part: parts[id]!.part })), cheer }
    send(command)
  }
  const score = (done: EventResult) => <b className="fm-score">{done.yours}{done.won ? ' ✓' : ' ✗'}{done.handoff > 0 && <small> {W.handoff(done.handoff)}</small>}</b>
  return <section className="ue-pick fm-paper fm-contest" aria-label={W.title}>
    <article>
      <h2>{W.title}</h2>
      {clubs && <p>{W.against(clubs.map((q) => place(`club/${q}`)?.name ?? place(packId(q))?.name ?? plainName(packId(q))))}</p>}
      {!played && <p>{W.pick}</p>}
      <ol className="fm-events">{leans.map((lean, i) => {
        const her = who(i), done = played?.events?.[i]
        return <li key={i} data-won={done ? String(done.won) : undefined}>
          <span className="fm-event"><b>{KNACK[lean]}</b><small>{W.forecast} {against[i]}</small></span>
          <button type="button" className="ue-button" disabled={!!played} aria-pressed={picked === her} onClick={() => (picked ? seat(i) : pick(her))}>
            {parts[her]!.name}<small>{KNACK[parts[her]!.part]}{parts[her]!.part === lean ? ' ✓' : ''}</small></button>
          {done ? score(done) : <button type="button" className="ue-button" data-do="cheer" aria-pressed={cheer.includes(i)} onClick={() => toggleCheer(i)}>{W.cheer(cheerOn(i, cheer, city))}</button>}
          {done && crowd[i] && <small className="fm-crowd">{crowd[i]}</small>}
        </li>
      })}</ol>
      <ul className="fm-five">{five.map((id) => { const read = dayRead(mood(id), life.bonds[id]?.tier); return <li key={id}><b>{parts[id]!.name}</b><small>{KNACK[parts[id]!.part]}{read && ` · ${read}`}</small></li> })}</ul>
      {!played ? <button type="button" className="ue-button" data-main data-do="start" onClick={begin}>{W.start}</button>
        : <><p role="status">{played.won ? W.won : W.lost} · {played.wins} of {CONTEST.events}</p>
          {played.won && <p>{prized ? W.made : W.glory}</p>}
          <button type="button" className="ue-button" data-main data-do="done" onClick={onDone}>{W.onward}</button></>}
    </article>
  </section>
}
