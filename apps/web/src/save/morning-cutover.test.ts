import 'fake-indexeddb/auto'
import { createHash, webcrypto } from 'node:crypto'
import {
  checkTierStory, FARM_TIERS, newRelationshipCredits, newSave, projectTierStory, storyFileName, storyFilePath,
  TIER_COMPATIBILITY, upgradeRoster, type SaveEnvelope, type SaveV9, type TierRelease,
} from '@farm/domain'
import { buildMemoryRelease, syntheticMasterData } from '@luismlorenzana/uma-data/testing'
import { expect, it, vi } from 'vitest'
import { RegionalContent } from '../../../api/src/story/regional-content'
import { BRIDGE_ID, FIRST_ID, tierFixture, tierStoryFixture } from '../../../../packages/domain/src/region/tier.fixture'

const uid = 'tier-cutover-fixture'
const stamp = '2026-12-04T00:00:00Z'
const artwork = 'art/tier-test.png'
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

it('keeps a day on its saved story and art and upgrades the whole edition at dawn through Tier 5', async () => {
  vi.stubEnv('VITE_FARM_STORY', '')
  vi.stubGlobal('crypto', webcrypto)
  const bucket = new Map<string, Uint8Array>()
  let now = 0
  let missing: string | undefined
  const api = new RegionalContent({ read: async path => path === missing ? null : bucket.get(path) ?? null }, 'development', () => now)
  const placeBytes = (stem: string, bytes: Uint8Array, ext: string) => {
    const sha256 = sha(bytes), path = `${stem}.${sha256}.${ext}`
    bucket.set(path, bytes)
    return { path, sha256, bytes: bytes.length }
  }
  const place = (stem: string, value: unknown) => placeBytes(stem, Buffer.from(JSON.stringify(value)), 'json')
  vi.stubGlobal('fetch', async (url: string | URL) => {
    const route = new URL(url).pathname
    expect(route).toMatch(/^\/api\/region\//)
    const bytes = await api.read(route.slice('/api/region/'.length))
    return bytes ? new Response(new Uint8Array(bytes)) : new Response(null, { status: 404 })
  })
  const source = tierStoryFixture()
  const editions = await Promise.all(FARM_TIERS.map(async (_, index) => {
    const roster = tierFixture(FARM_TIERS.slice(0, index + 1))
    const projected = projectTierStory(source, roster)
    expect(checkTierStory(projected, roster).errors).toEqual([])
    const { umas, routes, pairs, ...shared } = projected
    const file = (name: string, value: unknown) => {
      const bytes = Buffer.from(JSON.stringify(value))
      const sha256 = sha(bytes), path = storyFilePath(name, sha256)
      bucket.set(path, bytes)
      return [name, { path, sha256, bytes: bytes.length }] as const
    }
    const storyFiles = Object.fromEntries([
      ...Object.entries(shared).map(([name, value]) => file(name, value)),
      ...Object.entries(umas ?? {}).map(([id, value]) => file(storyFileName.uma(id), value)),
      ...Object.entries(routes ?? {}).map(([id, value]) => file(storyFileName.route(id), value)),
      ...Object.entries(pairs ?? {}).map(([id, value]) => file(storyFileName.pair(id), value)),
    ])
    const storyId = (index + 1).toString(16).repeat(8)
    const story = place('story/index', { version: 1, release: storyId, builtAt: stamp, files: storyFiles,
      scripted: Object.fromEntries(Object.keys(routes ?? {}).map(id => [id, ['arrival']])),
      pairs: Object.fromEntries(Object.keys(pairs ?? {}).map(id => [id, [1]])),
    })
    // A distinct invented art payload at the same logical path in each edition.
    const picture = Uint8Array.of(137, 80, 78, 71, index)
    const data = syntheticMasterData()
    const label = 'Cutover fixture ' + index
    data.characters[0] = { ...data.characters[0]!, name: { global: label, en: label, ja: label } }
    const { manifest, objects } = await buildMemoryRelease(data, { extraFiles: { [artwork]: picture } })
    const masterFiles = manifest.files.map(file => placeBytes('master/object', objects.get('files/' + file.path)!, file.path === artwork ? 'png' : 'json'))
    const master = place('master/index', manifest)
    const release: TierRelease = { version: 1, build: 'development', compatibility: index ? TIER_COMPATIBILITY : 1, save: 9, roster: place('roster/selection', roster),
      story, master, files: [...Object.values(storyFiles), ...masterFiles], splashHashes: [],
    }
    const charactersSha = manifest.files.find(file => file.path === manifest.sets.characters)!.sha256
    return { release, storyId, manifest, picture, charactersPath: masterFiles.find(file => file.sha256 === charactersSha)!.path }
  }))
  let active: TierRelease | undefined
  const promote = (release: TierRelease) => {
    const retained = active ? [{ ...place('editions/snapshot', { ...active, retained: undefined }), edition: active.roster.sha256 },
      ...active.retained ?? []] : []
    active = { ...release, retained }
    bucket.set('active.json', Buffer.from(JSON.stringify(active)))
    now += 6000
  }
  let remote: SaveEnvelope = { save: { ...upgradeRoster(newSave(uid, stamp)), version: 8, relationshipCredits: newRelationshipCredits(37_778) }, revision: 1 }
  const session = async () => {
    const game = await import('./game')
    const { saveApi } = await import('../api/client')
    const { currentEdition, storyPack } = await import('../story/story')
    const { CONTENT } = await import('../content/client')
    const { endTheDay, forageAt } = await import('../loop/actions')
    const { db, readSaveRow } = await import('./db')
    vi.spyOn(saveApi, 'load').mockImplementation(async () => remote)
    vi.spyOn(saveApi, 'put').mockImplementation(async (_, save) => remote = { revision: remote.revision + 1, save })
    await game.boot(uid)
    await game.syncNow()
    return { ...game, currentEdition, storyPack, CONTENT, endTheDay, forageAt, db, readSaveRow }
  }
  const initial = editions[0]!
  promote(initial.release)
  let play = await session()
  const observable = async (index: number) => {
    const edition = editions[index]!
    const save = play.useGame.getState().save as SaveV9
    expect(save.region.edition).toBe(edition.release.roster.sha256)
    expect(Object.keys(save.region.homeTown)).toHaveLength(50 * (index + 1))
    expect(save.relationshipCredits?.available).toBe(37_778)
    expect(play.currentEdition()?.id).toBe(save.region.edition)
    expect(play.storyPack()?.release?.id).toBe(edition.storyId)
    expect(play.storyPack()?.cast.umas).toHaveLength(50 * (index + 1))
    expect(await play.storyPack()?.pair(FIRST_ID, BRIDGE_ID)).toEqual(index ? expect.objectContaining({ a: FIRST_ID, b: BRIDGE_ID }) : null)
    const manifest = await play.CONTENT.manifest()
    expect(manifest.version).toBe(edition.manifest.version)
    expect(await (await play.CONTENT.release()).file(manifest, artwork)).toEqual(edition.picture)
    expect((await play.readSaveRow(uid))?.save).toMatchObject({ region: { edition: save.region.edition } })
  }
  const finishDay = async (old: number) => {
    const day = play.useGame.getState().save!.calendar.day
    for (let pass = 0; pass < 10; pass++) {
      expect(await play.endTheDay(day)).toBe(true)
      expect(play.useGame.getState().save!.region?.edition).toBe(editions[old]!.release.roster.sha256)
    }
    expect(play.useGame.getState().save!.region?.turn.phase).toBe('night')
    expect(await play.endTheDay(day)).toBe(true)
    expect(play.useGame.getState().save!.region?.turn).toMatchObject({ day: day + 1, index: 0, phase: 'morning', spent: 0 })
  }
  let secondDevice: SaveV9 | undefined
  try {
    await observable(0)
    for (let index = 1; index < editions.length; index++) {
      await play.forageAt('woods')
      const promoted = editions[index]!
      promote(promoted.release)
      if (index === 1) {
        // A cold session reads the saved edition and its uncached art after the channel has advanced.
        play.resetGame()
        vi.restoreAllMocks()
        vi.resetModules()
        play = await session()
        expect(play.useGame.getState().save?.region?.turn.spent).toBe(1)
      }
      await observable(index - 1)
      if (index === 3) {
        missing = promoted.charactersPath
        await finishDay(index - 1)
        await observable(index - 1)
        missing = undefined
      }
      if (index === 4) secondDevice = play.useGame.getState().save as SaveV9
      const seen: (string | undefined)[][] = []
      const stop = play.useGame.subscribe((state, previous) => {
        if (state.save?.region?.edition !== previous.save?.region?.edition) {
          seen.push([state.save?.region?.edition, play.currentEdition()?.id, play.storyPack()?.release?.id])
        }
      })
      await finishDay(index - 1)
      stop()
      expect(seen).toEqual([[promoted.release.roster.sha256, promoted.release.roster.sha256, promoted.storyId]])
      await observable(index)
    }
    // A second device can adopt a cloud save that has already crossed the boundary.
    await play.syncNow()
    expect(remote.save).toMatchObject({ region: { edition: editions[4]!.release.roster.sha256 } })
    await play.db.save.put({ id: 'main', uid, revision: remote.revision - 1, save: secondDevice!, dirty: false })
    play.resetGame()
    vi.restoreAllMocks()
    vi.resetModules()
    play = await session()
    await observable(4)
  } finally {
    await play.syncNow()
    play.resetGame()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    localStorage.clear()
  }
}, 45_000)
