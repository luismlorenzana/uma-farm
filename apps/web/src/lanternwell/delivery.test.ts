import 'fake-indexeddb/auto'
import { afterEach, expect, it, vi } from 'vitest'
import { lanternwellBookPath } from '@farm/domain'
import { loadCanonRelease, loadLanternwellSelection, readCanonArchive, readLanternwellArchive } from './delivery'
import { edition, fixture, foundation } from './release-fixtures'

vi.mock('@luismlorenzana/uma-kit/auth', () => ({ idToken: async () => 'owner-token', firebaseEnabled: () => true }))
afterEach(() => vi.unstubAllGlobals())

function transport(paths: Map<string, () => Response>) {
  const get = vi.fn(async (url: string) => paths.get(url.replace('/api/lanternwell/', ''))?.() ?? new Response(null, { status: 404 }))
  vi.stubGlobal('fetch', get)
  return get
}

it('offers the accepted release and deployed-format rehearsal independently using the owner token', async () => {
  const first = await fixture()
  const id = 'soul-00000000-0000-4000-8000-000000000001'
  const canon = { schemaVersion: 1, souls: [{ id, displayName: 'Ada Vale', keywords: ['curious', 'patient'] }],
    editions: { 'uma-farm': { release: first.manifest.release, slots: [id] } } }
  const next = await fixture(edition(true))
  const paths = new Map([
    ['release.json', () => Response.json(first.manifest)],
    ['canon-roster-v2.json', () => Response.json(canon)],
    [lanternwellBookPath(first.manifest.release), () => new Response(first.text)],
    [lanternwellBookPath(next.manifest.release), () => new Response(next.text)],
    ['rehearsal.json', () => Response.json(foundation('rehearsal'))],
  ])
  const fetch = transport(paths)
  const initial = await loadLanternwellSelection('reader-a')
  expect(initial.choices.map(choice => choice.kind)).toEqual(['accepted', 'rehearsal'])
  expect(initial.choices[0]?.book.pin.release).toBe(first.manifest.release)
  expect(initial.choices[0]?.book.edition.people[0]).toMatchObject({ id: 'reed', canonId: id, name: 'Ada Vale' })
  expect(initial.choices[0]?.book.text).toBe(first.text)
  expect(fetch.mock.calls.some(call => call[0] === '/api/lanternwell/rehearsal.json')).toBe(true)
  expect(fetch).toHaveBeenCalledWith('/api/lanternwell/release.json',
    expect.objectContaining({ headers: { Authorization: 'Bearer owner-token' }, cache: 'no-store' }))

  paths.set('release.json', () => Response.json(next.manifest))
  const selected = await loadLanternwellSelection('reader-a')
  expect(selected.choices[0]?.book.pin.release).toBe(next.manifest.release)
  expect(selected.choices[0]?.book.edition.people[0]).toMatchObject({ id: 'reed', name: 'Reed' })
  const retained = await readLanternwellArchive(first.manifest, 'accepted')
  expect(retained.pin.release).toBe(first.manifest.release)
  expect(retained.edition.chapters).toHaveLength(1)
})

it('refuses corrupt and missing payloads while displaying the independently verified rehearsal', async () => {
  const pack = await fixture()
  const route = lanternwellBookPath(pack.manifest.release)
  const paths = new Map([
    ['release.json', () => Response.json(pack.manifest)],
    [route, () => new Response(pack.text.replace('Reed', 'Seed'))],
    ['rehearsal.json', () => Response.json(foundation('rehearsal'))],
  ])
  transport(paths)
  const read = await loadLanternwellSelection('reader-b')
  expect(read.choices.map(choice => choice.kind)).toEqual(['rehearsal'])
  expect(read.warnings).toEqual(['Lanternwell book checksum mismatch.'])
  paths.delete(route)
  await expect(readLanternwellArchive(pack.manifest, 'accepted')).rejects.toThrow('recorded Lanternwell release is missing')
})

it('refuses the selection when the owner guard rejects a request', async () => {
  transport(new Map([['release.json', () => new Response(null, { status: 403 })]]))
  await expect(loadLanternwellSelection('reader-c')).rejects.toMatchObject({ status: 403 })
})

it('fresh canon verifies the immutable book before trying the signed roster sidecar', async () => {
  const legacy = await fixture()
  const fetch = transport(new Map([
    ['release.json', () => Response.json(legacy.manifest)],
    [lanternwellBookPath(legacy.manifest.release), () => new Response(legacy.text)],
    ['rehearsal.json', () => Response.json(foundation('rehearsal'))],
  ]))
  await expect(loadCanonRelease()).rejects.toThrow('opening is unavailable')
  expect(fetch.mock.calls.map(call => call[0])).toEqual([
    '/api/lanternwell/release.json', '/api/lanternwell/' + lanternwellBookPath(legacy.manifest.release),
    '/api/lanternwell/canon-roster-v2.json',
  ])
  expect(fetch).toHaveBeenCalledWith('/api/lanternwell/canon-roster-v2.json',
    expect.objectContaining({ headers: { Authorization: 'Bearer owner-token' }, cache: 'no-store' }))
  const archive = transport(new Map())
  await expect(readCanonArchive(legacy.manifest)).rejects.toThrow('recorded Lanternwell release is missing')
  expect(archive.mock.calls).toHaveLength(1)
})
