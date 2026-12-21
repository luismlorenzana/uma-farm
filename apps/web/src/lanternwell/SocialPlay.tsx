import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { BOND_RANKS, bondReadiness, canCancelHomeDate, dateBookingKey, dateBookingReason, dateOf, dateStartReason, freeLot, homeDateScript,
  homeDateScenes, homeDateScripts, homeDateStoryFor, homeSceneFor, homeStoryBooking, selectedHomeDateReason, regionalPhaseKey, SEASON_NAMES, type DateBeat, type DateBooking, type FarmBaseOutfit, type HomeBond, type LanternwellPerson } from '@farm/domain'
import { readCalendarArt, useCalendarSplash } from '../dialogue/calendar-presentation'
import { HomePresence } from './HomePresence'
import { ActiveHomeStory, HomeStoryLines } from './HomeStoryPlay'
import { useLanternwellGame } from './GameContext'
import { seasonalPortrait, StandardBackdrop, StandardPortrait } from './Presentation'
import { areaHref, homeOrigin, personHref, tabHref, withHomeReturn } from './model'

export const calendarHref = tabHref('home') + '?service=calendar'
export const datesHref = (actor?: string, place?: string) => tabHref('home') + '?service=dates' +
  (actor ? '&actor=' + encodeURIComponent(actor) : '') + (place ? '&place=' + encodeURIComponent(place) : '')

export function DatesPicker({ actor, place }: { actor?: string; place?: string }) {
  const game = useLanternwellGame()
  const location = useLocation()
  const navigate = useNavigate()
  const [partner, setPartner] = useState(actor ?? '')
  const [venue, setVenue] = useState(place ?? '')
  if (!game) return null
  const { play, rules, pending, send } = game
  const { home } = play
  const dates = rules.edition.campaign?.dates ?? []
  const calendar = withHomeReturn(calendarHref, game.identity ? homeOrigin(location.pathname + location.search, rules.edition)?.href : undefined)
  const partners = rules.edition.people.filter(person => dates.some(date => date.actor === person.id))
  const places = rules.edition.places.filter(row => dates.some(date => date.place === row.id && (!partner || date.actor === partner)))
  const routes = partner || venue ? dates.filter(date => (!partner || date.actor === partner) && (!venue || date.place === venue)) : []
  return <section className="lw-board-section" aria-label="Dates">
    {home.activeDate && <Link className="lw-inline" to={calendar}>Resume date</Link>}
    <div className="lw-action-row">
      <label className="lw-field">Partner<select value={partner} onChange={event => { setPartner(event.target.value); setVenue('') }}>
        <option value="">All partners</option>
        {partners.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
      </select></label>
      <label className="lw-field">Venue<select value={venue} onChange={event => setVenue(event.target.value)}>
        <option value="">All venues</option>
        {places.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select></label>
    </div>
    {!routes.length && <p className="lw-note">{partner || venue ? 'No released dates for this selection.' : 'Choose a partner or venue.'}</p>}
    <div className="lw-game-grid">{routes.map(date => {
      const scene = homeDateStoryFor(rules.edition, { actor: date.actor, place: date.place, route: date.id, day: home.turn.day })?.invitation.id
      const canon = rules.family === 'canon'
      const daily = canon && !!date.daily
      const reason = selectedHomeDateReason(rules.edition, home, date.actor, date.id, canon, daily)
      const canBookTonight = daily && date.daily === 'evening' && !home.activeStory && !home.activeDate &&
        !dateBookingReason(rules.edition, home, date.actor, home.turn.day, date.id, canon, true)
      const label = date.label ?? rules.places.get(date.place)?.name ?? 'Date night'
      return <article className="lw-game-card" key={date.actor + '/' + (date.id ?? '')} data-lw-date-route={date.id}>
        <strong>{label}</strong>
        <span>{rules.people.get(date.actor)?.name} · {rules.places.get(date.place)?.name}</span>
        <span>{reason ?? '1 Home action when the date ends'}</span>
        {scene && <StartDateButton calendar={calendar} disabled={pending || !!reason} label={label} onStart={async () => send({
          kind: 'choose-home-date', actor: date.actor, route: date.id, place: date.place, scene,
          instance: (home.dateSerial ?? 0) + 1, phase: regionalPhaseKey(home.turn), visuals: (await readCalendarArt())?.revision ?? 'base',
          ...(daily && { calendar: 2 }),
        })} />}
        {canBookTonight && <button type="button" disabled={pending} onClick={() => void send({
          kind: 'book-date', actor: date.actor, route: date.id, day: home.turn.day, phase: regionalPhaseKey(home.turn),
          calendar: 2, reservation: (home.dateSerial ?? 0) + 1,
        }).then(ok => { if (ok) navigate(calendar) })}>Book tonight</button>}
      </article>
    })}</div>
  </section>
}

function StartDateButton({ calendar, disabled, label, onStart }: { calendar: string; disabled: boolean; label: string; onStart: () => Promise<boolean> }) {
  const navigate = useNavigate()
  return <button type="button" disabled={disabled} aria-label={'Start date: ' + label}
    onClick={() => void onStart().then(ok => { if (ok) navigate(calendar) })}>Start date</button>
}

function dateLabel(day: number) {
  const date = dateOf(day)
  return SEASON_NAMES[date.season] + ' ' + date.day + ', Year ' + date.year
}

export function SparkPanel({ person, bond, available, base, authoredVisit, mealScene }: {
  person: LanternwellPerson; bond: HomeBond; available: boolean; base?: string; authoredVisit: boolean; mealScene?: string
}) {
  const game = useLanternwellGame()
  const location = useLocation()
  const [day, setDay] = useState<number>()
  const [dateSelection, setDateSelection] = useState<{ actor: string; route?: string }>()
  const [mealId, setMealId] = useState('')
  if (!game) return null
  const { play, rules, send, pending } = game
  const home = play.home
  const phase = regionalPhaseKey(home.turn)
  const ready = bondReadiness(bond)
  const fighter = [...rules.scripts.values()].some(script => script.nodes.some(node =>
    node.kind === 'encounter' && node.fighters.some(row => row.id === person.id)))
  const perks = rules.edition.campaign?.perks?.find(item => item.actor === person.id)?.lines
  const ranks = ready.rank ? BOND_RANKS.slice(0, BOND_RANKS.indexOf(ready.rank) + 1) : []
  const rations = Object.values(home.lots).filter(lot => lot.item === 'ration' && freeLot(lot) > 0)
  const meal = rations.find(lot => lot.id === mealId) ?? rations[0]
  const nights = Array.from({ length: 7 }, (_, index) => home.turn.day + index)
  const routes = homeDateScripts(rules.edition, person.id)
  const availableRoutes = routes.flatMap(route => {
    const canon = rules.family === 'canon'
    const nightsForRoute = nights.filter(night => !dateBookingReason(rules.edition, home, person.id, night, route.id, canon, canon && !!route.daily))
    return nightsForRoute.length ? [{ route, nights: nightsForRoute }] : []
  })
  const routeId = dateSelection?.actor === person.id ? dateSelection.route : undefined
  const selectedRoute = availableRoutes.find(row => row.route.id === routeId) ?? availableRoutes[0]
  const free = selectedRoute?.nights ?? []
  const date = day && free.includes(day) ? day : free[0]
  const from = game.identity ? homeOrigin(location.pathname + location.search, rules.edition)?.href : undefined
  const booking = Object.values(home.dates ?? {}).find(row => row.actor === person.id && row.instance === undefined && row.day >= home.turn.day && !row.result)
  return <>
    <StandardPortrait presentation={rules.edition.campaign?.presentation} actor={person.id}
      outfit={seasonalPortrait(home.turn.day)} consumer={'profile-' + person.id} />
    <span>Spark {ready.spark}/100 · {ready.rank ? ready.rank + ' bond' : 'New bond'} · {ready.cost ? 'Bond charged' : 'Base readiness'}</span>
    {fighter && ready.cost > 0 && <span>Next front · +{ready.hp} HP · +{ready.guard} Guard{ready.rank === 'top' && ' · Duo Bloom'}</span>}
    {perks && ranks.length > 0 && <details className="lw-log"><summary>Bond perks</summary>
      {ranks.map(rank => <p key={rank}>{game.words(perks[rank])}</p>)}</details>}
    {rations.length > 0 && (!authoredVisit || mealScene) && <div className="lw-action-row">
      <label className="lw-field">Meal lot<select value={meal?.id} onChange={event => setMealId(event.target.value)}>
        {rations.map(lot => <option key={lot.id} value={lot.id}>
          {rules.edition.areas.find(area => area.id === lot.farm)?.name ?? lot.farm} · G{lot.grade} · {freeLot(lot)} free
        </option>)}
      </select></label>
      <button disabled={!available || !meal || !!home.activeDate || !!home.activeStory} type="button"
        onClick={() => { if (meal) void send(authoredVisit && mealScene ?
          { kind: 'start-home-story', phase, actor: person.id, meal: meal.id, scene: mealScene } :
          { kind: 'spark-visit', phase, actor: person.id, meal: meal.id, base }) }}>Share meal</button>
    </div>}
    {person.romance && <Link className="lw-inline" to={withHomeReturn(datesHref(person.id), from)}>Dates</Link>}
    {booking && <Link className="lw-inline" to={withHomeReturn(calendarHref, from)}>Date booked · {dateLabel(booking.day)}</Link>}
    {person.romance && selectedRoute && date !== undefined && <div className="lw-action-row">
      {availableRoutes.length > 1 && <label className="lw-field">Date plan
        <select value={selectedRoute.route.id ?? ''} onChange={event => setDateSelection({ actor: person.id, route: event.target.value || undefined })}>
          {availableRoutes.map(({ route }) => <option key={route.id ?? 'default'} value={route.id ?? ''}>
            {route.label ?? rules.places.get(route.place)?.name ?? 'Date night'}
          </option>)}
        </select>
      </label>}
      <label className="lw-field">Date night<select value={date} onChange={event => setDay(Number(event.target.value))}>
        {free.map(night => <option key={night} value={night}>{dateLabel(night)}</option>)}
      </select></label>
      <button type="button" disabled={pending}
        onClick={() => void send({ kind: 'book-date', actor: person.id, day: date, phase,
          ...(selectedRoute.route.id !== undefined && { route: selectedRoute.route.id }),
          ...(rules.family === 'canon' && selectedRoute.route.daily && { calendar: 2, reservation: (home.dateSerial ?? 0) + 1 }),
        })}>Book date night</button>
    </div>}
    {person.romance && bond.romance > 0 && !booking && !free.length &&
      <span>{dateBookingReason(rules.edition, home, person.id, home.turn.day + 1, routes[0]?.id, rules.family === 'canon')}</span>}
  </>
}

function DateVisual({ booking, beat, homeScene }: { booking: DateBooking; beat: DateBeat; homeScene?: string }) {
  const game = useLanternwellGame()
  const edition = game?.rules.edition
  const presentation = edition?.campaign?.presentation
  const { actor, day, route, place } = booking
  const splash = useCalendarSplash(game && homeScene ? { mode: 'lanternwell', release: game.release, dateId: route ?? homeScene,
    venueId: place, sceneId: homeScene, cueId: beat, participantIds: [actor] } : undefined, booking.visuals)
  if (!edition) return null
  const visual = presentation?.dates.find(binding => binding.actor === actor && binding.route === route && binding.beat === beat)
  const portrait = presentation?.homeScenes?.find(row => row.scene === homeScene) ?? visual
  const outfit: FarmBaseOutfit | undefined = portrait?.outfit ?? (portrait?.expression ? undefined : seasonalPortrait(day))
  const scenePlace = route !== undefined && homeScene ? homeSceneFor(edition, actor, homeScene)?.place : undefined
  return <div className="lw-scene-visuals">
    {splash ? <img className="lw-scene-plate" src={splash.url} alt="" data-lw-date-splash={beat} /> :
      <div className="relative">
        <StandardBackdrop presentation={presentation} place={visual?.place ?? scenePlace ?? place} plate={visual?.plate}
          consumer={'date-' + beat} />
        <HomePresence place={scenePlace ?? place} dateActor={actor} dateOutfit={outfit ?? seasonalPortrait(day)} />
      </div>}
    <StandardPortrait dialogue visualRevision={booking.visuals} presentation={presentation} actor={actor} outfit={outfit} expression={portrait?.expression} consumer={'date-' + beat + '-portrait'} />
  </div>
}

export function DateNights({ seasonStart }: { seasonStart: number }) {
  const game = useLanternwellGame()
  const [replay, setReplay] = useState('')
  if (!game) return null
  const { play, rules, pending, send } = game
  const entries = Object.values(play.home.dates ?? {})
  if (!entries.length) return null
  const active = play.home.activeDate
  const upcoming = entries.filter(row => !row.result && row.day >= play.home.turn.day).sort((a, b) => a.day - b.day)
  const history = entries.filter(row => (row.result || row.day < play.home.turn.day) && row.day >= seasonStart && row.day < seasonStart + 30)
    .sort((a, b) => b.day - a.day)
  return <section className="lw-board-section" aria-label="Date nights">
    <h2>Date nights</h2>
    <div className="lw-game-grid">{[...upcoming, ...history].map(booking => {
      const key = dateBookingKey(booking)
      const person = rules.people.get(booking.actor)
      const script = homeDateScript(rules.edition, booking.actor, booking.route)
      const place = rules.places.get(booking.place)
      const area = place && rules.edition.areas.find(row => row.id === place.area)
      const reason = dateStartReason(play.home, booking)
      const reservation = booking.reservation
      const story = homeDateStoryFor(rules.edition, booking)
      const run = play.home.activeStory
      const opened = run && homeStoryBooking(run) === key &&
        (run.event === 'invitation' || run.event === 'stay' || run.event === 'decline') ? run : undefined
      const dateScenes = story && new Set(homeDateScenes({ invitation: story.invitation, stay: story.stay, decline: story.decline }).map(scene => scene.id))
      const recorded = (play.home.storyLog ?? []).filter(entry => homeStoryBooking(entry) === key &&
        (entry.event === 'invitation' || entry.event === 'stay' || entry.event === 'decline' ||
          (entry.event === 'decision' && dateScenes?.has(entry.scene))))
      return <article key={key} className="lw-game-card">
        <strong>{person?.name} · {dateLabel(booking.day)}</strong>
        {script?.label && <span>{script.label}</span>}
        <span>{booking.result === 'accepted' ? 'Date shared' : booking.result === 'declined' ? 'Declined' :
          booking.day < play.home.turn.day ? 'Missed' : booking.instance === undefined ? 'Booked' : 'In progress'}</span>
        <div className="lw-action-row">
          <Link to={personHref(booking.actor)}>Profile</Link>
          {place && area && <Link to={areaHref(area, place.id)}>{place.name}</Link>}
          {booking.instance === undefined && !booking.result && booking.day >= play.home.turn.day && active !== key &&
            <button type="button" disabled={pending || !!reason || !!run} onClick={() => void send(story ?
              { kind: 'start-home-story', actor: booking.actor, day: booking.day, scene: story.invitation.id,
                phase: regionalPhaseKey(play.home.turn), ...(game.identity && { calendar: 1 }) } :
              { kind: 'start-date', actor: booking.actor, day: booking.day, phase: regionalPhaseKey(play.home.turn) })}>Attend date</button>}
          {game.identity && reservation !== undefined && canCancelHomeDate(play.home, booking) &&
            <button type="button" disabled={pending} onClick={() => void send({ kind: 'cancel-date', actor: booking.actor,
              reservation, day: booking.day, phase: regionalPhaseKey(play.home.turn) })}>Cancel reservation</button>}
          {booking.result && !opened && <button type="button" onClick={() => setReplay(replay === key ? '' : key)}>Replay date</button>}
        </div>
        {opened && <ActiveHomeStory visual={<DateVisual booking={booking} homeScene={opened.scene}
          beat={opened.event === 'stay' ? 'accept' : opened.event === 'decline' ? 'decline' : 'invitation'} />} />}
        {active === key && script && !opened && <div className="lw-dialogue">
          <DateVisual booking={booking} beat="invitation" />
          <p>{game.words(script.invitation)}</p>
          <div className="lw-action-row">{(['accept', 'decline'] as const).map(answer => <button key={answer} type="button"
            disabled={pending} onClick={() => { void send({ kind: 'answer-date', actor: booking.actor, day: booking.day, answer })
              .then(ok => { if (ok) setReplay(key) }) }}>{answer === 'accept' ? 'Yes' : 'Not tonight'}</button>)}</div>
        </div>}
        {replay === key && script && booking.result && <div className="lw-dialogue">
          <DateVisual booking={booking} beat={booking.result === 'accepted' ? 'accept' : 'decline'}
            homeScene={recorded.find(entry => entry.event === (booking.result === 'accepted' ? 'stay' : 'decline'))?.scene} />
          {recorded.length ? <HomeStoryLines entries={recorded} /> :
            <><p>{game.words(script.invitation)}</p><p>{game.words(booking.result === 'accepted' ? script.accept : script.decline)}</p></>}
        </div>}
      </article>
    })}</div>
  </section>
}
