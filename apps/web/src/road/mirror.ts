// A city's mirror in the Hollow (docs/night.md, "The regions"). Apart from arc.ts so the regions' streets load with the trip and
// the story's fights, never with the city's first page.
import { mirrorOf as covenMirror, REGION_IDS, REGIONS, type RegionId } from '@farm/rules/battle'
import type { Library } from '@luismlorenzana/uma-engine'
import { citiesOf } from './arc'

/** The region the city's own two covens hold. The pack names the coven women in the city's chapters, and each one's sheet says
 * her coven, so nothing here names a city. A city whose chapters name none takes the mirror of its place in the pack's order. */
export async function mirrorOf(library: Library, city: string): Promise<RegionId> {
  const rows = (await library.list(`home/${city}`).catch(() => [])).filter((row) => row.kind === 'chapter' && row.id.startsWith(`home/${city}/`))
  const slots = [...new Set((await Promise.all(rows.map(async (row) => (await library.find(row.id, 'chapter').catch(() => undefined))?.data.foes ?? []))).flat())]
  for (const slot of slots) {
    const coven = (await library.find(`foe/${slot}/sheet`, 'lead').catch(() => undefined))?.data.coven, region = coven && covenMirror(coven)
    if (region) return region
  }
  const mirrors = REGION_IDS.filter((id) => REGIONS[id].covens), at = (await citiesOf(library)).indexOf(city)
  return mirrors[Math.max(0, at) % mirrors.length]!
}
