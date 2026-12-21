import { createHash } from 'node:crypto'
import { expect, it } from 'vitest'
import { CALENDAR_RETIRED_VISUALS_FILE, FARM_STANDARD_SPLASH_RETIREMENT_PATH } from '@farm/domain'
import { calendarArtReader } from './calendar-art'

const sha = (value: Uint8Array) => createHash('sha256').update(value).digest('hex')

it('serves only verified selected and archived media and revokes a retired source without reading its bytes', async () => {
  const revision = 'b'.repeat(64), release = '6'.repeat(64)
  const bytes = Buffer.from('invented calendar art')
  const digest = sha(bytes)
  const path = 'asset.' + digest + '.webp'
  const oldSource = 'd'.repeat(64)
  const keys: string[] = []
  const archive = 'calendar-art/selection.' + revision + '.json'
  const active = 'calendar-art/active.json'
  const manifest = Buffer.from(JSON.stringify({
    version: 1, world: 'farm', revision,
    files: [{ path, sha256: digest, bytes: bytes.length, width: 40, height: 40, sourceSha256: oldSource }],
    portraits: [{ mode: 'valley', release, actorId: '100001', consumer: 'dialogue', outfitId: 'spring',
      expressionId: 'neutral', defaultOutfit: true, path }],
    walking: [], looks: [], splashes: [],
  }))
  const files = new Map<string, Uint8Array>([[active, manifest], [archive, manifest], ['calendar-art/' + path, bytes]])
  let now = 1000
  const source = { read: async (file: string) => { keys.push(file); return files.get(file) ?? null } }
  const content = calendarArtReader(source, false, () => now)
  const production = calendarArtReader(source, true, () => now)
  await expect(production.read('active.json')).rejects.toThrow('Farm standard art retirement policy is missing.')
  expect(await content.read('active.json')).toEqual(manifest)
  expect(await content.read(revision + '/' + path)).toEqual(bytes)
  expect(await content.read('f'.repeat(64) + '/' + path)).toBeNull()
  expect(await content.read(path)).toBeNull()
  files.set(CALENDAR_RETIRED_VISUALS_FILE, Buffer.from(JSON.stringify({
    version: 1, scope: 'valley', pins: [release], retired: [oldSource], portraits: [],
  })))
  now += 5001
  keys.length = 0
  expect(await content.read(revision + '/' + path)).toBeNull()
  expect(keys).not.toContain('calendar-art/' + path)
  expect(keys).not.toContain('regional/active.json')

  files.set(CALENDAR_RETIRED_VISUALS_FILE, Buffer.from('invalid policy'))
  now += 5001
  await expect(content.read(revision + '/' + path)).rejects.toThrow()
  files.set(CALENDAR_RETIRED_VISUALS_FILE, Buffer.from(JSON.stringify({
    version: 1, scope: 'valley', pins: [release], retired: [], portraits: [],
  })))
  now += 5001
  files.set('calendar-art/' + path, Buffer.from('different asset'))
  expect(await content.read(revision + '/' + path)).toBeNull()
  files.set(FARM_STANDARD_SPLASH_RETIREMENT_PATH, Buffer.from(JSON.stringify({
    version: 1, kind: 'farm-standard-splash-retirement', valley: [oldSource], lanternwell: [], valleyMasters: [],
    lanternwellBooks: [], sourceDigests: [], sourceKeys: [],
  })))
  now += 5001
  keys.length = 0
  expect(await content.read(revision + '/' + path)).toBeNull()
  expect(keys).not.toContain('calendar-art/' + path)
  expect(keys).not.toContain('regional/splash-retirement.json')
  const detached = await production.read('active.json')
  expect(JSON.parse(Buffer.from(detached!).toString('utf8')).revoked).toEqual([path])
})
