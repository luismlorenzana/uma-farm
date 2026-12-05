import { createHash } from 'node:crypto'

const SEASONAL_PROFILES = new Set(['spring', 'summer', 'fall', 'winter'])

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

/** Farm avatars only select seasonal crops. Leave the portrait bases, face layers, and upstream master intact. */
export async function projectFarmProfiles(manifest, readVerified) {
  const replacements = new Map()
  const unused = new Set()
  if (!manifest.art) return { replacements, unused }
  const entries = new Map(manifest.files.map(file => [file.path, file]))
  const art = JSON.parse(await readVerified(entries.get(manifest.art)))
  const portraits = { ...art.dialoguePortraits }
  const indexRows = await Promise.all(Object.entries(portraits).map(async ([id, path]) => {
    const file = entries.get(path)
    const portrait = JSON.parse(await readVerified(file))
    const remove = Object.entries(portrait.bases ?? {}).filter(([look, base]) => base.profile && !SEASONAL_PROFILES.has(look))
    if (!remove.length) return null
    const bases = { ...portrait.bases }
    const candidates = remove.map(([look, base]) => {
      const { profile, ...kept } = base
      bases[look] = kept
      return profile.path
    })
    return { id, path, replacement: replaceJson(file, { ...portrait, bases }), candidates }
  }))
  for (const row of indexRows) {
    if (!row) continue
    replacements.set(row.path, row.replacement)
    portraits[row.id] = row.replacement.file.path
    for (const path of row.candidates) {
      if (typeof path !== 'string' || !path.startsWith('art/dialogue-portraits/')
        || !/\.(?:webp|png)$/.test(path) || !entries.has(path)) throw new Error('An unused Farm profile is outside the portrait release.')
      unused.add(path)
    }
  }
  if (!replacements.size) return { replacements, unused }
  replacements.set(manifest.art, replaceJson(entries.get(manifest.art), { ...art, dialoguePortraits: portraits }))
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
