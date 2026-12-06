import { expect, it } from 'vitest'
import { parseTierRelease, TIER_COMPATIBILITY } from './tier-release'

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
