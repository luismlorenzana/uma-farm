import { useEffect, useRef, type CSSProperties } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { roadCityReleased, type LanternwellArea, type LanternwellAreaMap, type LanternwellCatalog, type LanternwellPlace } from '@farm/domain'
import { areaHref, chapterFilter, cityGroups, currentCity, isHomeArea, peopleFilter, tabHref, withHomeReturn, type CatalogIndex, type MapTab, type PlaceGroup } from './model'

import { useLanternwellGame } from './GameContext'
import { placePlate, StandardPicture } from './Presentation'
import { HomeSceneTargets } from './HomeStoryPlay'
import { HomePresence } from './HomePresence'
import { PlacePlay } from './PlacePlay'
import { datesHref } from './SocialPlay'

export type RenderMode = 'balanced' | 'saver'
interface Stop { id: string; name: string; to: string; detail?: string; state?: { from: string } }
interface MapPanel { stops: Stop[]; tone: string; network?: boolean; mode: RenderMode; name: string }

const POINTS = [
  [0.5, 0.47], [0.21, 0.23], [0.51, 0.13], [0.81, 0.23],
  [0.86, 0.64], [0.57, 0.80], [0.23, 0.76], [0.14, 0.48],
] as const

type Point = readonly [number, number]
const CITY_POINTS: Record<string, readonly Point[]> = {
  silverbank: [[.24, .72], [.72, .18], [.48, .55], [.82, .65], [.42, .19]],
  amberdune: [[.18, .65], [.42, .26], [.74, .49], [.79, .78], [.52, .73]],
  fernbrook: [[.27, .27], [.22, .72], [.73, .28], [.67, .74], [.50, .49]],
  whitepeak: [[.20, .55], [.46, .24], [.57, .75], [.83, .22], [.83, .63]],
  harbourlight: [[.24, .76], [.38, .40], [.74, .25], [.80, .74], [.48, .66]],
}

const PALETTE: Record<string, readonly [sky: string, ground: string, line: string, feature: string]> = {
  home: ['#2d5352', '#203c36', '#75a493', '#bdd69e'],
  road: ['#254652', '#19303c', '#70a6a1', '#dfca89'],
  silverbank: ['#425963', '#283940', '#94b3b8', '#dfae72'],
  amberdune: ['#6b4b49', '#3f303e', '#bc8d77', '#f1c47a'],
  fernbrook: ['#486947', '#243e37', '#8cb78b', '#cbd890'],
  whitepeak: ['#45616c', '#273b52', '#95b7ca', '#e1e9e8'],
  harbourlight: ['#27616f', '#19374f', '#6bbfc5', '#ffda8b'],
  hollow: ['#5d476b', '#272640', '#a080bf', '#e1b4fa'],
}

function paintAtlas(canvas: HTMLCanvasElement, points: readonly Point[], tone: string, mode: RenderMode) {
  const { width, height } = canvas.getBoundingClientRect()
  const ctx = canvas.getContext('2d')
  if (!width || !height || !ctx) return
  const scale = mode === 'saver' ? 1 : Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(height * scale)
  ctx.scale(scale, scale)
  const [sky, ground, line, feature] = PALETTE[tone] ?? PALETTE.road!
  const wash = ctx.createLinearGradient(0, 0, width * 0.3, height)
  wash.addColorStop(0, sky)
  wash.addColorStop(1, ground)
  ctx.fillStyle = wash
  ctx.fillRect(0, 0, width, height)

  ctx.lineWidth = 1
  ctx.strokeStyle = line
  ctx.globalAlpha = 0.30
  const contours = mode === 'saver' ? 4 : 11
  for (let i = 0; i < contours; i++) {
    const y = height * (i + 1) / (contours + 2)
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.bezierCurveTo(width * 0.23, y + height * 0.24, width * 0.54, y - height * 0.36, width, y + height * 0.10)
    ctx.stroke()
  }

  ctx.globalAlpha = 0.28
  ctx.fillStyle = feature
  for (let i = 0; i < 9; i++) {
    const x = i * width / 8
    const y = height * (0.44 + (i % 3) * 0.065)
    const size = 10 + (i % 4) * 9
    ctx.beginPath()
    ctx.moveTo(x - size, height)
    ctx.lineTo(x - size, y + size)
    if (tone === 'silverbank' || tone === 'amberdune') {
      ctx.lineTo(x - size, y)
      ctx.lineTo(x + size, y)
    } else if (tone === 'fernbrook' || tone === 'home') {
      ctx.quadraticCurveTo(x - size * .5, y - size, x, y)
      ctx.quadraticCurveTo(x + size * .6, y - size, x + size, y + size)
    } else if (tone === 'harbourlight') {
      ctx.quadraticCurveTo(x, y - size, x + size, y + size)
    } else {
      ctx.lineTo(x, y - size * 1.6)
    }
    ctx.lineTo(x + size, y + size)
    ctx.lineTo(x + size, height)
    ctx.fill()
  }

  ctx.globalAlpha = 0.85
  ctx.strokeStyle = feature
  ctx.setLineDash([4, 5])
  const [cx, cy] = points[0] ?? POINTS[0]
  for (const [x, y] of points.slice(1)) {
    ctx.beginPath()
    ctx.moveTo(cx * width, cy * height)
    ctx.quadraticCurveTo((x + cx) * width / 2, cy * height, x * width, y * height)
    ctx.stroke()
  }
}

function AtlasCanvas({ count, tone, mode }: { count: number; tone: string; mode: RenderMode }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const target = canvas.current
    if (!target) return
    const draw = () => paintAtlas(target, (CITY_POINTS[tone]?.length === count ? CITY_POINTS[tone]! : POINTS).slice(0, count), tone, mode)
    const size = new ResizeObserver(draw)
    size.observe(target)
    draw()
    return () => size.disconnect()
  }, [tone, count, mode])
  return <canvas ref={canvas} aria-hidden="true" />
}

function AtlasMap({ stops, tone, mode, network, name }: MapPanel) {
  const count = Math.min(POINTS.length, stops.length)
  const points = CITY_POINTS[tone]?.length === count ? CITY_POINTS[tone]! : POINTS

  return <div className={'lw-atlas' + (network ? ' lw-network' : '')} aria-label={name + ' map'}>
    <AtlasCanvas count={count} tone={tone} mode={mode} />
    {stops.slice(0, count).map((stop, i) => {
      const [x, y] = points[i]!
      const position = { '--x': (x * 100) + '%', '--y': (y * 100) + '%' } as CSSProperties
      return <Link key={stop.id} className="lw-pin" to={stop.to} style={position} aria-label={stop.name} title={stop.name}>
        {stops.length === 1 ? '◆' : i + 1}
        {network && <span aria-hidden="true">{stop.name}</span>}
      </Link>
    })}
  </div>
}

export function StopList({ stops, name, numbered = false }: { stops: Stop[]; name: string; numbered?: boolean }) {
  return <nav aria-label={name} className="lw-directory">
    {stops.map((stop, i) => <Link key={stop.id} to={stop.to} state={stop.state}>
      {numbered && i < POINTS.length && <span className="lw-list-key" aria-hidden="true">{i + 1}</span>}
      <span>{stop.name}{stop.detail && <small>{stop.detail}</small>}</span><span aria-hidden="true">›</span>
    </Link>)}
  </nav>
}

function MapAndDirectory(props: MapPanel & { area?: string }) {
  const game = useLanternwellGame()
  if (game?.identity) {
    const presentation = game.rules.edition.campaign?.presentation
    const map = presentation?.areaMaps?.find(row => row.area === props.area) ??
      (props.area === 'lantern-house' ? presentation?.areaMaps?.find(row => row.anchors.some(anchor => anchor.place === 'lantern-house')) : undefined)
    const anchors = map?.anchors.flatMap(anchor => {
      const place = game.rules.places.get(anchor.place)
      const area = game.rules.edition.areas.find(row => row.id === place?.area)
      return place && area ? [{ ...anchor, name: place.name, to: areaHref(area, place.id) }] : []
    }) ?? []
    const destinations = [...anchors.map(anchor => ({ id: anchor.place, name: anchor.name, to: anchor.to })),
      ...props.stops.filter(stop => !anchors.some(anchor => anchor.place === stop.id))]
    return <div className={map ? 'lw-map-split' : undefined}>
      {map && <CanonAreaPicture map={map} name={props.name}>
        {anchors.map(anchor => <Link className="lw-map-target" key={anchor.place} to={anchor.to}
          style={{ left: (anchor.x * 100) + '%', top: (anchor.y * 100) + '%' }}>{anchor.name}</Link>)}
      </CanonAreaPicture>}
      <StopList stops={destinations} name={props.name + ' directory'} />
    </div>
  }
  return <div className="lw-map-split">
    <AtlasMap {...props} />
    <StopList stops={props.stops} name={props.name + ' directory'} numbered />
  </div>
}

export function CanonAreaPicture({ map, name, children }: {
  map: LanternwellAreaMap; name: string; children?: import('react').ReactNode
}) {
  const presentation = useLanternwellGame()?.rules.edition.campaign?.presentation
  return <div className="lw-canon-map" style={{ aspectRatio: map.width + ' / ' + map.height }} aria-label={name + ' map'}>
    <StandardPicture presentation={presentation} asset={map.plate} className="lw-map-image" consumer={'map-' + map.area} />
    <div className="lw-map-targets">{children}</div>
  </div>
}

const titleCase = (kind: string) => kind.charAt(0).toUpperCase() + kind.slice(1)
const placeType = (place: LanternwellPlace) => {
  if (place.id === 'seagate-ferry-hall') return 'Ferry arrival'
  if (place.id === 'east-jetty-station') return 'Rail arrival'
  return titleCase(place.kind)
}

function homeGroups(places: LanternwellPlace[], area: LanternwellArea): PlaceGroup[] {
  if (area.kind === 'house') return [
    { id: 'commons', title: 'Commons', places: places.filter(p => p.kind !== 'room') },
    { id: 'rooms', title: 'Rooms', places: places.filter(p => p.kind === 'room') },
  ].filter(group => group.places.length)
  if (area.kind !== 'quarter') return []
  return [
    { id: 'public', title: 'Public stops', places: places.filter(p => p.kind !== 'home') },
    { id: 'homes', title: 'Residences', places: places.filter(p => p.kind === 'home') },
  ].filter(group => group.places.length)
}

function Overview({ tab, catalog, mode }: { tab: MapTab; catalog: LanternwellCatalog; mode: RenderMode }) {
  const home = tab === 'home'
  const game = useLanternwellGame()
  const areas = catalog.areas.filter(area => home ? isHomeArea(area) : area.kind === 'city' && (!game || roadCityReleased(game.rules, area.id)))
  const stops = areas.map(area => ({ id: area.id, name: area.name, to: areaHref(area),
    detail: home ? titleCase(area.kind) : currentCity(area.id) === 'harbourlight' ? 'Rail and ferry' : 'Rail' }))
  if (!home) stops.unshift({ id: 'lanternwell', name: 'Lanternwell', to: tabHref('home'), detail: 'Home' })
  const other = !home ? catalog.areas.filter(area => area.kind === 'hollow' && !area.city) : []
  return <>
    <header className="lw-title"><h1>{home ? 'Lanternwell' : 'The Road'}</h1>
      <p>{home ? 'Home districts' : 'Rail and ferry network'}</p></header>
    <MapAndDirectory stops={stops} tone={tab} mode={mode} name={home ? 'Home districts' : 'Road network'} network />
    {other.length > 0 && <StopList name="Other Hollow locations" stops={other.map(area => ({ id: area.id, name: area.name, to: areaHref(area) }))} />}
  </>
}

function LocationStage({ area, place, tone, mode }: { area: LanternwellArea; place: LanternwellPlace; tone: string; mode: RenderMode }) {
  const presentation = useLanternwellGame()?.rules.edition.campaign?.presentation
  const enclosed = ['base', 'cafe', 'club', 'home', 'office', 'room', 'shop', 'tower', 'venue', 'work'].includes(place.kind)
  return <div className="lw-location-stage" data-interior={enclosed} data-hollow={area.kind === 'hollow'}>
    <AtlasCanvas count={1} tone={tone} mode={mode} />
    <StandardPicture presentation={presentation} asset={placePlate(presentation, place.id)} className="lw-venue-plate"
      consumer={'place-' + place.id}
      fallback={<div className="lw-location-facade" aria-hidden="true" data-lw-fallback="venue"><i /><i /><i /></div>} />
    <div className="lw-stage-title"><small>{placeType(place)}</small><h1>{place.name}</h1></div>
    {isHomeArea(area) && <HomePresence place={place.id} />}
  </div>
}

interface AtlasProps {
  tab: MapTab
  route: string[]
  catalog: LanternwellCatalog
  index: CatalogIndex
  mode: RenderMode
}

export function Atlas({ tab, route, catalog, index, mode }: AtlasProps) {
  const [search] = useSearchParams()
  const location = useLocation()
  const game = useLanternwellGame()
  const [areaId, placeId, extra] = route
  if (!areaId) return <Overview tab={tab} catalog={catalog} mode={mode} />
  const area = index.areas.get(areaId)
  const place = placeId ? index.places.get(placeId) : undefined
  const onMap = area && isHomeArea(area) === (tab === 'home')
  if (!area || !onMap || extra || (placeId && place?.area !== area.id)) {
    return <div className="lw-empty"><h1>Location unavailable</h1>
      <Link to={game?.identity && onMap ? areaHref(area) : tabHref(tab)}>Back to map</Link></div>
  }
  const roadCity = area.kind === 'city' ? area.id : area.city
  if (game && roadCity && !roadCityReleased(game.rules, roadCity)) {
    return <div className="lw-empty"><h1>Route unavailable</h1><Link to={tabHref('chapters')}>Back to Chapters</Link></div>
  }
  const tone = area.kind === 'hollow' ? 'hollow' : area.kind === 'city' ? currentCity(area.id) : 'home'
  const places = catalog.places.filter(stop => stop.area === area.id)
  const groups = area.kind === 'city' ? cityGroups(area.id, places) : homeGroups(places, area)
  const selected = groups.find(group => group.id === search.get('district'))
  const placeGroup = place && groups.find(group => group.places.some(stop => stop.id === place.id))
  const mirror = catalog.areas.find(candidate => candidate.city === area.id)
  const city = area.city ? index.areas.get(area.city) : undefined
  const parent = city ? areaHref(city) : tabHref(tab)
  const canonQuarter = game?.identity && area.kind === 'quarter'
  const returnGroup = canonQuarter ? selected : placeGroup
  const back = place ? areaHref(area, undefined, returnGroup?.id) : selected ? areaHref(area) : parent
  const stops = (canonQuarter || selected || groups.length === 0)
    ? (selected?.places ?? places).map(stop => ({ id: stop.id, name: stop.name, to: areaHref(area, stop.id, canonQuarter ? selected?.id : undefined), detail: placeType(stop) }))
    : groups.map(group => ({ id: group.id, name: group.title, to: areaHref(area, undefined, group.id), detail: group.places.length + ' stops' }))
  const directArrivals = !place && !selected && area.kind === 'city' ? groups.find(group => group.id === 'arrival')?.places ?? [] : []
  const choices: Stop[] = [
    ...directArrivals.map(stop => ({ id: stop.id, name: stop.name, to: areaHref(area, stop.id), detail: placeType(stop) })),
    { id: 'chapters', name: 'Chapters here', to: chapterFilter('area', area.id),
      ...(game?.identity && { state: { from: location.pathname + location.search } }) },
    ...(area.kind === 'quarter' ? [{ id: 'people', name: game?.identity ? 'Heroines here' : 'People here', to: peopleFilter('quarter', area.id) }] : []),
    ...(mirror ? [{ id: 'mirror', name: mirror.name, to: areaHref(mirror), detail: 'Hollow map' }] : []),
    ...(city ? [{ id: 'street', name: city.name, to: areaHref(city), detail: 'Return to city' }] : []),
  ]
  return <>
    <div className="lw-crumb"><Link to={back}>‹ {place ? (placeGroup?.title ?? area.name) : selected ? area.name : city?.name ?? (tab === 'home' ? 'Lanternwell' : 'Road')}</Link></div>
    {place ? <>
      <LocationStage area={area} place={place} mode={mode} tone={tone} />
      {isHomeArea(area) && <HomeSceneTargets place={place.id} />}
      <PlacePlay area={area} place={place} index={index} />
      {game?.identity && isHomeArea(area) && game.rules.edition.campaign?.dates?.some(date => date.place === place.id) &&
        <div className="lw-action-row"><Link to={withHomeReturn(datesHref(undefined, place.id), location.pathname + location.search)}>Dates here</Link></div>}
      <StopList stops={choices} name="Around this stop" />
    </> : <>
      <header className="lw-title"><h1>{selected?.title ?? area.name}</h1>{selected && <p>{area.name}</p>}</header>
      <PlacePlay area={area} index={index} />
      <MapAndDirectory stops={stops} name={selected?.title ?? area.name} area={area.id} tone={tone} mode={mode} />
      <StopList stops={choices} name="Around this map" />
    </>}
  </>
}
