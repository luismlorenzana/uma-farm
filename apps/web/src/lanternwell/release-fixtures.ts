import { createHash } from 'node:crypto'
import { canonicalLanternwell, createRehearsal, parseLanternwellEdition,
  type LanternwellEdition, type LanternwellManifest } from '@farm/domain'
import { verifyBook } from './book'

export function foundation(source: LanternwellEdition['source'], added = false): LanternwellEdition {
  return {
    source, version: 1,
    areas: [
      ...Array.from({ length: 5 }, (_, i) => ({ id: 'plot-' + i, kind: 'quarter' as const, name: 'Plot ' + i })),
      { id: 'lantern-house', kind: 'house', name: 'House' },
      { id: 'under-well', kind: 'hollow', name: 'Under the well' },
      { id: 'marsh', kind: 'city', name: 'Marsh' },
    ],
    places: [{ id: 'well', kind: 'well', area: 'lantern-house', name: 'Well' },
      { id: 'breach', kind: 'front', area: 'under-well', name: 'Breach' },
      { id: 'station', kind: 'station', area: 'marsh', name: 'Station' }],
    people: [{ id: 'reed', name: 'Reed', quarter: 'plot-0', team: 1, romance: true }],
    teams: [{ number: 1, city: 'marsh', leader: 'reed' }],
    chapters: [{ id: 'first-light', order: 1, act: 1, kind: 'bloom', battles: 1, area: 'under-well',
      leads: ['reed'], cast: ['reed'], needs: [] },
    ...(added ? [{ id: 'second-light', order: 2, act: 1, kind: 'ending' as const, battles: 0,
      leads: ['reed'], cast: ['reed'], needs: ['first-light'] }] : [])],
  }
}

export function edition(added = false) {
  const catalog = foundation('accepted', added)
  return parseLanternwellEdition({ ...catalog, campaign: { version: 1, scripts: [...createRehearsal(catalog).values()] } })
}

export async function fixture(book = edition(), profile = 'accepted') {
  const text = canonicalLanternwell(book)
  const manifest: LanternwellManifest = { version: 1, commands: 1, kind: book.source, profile,
    release: createHash('sha256').update(text).digest('hex'), bytes: Buffer.byteLength(text) }
  return { text, manifest, choice: { kind: book.source, profile, book: await verifyBook(manifest, text, book.source) } }
}
