import type { RegionTown } from '@farm/domain'
import type { CSSProperties } from 'react'
import { PaintedPanorama } from './PaintedPanorama'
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

export function TownDistrictMap({ town, district, name }: { town: RegionTown; district: District; name: string }) {
  const painting = TOWN_PAINTINGS[town]
  const [left, top, right, bottom] = painting.districts[district]
  const frame = {
    '--district-aspect': painting.aspect,
    '--district-x': (left + right) / 200,
    '--district-y': (top + bottom) / 200,
    '--district-width': (right - left) / 100,
    '--district-height': (bottom - top) / 100,
  } as CSSProperties
  return <div className="region-map-space">
    <figure className="region-district-map" data-district-map={district} data-district-town={town} aria-label={name} style={frame}>
      <img src={painting.art} alt="" draggable={false} />
    </figure>
  </div>
}
