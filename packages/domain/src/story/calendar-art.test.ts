import { expect, it } from 'vitest'
import { calendarPortrait, calendarSplash, calendarWalking, parseCalendarArt } from './calendar-art'

const release = 'a'.repeat(64)
const mode = 'lanternwell' as const
const actorId = 'example-resident'
const consumer = 'dialogue'
const base = { mode, release, actorId, consumer, outfitId: 'spring' }
const files = Array.from({ length: 9 }, (_, i) => {
  const sha256 = (i + 1).toString().repeat(64)
  return { path: 'asset.' + sha256 + '.webp', sha256, sourceSha256: 'b'.repeat(64), width: 96, height: 96, bytes: 241 }
})
const frame = { x: 0, y: 0 }
const standing = { front: frame, back: frame, left: frame, right: frame }
const walking = { front: [{ ...frame, durationMs: 80 }], back: [{ ...frame, durationMs: 90 }],
  left: [{ x: 48, y: 0, durationMs: 110 }], right: [{ x: 48, y: 48, durationMs: 120 }] }
const sets = ['set-one', 'set-two', 'set-three', 'set-four', 'set-five']
const splash = { mode, release, dateId: 'lantern-date', venueId: 'fixture-place', sceneId: 'invitation',
  cueId: 'arrival', participantIds: [actorId], path: files[8]!.path }
const raw = {
  version: 1, world: 'farm', revision: 'f'.repeat(64), files,
  portraits: ['neutral', 'smile', 'worry'].map((expressionId, i) => ({
    ...base, expressionId, path: files[i]!.path, ...(i === 0 ? { defaultOutfit: true } : {}),
  })),
  walking: sets.map((lookId, i) => ({ mode, release, actorId, lookId, path: files[i + 3]!.path,
    atlas: { cell: { width: 48, height: 48 }, foot: { x: 22, y: 43 }, standing, walking } })),
  looks: sets.map((lookId, i) => ({ ...base, consumer: 'town', outfitId: 'outfit-' + i, lookId })),
  splashes: [splash],
}

it('uses only exact scope, five declared walking mappings, same-actor frames and the authored date cue', () => {
  const art = parseCalendarArt(raw)
  expect(sets.map((_, index) => calendarWalking(art, { ...base, consumer: 'town', outfitId: 'outfit-' + index })?.lookId)).toEqual(sets)
  expect(calendarWalking(art, { ...base, consumer: 'combat', outfitId: 'outfit-2' })).toBeUndefined()
  expect(calendarWalking(art, { ...base, consumer: 'town', outfitId: 'outfit-2' })?.sprite.walking.left).toEqual(walking.left)
  expect(calendarPortrait(art, { ...base, expressionId: 'worry' }).map(item => item.path)).toEqual([files[2]!.path, files[0]!.path])
  expect(calendarPortrait(art, { ...base, outfitId: 'absent', expressionId: 'smile' })[0]?.path).toBe(files[0]!.path)
  expect(calendarPortrait(art, { ...base, release: 'c'.repeat(64), expressionId: 'smile' })).toEqual([])
  expect(calendarPortrait(art, { ...base, actorId: 'different', expressionId: 'smile' })).toEqual([])
  expect(calendarSplash(art, splash)?.path).toBe(files[8]!.path)
  expect(calendarSplash(art, { ...splash, venueId: 'another-place' })).toBeUndefined()
})

it('refuses a mismatched frame box, a missing atlas mapping, and an invalid facing cell', () => {
  const brokenFrame = structuredClone(raw)
  brokenFrame.files[1]!.width = 90
  expect(() => parseCalendarArt(brokenFrame)).toThrow()
  const missing = structuredClone(raw)
  missing.walking.shift()
  expect(() => parseCalendarArt(missing)).toThrow()
  const outside = structuredClone(raw)
  outside.walking[0]!.atlas.walking.right = [{ x: 73, y: 0, durationMs: 81 }]
  expect(() => parseCalendarArt(outside)).toThrow()
})
