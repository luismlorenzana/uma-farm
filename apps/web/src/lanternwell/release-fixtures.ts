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

export async function fixture(book = edition(), profile = 'accepted', commands = 1) {
  const text = canonicalLanternwell(book)
  const manifest: LanternwellManifest = { version: 1, commands, kind: book.source, profile,
    release: createHash('sha256').update(text).digest('hex'), bytes: Buffer.byteLength(text) }
  return { text, manifest, choice: { kind: book.source, profile, book: await verifyBook(manifest, text, book.source) } }
}

export function homeRoadEdition() {
  const catalog = foundation('accepted', true)
  catalog.areas.push({ id: 'marsh-mirror', kind: 'hollow', city: 'marsh', name: 'Marsh Mirror' })
  catalog.places.push({ id: 'marsh-front', kind: 'front', area: 'marsh-mirror', name: 'Marsh Front' })
  catalog.people.push({ id: 'ivy', name: 'Ivy', quarter: 'plot-0', team: 1, romance: true },
    { id: 'fern', name: 'Fern', quarter: 'plot-1', team: 1 })
  Object.assign(catalog.chapters[0]!, { kind: 'free', battles: 0 })
  Object.assign(catalog.chapters[1]!, { kind: 'op', area: 'marsh-mirror', battles: 1, cast: ['reed', 'ivy', 'fern'] })
  return parseLanternwellEdition({ ...catalog, campaign: {
    version: 1,
    dates: [
      { actor: 'reed', place: 'well', minRomance: 1, invitation: 'Stay and watch the lamps with me?',
        accept: 'The last lamp went out as you talked.', decline: 'She waves goodbye at the well.' },
      { actor: 'ivy', place: 'well', minRomance: 1, invitation: 'Shall we take another walk?',
        accept: 'You walked as far as the final gate.', decline: 'She wishes you a good evening.' },
    ],
    perks: [{ actor: 'reed', lines: { early: 'Follow my light.', middle: 'We will hold here.',
      romance: 'I know the way back to you.', top: 'Together, then.' } }],
    scripts: [
      { chapter: 'first-light', entry: 'well', start: 'ending',
        nodes: [{ id: 'ending', kind: 'ending', text: 'The Road is open.' }] },
      { chapter: 'second-light', entry: 'station', start: 'choice', nodes: [
        { id: 'choice', kind: 'choice', prompt: 'Which way should we go?', options: [
          { id: 'guard', label: 'Hold the gate', stance: 'guard', next: 'camp' },
          { id: 'focus', label: 'Follow the lights', stance: 'focus', next: 'camp' },
        ] },
        { id: 'camp', kind: 'camp', next: 'front' },
        { id: 'front', kind: 'encounter', place: 'marsh-front', next: 'ending', seats: 1, rationGrade: 1,
          fighters: [{ id: 'reed', style: 'blade', element: 'flame' }, { id: 'ivy', style: 'shot', element: 'tide' }],
          enemies: [{ id: 'test-foe', name: 'Mist Guard', weak: 'shot', element: 'frost', hp: 14, shield: 2, power: 8 }] },
        { id: 'ending', kind: 'ending', text: 'A brass seed returns to the farm.' },
      ] },
    ],
  } })
}
