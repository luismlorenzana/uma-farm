import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { activeNode, chapterAccess, homeStoryOptions, homeWell, type LanternwellArea, type LanternwellPlace } from '@farm/domain'
import { useLanternwellGame } from './GameContext'
import { datesHref } from './SocialPlay'
import { homeService } from './HomePlay'
import { areaHref, chapterFilter, chapterHref, chapterTitle, personHref, withHomeReturn, type CatalogIndex } from './model'

function CityBase({ area }: { area: LanternwellArea }) {
  const game = useLanternwellGame()
  const [selected, select] = useState('')
  if (!game) return null
  const { play, rules, send, pending } = game
  if (!Object.hasOwn(play.road.opened, area.id)) return <p className="lw-note">The base opens after its chapter.</p>
  const farms = rules.edition.areas.filter(item => item.kind === 'quarter')
  const farm = selected || farms[0]?.id
  const booked = play.home.orders[area.id]
  return <section className="lw-game-card">
    <strong>City base</strong>
    <span>{play.road.delivered[area.id] ?? 0} supply orders delivered</span>
    {booked ? <span>A G1 ration is due at the next Home settlement.</span>
      : <div className="lw-action-row">
        <label className="lw-field">Source farm<select value={farm} onChange={event => select(event.target.value)}>
          {farms.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <button type="button" disabled={pending || !farm}
          onClick={() => { if (farm) void send({ kind: 'order', city: area.id, farm }) }}>Book G1 ration order</button>
      </div>}
    <div className="lw-action-row"><Link to={chapterFilter('city', area.id)}>City chapters</Link>
      <Link to={homeService('visits')}>Home visits</Link></div>
  </section>
}

export function PlacePlay({ area, place, index }: {
  area: LanternwellArea; place?: LanternwellPlace; index: CatalogIndex
}) {
  const game = useLanternwellGame()
  const location = useLocation()
  if (!game) return null
  const { play, rules, send, pending } = game
  const origin = { from: location.pathname + location.search }
  const localChapters = place ? rules.edition.chapters.filter(chapter => rules.scripts.get(chapter.id)?.entry === place.id)
    .filter(chapter => chapterAccess(rules, play, chapter) !== 'Completed').slice(0, 4) : []
  const chapterLinks = localChapters.map(chapter => <Link key={chapter.id} to={chapterHref(chapter.id)} state={origin}>
    {chapterTitle(chapter, index)} · {chapterAccess(rules, play, chapter)}
  </Link>)
  if (area.kind === 'farms' && place?.kind === 'farm') {
    const quarter = rules.edition.areas.find(row => row.farm === place.id)
    if (quarter) return <div className="lw-action-row"><Link to={homeService('work', quarter.id)}>Farm work</Link>
      <Link to={homeService('stock', quarter.id)}>Farm stock</Link></div>
  }
  if (area.kind === 'house') {
    if (game.identity && !place) {
      const assembly = rules.places.get('willowmere-assembly')
      const quarter = assembly && index.areas.get(assembly.area)
      const next = rules.edition.campaign?.homeStories?.find(story =>
        homeStoryOptions(rules.edition, play.home, story.actor, true).some(option => option.event === 'first'))
      const meeting = next && rules.places.get(next.first.place)
      const meetingArea = meeting && index.areas.get(meeting.area)
      return <div className="lw-action-row">
        {assembly && quarter && <Link to={areaHref(quarter, assembly.id)}>{assembly.name}</Link>}
        {next && <Link to={meeting && meetingArea ? areaHref(meetingArea, meeting.id) : personHref(next.actor)}>
          Meet {rules.people.get(next.actor)?.name}{meeting ? ' · ' + meeting.name : ''}</Link>}
      </div>
    }
    const well = !!place && place.id === homeWell(rules.edition)?.id
    if (!well && place?.kind !== 'cafe' && !chapterLinks.length) return null
    return <div className="lw-action-row">
      {place?.kind === 'cafe' && <><Link to={homeService('work')}>Kitchen supplies</Link><Link to={withHomeReturn(homeService('calendar'), game.identity ? origin.from : undefined)}>Date nights</Link>
        {!game.identity && <Link to={datesHref(undefined, place.id)}>Dates here</Link>}
        <Link to={homeService('visits')}>Home visits</Link></>}
      {well && play.active && <Link to={chapterHref(play.active.chapter)}>Continue chapter</Link>}
      {chapterLinks}
      {well && <Link to={chapterFilter('area', 'hollow-lanternwell')}>Well chapters</Link>}
    </div>
  }
  if (area.kind === 'hollow') {
    const run = play.active
    const node = run && activeNode(rules, run)
    const front = node?.kind === 'camp' ? rules.scripts.get(run!.chapter)?.nodes.find(step => step.id === node.next) : node
    const breach = front?.kind === 'encounter' ? index.places.get(front.place) : undefined
    return <div className="lw-action-row">
      {run && breach?.area === area.id && (!place || place.id === breach.id) ?
        <Link to={chapterHref(run.chapter)}>Continue Hollow</Link> :
        <Link to={chapterFilter('area', area.id)}>Breach chapters</Link>}
    </div>
  }
  if (area.kind !== 'city') return chapterLinks.length ? <div className="lw-action-row">{chapterLinks}</div> : null
  const arrival = rules.edition.places.find(row => row.area === area.id && row.kind === 'station')
  const stop = place ?? arrival
  const checkpoint = stop && play.road.stop === stop.id
  return <>
    <div className="lw-action-row">
      {stop && <button type="button" disabled={pending || checkpoint}
        onClick={() => void send({ kind: 'travel', place: stop.id })}>{checkpoint ? 'Road checkpoint' : place ? 'Check in here' : 'Arrive by rail'}</button>}
      {chapterLinks}
      <Link to={chapterFilter('city', area.id)} state={origin}>City chapters</Link>
      {!place && Object.hasOwn(play.road.opened, area.id) && rules.edition.places.filter(row => row.area === area.id && row.kind === 'base')
        .map(base => <Link key={base.id} to={areaHref(area, base.id)}>Open base</Link>)}
    </div>
    {place?.kind === 'base' && <CityBase area={area} />}
  </>
}
