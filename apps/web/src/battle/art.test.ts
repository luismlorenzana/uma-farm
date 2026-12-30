// A foe's own picture (docs/foes.md, "Their pictures"): who it's of, and whether what the game has is published.
import * as rpg from '@farm/rules/battle'
import type { Art } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { foeSubject, isPublished } from './art'
import { CAST, FIVE } from './testing'

const heroes = FIVE.map((id) => rpg.fighterOf(id, CAST.fighter(id).sheet))
const fight = (encounter: string, more: Partial<rpg.Order> = {}) => rpg.prepare({ party: [...FIVE], bonds: [], encounter, seed: 3, heroes, panes: ['thorn'], ...more })

describe('who a foe\'s picture is of', () => {
  it('names a coven woman by her slot, or by her coven and rank while she has no name', () => {
    const named = fight('lead', { leads: [{ slot: 'somebody.inner.herald-2', coven: 'steel', rank: 'herald' }] })
    expect(foeSubject(named, named.foes[0]!)).toBe('somebody.inner.herald-2')
    const lieutenant = fight('masks', { leads: [{ slot: '', coven: 'tide', rank: 'lieutenant' }] }), herald = fight('masks')
    expect(foeSubject(lieutenant, lieutenant.foes[0]!)).toBe('tide-coven-lieutenant'); expect(foeSubject(herald, herald.foes[0]!)).toBe('storm-coven-herald')
  })
  it('names a lost thing by its kind out on a region\'s streets, and by what it was in a story\'s own fight', () => {
    const street = fight('chain', { region: 'storm-steel' }), plain = fight('chain')
    for (const foe of street.foes) expect(foeSubject(street, foe)).toBe(`hollowborn-${foe.kind}`)
    expect(plain.foes.map((foe) => foeSubject(plain, foe))).toEqual(['hollowborn-umbrella', 'hollowborn-clock', 'hollowborn-umbrella'])
  })
  it('gives one of her that isn\'t her the same picture, and a root none', () => {
    const now = fight('masks', { leads: [{ slot: '', coven: 'dream', rank: 'herald' }] }), her = now.foes.find((foe) => foe.masks)!
    rpg.shuffle(now, her, 'full')
    for (const double of now.foes.filter((foe) => foe.plan === 'double')) expect(foeSubject(now, double)).toBe('dream-coven-herald')
    expect(foeSubject(now, { ...her, plan: 'root' })).toBeNull()
  })
})

it('calls a picture published only when it came from a pack\'s art', () => {
  const art = (more: Partial<Art>): Art => ({ url: 'x', source: 'stand-in', width: 1, height: 1, key: 'foe/x/-/-', ...more })
  expect(isPublished(art({ signed: true }))).toBe(true); expect(isPublished(art({ signed: true, source: 'authored' }))).toBe(true)
  expect(isPublished(art({}))).toBe(false); expect(isPublished(art({ signed: true, hold: true }))).toBe(false); expect(isPublished(undefined)).toBe(false)
})
