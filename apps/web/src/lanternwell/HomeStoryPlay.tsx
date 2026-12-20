import { useState, type ReactNode } from 'react'
import { dateKey, homeDateStoryFor, homeSceneFor, homeStoryOptions, isHomeParticipant, LANTERNWELL_OPENING_ACTOR, regionalPhaseKey,
  type HomeStoryReceipt } from '@farm/domain'
import { Link } from 'react-router'
import { useLanternwellGame } from './GameContext'
import { areaHref } from './model'
import { placePlate, seasonalPortrait, StandardPicture, StandardPortrait } from './Presentation'

const labels: Record<HomeStoryReceipt['event'], string> = {
  opening: 'Home opening', decision: 'Choice', first: 'Introduce yourself', visit: 'Visit', courtship: 'Ask to court', invite: 'Invite to Lantern House',
  gathering: 'House visit', invitation: 'Date invitation', stay: 'Stay', decline: 'Not tonight', followup: 'Next-day visit', memory: 'Home memory',
  'household-night': 'Married evening', 'household-morning': 'Morning visit',
}

export function ActiveHomeStory({ visual }: { visual?: ReactNode }) {
  const game = useLanternwellGame()
  const run = game?.play.home.activeStory
  if (!game || !run) return null
  const { rules, pending, send } = game
  const scene = homeSceneFor(rules.edition, run.actor, run.scene)
  if (!scene) return null
  const person = rules.people.get(run.actor)
  const place = rules.places.get(scene.place)
  const area = place && rules.edition.areas.find(row => row.id === place.area)
  const presentation = rules.edition.campaign?.presentation
  const art = presentation?.homeScenes?.find(row => row.scene === scene.id)
  const done = run.line === scene.lines.length - 1
  const booking = run.day === undefined ? undefined : game.play.home.dates?.[dateKey(run.actor, run.day)]
  const dateLabels = homeDateStoryFor(rules.edition, booking)?.labels
  return <section className="lw-dialogue" aria-label={labels[run.event]}>
    {visual ?? (presentation && <div className="lw-scene-visuals">
      <StandardPicture presentation={presentation} asset={placePlate(presentation, scene.place)}
        className="lw-scene-plate" consumer={'home-' + scene.id} />
      <StandardPortrait presentation={presentation} actor={run.actor}
        outfit={art?.outfit ?? (art?.expression ? undefined : seasonalPortrait(game.play.home.turn.day))}
        expression={art?.expression} consumer={'home-' + scene.id + '-portrait'} />
    </div>)}
    <strong>{person?.name}</strong>
    {place && area && <div><Link to={areaHref(area, place.id)}>{place.name}</Link></div>}
    <p>{scene.lines[run.line]}</p>
    <div className="lw-action-row">
      {done && scene.choices ? scene.choices.map(choice =>
        <button key={choice.id} type="button" disabled={pending} onClick={() => void send({
          kind: 'answer-home-story', key: run.key, line: run.line, answer: choice.id,
        })}>{choice.label}</button>) :
        done && !scene.next && run.event === 'invitation' ? (['stay', 'decline'] as const).map(answer =>
        <button key={answer} type="button" disabled={pending} onClick={() => void send({
          kind: 'answer-home-story', key: run.key, line: run.line, answer,
        })}>{dateLabels?.[answer] ?? labels[answer]}</button>) :
        <button type="button" disabled={pending} onClick={() => void send({
          kind: 'next-home-story', key: run.key, line: run.line,
        })}>{done && !scene.next ? 'Finish scene' : 'Continue scene'}</button>}
    </div>
  </section>
}

export function HomeOpening() {
  const game = useLanternwellGame()
  if (!game) return null
  const first = game.rules.edition.campaign?.opening?.[0]
  if (!first) return null
  const home = game.play.home
  if (home.activeStory?.event === 'opening') return <ActiveHomeStory />
  if (home.activeDate || home.activeStory || home.storyLog?.some(row => row.event === 'opening')) return null
  return <button type="button" disabled={game.pending} onClick={() => void game.send({
    kind: 'start-home-story', actor: LANTERNWELL_OPENING_ACTOR, scene: first.id, phase: regionalPhaseKey(home.turn),
  })}>Open the Home story</button>
}

export function HomeStoryLines({ entries }: { entries: HomeStoryReceipt[] }) {
  const edition = useLanternwellGame()?.rules.edition
  if (!edition) return null
  return <>{entries.map(entry => <div key={entry.key}>
    {homeSceneFor(edition, entry.actor, entry.scene)?.lines.map((line, index) => <p key={index}>{line}</p>)}
  </div>)}</>
}

export function ResidentHomeStories({ actor }: { actor: string }) {
  const game = useLanternwellGame()
  const [replay, setReplay] = useState('')
  if (!game) return null
  const { rules, play, pending, send } = game
  const { home } = play
  const active = home.activeStory
  const options = homeStoryOptions(rules.edition, home, actor)
  const history = (home.storyLog ?? []).filter(entry => entry.actor === actor).reverse()
  const recorded = history.find(entry => entry.key === replay) ?? history[0]
  const replayBeats = recorded?.root ? history.filter(entry => entry.root === recorded.root).reverse() : recorded ? [recorded] : []
  return <>
    {isHomeParticipant(home, actor) && <span>Lantern House participant</span>}
    {options.length > 0 && <div className="lw-action-row">{options.map(option => <button key={option.scene.id} type="button"
      disabled={pending} onClick={() => void send({ kind: 'start-home-story',
        actor, scene: option.scene.id, day: option.day, phase: regionalPhaseKey(home.turn) })}>{option.label ?? labels[option.event]}</button>)}</div>}
    {active?.actor === actor && active.event !== 'invitation' && active.event !== 'stay' && active.event !== 'decline' && <ActiveHomeStory />}
    {recorded && <details className="lw-log"><summary>Home scenes</summary>
      <label className="lw-field">Replay<select value={recorded.key} onChange={event => setReplay(event.target.value)}>
        {history.map(entry => <option key={entry.key} value={entry.key}>{labels[entry.event]} · {rules.places.get(
          homeSceneFor(rules.edition, actor, entry.scene)?.place ?? '')?.name}</option>)}
      </select></label>
      <HomeStoryLines entries={replayBeats} />
    </details>}
  </>
}
