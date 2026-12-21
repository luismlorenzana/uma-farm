import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { afterEach, expect, it, vi } from 'vitest'
import { lanternwellCommandsFor, parseLanternwellEdition } from '@farm/domain'
import { FARM_DEVICE_ORIGIN, OFFICIAL_VALLEY_DEVICE_DB, VALLEY_DEVICE_DB } from '../save/device-storage'
import { LEGACY_TRAIL_KEY } from './model'
import { prepareCanonProfile, profileRef, readCanonProfile } from './profile'
import { fixture, homeStoryEdition } from './release-fixtures'
import { DEVICE_RETIREMENT_RECEIPT, retireDeviceProgress } from './retired-device'

const auth = vi.hoisted(() => ({ currentUser: null as { uid: string } | null }))
vi.mock('@luismlorenzana/uma-kit/auth', async original => ({
  ...await original<typeof import('@luismlorenzana/uma-kit/auth')>(),
  loadAuth: async () => auth,
}))

const disk = new Dexie('uma-farm-lanternwell')
disk.version(1).stores({ journals: 'id', books: 'id' })
disk.version(2).stores({ profiles: 'id,owner', pinnedBooks: 'id' })
disk.version(3).stores({ checkpoints: 'id,owner' })
function openValley(name: string) {
  const db = new Dexie(name)
  db.version(1).stores({ save: 'id', safety: '++id, uid', preferences: 'id' })
  return db
}

const previous = openValley(VALLEY_DEVICE_DB)
const official = openValley(OFFICIAL_VALLEY_DEVICE_DB)
const row = (id: string | number, uid: string, payloadUid = uid) =>
  ({ id, uid, revision: 1, dirty: true, reason: 'restore', save: { version: 9, account: { uid: payloadUid } } })
async function bookForTest() {
  const base = homeStoryEdition(false)
  const edition = parseLanternwellEdition({ ...base, campaign: { ...base.campaign,
    opening: [{ id: 'morning', place: 'cafe', lines: ['Good morning.'] }] } })
  return (await fixture(edition, 'book-owner', lanternwellCommandsFor(edition))).choice.book
}
const signal = () => new AbortController().signal
const offline = async () => { throw new Error('Only the invented cached book should be needed.') }

afterEach(() => {
  vi.unstubAllGlobals()
  auth.currentUser = null
  sessionStorage.clear()
  localStorage.clear()
})

it('retires confirmed rows on the authenticated origin and preserves a canon save on the same release', async () => {
  const book = await bookForTest()
  const owner = 'fixture-owner'
  const canon = await prepareCanonProfile(owner, book, { name: 'Sage', pronouns: 'they' }, offline)
  const other = await prepareCanonProfile('unrelated-player', book, { name: 'Fern', pronouns: 'she' }, offline)
  const checked = profileRef(owner, { kind: 'accepted', profile: 'previous-book' })
  const legacy = { ...checked, version: 2, pin: book.pin, commands: [] }
  const archivedKey = JSON.stringify([checked.id, book.pin.release, book.pin.commands, 0])
  const restoredId = JSON.stringify([owner, 'lanternwell', 'checkpoint', archivedKey])
  const known = 'a'.repeat(64), unknown = 'b'.repeat(64)
  const classifiedId = JSON.stringify([owner, known])
  const ambiguousId = JSON.stringify([owner, unknown])
  const retiredV1 = { ...profileRef(owner, { kind: 'rehearsal', profile: 'initial' }),
    version: 2, pin: { release: known, commands: 1 }, commands: [] }
  const canonCheckpoint = JSON.stringify([canon.ref.id, 'sync-conflict', 1, 2])
  const otherLegacy = { ...profileRef(other.ref.owner, { kind: 'accepted', profile: 'old' }), version: 2, pin: book.pin, commands: [] }
  const unknownProfile = { ...legacy, id: 'invented-unclassified' }
  await disk.table('profiles').bulkPut([legacy, { ...legacy, id: restoredId, restoredFrom: archivedKey }, retiredV1, otherLegacy, unknownProfile])
  await disk.table('checkpoints').bulkPut([{ ...legacy, id: archivedKey },
    { ...await disk.table('profiles').get(canon.ref.id), id: canonCheckpoint }])
  await disk.table('journals').bulkPut([{ id: classifiedId, version: 1, commands: [] },
    { id: ambiguousId, version: 1, commands: [] }, { id: JSON.stringify([other.ref.owner, known]), version: 1, commands: [] }])
  await disk.table('books').put({ id: owner, edition: book.edition })
  await previous.table('save').bulkPut([row('main', owner), row('another-id', owner)])
  await official.table('save').put(row('main', other.ref.owner))
  await previous.table('safety').bulkPut([row(1, owner), row(2, other.ref.owner), row(3, owner, other.ref.owner)])
  await official.table('safety').put(row(1, owner))
  await previous.table('preferences').put({ id: 'settings', mode: 'saver' })
  sessionStorage.setItem(LEGACY_TRAIL_KEY, '{"home":"/lanternwell/home"}')
  localStorage.setItem('farm.lanternwell.render.v1', 'saver')
  vi.stubGlobal('location', { origin: 'https://unrelated.invalid' })
  auth.currentUser = { uid: owner }
  expect(await retireDeviceProgress(owner, book, signal())).toBeUndefined()
  vi.stubGlobal('location', { origin: FARM_DEVICE_ORIGIN })
  auth.currentUser = { uid: other.ref.owner }
  expect(await retireDeviceProgress(owner, book, signal())).toBeUndefined()
  expect(await previous.table('save').get('main')).toEqual(row('main', owner))
  auth.currentUser = { uid: owner }
  const canonBefore = await disk.table('profiles').get(canon.ref.id)
  const checkpointBefore = await disk.table('checkpoints').get(canonCheckpoint)
  const booksBefore = await disk.table('books').toArray()
  const pinnedBefore = await disk.table('pinnedBooks').toArray()
  const report = await retireDeviceProgress(owner, book, signal())
  expect(report).toEqual({ status: 'pending', valley: 2, officialValley: 1,
    profiles: 3, checkpoints: 1, journals: 1, trail: 1, unclassified: 3 })
  expect(sessionStorage.getItem(DEVICE_RETIREMENT_RECEIPT)).toBe(JSON.stringify(report))
  expect(sessionStorage.getItem(LEGACY_TRAIL_KEY)).toBeNull()
  expect(localStorage.getItem('farm.lanternwell.render.v1')).toBe('saver')
  expect(await previous.table('preferences').get('settings')).toEqual({ id: 'settings', mode: 'saver' })
  expect(await previous.table('save').get('main')).toBeUndefined()
  expect(await previous.table('save').get('another-id')).toEqual(row('another-id', owner))
  expect(await official.table('save').get('main')).toEqual(row('main', other.ref.owner))
  expect(await previous.table('safety').get(2)).toEqual(row(2, other.ref.owner))
  expect(await previous.table('safety').get(3)).toEqual(row(3, owner, other.ref.owner))
  expect(await disk.table('profiles').get(canon.ref.id)).toEqual(canonBefore)
  expect(await disk.table('checkpoints').get(canonCheckpoint)).toEqual(checkpointBefore)
  expect(await disk.table('profiles').get(unknownProfile.id)).toEqual(unknownProfile)
  expect(await disk.table('profiles').get(otherLegacy.id)).toEqual(otherLegacy)
  expect(await disk.table('books').toArray()).toEqual(booksBefore)
  expect(await disk.table('pinnedBooks').toArray()).toEqual(pinnedBefore)
  expect(await disk.table('journals').get(classifiedId)).toBeUndefined()
  expect(await disk.table('journals').get(ambiguousId)).toBeDefined()
  expect((await readCanonProfile(owner, offline))?.play).toEqual(canon.play)
  expect(await retireDeviceProgress(owner, book, signal())).toMatchObject({ valley: 0, profiles: 0, journals: 0, status: 'pending' })
})

it('purges exact legacy progress even when the verified account has an empty canon slot', async () => {
  const book = await bookForTest()
  const owner = 'empty-canon-fixture'
  const retired = profileRef(owner, { kind: 'draft', profile: 'draft' })
  await disk.table('profiles').put({ ...retired, version: 2, pin: book.pin, commands: [] })
  await previous.table('safety').put(row(10, owner))
  vi.stubGlobal('location', { origin: FARM_DEVICE_ORIGIN })
  auth.currentUser = { uid: owner }
  expect(await readCanonProfile(owner, offline)).toBeUndefined()
  expect(await retireDeviceProgress(owner, book, signal())).toEqual({ status: 'complete', valley: 1, officialValley: 0,
    profiles: 1, checkpoints: 0, journals: 0, trail: 0, unclassified: 0 })
  expect(await readCanonProfile(owner, offline)).toBeUndefined()
  expect(await previous.table('safety').get(10)).toBeUndefined()
  expect(await disk.table('profiles').get(retired.id)).toBeUndefined()
})

function nativeOpen(name: string) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

it('records a database blocked by an old tab as pending and safely retries after the tab closes', async () => {
  const owner = 'blocked-fixture'
  const book = await bookForTest()
  await previous.table('safety').put(row(11, owner))
  previous.close()
  const old = await nativeOpen(VALLEY_DEVICE_DB)
  const upgrade = indexedDB.open(VALLEY_DEVICE_DB, old.version + 1)
  const upgraded = new Promise<void>((resolve, reject) => {
    upgrade.onsuccess = () => { upgrade.result.close(); resolve() }
    upgrade.onerror = () => reject(upgrade.error)
  })
  await new Promise<void>(resolve => { upgrade.onblocked = () => resolve() })
  vi.stubGlobal('location', { origin: FARM_DEVICE_ORIGIN })
  auth.currentUser = { uid: owner }
  try {
    expect(await retireDeviceProgress(owner, book, signal())).toMatchObject({ status: 'pending', valley: 0 })
  } finally {
    old.close()
    await upgraded
  }
  expect(await retireDeviceProgress(owner, book, signal())).toMatchObject({ status: 'complete', valley: 1 })
}, 15000)
