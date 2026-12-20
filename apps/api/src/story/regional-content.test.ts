import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { DERIVED_VISUALS_FILE, nightRetirementPath, outingRetirementPath, SPLASH_RETIREMENT_FILE, storyFilePath, TIER_COMPATIBILITY, type TierRelease } from '@farm/domain'
import { RegionalContent } from './regional-content'

const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

it('serves only promoted regional story and master objects, including when an old object still exists', async () => {
  const files = new Map<string, Buffer>()
  const place = (stem: string, value: unknown, ext = 'json') => {
    const bytes = Buffer.from(JSON.stringify(value)), sha256 = digest(bytes)
    const [dir, key] = stem.split('/') as [string, string]
    const path = dir === 'story' && key !== 'index' ? storyFilePath(key, sha256) : stem + '.' + sha256 + '.' + ext
    files.set(path, bytes)
    return { path, sha256, bytes: bytes.length }
  }
  const groups = [['willowmere', 'uma'], ['rookhaven', 'human'], ['larkcliff', 'aasimar'], ['emberwick', 'tiefling'], ['heronsford', 'elf']]
  const members = groups.flatMap(([town, lane], index) => Array.from({ length: 10 }, (_, i) =>
    ({ storyId: String(9991010 + index * 10 + i), rankerId: `fiction-${index}-${i}`, tier: 'T1', town, lane, slot: i + 1 })))
  const roster = place('roster/selection', { version: 1, ranker: { revision: 1, sha256: 'f'.repeat(64) }, tiers: ['T1'], members })
  const script = Object.fromEntries(members.map(actor => [actor.storyId, ['arrival']]))
  const entries = Object.fromEntries(['cast', 'ties', ...members.map(actor => 'route-' + actor.storyId)].map(name =>
    [name, place('story/' + name, { invented: name })]))
  const story = place('story/index', { version: 1, release: 'deadbeef', builtAt: '2026-12-03T00:00:00Z',
    files: entries, scripted: script, pairs: {} })
  const asset = place('master/object', { dummy: true }, 'png')
  const oldStory = place('story/route-9999999', { unavailable: true })
  const oldArt = place('master/object', { unavailable: true }, 'png')
  const master = place('master/index', { version: 'abcdefabcdef', createdAt: '2026-12-03T00:00:00Z',
    files: [{ ...asset, path: 'art/invented.png' }] })
  const pointer: TierRelease = { version: 1, build: 'development', save: 9, roster, story, master,
    files: [...Object.values(entries), asset], splashHashes: [asset.sha256] }
  files.set('active.json', Buffer.from(JSON.stringify(pointer)))
  const fallback = { read: async () => Buffer.from('legacy file') }
  const requests: string[] = []
  const store = new RegionalContent({ read: async path => { requests.push(path); return files.get(path) ?? null } }, 'development')
  expect(await store.read('active.json')).toEqual(files.get('active.json'))
  expect(await store.read(entries.cast!.path)).toEqual(files.get(entries.cast!.path))
  expect(await store.readMaster('files/art/invented.png', fallback)).toEqual(files.get(asset.path))
  expect(await store.read(oldStory.path)).toBeNull()
  expect(await store.read(oldArt.path)).toBeNull()
  expect(await store.readMaster('files/art/old.png', fallback)).toBeNull()
  expect(await store.standardSplashAllowed(asset.sha256)).toBe(true)
  expect(await store.standardSplashAllowed(oldArt.sha256)).toBe(false)
  expect(requests).not.toContain(oldStory.path)
  expect(requests).not.toContain(oldArt.path)
  const archived = { ...place('editions/snapshot', pointer), edition: roster.sha256 }
  const unreleased = place('editions/snapshot', { ...pointer, hidden: true })
  const plate = place('master/plate', { invented: 'full-body pose' }, 'png')
  const retiredAtlas = place('master/object', { invented: 'old walking atlas' }, 'webp')
  const retiredProfile = place('master/object', { invented: 'old seasonal profile' }, 'webp')
  const retiredSplash = place('master/object', { invented: 'old scene plate' }, 'webp')
  const neutral = place('master/neutral', { invented: 'verified neutral' }, 'webp')
  const selected = place('master/plates', { version: 1, plates: [
    { ...members[0], outfit: 'pajamas', sha256: plate.sha256 },
  ] })
  const next = {
    ...pointer,
    plates: selected,
    compatibility: TIER_COMPATIBILITY,
    roster: place('roster/selection', { version: 1, ranker: { revision: 2, sha256: 'a'.repeat(64) }, tiers: ['T1'], members }),
    master: place('master/index', { version: 'bbcdefabcdef', createdAt: '2026-12-03T00:00:00Z',
      files: [{ ...oldArt, path: 'art/invented.png' }, { ...retiredProfile, path: 'art/invented-profile.webp' }] }),
    files: [...Object.values(entries), oldArt, plate, retiredAtlas, retiredSplash, retiredProfile],
    splashHashes: [oldArt.sha256, retiredSplash.sha256], retained: [archived],
  }
  files.set('active.json', Buffer.from(JSON.stringify(next)))
  const cold = new RegionalContent({ read: async path => { requests.push(path); return files.get(path) ?? null } }, 'development')
  expect(await cold.read(selected.path)).toEqual(files.get(selected.path))
  expect(await cold.read(plate.path)).toEqual(files.get(plate.path))
  expect(await cold.standardSplashAllowed(plate.sha256)).toBe(false)
  expect(await cold.read(archived.path)).toEqual(files.get(archived.path))
  expect(await cold.read(master.path)).toEqual(files.get(master.path))
  expect(await cold.read(asset.path)).toEqual(files.get(asset.path))
  expect(await cold.readMaster('files/art/invented.png', fallback)).toEqual(files.get(oldArt.path))
  expect(await cold.standardSplashAllowed(asset.sha256)).toBe(true)
  expect(await cold.read(unreleased.path)).toBeNull()
  expect(requests).not.toContain(unreleased.path)
  expect(await cold.read(oldStory.path)).toBeNull()

  const activeBytes = files.get('active.json')!
  const fingerprint = digest(activeBytes)
  files.set(nightRetirementPath(fingerprint), Buffer.from(JSON.stringify({ version: 1, activeSha256: fingerprint, files: [asset] })))
  files.delete(asset.path)
  requests.length = 0
  let now = 0
  const detached = new RegionalContent({ read: async path => { requests.push(path); return files.get(path) ?? null } }, 'development', () => now)
  expect(await detached.ready()).toBe(true)
  expect(await detached.detachedStandardVisuals()).toBe(1)
  expect(await detached.read(archived.path)).toEqual(files.get(archived.path))
  expect(await detached.read(master.path)).toEqual(files.get(master.path))
  expect(await detached.read(story.path)).toEqual(files.get(story.path))
  expect(await detached.read(asset.path)).toBeNull()
  expect(await detached.read(plate.path)).toEqual(files.get(plate.path))
  expect(requests).not.toContain(asset.path)

  // The next cold check sees the new sidecar while keeping the old numbered-night projection.
  files.set(outingRetirementPath(fingerprint), Buffer.from(JSON.stringify({ version: 1, activeSha256: fingerprint, files: [oldArt] })))
  files.delete(oldArt.path)
  now += 5000
  expect(await detached.detachedStandardVisuals()).toBe(2)
  expect(await detached.standardSplashAllowed(asset.sha256)).toBe(false)
  expect(await detached.standardSplashAllowed(oldArt.sha256)).toBe(false)
  expect(await detached.readMaster('files/art/invented.png', fallback)).toBeNull()
  expect(await detached.read(archived.path)).toEqual(files.get(archived.path))
  expect(await detached.read(selected.path)).toEqual(files.get(selected.path))
  expect(requests).not.toContain(oldArt.path)

  const derived = Buffer.from(JSON.stringify({ version: 1, scope: 'valley', activeSha256: fingerprint,
    pins: [next.master.sha256, master.sha256], retired: [retiredAtlas.sha256], portraits: [
      { actor: members[0]!.storyId, outfit: 'spring', sha256: neutral.sha256, bytes: neutral.bytes, sourceSha256: plate.sha256 },
    ] }))
  files.set('master/derived-visuals.' + fingerprint + '.json', derived)
  files.delete(retiredAtlas.path)
  now += 5000
  expect(await detached.detachedStandardVisuals()).toBe(3)
  expect(await detached.read(DERIVED_VISUALS_FILE)).toEqual(derived)
  expect(await detached.read(retiredAtlas.path)).toBeNull()
  expect(requests).not.toContain(retiredAtlas.path)
  expect(await detached.read(neutral.path)).toEqual(files.get(neutral.path))
  expect(await detached.read(archived.path)).toEqual(files.get(archived.path))
  files.set(SPLASH_RETIREMENT_FILE, Buffer.from(JSON.stringify({ version: 1, kind: 'farm-standard-splash-retirement',
    valley: [retiredSplash.sha256], valleyMasters: [master.sha256, next.master.sha256], lanternwell: [],
    lanternwellBooks: [], sourceDigests: [], sourceKeys: [],
  })))
  files.delete(retiredSplash.path)
  now += 5000
  expect(await detached.detachedStandardVisuals()).toBe(4)
  expect(JSON.parse(Buffer.from((await detached.read(DERIVED_VISUALS_FILE))!).toString()).retired)
    .toEqual([retiredAtlas.sha256, retiredSplash.sha256])
  expect(await detached.standardSplashAllowed(retiredSplash.sha256)).toBe(false)
  expect(await detached.read(retiredSplash.path)).toBeNull()
  expect(requests).not.toContain(retiredSplash.path)
  expect(await detached.read(neutral.path)).toEqual(files.get(neutral.path))

  expect(await detached.readMaster('files/art/invented-profile.webp', fallback)).toEqual(files.get(retiredProfile.path))
  const updatedDerived = { ...JSON.parse(derived.toString()), retired: [retiredAtlas.sha256, retiredProfile.sha256] }
  files.set('master/derived-visuals.' + fingerprint + '.json', Buffer.from(JSON.stringify(updatedDerived)))
  now += 5000
  requests.length = 0
  expect(await detached.detachedStandardVisuals()).toBe(5)
  expect(await detached.readMaster('files/art/invented-profile.webp', fallback)).toBeNull()
  expect(requests).not.toContain(retiredProfile.path)
  expect(await detached.read(neutral.path)).toEqual(files.get(neutral.path))
  expect(await detached.read(archived.path)).toEqual(files.get(archived.path))

  files.set('master/derived-visuals.' + fingerprint + '.json', Buffer.from(JSON.stringify({
    ...updatedDerived, retired: [...updatedDerived.retired, plate.sha256],
  })))
  now += 5000
  requests.length = 0
  expect(await detached.detachedStandardVisuals()).toBe(6)
  expect(await detached.read(plate.path)).toBeNull()
  expect(requests).not.toContain(plate.path)
  expect(await detached.read(selected.path)).toEqual(files.get(selected.path))
  expect(await detached.read(archived.path)).toEqual(files.get(archived.path))

  files.set('active.json', Buffer.from(JSON.stringify(pointer)))
  files.set(asset.path, Buffer.from('wrong bytes'))
  await expect(store.read(asset.path)).rejects.toThrow('promoted digest')
  const older = new RegionalContent({ read: async path => files.get(path) ?? null }, 'older-build')
  await expect(older.read('active.json')).rejects.toThrow('compatible app build')

  files.set('active.json', Buffer.from(JSON.stringify({ ...pointer, build: 'a'.repeat(40), compatibility: TIER_COMPATIBILITY })))
  const makeRevision = (build: string) => new RegionalContent({ read: async path => files.get(path) ?? null }, build.repeat(40))
  const deployed = makeRevision('a'), update = makeRevision('b'), rollback = makeRevision('a')
  for (const revision of [deployed, update, rollback]) {
    expect(await revision.ready()).toBe(true)
    expect(await revision.read(entries.cast!.path)).toEqual(files.get(entries.cast!.path))
    expect(await revision.read(oldStory.path)).toBeNull()
  }
  files.set('active.json', Buffer.from(JSON.stringify({ ...pointer, build: 'a'.repeat(40), compatibility: TIER_COMPATIBILITY + 1 })))
  await expect(makeRevision('c').ready()).rejects.toThrow('Unknown Farm release protocol')
  files.delete('active.json')
  expect(await makeRevision('d').ready()).toBe(false)
})
