// The festival contest (docs/contests.md): your team at the festival's contest stop. Seat each of the five on one event, put
// your cheer where it counts, and watch it play out. By day, nothing here names the night: each part is a knack.
import type { Part } from '@farm/rules/battle'
import { cheersOf, CONTEST, forecast, playContest, spiritsOf, type Result, type Spirits } from '@farm/rules/contest'
import { levels } from '@farm/rules/world'
import type { StoryState } from '@luismlorenzana/uma-engine'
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
const SPIRITS: Readonly<Record<Spirits, string>> = { up: 'Bright today', even: '', down: 'Tired today' }
const W = { title: 'The contest', against: ([a, b]: string[]) => `Against ${a} and ${b}`, beat: 'To beat', cheer: 'Cheer', start: 'Start', won: 'The contest’s yours', lost: 'A ribbon each', prize: 'Take the prize', onward: 'On to the stalls', handoff: (n: number) => `Hand-off +${n}`, pick: 'Tap one of the five, then an event' }

export default function Contest({ life, onDone }: { life: Town; onDone: () => void }) {
  const { state, library, send, place } = useGame(), story = state<StoryState>('story')
  // Played already, and you're back (a reload, say): it's the recorded result, and on to the stalls.
  const played = life.contests?.[life.day]
  // The contest the screen opened on: once it's played it's no longer today's to offer, and the result still needs it.
  const offered = useMemo(() => contestToday(life, story), [life, story]), [kept, keep] = useState(offered)
  useEffect(() => { if (offered && !kept) keep(offered) }, [offered, kept])
  const contest = kept ?? offered
  const five = life.fair?.with ?? [], [parts, setParts] = useState<Record<string, { part: Part; name: string }>>()
  useEffect(() => {
    let live = true
    void readCast(library, five).then((cast) => { if (live) setParts(Object.fromEntries(five.map((id) => [id, { part: cast.fighter(id).sheet.part, name: cast.fighter(id).name }]))) })
    return () => { live = false }
  }, [library, five.join()])  // eslint-disable-line react-hooks/exhaustive-deps -- the five don't change during a festival
  const spirits = (id: string) => spiritsOf(moodOf(skyOf(life, 'farm'), id, life.day))
  const [seats, setSeats] = useState<string[]>(), [picked, pick] = useState<string>(), [cheer, setCheer] = useState<number[]>([]), [result, setResult] = useState<Result>()
  const city = levels(life.city, life.day).cheer, { count } = cheersOf(city)
  // Seat whoever's knack fits each event, in order, to start from: you choose from there.
  useEffect(() => {
    if (!contest || !parts || seats) return
    const left = [...five]
    setSeats(contest.leans.map((lean) => { const i = Math.max(0, left.findIndex((id) => parts[id]!.part === lean)); return left.splice(i, 1)[0]! }))
  }, [contest, parts, seats, five])
  if (played && !result) return <section className="ue-pick fm-paper fm-contest" aria-label={W.title}><article>
    <h2>{W.title}</h2><p role="status">{played.won ? W.won : W.lost} · {played.wins} of {CONTEST.events}</p>
    <button type="button" className="ue-button" data-main data-do="done" onClick={onDone}>{W.onward}</button>
  </article></section>
  if (!contest || !parts || !seats) return <div className="ue-wait" role="status"><i /></div>
  const against = forecast(contest), entries = seats.map((who) => ({ who, part: parts[who]!.part, spirits: spirits(who) }))
  const seat = (event: number) => {
    if (!picked) return
    const from = seats.indexOf(picked), next = [...seats]; next[from] = next[event]!; next[event] = picked
    setSeats(next); pick(undefined)
  }
  const toggleCheer = (event: number) => setCheer(cheer.includes(event) ? cheer.filter((one) => one !== event) : [...cheer, event].slice(-count))
  const begin = () => {
    const played = playContest(contest, entries, cheer, city)
    if (typeof played === 'string') return
    const command: Enter = { type: 'life/contest', seats: entries.map(({ who, part }) => ({ who, part })), cheer }
    if (send(command).ok) setResult(played)
  }
  const prize = () => { send({ type: 'rpg/prize' }); onDone() }
  return <section className="ue-pick fm-paper fm-contest" aria-label={W.title}>
    <article>
      <h2>{W.title}</h2>
      <p>{W.against(contest.clubs.map((q) => place(`club/${q}`)?.name ?? place(packId(q))?.name ?? plainName(packId(q))))}</p>
      {!result && <p>{W.pick}</p>}
      <ol className="fm-events">{contest.leans.map((lean, i) => {
        const who = seats[i]!, done = result?.events[i]
        return <li key={i} data-won={done ? String(done.won) : undefined}>
          <span className="fm-event"><b>{KNACK[lean]}</b><small>{W.beat} {against[i]}</small></span>
          <button type="button" className="ue-button" disabled={!!result} aria-pressed={picked === who} onClick={() => (picked ? seat(i) : pick(who))}>
            {parts[who]!.name}<small>{KNACK[parts[who]!.part]}{parts[who]!.part === lean ? ' ✓' : ''}</small></button>
          {done ? <b className="fm-score">{done.yours}{done.won ? ' ✓' : ' ✗'}{done.handoff > 0 && <small> {W.handoff(done.handoff)}</small>}</b>
            : <button type="button" className="ue-button" data-do="cheer" aria-pressed={cheer.includes(i)} onClick={() => toggleCheer(i)}>{W.cheer}</button>}
        </li>
      })}</ol>
      <ul className="fm-five">{five.map((id) => <li key={id}><b>{parts[id]!.name}</b><small>{KNACK[parts[id]!.part]}{SPIRITS[spirits(id)] && ` · ${SPIRITS[spirits(id)]}`}</small></li>)}</ul>
      {!result ? <button type="button" className="ue-button" data-main data-do="start" onClick={begin}>{W.start}</button>
        : <><p role="status">{result.won ? W.won : W.lost} · {result.wins} of {CONTEST.events}</p>
          <button type="button" className="ue-button" data-main data-do="done" onClick={result.won ? prize : onDone}>{result.won ? W.prize : W.onward}</button></>}
    </article>
  </section>
}
