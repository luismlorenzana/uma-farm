import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it, vi } from 'vitest'
import { activeNode, regionalPhaseKey, type LanternwellCommand } from '@farm/domain'
import { legacyBook } from './book'
import { adoptProfile, importLegacyProfile, listCheckpoints, listProfiles, prepareProfile, profileRef, readProfile, restoreCheckpoint, settleProfile,
  StaleLanternwell } from './profile'
import { edition, fixture, foundation } from './release-fixtures'

const offline = async () => { throw new Error('Offline') }
const raw = () => new Dexie('uma-farm-lanternwell')

it('imports the deployed rehearsal journal unchanged and keeps Valley, owners and accepted profiles separate', async () => {
  const origin = raw()
  origin.version(1).stores({ journals: 'id', books: 'id' })
  const owner = 'legacy-owner'
  const projected = foundation('rehearsal')
  const rehearsal = (await legacyBook(projected))!
  const oldId = JSON.stringify([owner, rehearsal.book.pin.release])
  const oldRow = { id: oldId, version: 1, commands: [{ kind: 'start', chapter: 'first-light' }, { kind: 'skip', node: 'opening' }] }
  const oldBook = { id: owner, edition: rehearsal.book.edition }
  await origin.table('journals').add(oldRow)
  await origin.table('books').add(oldBook)
  origin.close()

  const valley = new Dexie('uma-farm')
  valley.version(1).stores({ fixture: 'id' })
  await valley.table('fixture').put({ id: owner, progress: 21 })
  await importLegacyProfile(owner, rehearsal)
  const migrated = await readProfile(profileRef(owner, rehearsal), offline)
  const accepted = await prepareProfile(owner, (await fixture()).choice, offline)
  const otherOwner = await prepareProfile('other-owner', rehearsal, offline)
  expect(migrated.play.active?.node).toBe('choice')
  expect(migrated.ref.id).not.toBe(accepted.ref.id)
  expect(migrated.ref.id).not.toBe(otherOwner.ref.id)
  expect(accepted.revision).toBe(0)
  expect(otherOwner.revision).toBe(0)
  const persisted = raw()
  await persisted.open()
  try {
    expect(await persisted.table('journals').get(oldId)).toEqual(oldRow)
    expect(await persisted.table('books').get(owner)).toEqual(oldBook)
    expect(await valley.table('fixture').get(owner)).toEqual({ id: owner, progress: 21 })
  } finally { persisted.close(); valley.close() }
})

it('resumes an old choice and frozen fight, settles one receipt, then adopts an add-only book at idle', async () => {
  const first = (await fixture()).choice
  const candidate = (await fixture(edition(true))).choice
  let view = await prepareProfile('resume-owner', first, offline)
  const send = async (command: LanternwellCommand) => { view = await settleProfile(view, command) }
  await send({ kind: 'work', phase: regionalPhaseKey(view.play.home.turn), farm: 'plot-0', job: 'gather' })
  const home = view.play.home
  await send({ kind: 'start', chapter: 'first-light' })
  await send({ kind: 'skip', node: 'opening' })
  expect(await adoptProfile(view, candidate)).toMatchObject({ kind: 'busy' })
  view = await prepareProfile(view.ref.owner, candidate, offline)
  expect(view.pin).toEqual(first.book.pin)
  expect(activeNode(view.rules, view.play.active!)).toMatchObject({ id: 'choice', kind: 'choice' })
  await send({ kind: 'choose', node: 'choice', option: 'convoy' })
  await send({ kind: 'skip', node: 'convoy' })
  await send({ kind: 'deploy', node: 'camp-1' })
  await send({ kind: 'fight', node: 'front-1', action: { kind: 'light' } })
  const frozen = view.play.active?.battle
  expect(frozen?.input.fighters[0]?.id).toBe('reed')

  expect(await adoptProfile(view, candidate)).toMatchObject({ kind: 'busy' })
  view = await readProfile(view.ref, offline)
  expect(view.pin).toEqual(first.book.pin)
  expect(view.play.active?.battle).toEqual(frozen)
  expect(view.play.home).toEqual(home)
  for (let move = 0; move < 10 && view.play.active?.battle?.state.result === 'active'; move++) {
    const fight = view.play.active.battle.state
    await send({ kind: 'fight', node: 'front-1', action: { kind: fight.focus ? 'technique' : 'strike', actor: 'reed', target: 'shade-1' } })
  }
  expect(view.play.active?.battle?.state.result).toBe('victory')
  await send({ kind: 'advance-front', node: 'front-1' })
  const finish = { kind: 'finish', node: 'ending' } as const
  const results = await Promise.allSettled([settleProfile(view, finish), settleProfile(view, finish)])
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  expect(results.find(result => result.status === 'rejected')?.reason).toBeInstanceOf(StaleLanternwell)
  view = await readProfile(view.ref, offline)
  expect(Object.keys(view.play.journal)).toEqual(['first-light'])
  expect(view.play.fittings).toBe(2)
  expect(view.play.home).toEqual(home)
  expect(await adoptProfile(view, candidate)).toMatchObject({ kind: 'adopted', view: { pin: candidate.book.pin } })
  await expect(settleProfile(view, { kind: 'travel', place: 'station' })).rejects.toBeInstanceOf(StaleLanternwell)
  const updated = await readProfile(view.ref, offline)
  expect(updated.play).toEqual(view.play)
  expect(updated.pin).toEqual(candidate.book.pin)
  expect(updated.rules.scripts.has('second-light')).toBe(true)

  const [checkpoint] = await listCheckpoints(view.ref.owner)
  expect(checkpoint).toMatchObject({ release: first.book.pin.release, revision: view.revision })
  await expect(restoreCheckpoint('another-owner', checkpoint!.id, offline)).rejects.toThrow('unavailable')
  const disk = raw()
  await disk.open()
  try {
    await disk.table('pinnedBooks').delete(JSON.stringify([view.ref.owner, first.book.pin.release, first.book.pin.commands]))
  } finally { disk.close() }
  await expect(restoreCheckpoint(view.ref.owner, checkpoint!.id, offline)).rejects.toThrow('Offline')
  expect(await listProfiles(view.ref.owner)).toHaveLength(1)
  const archive = vi.fn(async () => first.book)
  const [a, b] = await Promise.all([
    restoreCheckpoint(view.ref.owner, checkpoint!.id, archive),
    restoreCheckpoint(view.ref.owner, checkpoint!.id, archive),
  ])
  expect(archive).toHaveBeenCalledWith(first.book.pin, 'accepted')
  expect(a).toEqual(b)
  expect(a.ref.id).not.toBe(updated.ref.id)
  expect(a.pin).toEqual(first.book.pin)
  expect(a.play).toEqual(view.play)
  expect(a.rules.scripts.has('second-light')).toBe(false)
  expect(await listProfiles(view.ref.owner)).toContainEqual({
    ...a.ref, release: a.pin.release, commands: a.pin.commands,
  })
  await settleProfile(a, { kind: 'travel', place: 'station' })
  expect((await restoreCheckpoint(view.ref.owner, checkpoint!.id, offline)).revision).toBe(a.revision + 1)
  expect((await readProfile(updated.ref, offline)).revision).toBe(updated.revision)
  expect(await listCheckpoints(view.ref.owner)).toEqual([checkpoint])
})

it('keeps an incompatible profile on its pin and recovers the exact prior archive after cache loss', async () => {
  const first = (await fixture()).choice
  const changed = edition()
  changed.people[0]!.name = 'Willow'
  const candidate = (await fixture(changed)).choice
  const view = await prepareProfile('retained-owner', first, offline)
  expect(await adoptProfile(view, candidate)).toEqual({ kind: 'incompatible', reason: 'actor reed changed.' })
  const disk = raw()
  await disk.open()
  try {
    await disk.table('pinnedBooks').delete(JSON.stringify([view.ref.owner, first.book.pin.release, first.book.pin.commands]))
    await expect(readProfile(view.ref, offline)).rejects.toThrow('Offline')
    const wrong = async () => candidate.book
    await expect(readProfile(view.ref, wrong)).rejects.toThrow('differs from this save')
    const archive = vi.fn(async () => first.book)
    expect((await readProfile(view.ref, archive)).pin).toEqual(first.book.pin)
    expect(archive).toHaveBeenCalledWith(first.book.pin, 'accepted')
    expect((await readProfile(view.ref, offline)).pin).toEqual(first.book.pin)
    const independent = (await fixture(changed, 'second-profile')).choice
    expect((await prepareProfile(view.ref.owner, independent, offline)).ref.id).not.toBe(view.ref.id)

    await disk.table('profiles').update(view.ref.id, { version: 99 })
    const future = await disk.table('profiles').get(view.ref.id)
    await expect(readProfile(view.ref, offline)).rejects.toThrow('newer build')
    await expect(prepareProfile(view.ref.owner, candidate, offline)).rejects.toThrow('newer build')
    expect(await disk.table('profiles').get(view.ref.id)).toEqual(future)
  } finally { disk.close() }
})
