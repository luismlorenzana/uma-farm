import type { RegionTown } from '@farm/domain'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'

/** Left, top, right and bottom in percentages of the painted source. */
export type PaintingFootprint = readonly [number, number, number, number]

export interface PanoramaPainting {
  art: string
  aspect: number
  /** Minimum share of the centered painting that keeps the working grounds in frame. */
  safeWidth: number
  safeHeight: number
}

interface PaintedEntrance {
  id: string
  label: string
  to: string
  footprint: PaintingFootprint
}

type PanoramaLocation = { kind: 'farm' | 'town'; town: RegionTown } | { kind: 'estate' | 'valley'; town?: never }

function footprintStyle([left, top, right, bottom]: PaintingFootprint): CSSProperties {
  return {
    left: `${(left + right) / 2}%`,
    top: `${(top + bottom) / 2}%`,
    '--panorama-hit-width': `${right - left}%`,
    '--panorama-hit-height': `${bottom - top}%`,
  } as CSSProperties
}

/** A single coordinate plane keeps the painted entrances and their taps aligned. */
export function PaintedPanorama({ kind, town, name, painting, entrances, selected }: {
  name: string; painting: PanoramaPainting
  entrances: readonly PaintedEntrance[]; selected?: string | undefined
} & PanoramaLocation) {
  const frame = {
    '--region-aspect': painting.aspect,
    '--panorama-landmark-width': painting.safeWidth,
    '--panorama-landmark-height': painting.safeHeight,
  } as CSSProperties
  return <div className="region-map-space">
    <div className="region-map-plate region-panorama" aria-label={name} style={frame}
      data-town-panorama={kind === 'town' ? town : undefined} data-farm-panorama={kind === 'farm' ? town : undefined}
      data-estate-panorama={kind === 'estate' || undefined} data-valley-panorama={kind === 'valley' || undefined}
      data-panorama-directory={(kind === 'farm' || kind === 'town') && !!selected || undefined}>
      <div className="region-map-painting">
        <img src={painting.art} alt="" draggable={false} />
        {entrances.map(({ id, label, to, footprint }) => <Link key={id} to={to} className="region-hotspot"
          style={footprintStyle(footprint)} data-region-target={id} data-active={selected === id || undefined}
          aria-label={label} aria-current={selected === id ? 'location' : undefined} title={label}>
          <span>{label}</span>
        </Link>)}
      </div>
    </div>
  </div>
}
