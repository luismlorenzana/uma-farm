import { createHash } from 'node:crypto'

import { FARM_SEASONAL_OUTFITS, isRetiredFarmIllustration, isRetiredFarmOutfit } from '../../packages/domain/src/story/farm-base-art.ts'
const SEASONAL_PROFILES = new Set(FARM_SEASONAL_OUTFITS)
const owns = (row, key) => Object.hasOwn(row, key)

function replaceJson(file, value) {
  const bytes = Buffer.from(JSON.stringify(value) + '\n')
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  const stem = file.path.replace(/(?:\.[a-f0-9]{8,64})?\.json$/, '')
  return { file: { path: `${stem}.${sha256.slice(0, 16)}.json`, bytes: bytes.length, sha256 }, bytes }
}

function keepReferences(value, unused) {
  if (typeof value === 'string') unused.delete(value)
  else if (value && typeof value === 'object') {
    for (const child of Object.values(value)) keepReferences(child, unused)
  }
}

/** Project only current standard wardrobe references. Existing retained editions keep their manifests. */
export async function projectFarmProfiles(manifest, readVerified) {
  const replacements = new Map()
  const unused = new Set()
  if (!manifest.art) return { replacements, unused }
  const entries = new Map(manifest.files.map(file => [file.path, file]))
  const art = JSON.parse(await readVerified(entries.get(manifest.art)))
  function retire(path) {
    if (typeof path !== 'string' || !path.startsWith('art/') || !/\.(?:webp|png)$/.test(path) || !entries.has(path)) {
      throw new Error('Retired wardrobe media is outside the master release.')
    }
    unused.add(path)
  }
  const project = async (family, prune) => {
    if (!art[family]) return
    const rows = await Promise.all(Object.entries(art[family]).map(async ([id, path]) => {
      const file = entries.get(path)
      const record = JSON.parse(await readVerified(file))
      if (!prune(record)) return [id, path]
      const replacement = replaceJson(file, record)
      replacements.set(path, replacement)
      return [id, replacement.file.path]
    }))
    art[family] = Object.fromEntries(rows)
  }
  await project('dialoguePortraits', portrait => {
    const names = Object.keys(portrait.bases ?? {})
    const retired = names.filter(isRetiredFarmOutfit)
    let changed = retired.length > 0
    for (const outfit of names) {
      const base = portrait.bases[outfit]
      if (isRetiredFarmOutfit(outfit)) {
        retire(base.path)
        if (base.profile) retire(base.profile.path)
        delete portrait.bases[outfit]
      } else if (base.profile && !SEASONAL_PROFILES.has(outfit)) {
        retire(base.profile.path)
        delete base.profile
        changed = true
      }
    }
    if (!Object.keys(portrait.bases ?? {}).length) throw new Error('A Farm portrait needs a regular base.')
    for (const face of Object.keys(portrait.faces ?? {})) {
      if (!retired.some(outfit => face.startsWith('look-' + outfit + '-'))) continue
      retire(portrait.faces[face].path)
      delete portrait.faces[face]
    }
    return changed
  })
  await project('illustrations', illustration => {
    const scenes = illustration.scenes ?? []
    illustration.scenes = scenes.filter(scene => {
      if (!isRetiredFarmIllustration(scene)) return true
      retire(scene.path)
      if (scene.thumbnail) retire(scene.thumbnail.path)
      return false
    })
    return scenes.length !== illustration.scenes.length
  })
  await project('characterSprites', sprite => {
    if (!sprite.variants || !owns(sprite.variants, 'pajamas')) return false
    retire(sprite.variants.pajamas.page.path)
    delete sprite.variants.pajamas
    return true
  })
  if (!replacements.size) return { replacements, unused }
  replacements.set(manifest.art, replaceJson(entries.get(manifest.art), art))
  // A crop can share a file with a seasonal crop or another art family. Keep every surviving reference.
  const json = manifest.files.filter(file => file.path.endsWith('.json'))
  for (let i = 0; i < json.length; i += 24) {
    await Promise.all(json.slice(i, i + 24).map(async file => {
      const bytes = replacements.get(file.path)?.bytes ?? await readVerified(file)
      keepReferences(JSON.parse(bytes), unused)
    }))
  }
  return { replacements, unused }
}
