import { expect, it, vi } from 'vitest'
import { acquireWalkingArt } from './character-art'

const master = vi.hoisted(() => ({ ready: vi.fn(), files: vi.fn(), sprites: vi.fn() }))
vi.mock('../master/master', async importOriginal => ({ ...await importOriginal<typeof import('../master/master')>(),
  masterReady: master.ready }))
vi.mock('../content/client', () => ({ CONTENT: { release: async () => ({
  file: master.files, characterSprites: master.sprites,
}) } }))
vi.mock('../dialogue/art-identity', () => ({
  castArtKey: () => 'fictional-resident',
  castArtIdentity: () => ({ characterId: 9000001 }),
}))

it('keeps field and room walking on native figures without loading retired atlas bytes', async () => {
  const oldSpring = 'a'.repeat(64), oldWork = 'b'.repeat(64), newSummer = 'c'.repeat(64)
  master.ready.mockResolvedValue({
    art: { characterSprites: { 'fictional-resident': 'invented-descriptor.json' } },
    manifest: { files: [{ path: 'old-spring.webp', sha256: oldSpring }, { path: 'old-work.webp', sha256: oldWork },
      { path: 'current-summer.webp', sha256: newSummer }] },
    derived: { retired: new Set([oldSpring, oldWork]) },
  })
  master.sprites.mockResolvedValue({ variants: { spring: { page: { path: 'old-spring.webp' } },
    'farm-work': { page: { path: 'old-work.webp' } }, summer: { page: { path: 'current-summer.webp' } } } })
  master.files.mockRejectedValue(new Error('No native image fixture needed for the kept path check.'))
  const leases = [acquireWalkingArt('9000001', 'spring'), acquireWalkingArt('9000001', 'farm-work')]
  expect(await Promise.all(leases.map(lease => lease.ready))).toEqual([null, null])
  for (const lease of leases) lease.release()
  expect(master.files).not.toHaveBeenCalled()
  const current = acquireWalkingArt('9000001', 'spring', 'summer')
  await current.ready
  current.release()
  expect(master.files.mock.calls.map(([, path]) => path)).toEqual(['current-summer.webp'])
})
