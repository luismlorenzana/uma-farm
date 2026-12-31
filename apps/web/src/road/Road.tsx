// A trip to one of the five cities (docs/night.md, "The road"): its arc, its base, and the way home. It runs on adventure time, so
// nothing here moves the calendar. You're on the trip from the train there until you take the train home.
import * as rpg from '@farm/rules/battle'
import { fixed, JOBS, type Job, type RoadCommand, type RoadState } from '@farm/rules/road'
import type { StoresView } from '@farm/rules/world'
import type { Party, StoryState } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { plainName, type LifeState } from '@luismlorenzana/uma-life'
import { useEffect, useRef, useState } from 'react'
import { readCast } from '../battle/cast'
import { nightSeed } from '../night/team'
import { arcOf, leadOf, readsReadiness, teamsHome, type Step } from './arc'
import { ReadyNote } from './Ready'
import { mirrorOf } from './mirror'
import './road.css'
import { WORDS as W } from './words'

/** How far a city's mirror's rank may be above your lantern's before the trip says it's a good deal stronger: 6 ranks is about
 * a quarter more on every foe (HR24). */
const ABOVE = 6
/** What a trip's By night offers (docs/night.md, "Going down"): carry on a night in this mirror you closed the game in, tomorrow once
 * you've been down tonight, or going down. */
export function byNight(rpgNow: Pick<rpg.RpgState, 'night' | 'lastNight'>, region: rpg.RegionId, today: number | undefined): 'carry-on' | 'tomorrow' | 'down' {
  if (rpgNow.night?.region === region) return 'carry-on'
  return today !== undefined && rpgNow.lastNight === today ? 'tomorrow' : 'down'
}

export default function Road() {
  const { path, library, state, send, go, session, place } = useGame(), city = path.split('/')[1] ?? '', story = state<StoryState>('story'), mine = state<RoadState>('road') ?? {}
  const [steps, setSteps] = useState<Step[]>(), [teams, setTeams] = useState<{ number: number; name: string; lead?: string }[]>([]), [busy, setBusy] = useState(false), [note, setNote] = useState<string>()
  const [parties, setParties] = useState<Party[]>([]), [region, setRegion] = useState<rpg.RegionId>(), [twoFronts, setTwoFronts] = useState<readonly string[]>([])
  useEffect(() => {
    let live = true
    void Promise.all([arcOf(library, story, city), teamsHome(library, story, city), mirrorOf(library, city)]).then(async ([arc, home, mirror]) => {
      // The chapters whose fight is on two fronts as things stand: the city's readiness goes beside them (docs/city.md, "Upkeep").
      const fronts = (await Promise.all(arc.map(async (step) => ((await readsReadiness(library, story, step.id, step.data.cast)) ? [step.id] : [])))).flat()
      if (!live) return
      setTwoFronts(fronts); setSteps(arc); setParties(home); setRegion(mirror); setTeams(home.map((one) => ({ number: one.number, name: one.name ?? `Team ${one.number}`, ...(one.members[0] && { lead: one.members[0] }) })))
    }, () => { if (live) setSteps([]) })
    return () => { live = false }
  }, [library, story?.played.length, city])  // eslint-disable-line react-hooks/exhaustive-deps -- only a scene that ended changes the arc
  // By night, the city's own mirror (docs/night.md, "The regions"): one night a day, wherever you go down.
  const life = state<LifeState>('life'), rpgNow = state<rpg.RpgState>('rpg') ?? rpg.startRpg(), [why, setWhy] = useState<string>()
  const down = async (party: Party) => {
    if (!life || !region || busy) return
    setBusy(true); setWhy(undefined)
    try {
      const five = party.members.slice(0, 5), cast = await readCast(library, five)
      // Once its op is won, its Heralds hold its mirror too (docs/foes.md, "Who meets whom").
      const op = !!steps?.find((step) => step.chapter === 'op')?.done
      const command: rpg.RpgCommand = { type: 'rpg/night', region, ...(op && { op }), order: { party: [...five], bonds: [], seed: nightSeed(life.seed, life.day), heroes: five.map((id) => rpg.readyFor(rpgNow, id, cast.fighter(id).sheet)) } }, reply = send(command)
      if (reply.ok) { go('night'); return }
      setWhy(reply.reason)
    } catch { setWhy(W.night.failed) }
    setBusy(false)
  }
  // You're here: the train's brought you, and you stay till you take it home.
  const runs = !!steps?.length && steps[0]!.open
  // Taking the train home clears the trip while this page is still up: it mustn't put you straight back on it.
  const leaving = useRef(false)
  useEffect(() => { if (runs && !leaving.current && mine.trip !== city) { const command: RoadCommand = { type: 'road/go', city }; send(command) } }, [runs, mine.trip, city, send])
  const name = place(city)?.name ?? plainName(city), base = place(`${city}-base`)?.name ?? W.base.name
  const play = async (step: Step) => {
    const lead = leadOf(step, undefined) ?? teams[0]?.lead
    if (!step.next || !lead || busy) return
    setBusy(true)
    try { const result = await session.play(step.next, lead); if (result.ok) { go('scene'); return } } catch { /* The trip stays where it was. */ }
    setBusy(false)
  }
  const job = (one: Job) => { const command: RoadCommand = { type: 'road/job', city, job: one }; if (send(command).ok) setNote(W.jobDone[one]) }
  const home = () => { leaving.current = true; const command: RoadCommand = { type: 'road/home' }; if (mine.trip) send(command); go('city/station') }
  const arc = steps?.filter((step) => step.chapter !== 'evening') ?? [], evenings = steps?.filter((step) => step.chapter === 'evening') ?? [], based = arc.find((step) => step.chapter === 'base')?.done
  return <section className="ue-pick fm-paper rd-trip">
    <header><button type="button" className="ue-button" data-do="station" onClick={home}>{W.trip.back}</button><h2>{name}</h2></header>
    <article>
      {!steps ? <div className="ue-wait" role="status"><i /></div> : !runs ? <p role="status">{W.trip.wait}</p> : <>
        <ol className="rd-arc">{arc.map((step) => <li key={step.id} data-done={step.done || undefined} data-open={(step.open && !step.done) || undefined}>
          <span><b>{step.data.title || W.chapters[step.chapter]}</b><small>{W.chapters[step.chapter]}</small>
            {/* Before a two-front fight: what the city has kept up, which adds to its one Light (docs/city.md, "Upkeep"). */}
            {twoFronts.includes(step.id) && step.open && !step.done && <ReadyNote view={state<StoresView>('stores')} />}</span>
          {step.done ? <i>{W.done}</i> : step.open ? <button type="button" className="ue-button" data-main data-chapter={step.chapter} disabled={busy} onClick={() => void play(step)}>{W.play}</button> : <i>{W.later}</i>}
        </li>)}</ol>
        {based && <section className="rd-base" aria-label={base}><h3>{base}</h3>
          <p>{fixed(mine, city) ? W.base.open : W.base.jobs}</p>
          <div className="rd-jobs">{JOBS.map((one) => { const done = !!mine.jobs?.[city]?.includes(one); return <button key={one} type="button" className="ue-button" data-job={one} disabled={done} onClick={() => job(one)}>{place(`${city}-base/${one}`)?.name ?? W.jobs[one]}{done && <small>{W.base.done}</small>}</button> })}</div>
          {note && <p role="status">{note}</p>}
          {evenings.map((step) => <div key={step.id} className="rd-evening"><span>{W.evening(teams.find((one) => one.number === step.party)?.name ?? `${step.party ?? ''}`)}</span>
            {step.done ? <i>{W.done}</i> : <button type="button" className="ue-button" data-main data-chapter="evening" disabled={busy} onClick={() => void play({ ...step, data: { ...step.data, cast: step.data.cast.length ? step.data.cast : [teams.find((one) => one.number === step.party)?.lead ?? ''] } })}>{W.play}</button>}</div>)}
        </section>}
        {region && !!parties.length && <section className="rd-night" aria-label={W.night.title} data-region={region}><h3>{W.night.title}</h3>
          <p>{place(rpg.placeOf(region, 'way'))?.name ?? W.night.way}</p>
          {/* A lantern far below the mirror's rank finds it much harder (HR24): say so before anybody goes down. */}
          {rpg.REGIONS[region].rank - rpg.rankOf(rpgNow) >= ABOVE && <p className="rd-above" data-above>{W.night.above}</p>}
          {/* A night in this mirror you closed the game in: carry on where you were (docs/night.md, "Going down"). */}
          {byNight(rpgNow, region, life?.day) === 'carry-on' ? <div className="rd-jobs"><button type="button" className="ue-button" data-main data-do="carry-on" onClick={() => go('night')}>{W.night.carryOn}</button></div>
            : byNight(rpgNow, region, life?.day) === 'tomorrow' ? <p role="status">{W.night.tomorrow}</p> : <div className="rd-jobs">{parties.map((party) => <button key={party.number} type="button" className="ue-button" data-do="mirror" disabled={busy} onClick={() => void down(party)}>{W.night.with(party.name ?? `Team ${party.number}`)}</button>)}</div>}
          {why && <p role="alert">{why}</p>}
        </section>}
      </>}
    </article>
  </section>
}
