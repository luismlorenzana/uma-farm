import { describe, expect, it } from 'vitest'
import { parseDerivedVisuals } from './derived-visuals'

const book = 'a'.repeat(64)
const archive = 'b'.repeat(64)
const previous = { actor: 'fixture', outfit: 'spring', sha256: 'c'.repeat(64), sourceSha256: 'd'.repeat(64), bytes: 1 }
const next = { ...previous, sha256: 'e'.repeat(64), sourceSha256: 'f'.repeat(64) }
const selection = { version: 1, scope: 'lanternwell', pins: [book, archive], retired: [],
  portraits: [previous], baseArt: { book, portraits: [next] } }

describe('Lanternwell standard Base Art', () => {
  it('applies the exact new portrait only to the selected book', () => {
    expect(parseDerivedVisuals(selection, 'lanternwell', book).currentBaseArt?.get('fixture')?.get('spring')?.sha256).toBe(next.sha256)
    const saved = parseDerivedVisuals(selection, 'lanternwell', archive)
    expect(saved.currentBaseArt).toBeUndefined()
    expect(saved.portraits.get('fixture')?.get('spring')?.sha256).toBe(previous.sha256)
  })

  it('rejects duplicates, retired art and unrecognized book pins', () => {
    expect(() => parseDerivedVisuals({ ...selection, baseArt: { book, portraits: [next, next] } }, 'lanternwell')).toThrow()
    expect(() => parseDerivedVisuals({ ...selection, retired: [next.sha256] }, 'lanternwell')).toThrow()
    expect(() => parseDerivedVisuals({ ...selection, pins: [archive] }, 'lanternwell')).toThrow()
  })
})

