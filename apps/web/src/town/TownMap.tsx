import { TOWN_DISTRICTS, type TownDistrict } from '@farm/domain'
import { ActorLayer } from '../hd2d/ActorLayer'
import type { ActorRoute } from '../hd2d/actor-route'
import type { LocationView } from './town-view'
import townArt from './art/town.jpg'
import plazaArt from './art/plaza.jpg'
import marketArt from './art/market.jpg'
import libraryArt from './art/library.jpg'
import harbourArt from './art/harbour.jpg'
import workshopArt from './art/workshop.jpg'
import hilltopArt from './art/hilltop.jpg'
import './town-map.css'

type Footprint = readonly [left: number, top: number, width: number, height: number]
const districtArt = { plaza: plazaArt, market: marketArt, library: libraryArt, harbour: harbourArt, workshop: workshopArt, hilltop: hilltopArt }
const districts: Record<TownDistrict['id'], Footprint> = {
  hilltop: [31, 3, 41, 25],
  workshop: [4, 30, 33, 24],
  plaza: [38, 28, 25, 29],
  library: [68, 25, 31, 27],
  market: [18, 57, 38, 22],
  harbour: [62, 53, 36, 30],
}
const buildings: Record<TownDistrict['places'][number], Footprint> = {
  mayor: [3, 8, 28, 34],
  'estate-office': [36, 10, 28, 33],
  'little-studio': [68, 12, 30, 31],
  plaza: [28, 48, 26, 28],
  market: [3, 17, 42, 25],
  store: [56, 12, 41, 31],
  'laurel-bakery': [4, 48, 40, 36],
  'mejiro-salon': [58, 50, 38, 34],
  library: [3, 13, 44, 54],
  cafe: [58, 22, 40, 47],
  harbour: [53, 44, 44, 32],
  'harbour-inn': [8, 19, 37, 43],
  smith: [1, 25, 30, 38],
  'espoir-garage': [34, 28, 33, 34],
  rancher: [70, 26, 29, 40],
  track: [3, 38, 42, 29],
  expeditions: [61, 25, 35, 30],
}

interface Target {
  id: string
  label: string
  at: Footprint
  count?: number
}

export function TownMap({ district, views, onDistrict, onGo, nameOf, onPerson }: {
  district: TownDistrict | undefined
  views: readonly LocationView[]
  onDistrict(id: string): void
  onGo(id: string): void
  nameOf(id: string): string
  onPerson(id: string, place: string): void
}) {
  const targets: Target[] = district ? district.places.flatMap(id => {
    const location = views.find(view => view.loc.id === id)
    return location ? [{ id, label: location.loc.name.replace(/^The /, ''), at: buildings[id], count: location.here.length }] : []
  }) : TOWN_DISTRICTS.map(({ id, label }) => ({ id, label, at: districts[id] }))
  const residents = new Map<string, string>()
  const actors: (ActorRoute & { name: string; anchor: string })[] = targets.flatMap(({ id, at: [left, top, width, height] }) =>
    district ? (views.find(row => row.loc.id === id)?.here ?? []).slice(0, 2).flatMap((actor, index) => {
      if (residents.has(actor)) return []
      residents.set(actor, id)
      const x = (left + width * (.29 + .45 * index)) / 100
      const y = Math.min(.95, (top + height + 8) / 100)
      return [{ id: actor, name: nameOf(actor), anchor: id + '-entrance-' + (index + 1),
        start: [x + (index ? .10 : -.10), y + .01], stop: [x, y] }]
    }) : [])
  const art = district ? districtArt[district.id] : townArt
  return <nav aria-label={district?.label ?? 'Town districts'} className="town-art-frame" data-town-map>
    <img className="town-art-surround" src={art} alt="" draggable={false} />
    <div className="town-art" data-town-district={district?.id ?? 'overview'}>
      <img src={art} alt="" width={1080} height={720} draggable={false} />
      {targets.map(({ id, label, at:[left,top,width,height], count }) => <button key={id} type="button" className="town-art-target"
        style={{ left:left+'%', top:top+'%', width:width+'%', height:height+'%' }}
        onClick={()=>district ? onGo(id) : onDistrict(id)} data-district={district ? undefined : id}
        data-location={district ? id : undefined} data-here-count={count}>
        <span>{label}{!!count && <b aria-label={count+' here'}>{count}</b>}</span>
      </button>)}
      {actors.length > 0 && <ActorLayer actors={actors} outfit="spring" consumer="town" height={36} oneWay
        onActivate={actor => { const place = residents.get(actor); if (place) onPerson(actor, place) }} />}
    </div>
  </nav>
}
