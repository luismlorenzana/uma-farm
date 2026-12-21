import { activeQuarter, dateOf, homeIntroductionComplete, homeScheduledPlace, homeStoryOptions, isHomeParticipant, type FarmBaseOutfit, type LanternwellEdition, type LanternwellHome } from '@farm/domain'
import { Link, useNavigate } from 'react-router'
import { ActorLayer } from '../hd2d/ActorLayer'
import type { FootPoint } from '../hd2d/actor-route'
import { useLanternwellGame } from './GameContext'
import { personHref } from './model'
import { seasonalPortrait } from './Presentation'

const farmFeet: readonly FootPoint[] = [[.24, .83], [.46, .77], [.68, .84], [.83, .78]]
const hubFeet: readonly FootPoint[] = [[.25, .81], [.46, .76], [.65, .79], [.83, .83]]
const meetingKinds = ['plaza', 'cafe', 'venue', 'work', 'shop']

export function lanternwellPresence(edition: LanternwellEdition, home: LanternwellHome, placeId: string, dateActor?: string, canon = false) {
  const place = edition.places.find(row => row.id === placeId)
  const area = edition.areas.find(row => row.id === place?.area)
  if (!area || !place || area.kind === 'city' || area.kind === 'hollow') return []
  const quarter = activeQuarter(edition, home.turn)
  const farm = edition.areas.find(row => row.id === quarter)?.farm
  const hub = edition.places.find(row => row.area === quarter && meetingKinds.includes(row.kind)) ??
    edition.places.find(row => row.area === quarter && row.kind !== 'home' && row.kind !== 'room')
  const commons = edition.places.find(row => row.area === area.id && row.kind === 'cafe')
  const atFarm = place.id === farm
  const people = edition.people.filter(person => {
    if (dateActor) return person.id === dateActor
    if (home.turn.phase === 'night') return area.kind === 'house' && commons?.id === placeId &&
      (isHomeParticipant(home, person.id) || (home.bonds[person.id]?.spouse ?? 0) > 0)
    if (canon && !homeIntroductionComplete(home, person.id)) {
      return homeStoryOptions(edition, home, person.id, true).some(option => option.event === 'first' && option.scene.place === placeId)
    }
    if (person.quarter !== quarter) return false
    if (canon && !atFarm) return homeScheduledPlace(edition, person.id, home.turn.day) === place.id
    return atFarm ? isHomeParticipant(home, person.id) && home.turn.phase === 'morning'
      : place.id === hub?.id && (home.turn.phase !== 'morning' || !isHomeParticipant(home, person.id))
  })
  const feet = atFarm ? farmFeet : hubFeet
  return people.map((person, index) => {
    const stop = feet[index]
    return { id: person.id, name: person.name, ...(stop && { stop,
      start: atFarm ? [stop[0] - .12, stop[1] + .012] as const : stop,
      anchor: place.id + '-feet-' + (index + 1) }) }
  })
}

export function HomePresence({ place, dateActor, dateOutfit }: { place: string; dateActor?: string; dateOutfit?: FarmBaseOutfit }) {
  const game = useLanternwellGame()
  const navigate = useNavigate()
  if (!game) return null
  const { release, rules, play } = game
  const people = lanternwellPresence(rules.edition, play.home, place, dateActor, !!game.identity)
  if (!people.length) return null
  const actors = people.flatMap(({ start, stop, ...person }) => start && stop ? [{ ...person, start, stop }] : [])
  const farm = rules.places.get(place)?.kind === 'farm'
  const visit = (actor: string) => personHref(actor, game.identity ? '?at=' + encodeURIComponent(place) : '')
  return <>
    <ActorLayer actors={actors} scope={{ mode: 'lanternwell', release }} consumer={dateActor ? 'date' : farm ? 'field' : 'town'}
      season={dateOf(play.home.turn.day).season} oneWay outfit={dateOutfit ?? (farm ? 'farm-work' : seasonalPortrait(play.home.turn.day))}
      onActivate={actor => navigate(visit(actor))} />
    {!dateActor && <nav aria-label={game?.identity ? 'Heroines here' : 'People here'} className="absolute inset-x-2 top-1 right-2 flex flex-wrap gap-2">
      {people.map(person => <Link className="lw-inline min-h-11" key={person.id} to={visit(person.id)}>{person.name}</Link>)}
    </nav>}
  </>
}
