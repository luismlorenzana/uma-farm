import type { RegionTown } from '@farm/domain'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { LazyAvatar } from '../dialogue/Avatar'
import { PaintedPanorama } from './PaintedPanorama'
import { TOWN_BUILDING_RECTS, type TownBuilding } from './town-buildings'
import { TOWN_PAINTINGS, type District } from './town-paintings'

export const DISTRICTS = [
  { id: 'inn', name: 'Inn' }, { id: 'square', name: 'Square' },
  { id: 'civic', name: 'Civic offices' }, { id: 'market', name: 'Market' },
  { id: 'workshops', name: 'Workshops' }, { id: 'cafe', name: 'Café' },
  { id: 'waterfront', name: 'Waterfront' },
] as const satisfies readonly { id: District; name: string }[]

export function TownPanorama({ town, name, href }: {
  town: RegionTown; name: string; href: string
}) {
  const painting = TOWN_PAINTINGS[town]
  return <PaintedPanorama kind="town" town={town} name={name} painting={painting}
    entrances={DISTRICTS.map(({ id, name: label }) => ({ id, label, to: href + '&district=' + id, footprint: painting.districts[id] }))} />
}

export interface BuildingEntrance {
  id: TownBuilding
  label: string
  to: string
  residents: readonly string[]
}

export function TownDistrictMap({ town, district, name, buildings, nameOf }: {
  town: RegionTown; district: District; name: string; buildings: readonly BuildingEntrance[]
  nameOf(id: string): string
}) {
  const painting = TOWN_PAINTINGS[town]
  const rects = TOWN_BUILDING_RECTS[town]
  const doors = buildings.map(building => ({ ...building, rect: rects[building.id] }))
  const [districtLeft, districtTop, districtRight, districtBottom] = painting.districts[district]
  const left = Math.min(districtLeft, ...doors.map(({ rect }) => rect[0] / 1086 * 100))
  const top = Math.min(districtTop, ...doors.map(({ rect }) => rect[1] / 362 * 100))
  const right = Math.max(districtRight, ...doors.map(({ rect }) => rect[2] / 1086 * 100))
  const bottom = Math.max(districtBottom, ...doors.map(({ rect }) => rect[3] / 362 * 100))
  const frame = {
    '--district-aspect': painting.aspect,
    '--district-x': (left + right) / 200,
    '--district-y': (top + bottom) / 200,
    '--district-width': (right - left) / 100,
    '--district-height': (bottom - top) / 100,
  } as CSSProperties
  return <div className="region-map-space">
    <figure className="region-district-map" data-district-map={district} data-district-town={town} aria-label={name} style={frame}>
      <div className="region-district-painting">
        <img src={painting.art} alt="" draggable={false} />
        {doors.map(({ id, label, to, residents, rect: [left, top, right, bottom] }) => {
          const style = {
            left: `${(left + right) / 2 / 1086 * 100}%`,
            top: `${(top + bottom) / 2 / 362 * 100}%`,
            width: `${(right - left) / 1086 * 100}%`,
            height: `${(bottom - top) / 362 * 100}%`,
          }
          const shown = residents.slice(0, 2)
          const more = residents.length - shown.length
          const here = shown.map(nameOf).join(', ') + (more ? ` and ${more} more` : '')
          return <Link key={id} to={to} state={{ back: true }} className="region-building-target" style={style}
            aria-label={here ? `Open ${label}. Here: ${here}` : `Open ${label}`} data-town-building={id}>
            <span className="region-building-badge">
              {shown.length > 0 && <span className="region-building-portraits" aria-hidden="true">
                {shown.map(id => <LazyAvatar key={id} id={id} size={20} name={nameOf(id)} />)}
                {more > 0 && <small>+{more}</small>}
              </span>}
              <span className="region-building-name">{label}</span>
            </span>
          </Link>
        })}
      </div>
    </figure>
  </div>
}
