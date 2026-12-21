import 'fake-indexeddb/auto'
import { CANON_SAVE_PATH, lanternwellCommandsFor, parseLanternwellEdition, type CanonSave } from '@farm/domain'
import { afterEach, expect, it, vi } from 'vitest'
import { setTokenProvider } from '../api/client'
import { readCanonArchive } from './delivery'
import { syncCanonSave } from './cloud-save'
import { canonLocal, readCanonProfile, settleProfile } from './profile'
import { fixture, homeStoryEdition } from './release-fixtures'

vi.mock('./delivery', async importOriginal => ({
  ...await importOriginal<typeof import('./delivery')>(), readCanonArchive: vi.fn(),
}))

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
  setTokenProvider(async () => null)
})

it('opens the cloud journal on a fresh device with the exact book and keeps divergent local work', async () => {
  const old = homeStoryEdition()
  const book = parseLanternwellEdition({ ...old, campaign: { ...old.campaign,
    homeSchedules: ['reed', 'fern'].map(actor => ({ actor, home: 'well',
      job: { at: 'cafe', days: [1], seasons: ['spring'] }, routine: [] })),
    opening: [{ id: 'morning', place: 'cafe', lines: ['Rain.', 'A lit lamp.'] }],
  } })
  const selected = await fixture(book, 'current', lanternwellCommandsFor(book))
  vi.mocked(readCanonArchive).mockResolvedValue(selected.choice.book)
  setTokenProvider(async () => 'invented-owner-token')
  const save: CanonSave = {
    family: 'lanternwell-canon', version: 1, owner: 'cloud-test', identity: { name: 'Ash', pronouns: 'he' },
    pin: selected.choice.book.pin, commands: [{ kind: 'start-home-story', actor: 'home-opening', scene: 'morning', phase: '1:five:town-1:morning' }],
  }
  let response = { revision: 4, save }
  const request = vi.fn(async (_path: string, init?: RequestInit) => {
    if (init?.method === 'PUT') {
      const body = JSON.parse(String(init.body))
      expect(body.baseRevision).toBe(response.revision)
      response = { revision: 5, save: body.save }
    }
    return Response.json(response)
  })
  vi.stubGlobal('fetch', request)
  expect(await canonLocal(save.owner)).toBeUndefined()
  const synchronized = await syncCanonSave(save.owner)
  expect(synchronized).toMatchObject({ kind: 'synced', view: { identity: save.identity, pin: save.pin } })
  const local = (await readCanonProfile(save.owner, readCanonArchive))!
  expect(local.play.home.activeStory?.line).toBe(0)
  const run = local.play.home.activeStory!
  await settleProfile(local, { kind: 'next-home-story', key: run.key, line: run.line })
  expect(await syncCanonSave(save.owner)).toMatchObject({ kind: 'synced' })
  const saved = (await readCanonProfile(save.owner, readCanonArchive))!
  expect(saved.play.home.activeStory?.line).toBe(1)
  await settleProfile(saved, { kind: 'next-home-story', key: run.key, line: 1 })
  response = { revision: 6, save: { ...response.save, location: '/lanternwell/home/lantern-house' } }
  expect(await syncCanonSave(save.owner)).toEqual({ kind: 'conflict', cloudRevision: 6 })
  expect((await readCanonProfile(save.owner, readCanonArchive))?.play.home.activeStory).toBeUndefined()
  expect(request.mock.calls.every(call => call[0] === CANON_SAVE_PATH)).toBe(true)
  expect(request).toHaveBeenCalledWith(CANON_SAVE_PATH, expect.objectContaining({
    headers: expect.objectContaining({ Authorization: 'Bearer invented-owner-token' }),
  }))
  expect(request.mock.calls.filter(call => call[1]?.method === 'PUT')).toHaveLength(1)
  expect(readCanonArchive).toHaveBeenCalledWith(save.pin, 'accepted')
})
