import type { RegionTown } from '@farm/domain'
import { PaintedPanorama } from './PaintedPanorama'
import { TOWN_PAINTINGS, type District } from './town-paintings'

export const DISTRICTS = [
  { id: 'inn', name: 'Inn' }, { id: 'square', name: 'Square' },
  { id: 'civic', name: 'Civic offices' }, { id: 'market', name: 'Market' },
  { id: 'workshops', name: 'Workshops' }, { id: 'cafe', name: 'Café' },
  { id: 'waterfront', name: 'Waterfront' },
] as const satisfies readonly { id: District; name: string }[]

export function TownPanorama({ town, name, href, selected }: {
  town: RegionTown; name: string; href: string; selected?: District | undefined
}) {
  const painting = TOWN_PAINTINGS[town]
  return <PaintedPanorama kind="town" town={town} name={name} painting={painting} selected={selected}
    entrances={DISTRICTS.map(({ id, name: label }) => ({ id, label, to: href + '&district=' + id, footprint: painting.districts[id] }))} />
}
