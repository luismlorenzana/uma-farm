// A trip to one of the five cities (docs/night.md, "The road"): its arc, its base, and the way home. It runs on adventure time, so
// nothing here moves the calendar. You're on the trip from the train there until you take the train home.
import { fixed, JOBS, type Job, type RoadCommand, type RoadState } from '@farm/rules/road'
import type { StoryState } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { plainName } from '@luismlorenzana/uma-life'
import { useEffect, useState } from 'react'
import { arcOf, leadOf, teamsHome, type Step } from './arc'
import './road.css'
import { WORDS as W } from './words'

export default function Road() {
  const { path, library, state, send, go, session, place } = useGame(), city = path.split('/')[1] ?? '', story = state<StoryState>('story'), mine = state<RoadState>('road') ?? {}
  const [steps, setSteps] = useState<Step[]>(), [teams, setTeams] = useState<{ number: number; name: string; lead?: string }[]>([]), [busy, setBusy] = useState(false), [note, setNote] = useState<string>()
  useEffect(() => {
    let live = true
    void Promise.all([arcOf(library, story, city), teamsHome(library, story, city)]).then(([arc, home]) => {
      if (!live) return
      setSteps(arc); setTeams(home.map((one) => ({ number: one.number, name: one.name ?? `Team ${one.number}`, ...(one.members[0] && { lead: one.members[0] }) })))
    }, () => { if (live) setSteps([]) })
    return () => { live = false }
  }, [library, story?.played.length, city])  // eslint-disable-line react-hooks/exhaustive-deps -- only a scene that ended changes the arc
  // You're here: the train's brought you, and you stay till you take it home.
  const runs = !!steps?.length && steps[0]!.open
  useEffect(() => { if (runs && mine.trip !== city) { const command: RoadCommand = { type: 'road/go', city }; send(command) } }, [runs, mine.trip, city, send])
  const name = place(city)?.name ?? plainName(city), base = place(`${city}-base`)?.name ?? W.base.name
  const play = async (step: Step) => {
    const lead = leadOf(step, undefined) ?? teams[0]?.lead
    if (!step.next || !lead || busy) return
    setBusy(true)
    try { const result = await session.play(step.next, lead); if (result.ok) { go('scene'); return } } catch { /* The trip stays where it was. */ }
    setBusy(false)
  }
  const job = (one: Job) => { const command: RoadCommand = { type: 'road/job', city, job: one }; if (send(command).ok) setNote(W.jobDone[one]) }
  const home = () => { const command: RoadCommand = { type: 'road/home' }; if (mine.trip) send(command); go('city/station') }
  const arc = steps?.filter((step) => step.chapter !== 'evening') ?? [], evenings = steps?.filter((step) => step.chapter === 'evening') ?? [], based = arc.find((step) => step.chapter === 'base')?.done
  return <section className="ue-pick fm-paper rd-trip">
    <header><button type="button" className="ue-button" data-do="station" onClick={home}>{W.trip.back}</button><h2>{name}</h2></header>
    <article>
      {!steps ? <div className="ue-wait" role="status"><i /></div> : !runs ? <p role="status">{W.trip.wait}</p> : <>
        <ol className="rd-arc">{arc.map((step) => <li key={step.id} data-done={step.done || undefined} data-open={(step.open && !step.done) || undefined}>
          <span><b>{step.data.title || W.chapters[step.chapter]}</b><small>{W.chapters[step.chapter]}</small></span>
          {step.done ? <i>{W.done}</i> : step.open ? <button type="button" className="ue-button" data-main data-chapter={step.chapter} disabled={busy} onClick={() => void play(step)}>{W.play}</button> : <i>{W.later}</i>}
        </li>)}</ol>
        {based && <section className="rd-base" aria-label={base}><h3>{base}</h3>
          <p>{fixed(mine, city) ? W.base.open : W.base.jobs}</p>
          <div className="rd-jobs">{JOBS.map((one) => { const done = !!mine.jobs?.[city]?.includes(one); return <button key={one} type="button" className="ue-button" data-job={one} disabled={done} onClick={() => job(one)}>{place(`${city}-base/${one}`)?.name ?? W.jobs[one]}{done && <small>{W.base.done}</small>}</button> })}</div>
          {note && <p role="status">{note}</p>}
          {evenings.map((step) => <div key={step.id} className="rd-evening"><span>{W.evening(teams.find((one) => one.number === step.party)?.name ?? `${step.party ?? ''}`)}</span>
            {step.done ? <i>{W.done}</i> : <button type="button" className="ue-button" data-main data-chapter="evening" disabled={busy} onClick={() => void play({ ...step, data: { ...step.data, cast: step.data.cast.length ? step.data.cast : [teams.find((one) => one.number === step.party)?.lead ?? ''] } })}>{W.play}</button>}</div>)}
        </section>}
      </>}
    </article>
  </section>
}
