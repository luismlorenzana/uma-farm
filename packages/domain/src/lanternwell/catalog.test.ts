import { describe, expect, it } from 'vitest'
import { parseLanternwellCatalog } from './catalog'

function catalog() {
  return {
    version: 1, source: 'draft',
    areas: [
      { id: 'north', name: 'North', kind: 'quarter' },
      { id: 'east', name: 'East', kind: 'city' },
      { id: 'mirror', name: 'East Mirror', kind: 'hollow', city: 'east' },
    ],
    places: [{ id: 'gate', name: 'Gate', area: 'east', kind: 'station', line: 'Author notes never travel.' }],
    people: [{ id: 'gardener', name: 'The Gardener', quarter: 'north', team: 1 }],
    teams: [{ number: 1, city: 'east', leader: 'gardener' }],
    chapters: [
      { id: 'open', order: 1, act: 1, kind: 'bloom', area: 'mirror', leads: ['gardener'], cast: ['gardener'], needs: [], battles: 1 },
      { id: 'finish', order: 2, act: 4, kind: 'ending', leads: [], cast: 'any', needs: ['open'], battles: 0 },
    ],
  }
}

describe('Lanternwell catalog', () => {
  it('keeps display data, prerequisites and open casting while dropping private authoring fields', () => {
    const parsed = parseLanternwellCatalog(catalog())
    expect(parsed.places[0]).not.toHaveProperty('line')
    expect(parsed.chapters[1]).toMatchObject({ cast: 'any', needs: ['open'] })
    expect(parsed.chapters[1]).not.toHaveProperty('area')
  })

  it('rejects missing cross-register references, cycles and version mismatches', () => {
    const input = catalog()
    input.chapters[0]!.needs = ['finish']
    expect(() => parseLanternwellCatalog(input)).toThrow('cyclic prerequisites')
    input.chapters[0]!.needs = ['unknown']
    expect(() => parseLanternwellCatalog(input)).toThrow('unknown prerequisite')
    input.chapters[0]!.needs = []
    input.chapters[0]!.leads = ['unknown']
    expect(() => parseLanternwellCatalog(input)).toThrow('unknown chapter actor')
    expect(() => parseLanternwellCatalog({ ...input, version: 2 })).toThrow('unsupported version')
  })
})
