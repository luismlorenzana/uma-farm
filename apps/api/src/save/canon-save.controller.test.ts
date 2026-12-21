import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { CANON_SAVE_FAMILY, type CanonSave } from '@farm/domain'
import { CanonSaveController } from './canon-save.controller'
import { LocalCanonSaves } from './canon-save.repository'

it('stores only this authenticated canon family and compares revisions before writing', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'farm-canon-save-'))
  try {
    const controller = new CanonSaveController(new LocalCanonSaves(join(directory, 'canon.json')))
    const save: CanonSave = { version: 1, family: CANON_SAVE_FAMILY, owner: 'test-owner',
      identity: { name: 'Rook', pronouns: 'they' }, pin: { release: 'a'.repeat(64), commands: 7 },
      commands: [{ kind: 'start-home-story', actor: 'home-opening', scene: 'morning', phase: '1:five:town-1:morning' }],
    }
    await expect(controller.load('test-owner')).resolves.toEqual({ revision: 0, save: null })
    await expect(controller.put('another-owner', { baseRevision: 0, save })).rejects.toMatchObject({ status: 400 })
    await expect(controller.put('test-owner', { baseRevision: 0, save: { ...save, family: 'official' } })).rejects.toMatchObject({ status: 400 })
    await expect(controller.put('test-owner', { baseRevision: 0, save })).resolves.toEqual({ revision: 1, save })
    const updated = { ...save, location: '/lanternwell/home/lantern-house' }
    await expect(controller.put('test-owner', { baseRevision: 1, save: updated })).resolves.toEqual({ revision: 2, save: updated })
    await expect(controller.put('test-owner', { baseRevision: 1, save })).rejects.toMatchObject({
      status: 409, response: { current: { revision: 2, save: updated } },
    })
    await expect(controller.put('test-owner', { baseRevision: 1, save: updated })).resolves.toEqual({ revision: 2, save: updated })
    await expect(controller.load('another-owner')).resolves.toEqual({ revision: 0, save: null })
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
