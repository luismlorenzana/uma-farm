import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { deriveNeutral } from './farm-derived-neutrals.mjs'
import { parseStandardSplashRetirement, usesRetiredSplash } from '../../packages/domain/src/story/splash-retirement.ts'
import { verifyWardrobeMaster } from './tier-wardrobe.mjs'
import { planNightDetachment, planOutingDetachment } from './tier-night-retire.mjs'

test('the splash policy blocks the exact old bytes and source keys while the same cue can use fresh approved media', () => {
  const sourceKey = 'art/universes/farm-life/images/fixture-garden-party.1234.png'
  const game = 'a'.repeat(64), source = 'b'.repeat(64), fresh = 'c'.repeat(64)
  const policy = parseStandardSplashRetirement({ version: 1, kind: 'farm-standard-splash-retirement',
    valley: [game], lanternwell: [], valleyMasters: [], lanternwellBooks: [], sourceDigests: [source], sourceKeys: [sourceKey] })
  assert.equal(usesRetiredSplash(policy, 'valley', { sha256: game }), true)
  assert.equal(usesRetiredSplash(policy, 'lanternwell', { sha256: fresh, sourceSha256: source }), true)
  assert.equal(usesRetiredSplash(policy, 'lanternwell', { sha256: fresh, sourceKey }), true)
  assert.equal(usesRetiredSplash(policy, 'valley', { sha256: fresh, path: 'art/illustrations/date-look-garden-party.webp' }), false)
})

test('a Farm Neutral proves the exact approved bytes and literal decoded crop', async () => {
  const source = await sharp({ create: { width: 1024, height: 1536, channels: 4, background: '#715426ff' } }).png().toBuffer()
  const sha256 = createHash('sha256').update(source).digest('hex')
  const expected = { sha256, bytes: source.length, width: 1024, height: 1536 }
  const result = await deriveNeutral(sharp, source, expected)
  assert.deepEqual(result.crop, { left: 249, top: 12, width: 525, height: 700 })
  const decoded = await sharp(result.webp).raw().toBuffer({ resolveWithObject: true })
  assert.equal(decoded.info.width, 525)
  assert.equal(decoded.info.height, 700)
  await assert.rejects(deriveNeutral(sharp, source, { ...expected, sha256: 'b'.repeat(64) }), /differ from approval/)
})

const outfitNames = ['spring','summer','fall','winter','farm-work','garden-party','magical-transformation-var01',
  'magical-transformation-var02','swimsuit','wedding','pajamas']
function data() {
  const actorId = 'sample', storyId = '990001'
  const baseSha = '1'.repeat(64), splashSha = '2'.repeat(64)
  const actor = {
    actorId, storyId,
    outfits: outfitNames.map((outfit, i) => {
      const slot = outfit === 'pajamas' ? 'DATE01' : 'BASE' + String(i+1).padStart(2, '0'), folder = 'characters/sample/' + slot + '-' + outfit
      return { outfit, slot, base: { sha256: baseSha, path: folder + '/base.1111111111111111.png' },
        ...(outfit==='pajamas' ? { splash: {
          sha256:splashSha, sourceBaseSha256:baseSha, path:folder+'/splash.2222222222222222.png', scene:'pajamas-bedroom-recline',
        } } : {}) }
    }),
  }
  const bases = Object.fromEntries(outfitNames.map(outfit => [outfit, { path:outfit+'.webp',sha256:'3'.repeat(64) }]))
  const painting = { id:'pajamas-bedroom-recline',outfit:'pajamas',path:'painting.webp',sha256:'4'.repeat(64),
    thumbnail:{path:'thumb.webp',sha256:'5'.repeat(64)} }
  const files = new Map(Object.values(bases).map(file => [file.path,{...file,wardrobeSourceSha256:baseSha}]))
  for (const art of [painting,painting.thumbnail]) files.set(art.path,{...art,wardrobeSourceSha256:splashSha})
  return {
    catalog:{ schemaVersion:1, kind:'farm-wardrobe', actors:[actor], illustratedOutfits:['pajamas'] },
    members:[{rankerId:actorId,storyId}], art:{dialoguePortraits:{[storyId]:'portraits'},illustrations:{[storyId]:'scenes'}},
    files,read:async path=>path==='portraits'?{bases}:{scenes:[painting]},
  }
}
test('a Farm candidate can ship the selected splash scope with all outfits', async () => {
  await verifyWardrobeMaster(data())
})
test('blocks a new catalog paired with a crop from an earlier base or an unrelated thumbnail', async () => {
  const crop = data()
  crop.files.get('spring.webp').wardrobeSourceSha256 = '0'.repeat(64)
  await assert.rejects(verifyWardrobeMaster(crop), /dialogue portrait approved/)
  const thumbnail = data()
  thumbnail.files.get('thumb.webp').wardrobeSourceSha256 = '0'.repeat(64)
  await assert.rejects(verifyWardrobeMaster(thumbnail), /approved painting and its replay thumbnail/)
})


test('an old numbered binding detaches only if its bytes have no surviving alias', async () => {
  const stamp = (path, code) => ({ path, sha256: code.repeat(64), bytes: 1 })
  const physical = file => ({ ...file, path: 'master/object.' + file.sha256 + file.path.slice(file.path.lastIndexOf('.')) })
  const master = stamp('master/index.fixture.json', 'a')
  const art = stamp('data/art.fixture.json', 'b')
  const portrait = stamp('art/dialogue-portraits/fixture.json', 'c')
  const old = stamp('art/numbered-night.webp', 'd')
  const wins = stamp('art/regular-night.webp', 'e')
  const both = stamp('art/another-numbered-night.webp', 'e')
  const objects = [art, portrait, old, wins, both].map(physical)
  const record = { bases: { 'pajamas-2': { path: old.path }, 'wedding-anniversary-1': { path: both.path },
    pajamas: { path: wins.path } }, faces: {} }
  const docs = new Map([[master.path, { art: art.path, files: [art, portrait, old, wins, both] }],
    [physical(art).path, { dialoguePortraits: { '990001': portrait.path } }], [physical(portrait).path, record]])
  const release = { master, story: stamp('story/index.fixture.json', '1'), roster: stamp('roster/selection.fixture.json', '2'), files: objects }
  const before = JSON.stringify(record)
  const result = await planNightDetachment([release], async file => {
    assert.ok(docs.has(file.path), 'readback never fetches a visual file')
    return docs.get(file.path)
  })
  assert.deepEqual(result.files, [physical(old)])
  assert.equal(result.held, 1)
  assert.equal(JSON.stringify(record), before)
})

test('old outing bases, faces and previews can be removed from a cold retained manifest', async () => {
  const file = (path, code) => ({ path, sha256: code.repeat(64), bytes: 1 })
  const physical = row => ({ ...row, path: 'master/object.' + row.sha256 + row.path.slice(row.path.lastIndexOf('.')) })
  const master = file('master/index.fixture.json', '1')
  const index = file('art/art.fixture.json', '2')
  const portrait = file('art/portraits.fixture.json', '3')
  const illustrations = file('art/illustrations.fixture.json', '4')
  const kimono = file('art/kimono.png', '5')
  const dinner = file('art/dinner.webp', '6')
  const dinnerFace = file('art/dinner-face.webp', '7')
  const dinnerSplash = file('art/dinner-scene.webp', '8')
  const dinnerPreview = file('art/dinner-preview.webp', '9')
  const garden = file('art/garden.webp', 'a')
  const night = file('art/night.webp', 'b')
  const shared = file('art/dedicated-duo.webp', '8')
  const logical = [index, portrait, illustrations, kimono, dinner, dinnerFace, dinnerSplash, dinnerPreview, garden, night, shared]
  const docs = new Map([
    [master.path, { art: index.path, files: logical }],
    [physical(index).path, { dialoguePortraits: { fixture: portrait.path }, illustrations: { fixture: illustrations.path } }],
    [physical(portrait).path, { bases: { kimono, dinner, 'garden-party': garden, pajamas: night }, faces: { 'look-dinner-happy': dinnerFace } }],
    [physical(illustrations).path, { scenes: [
      { id: 'date-look-dinner', outfit: 'dinner', ...dinnerSplash, thumbnail: dinnerPreview },
      { id: 'duo-independent', outfit: 'dinner', ...shared },
      { id: 'date-look-pajamas', outfit: 'pajamas', ...night },
    ] }],
  ])
  const release = { master, story: file('story/index.fixture.json', 'c'), roster: file('roster/selection.fixture.json', 'd'),
    files: logical.map(physical) }
  const plan = await planOutingDetachment([release], async row => {
    assert.ok(docs.has(row.path), 'cold planning does not read retired media')
    return docs.get(row.path)
  })
  assert.deepEqual(plan.files, [kimono, dinner, dinnerFace, dinnerPreview].map(physical))
  assert.deepEqual(plan.heldFiles.map(row => row.path), [physical(shared).path])
  assert.equal(plan.references.get(physical(dinnerPreview).path)[0].actor, 'fixture')
})
