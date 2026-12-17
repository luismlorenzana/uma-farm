import { afterEach, expect, it, vi } from 'vitest'
import { loadLanternwell } from './delivery'

vi.mock('@luismlorenzana/uma-kit/auth', async importOriginal => ({
  ...await importOriginal<typeof import('@luismlorenzana/uma-kit/auth')>(),
  idToken: async () => 'owner-token',
}))

const foundation = { version: 1, areas: [], places: [], people: [], teams: [], chapters: [] }

afterEach(() => vi.unstubAllGlobals())

it('opens the installed rehearsal when there is no accepted playable book', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(Response.json({ ...foundation, source: 'rehearsal' }))
  vi.stubGlobal('fetch', fetch)
  expect(await loadLanternwell()).toMatchObject({ source: 'rehearsal' })
  expect(fetch.mock.calls.map(call => call[0])).toEqual(['/api/lanternwell/catalog.json', '/api/lanternwell/rehearsal.json'])
  expect(fetch.mock.calls[1]![1].headers).toEqual({ Authorization: 'Bearer owner-token' })
})

it('prefers an accepted playable book when available', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({
    ...foundation, source: 'accepted',
    areas: [{ id: 'lantern-house', name: 'Lantern House', kind: 'house' }],
    places: [{ id: 'well', name: 'Well', kind: 'well', area: 'lantern-house' }],
    chapters: [{ id: 'end', order: 1, act: 4, kind: 'ending', cast: 'any', leads: [], needs: [], battles: 0 }],
    campaign: { version: 1, scripts: [{ chapter: 'end', entry: 'well', start: 'finish',
      nodes: [{ id: 'finish', kind: 'ending', text: 'The road is quiet.' }] }] },
  }))
  vi.stubGlobal('fetch', fetch)
  expect(await loadLanternwell()).toMatchObject({ source: 'accepted' })
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('does not try another release when owner sign-in is rejected', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(new Response(null, { status: 403 }))
  vi.stubGlobal('fetch', fetch)
  await expect(loadLanternwell()).rejects.toMatchObject({ status: 403 })
  expect(fetch).toHaveBeenCalledTimes(1)
})
