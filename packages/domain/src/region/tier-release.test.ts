import { expect, it } from 'vitest'
import { parseFarmPlates, parseTierRelease, tierFiles, TIER_COMPATIBILITY, withCurrentOutingPlates, type FarmPlates } from './tier-release'
import type { TierRoster } from './tier'

it('accepts full valley catalogs above the former limit', () => {
  const file = (stem: string, index: number) => {
    const sha256 = index.toString(16).padStart(64, '0')
    return { path: `${stem}.${sha256}.json`, sha256, bytes: 1 }
  }
  const pointer = {
    version: 1, build: 'a'.repeat(40), compatibility: TIER_COMPATIBILITY, save: 9,
    roster: file('roster/selection', 1), story: file('story/index', 2), master: file('master/index', 3),
    files: Array.from({ length: 20_001 }, (_, index) => file('master/object', index + 4)),
    splashHashes: [],
  }
  expect(parseTierRelease(pointer).files).toHaveLength(20_001)
})


it('pins full-body plates to an exact active actor, outfit and immutable release file', () => {
  const file = (path: string, sha256: string) => ({ path, sha256, bytes: 1 })
  const stamp = (name: string, hex: string) => file(name + '.' + hex.repeat(64) + '.json', hex.repeat(64))
  const plate = file('master/plate.' + 'd'.repeat(64) + '.png', 'd'.repeat(64))
  const release = parseTierRelease({ version: 1, save: 9, build: 'a'.repeat(40), compatibility: TIER_COMPATIBILITY,
    roster: stamp('roster/selection', '1'), story: stamp('story/index', '2'), master: stamp('master/index', '3'),
    plates: stamp('master/plates', '4'), files: [plate], splashHashes: [] })
  const roster: TierRoster = { version: 1, ranker: { revision: 1, sha256: '9'.repeat(64) }, tiers: ['T1'],
    members: [{ storyId: '9001', rankerId: 'fixture-resident', tier: 'T1', slot: 1, lane: 'uma', town: 'willowmere' }] }
  const row = { storyId: '9001', rankerId: 'fixture-resident', outfit: 'magical-transformation-var02', sha256: plate.sha256 }
  const read = (...plates: unknown[]) => parseFarmPlates({ version: 1, plates }, release, roster)
  expect(tierFiles(release)).toContainEqual(release.plates)
  expect(read(row).get('9001')?.get('magical-transformation-var02')).toEqual(plate)
  expect(() => read(row, row)).toThrow('outside its approved')
  expect(() => read({ ...row, storyId: '9002' })).toThrow('outside its approved')
  expect(() => read({ ...row, rankerId: 'another-fixture' })).toThrow('outside its approved')
  expect(() => read({ ...row, outfit: 'pajamas-2' })).toThrow('outside its approved')
  expect(() => read({ ...row, sha256: 'e'.repeat(64) })).toThrow('outside its approved')
})

it('uses current Garden Party plates for an exact archived resident and keeps all other archived slots', () => {
  const selected = { path: 'garden.png', sha256: 'a'.repeat(64), bytes: 12 }
  const night = { path: 'night.png', sha256: 'b'.repeat(64), bytes: 13 }
  const archived: FarmPlates = new Map([['9001', new Map([['pajamas', night]])]])
  const current: FarmPlates = new Map([['9001', new Map([['garden-party', selected], ['pajamas', selected]])]])
  const member = { storyId: '9001', rankerId: 'fixture-resident', tier: 'T1', slot: 1, lane: 'uma', town: 'willowmere' } as const
  const roster: TierRoster = { version: 1, ranker: { revision: 1, sha256: '9'.repeat(64) }, tiers: ['T1'], members: [member] }
  expect(withCurrentOutingPlates(roster, archived, roster, current).get('9001')).toEqual(new Map([
    ['pajamas', night], ['garden-party', selected],
  ]))
  const reusedSlot = { ...roster, members: [{ ...member, rankerId: 'another-resident' }] }
  expect(withCurrentOutingPlates(roster, archived, reusedSlot, current)).toEqual(archived)
})
