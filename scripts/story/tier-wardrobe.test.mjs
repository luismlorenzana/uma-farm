import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verifyWardrobeMaster } from './tier-wardrobe.mjs'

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
