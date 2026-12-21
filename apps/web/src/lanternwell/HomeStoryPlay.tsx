import { useState, type ReactNode } from 'react'
import { homeStoryBooking, homeDateStoryFor, homeSceneFor, homeStoryOptions, homeStoryNeedsVenue, isHomeDateScene, dateOf, homeIntroductionComplete, nextHomeMeeting, SEASON_NAMES, isHomeParticipant, LANTERNWELL_OPENING_ACTOR, regionalPhaseKey,
  type HomeStoryReceipt } from '@farm/domain'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useLanternwellGame } from './GameContext'
import { areaHref, personHref } from './model'
import { seasonalPortrait, StandardBackdrop, StandardPortrait } from './Presentation'

const labels: Record<HomeStoryReceipt['event'], string> = {
  opening: 'Home opening', decision: 'Choice', first: 'Introduce yourself', visit: 'Visit', courtship: 'Ask to court', invite: 'Invite to Lantern House',
  gathering: 'House visit', invitation: 'Date invitation', stay: 'Stay', decline: 'Not tonight', followup: 'Next-day visit', memory: 'Home memory',
  'household-night': 'Married evening', 'household-morning': 'Morning visit',
  proposal: 'Propose', wedding: 'Share vows', 'moving-in': 'Move in', 'personal-ending': 'Personal ending',
}

export const homeStoryLabel = (entry: HomeStoryReceipt) => labels[entry.event]

export function ActiveHomeStory({ visual, firstMorning }: { visual?: ReactNode; firstMorning?: boolean }) {
  const game = useLanternwellGame()
  const navigate = useNavigate()
  const run = game?.play.home.activeStory
  if (!game || !run) return null
  const { rules, pending, send } = game
  const scene = homeSceneFor(rules.edition, run.actor, run.scene)
  if (!scene) return null
  const speaker = scene.speakers?.[run.line]
  const person = rules.people.get(speaker && 'actor' in speaker ? speaker.actor : scene.speakers ? '' : run.actor)
  const name = speaker && 'label' in speaker ? speaker.label : person?.name
  const place = rules.places.get(scene.place)
  const area = place && rules.edition.areas.find(row => row.id === place.area)
  const presentation = rules.edition.campaign?.presentation
  const art = person?.id === run.actor ? presentation?.homeScenes?.find(row => row.scene === scene.id) : undefined
  const expression = speaker && 'actor' in speaker ? speaker.expression ?? art?.expression : art?.expression
  const portrait = person && (!scene.speakers || presentation?.portraits.some(row => row.actor === person.id))
  const done = run.line === scene.lines.length - 1
  const lastOpening = firstMorning && rules.edition.campaign?.opening?.at(-1)?.id === scene.id
  const bookingKey = homeStoryBooking(run)
  const booking = bookingKey ? game.play.home.dates?.[bookingKey] : undefined
  const dateLabels = homeDateStoryFor(rules.edition, booking)?.labels
  return <section className="lw-dialogue" aria-label={homeStoryLabel(run)}>
    {visual ?? <div className="lw-scene-visuals">
      <StandardBackdrop presentation={presentation} place={scene.place} consumer={'home-' + scene.id} />
      {portrait && <StandardPortrait dialogue presentation={presentation} actor={person.id}
        outfit={art?.outfit ?? (art?.expression ? undefined : seasonalPortrait(game.play.home.turn.day))}
        expression={expression} consumer={'home-' + scene.id + '-portrait'} />}
    </div>}
    {name && <strong>{name}</strong>}
    {place && (firstMorning ? <div>{place.name}</div> : area && <div><Link to={areaHref(area, place.id)}>{place.name}</Link></div>)}
    <p>{game.words(scene.lines[run.line] ?? '')}</p>
    <div className="lw-action-row">
      {done && scene.choices ? scene.choices.map(choice =>
        <button key={choice.id} type="button" disabled={pending} onClick={() => void send({
          kind: 'answer-home-story', key: run.key, line: run.line, answer: choice.id,
        })}>{game.words(choice.label)}</button>) :
        done && !scene.next && run.event === 'invitation' ? (['stay', 'decline'] as const).map(answer =>
        <button key={answer} type="button" disabled={pending} onClick={() => void send({
          kind: 'answer-home-story', key: run.key, line: run.line, answer,
        })}>{game.words(dateLabels?.[answer] ?? labels[answer])}</button>) :
        <button type="button" disabled={pending} onClick={() => void send({
          kind: 'next-home-story', key: run.key, line: run.line,
        }).then(ok => { if (ok && done && lastOpening && area) navigate(areaHref(area), { replace: true }) })}>
          {done && lastOpening ? 'Open Home' : done && !firstMorning && !scene.next ? 'Finish scene' : 'Continue scene'}</button>}
    </div>
  </section>
}

export function HomeOpening({ firstMorning }: { firstMorning?: boolean }) {
  const game = useLanternwellGame()
  if (!game) return null
  const first = game.rules.edition.campaign?.opening?.[0]
  if (!first) return null
  const home = game.play.home
  if (home.activeStory?.event === 'opening') return <ActiveHomeStory firstMorning={firstMorning} />
  if (home.activeDate || home.activeStory || home.storyLog?.some(row => row.event === 'opening')) return null
  return <button type="button" disabled={game.pending} onClick={() => void game.send({
    kind: 'start-home-story', actor: LANTERNWELL_OPENING_ACTOR, scene: first.id, phase: regionalPhaseKey(home.turn),
  })}>Open the Home story</button>
}

export function HomeStoryLines({ entries }: { entries: HomeStoryReceipt[] }) {
  const game = useLanternwellGame()
  if (!game) return null
  const edition = game.rules.edition
  return <>{entries.map(entry => {
    const scene = homeSceneFor(edition, entry.actor, entry.scene)
    return scene && <div key={entry.key}>{scene.lines.map((line, index) => {
      const speaker = scene.speakers?.[index]
      const name = speaker && ('actor' in speaker ? game.rules.people.get(speaker.actor)?.name : speaker.label)
      return <p key={index}>{name && <><strong>{name}</strong>{' '}</>}{game.words(line)}</p>
    })}</div>
  })}</>
}

export function FirstMorningReplay() {
  const game = useLanternwellGame()
  if (!game || game.play.home.activeStory?.event === 'opening') return null
  const scenes = game.play.home.storyLog?.filter(receipt => receipt.event === 'opening')
  return scenes?.length ? <details className="lw-log">
    <summary>First morning at the Lantern House</summary>
    {scenes.map(receipt => {
      const scene = homeSceneFor(game.rules.edition, receipt.actor, receipt.scene)
      return scene && <section key={receipt.key} className="lw-dialogue">
        <h2>{game.rules.places.get(scene.place)?.name}</h2>
        <StandardBackdrop presentation={game.rules.edition.campaign?.presentation} place={scene.place} consumer={'home-' + scene.id} />
        {scene.lines.map((line, index) => <p key={index}>{game.words(line)}</p>)}
      </section>
    })}
  </details> : null
}

export function HomeSceneTargets({ place }: { place: string }) {
  const game = useLanternwellGame()
  if (!game?.identity) return null
  const { rules, play } = game
  const actors = rules.edition.campaign?.homeStories?.filter(({ actor }) =>
    homeStoryOptions(rules.edition, play.home, actor, true).some(row => row.scene.place === place && homeStoryNeedsVenue(row.event))) ?? []
  if (!actors.length) return null
  return <nav className="lw-action-row" aria-label="Home scenes here">
    {actors.map(({ actor }) => <Link key={actor} to={personHref(actor, '?at=' + encodeURIComponent(place))}>
      Visit {rules.people.get(actor)?.name}
    </Link>)}
  </nav>
}

export function ResidentHomeStories({ actor }: { actor: string }) {
  const game = useLanternwellGame()
  const [replay, setReplay] = useState('')
  const [params] = useSearchParams()
  if (!game) return null
  const { rules, play, pending, send } = game
  const { home } = play
  const active = home.activeStory
  const options = homeStoryOptions(rules.edition, home, actor, !!game.identity)
  const first = game.identity && !homeIntroductionComplete(home, actor) ? rules.edition.campaign?.homeStories?.find(item => item.actor === actor)?.first : undefined
  const opportunity = first && nextHomeMeeting(rules.edition, actor, first.place,
    home.turn.day + (home.turn.phase === 'night' ? 1 : 0))
  const date = opportunity ? dateOf(opportunity) : undefined
  const history = (home.storyLog ?? []).filter(entry => entry.actor === actor).reverse()
  const recorded = history.find(entry => entry.key === replay) ?? history[0]
  const replayBeats = recorded?.root ? history.filter(entry => entry.root === recorded.root).reverse() : recorded ? [recorded] : []
  return <>
    {first && date && !options.some(option => option.event === 'first') && <p className="lw-note">
      Next meeting · {rules.places.get(first.place)?.name} · {SEASON_NAMES[date.season]} {date.day}</p>}
    {isHomeParticipant(home, actor) && <span>Lantern House participant</span>}
    {home.bonds[actor]?.movedIn && <span>Lives at Lantern House</span>}
    {options.length > 0 && <div className="lw-action-row">{options.map(option => {
      const key = option.booking ?? option.scene.id
      const place = rules.places.get(option.scene.place)
      const area = place && rules.edition.areas.find(row => row.id === place.area)
      const here = game.identity && homeStoryNeedsVenue(option.event)
      const label = option.label ?? labels[option.event]
      if (here && params.get('at') !== place?.id && place && area) {
        return <Link key={key} to={areaHref(area, place.id)}>{option.event === 'first' ? 'Meet at ' + place.name : label + ' · ' + place.name}</Link>
      }
      return <button key={key} type="button" disabled={pending} onClick={() => void send({ kind: 'start-home-story',
        actor, scene: option.scene.id, day: option.day, booking: option.booking, phase: regionalPhaseKey(home.turn),
        ...(game.identity && { calendar: 1 }),
        ...(here && place && { place: place.id, atVenue: true }),
      })}>{label}</button>
    })}</div>}
    {active?.actor === actor && !isHomeDateScene(active) && <ActiveHomeStory />}
    {recorded && <details className="lw-log"><summary>Home scenes</summary>
      <label className="lw-field">Replay<select value={recorded.key} onChange={event => setReplay(event.target.value)}>
        {history.map(entry => <option key={entry.key} value={entry.key}>{labels[entry.event]} · {rules.places.get(
          homeSceneFor(rules.edition, actor, entry.scene)?.place ?? '')?.name}</option>)}
      </select></label>
      <HomeStoryLines entries={replayBeats} />
    </details>}
  </>
}
