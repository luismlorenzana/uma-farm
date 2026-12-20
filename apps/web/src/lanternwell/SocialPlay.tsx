import { useState } from 'react'
import { Link } from 'react-router'
import { BOND_RANKS, bondReadiness, dateBookingReason, dateKey, dateOf, dateStartReason, freeLot, homeDateScript,
  regionalPhaseKey, SEASON_NAMES, storyFor, type DateBeat, type FarmBaseOutfit, type HomeBond, type LanternwellPerson } from '@farm/domain'
import { ActiveHomeStory, HomeStoryLines } from './HomeStoryPlay'
import { useLanternwellGame } from './GameContext'
import { placePlate, seasonalPortrait, StandardPicture, StandardPortrait } from './Presentation'
import { areaHref, personHref, tabHref } from './model'

export const calendarHref = tabHref('home') + '?service=calendar'

function dateLabel(day: number) {
  const date = dateOf(day)
  return SEASON_NAMES[date.season] + ' ' + date.day + ', Year ' + date.year
}

export function SparkPanel({ person, bond, available, base, authoredVisit, mealScene }: {
  person: LanternwellPerson; bond: HomeBond; available: boolean; base?: string; authoredVisit: boolean; mealScene?: string
}) {
  const game = useLanternwellGame()
  const [day, setDay] = useState<number>()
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
  const free = nights.filter(night => !dateBookingReason(rules.edition, home, person.id, night))
  const date = day && free.includes(day) ? day : free[0]
  const booking = Object.values(home.dates ?? {}).find(row => row.actor === person.id && row.day >= home.turn.day && !row.result)
  return <>
    <StandardPortrait presentation={rules.edition.campaign?.presentation} actor={person.id}
      outfit={seasonalPortrait(home.turn.day)} consumer={'profile-' + person.id} />
    <span>Spark {ready.spark}/100 · {ready.rank ? ready.rank + ' bond' : 'New bond'} · {ready.cost ? 'Bond charged' : 'Base readiness'}</span>
    {fighter && ready.cost > 0 && <span>Next front · +{ready.hp} HP · +{ready.guard} Guard{ready.rank === 'top' && ' · Duo Bloom'}</span>}
    {perks && ranks.length > 0 && <details className="lw-log"><summary>Bond perks</summary>
      {ranks.map(rank => <p key={rank}>{perks[rank]}</p>)}</details>}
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
    {booking && <Link className="lw-inline" to={calendarHref}>Date booked · {dateLabel(booking.day)}</Link>}
    {person.romance && date !== undefined && <div className="lw-action-row">
      <label className="lw-field">Date night<select value={date} onChange={event => setDay(Number(event.target.value))}>
        {free.map(night => <option key={night} value={night}>{dateLabel(night)}</option>)}
      </select></label>
      <button type="button" disabled={pending}
        onClick={() => void send({ kind: 'book-date', actor: person.id, day: date, phase })}>Book date night</button>
    </div>}
    {person.romance && bond.romance > 0 && !booking && !free.length &&
      <span>{dateBookingReason(rules.edition, home, person.id, home.turn.day + 1)}</span>}
  </>
}

function DateVisual({ actor, beat, bookedPlace, day, homeScene }: {
  actor: string; beat: DateBeat; bookedPlace: string; day: number; homeScene?: string
}) {
  const presentation = useLanternwellGame()?.rules.edition.campaign?.presentation
  if (!presentation) return null
  const visual = presentation.dates.find(binding => binding.actor === actor && binding.beat === beat)
  const portrait = presentation.homeScenes?.find(row => row.scene === homeScene) ?? visual
  const outfit: FarmBaseOutfit | undefined = portrait?.outfit ?? (portrait?.expression ? undefined : seasonalPortrait(day))
  const plate = visual?.plate ?? placePlate(presentation, visual?.place ?? bookedPlace)
  return <div className="lw-scene-visuals">
    <StandardPicture presentation={presentation} asset={plate} className="lw-scene-plate" consumer={'date-' + beat}
      fallback={<span className="lw-schematic-plate" data-lw-fallback={'date-' + beat} />} />
    <StandardPortrait presentation={presentation} actor={actor} outfit={outfit} expression={portrait?.expression} consumer={'date-' + beat + '-portrait'} />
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
      const key = dateKey(booking.actor, booking.day)
      const person = rules.people.get(booking.actor)
      const script = homeDateScript(rules.edition, booking.actor)
      const place = rules.places.get(booking.place)
      const area = place && rules.edition.areas.find(row => row.id === place.area)
      const reason = dateStartReason(play.home, booking)
      const story = storyFor(rules.edition, booking.actor)?.date
      const run = play.home.activeStory
      const opened = run?.actor === booking.actor && run.day === booking.day &&
        (run.event === 'invitation' || run.event === 'stay' || run.event === 'decline') ? run : undefined
      const recorded = (play.home.storyLog ?? []).filter(entry => entry.actor === booking.actor && entry.day === booking.day &&
        (entry.event === 'invitation' || entry.event === 'stay' || entry.event === 'decline'))
      return <article key={key} className="lw-game-card">
        <strong>{person?.name} · {dateLabel(booking.day)}</strong>
        <span>{booking.result === 'accepted' ? 'Date shared' : booking.result === 'declined' ? 'Declined' :
          booking.day < play.home.turn.day ? 'Missed' : 'Booked'}</span>
        <div className="lw-action-row">
          <Link to={personHref(booking.actor)}>Profile</Link>
          {place && area && <Link to={areaHref(area, place.id)}>{place.name}</Link>}
          {!booking.result && booking.day >= play.home.turn.day && active !== key &&
            <button type="button" disabled={pending || !!reason || !!run} onClick={() => void send(story ?
              { kind: 'start-home-story', actor: booking.actor, day: booking.day, scene: story.invitation.id, phase: regionalPhaseKey(play.home.turn) } :
              { kind: 'start-date', actor: booking.actor, day: booking.day, phase: regionalPhaseKey(play.home.turn) })}>Attend date</button>}
          {booking.result && !opened && <button type="button" onClick={() => setReplay(replay === key ? '' : key)}>Replay date</button>}
        </div>
        {opened && <ActiveHomeStory visual={<DateVisual actor={booking.actor} bookedPlace={booking.place} day={booking.day} homeScene={opened.scene}
          beat={opened.event === 'stay' ? 'accept' : opened.event === 'decline' ? 'decline' : 'invitation'} />} />}
        {active === key && script && !opened && <div className="lw-dialogue">
          <DateVisual actor={booking.actor} beat="invitation" bookedPlace={booking.place} day={booking.day} />
          <p>{script.invitation}</p>
          <div className="lw-action-row">{(['accept', 'decline'] as const).map(answer => <button key={answer} type="button"
            disabled={pending} onClick={() => { void send({ kind: 'answer-date', actor: booking.actor, day: booking.day, answer })
              .then(ok => { if (ok) setReplay(key) }) }}>{answer === 'accept' ? 'Yes' : 'Not tonight'}</button>)}</div>
        </div>}
        {replay === key && script && booking.result && <div className="lw-dialogue">
          <DateVisual actor={booking.actor} beat={booking.result === 'accepted' ? 'accept' : 'decline'} bookedPlace={booking.place} day={booking.day}
            homeScene={recorded.find(entry => entry.event === (booking.result === 'accepted' ? 'stay' : 'decline'))?.scene} />
          {recorded.length ? <HomeStoryLines entries={recorded} /> :
            <><p>{script.invitation}</p><p>{booking.result === 'accepted' ? script.accept : script.decline}</p></>}
        </div>}
      </article>
    })}</div>
  </section>
}
