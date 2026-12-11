import type { RegionTown } from '@farm/domain'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { TOWN_PAINTINGS, type District, type DistrictFootprint } from './town-paintings'

export const DISTRICTS = [
  { id: 'inn', name: 'Inn' }, { id: 'square', name: 'Square' },
  { id: 'civic', name: 'Civic offices' }, { id: 'market', name: 'Market' },
  { id: 'workshops', name: 'Workshops' }, { id: 'cafe', name: 'Café' },
  { id: 'waterfront', name: 'Waterfront' },
] as const satisfies readonly { id: District; name: string }[]

function footprintStyle([left, top, right, bottom]: DistrictFootprint): CSSProperties {
  return {
    left: `${(left + right) / 2}%`,
    top: `${(top + bottom) / 2}%`,
    '--town-hit-width': `${right - left}%`,
    '--town-hit-height': `${bottom - top}%`,
  } as CSSProperties
}

/** Both the linked buildings and the painting use the same source coordinates. */
export function TownPanorama({ town, name, href, selected }: {
  town: RegionTown; name: string; href: string; selected?: District | undefined
}) {
  const { art, aspect, safeWidth, safeHeight, districts } = TOWN_PAINTINGS[town]
  const frame = {
    '--region-aspect': aspect,
    '--town-landmark-width': safeWidth,
    '--town-landmark-height': safeHeight,
  } as CSSProperties
  return <div className="region-map-space">
    <div className="region-map-plate region-town-panorama" aria-label={name} data-town-panorama={town} data-town-directory={!!selected || undefined} style={frame}>
      <div className="region-map-painting">
        <img src={art} alt="" draggable={false} />
        {DISTRICTS.map(({ id, name: label }) => <Link key={id} to={href + '&district=' + id} className="region-hotspot"
          style={footprintStyle(districts[id])} data-region-target={id} data-active={selected === id || undefined}
          aria-label={label} aria-current={selected === id ? 'location' : undefined} title={label}>
          <span>{label}</span>
        </Link>)}
      </div>
    </div>
  </div>
}
