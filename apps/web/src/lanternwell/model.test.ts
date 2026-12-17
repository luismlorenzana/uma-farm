import { expect, it } from 'vitest'
import type { LanternwellCatalog, LanternwellPlace } from '@farm/domain'
import { areaHref, chapterStatus, cityGroups, filterChapters, indexCatalog } from './model'

it('uses one URL for both map and directory routes, with separate rail and ferry destinations', () => {
  const places = [
    { id: 'east-jetty-station', kind: 'station' }, { id: 'seagate-ferry-hall', kind: 'harbour' },
    { id: 'other', kind: 'landmark' }, { id: 'beach-house', kind: 'base' },
  ].map(p => ({ ...p, name: p.id, area: 'tidecross' })) satisfies LanternwellPlace[]
  const groups = cityGroups('tidecross', places)
  expect(groups.find(g => g.id === 'arrival')?.places.map(p => p.id)).toEqual(['east-jetty-station', 'seagate-ferry-hall'])
  expect(groups.flatMap(g => g.places)).toHaveLength(places.length)
  expect(areaHref({ id: 'tidecross', name: 'Tidecross', kind: 'city' }, 'seagate-ferry-hall'))
    .toBe('/lanternwell/road/tidecross/seagate-ferry-hall')
})

it('connects mirror chapters to their city and person while keeping planned status and declared prerequisites', () => {
  const catalog = {
    version: 1, source: 'draft', areas: [{ id: 'mirror', kind: 'hollow', city: 'east', name: 'East Mirror' }],
    places: [], teams: [], people: [{ id: 'gardener', name: 'The Gardener', quarter: 'north', team: 1 }],
    chapters: [
      { id: 'found', order: 1, act: 2, kind: 'op', leads: [], cast: ['gardener'], needs: ['arrive'], area: 'mirror', battles: 1 },
      { id: 'finish', order: 2, act: 4, kind: 'ending', leads: [], cast: 'any', needs: [], battles: 0 },
    ],
  } satisfies LanternwellCatalog
  const index = indexCatalog(catalog)
  const filters = { act: '2', city: 'east', team: '', person: 'gardener', area: '', nearby: true, query: '' }
  expect(filterChapters(catalog.chapters, index, filters, 'mirror').map(c => c.id)).toEqual(['found'])
  expect(filterChapters(catalog.chapters, index, filters, 'home')).toEqual([])
  expect(chapterStatus(catalog.chapters[0]!)).toBe('Needs chapters')
  expect(chapterStatus(catalog.chapters[1]!)).toBe('Planned')
})
