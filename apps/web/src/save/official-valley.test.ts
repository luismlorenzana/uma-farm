import 'fake-indexeddb/auto'
import { createHash, webcrypto } from 'node:crypto'
import { activeTierMembers, FARM_BASE_SLOTS, FARM_TIERS, projectTierStory, storyFileName, storyFilePath, TIER_COMPATIBILITY,
  type SaveEnvelope, type SaveV9, type TierRelease } from '@farm/domain'
import { buildMemoryRelease, syntheticMasterData } from '@luismlorenzana/uma-data/testing'
import { expect, it, vi } from 'vitest'
import { RegionalContent } from '../../../api/src/story/regional-content'
import { tierFixture, tierStoryFixture } from '../../../../packages/domain/src/region/tier.fixture'

vi.mock('../app/valley-profile', () => ({
  officialValley: true, regionApi: '/api/region-official/', regionalPackPath: (path: string) => 'regional-official/' + path,
}))

it('starts the independent official Valley at dawn, plays a day, and reads the same profile on reload', async () => {
  vi.stubEnv('VITE_FARM_STORY', '')
  vi.stubGlobal('crypto', webcrypto)
  const uid = 'official-valley-fixture'
  const stamp = '2026-12-04T00:00:00Z'
  const files = new Map<string, Uint8Array>()
  const place = (bytes: Uint8Array, pathFor: (sha256: string) => string) => {
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const path = pathFor(sha256)
    files.set(path, bytes)
    return { path, sha256, bytes: bytes.length }
  }
  const index = (stem: string, value: unknown) => place(Buffer.from(JSON.stringify(value)), sha => stem + '.' + sha + '.json')
  const all = tierFixture(FARM_TIERS.slice(0, 4))
  const roster = { ...all, members: activeTierMembers(all) }
  const baseline = roster.members.slice(0, 1).map(member => member.storyId)
  const isAuthored = (id: string) => !baseline.includes(id)
  const { umas, routes, pairs, ...shared } = projectTierStory(tierStoryFixture(), roster)
  const storyFile = (name: string, value: unknown) => [name,
    place(Buffer.from(JSON.stringify(value)), sha => storyFilePath(name, sha))] as const
  const storyFiles = Object.fromEntries([
    ...Object.entries(shared).map(([name, value]) => storyFile(name, value)),
    ...Object.entries(umas).filter(([id]) => isAuthored(id)).map(([id, value]) => storyFile(storyFileName.uma(id), value)),
    ...Object.entries(routes).filter(([id]) => isAuthored(id)).map(([id, value]) => storyFile(storyFileName.route(id), value)),
    ...Object.entries(pairs ?? {}).map(([id, value]) => storyFile(storyFileName.pair(id), value)),
  ])
  const story = index('story/index', { version: 1, release: 'abcdef12', builtAt: stamp, files: storyFiles,
    scripted: Object.fromEntries(Object.keys(routes).filter(isAuthored).map(id => [id, ['arrival']])),
    pairs: Object.fromEntries(Object.keys(pairs ?? {}).map(id => [id, [1]])),
  })
  const { manifest, objects } = await buildMemoryRelease(syntheticMasterData())
  const masterFiles = manifest.files.map(file => place(objects.get('files/' + file.path)!, sha => 'master/object.' + sha + '.json'))
  const image = place(Uint8Array.of(137, 80, 78, 71, 1), sha => 'master/plate.' + sha + '.png')
  const plates = roster.members.flatMap(({ storyId, rankerId }) =>
    Object.keys(FARM_BASE_SLOTS).map(outfit => ({ storyId, rankerId, outfit, sha256: image.sha256 })))
  const release: TierRelease = { version: 1, family: 'official', nativeBaseline: baseline, build: 'development',
    compatibility: TIER_COMPATIBILITY, save: 9, roster: index('roster/selection', roster), story,
    master: index('master/index', manifest), plates: index('master/plates', { version: 1, plates }),
    files: [...Object.values(storyFiles), ...new Map(masterFiles.map(file => [file.path, file])).values(), image], splashHashes: [],
  }
  const pointer = (value: unknown) => files.set('active.json', Buffer.from(JSON.stringify(value)))
  const source = { read: async (path: string) => files.get(path) ?? null }
  const official = new RegionalContent(source, 'development', Date.now, 'official')
  pointer({ ...release, plates: index('master/plates', { version: 1, plates: plates.slice(1) }) })
  await expect(official.ready()).rejects.toThrow('every Base Art slot')
  pointer(release)
  await expect(new RegionalContent(source, 'development').ready()).rejects.toThrow('another Valley profile')
  await expect(official.ready()).resolves.toBe(true)
  let remote: SaveEnvelope = { revision: 0, save: null }
  vi.stubGlobal('fetch', async (input: URL | string, init?: RequestInit) => {
    const path = new URL(input, 'http://fixture').pathname
    if (path === '/api/save/official-valley') {
      if (init?.method === 'PUT') {
        const request = JSON.parse(String(init.body)) as { save: SaveV9 }
        expect(request.save.region.family).toBe('official')
        remote = { revision: remote.revision + 1, save: request.save }
      }
      return Response.json(remote)
    }
    expect(path).toMatch(/^\/api\/region-official\//)
    const bytes = await official.read(path.slice('/api/region-official/'.length))
    return bytes ? new Response(new Uint8Array(bytes)) : new Response(null, { status: 404 })
  })
  try {
    const { boot, resetGame, syncNow, useGame } = await import('./game')
    const { readSaveRow } = await import('./db')
    const { currentEdition, storyPack } = await import('../story/story')
    const { endTheDay, forageAt } = await import('../loop/actions')
    await boot(uid)
    const first = useGame.getState().save as SaveV9
    expect(first.region).toMatchObject({ family: 'official', edition: release.roster.sha256, turn: { day: 1, spent: 0 } })
    expect(Object.keys(first.region.homeTown)).toHaveLength(200)
    expect(currentEdition()?.plates?.size).toBe(200)
    expect(await storyPack()?.route(baseline[0]!)).toBeNull()
    expect(await storyPack()?.route(roster.members.find(row => isAuthored(row.storyId))!.storyId)).toBeTruthy()
    await forageAt('woods')
    expect(useGame.getState().save?.region?.turn.spent).toBe(1)
    for (let pass = 0; pass < 11; pass++) expect(await endTheDay(1)).toBe(true)
    await syncNow()
    const saved = useGame.getState().save as SaveV9
    expect(saved.region.turn.day).toBe(2)
    expect((await readSaveRow(uid))?.save).toEqual(saved)
    resetGame()
    await boot(uid)
    await syncNow()
    expect(useGame.getState().save).toEqual(saved)
    expect(remote.save).toEqual(saved)
    resetGame()
  } finally {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  }
})
