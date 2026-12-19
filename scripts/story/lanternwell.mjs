// Read the foundation registers; the story repo remains the source of truth.
import { mkdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE, LANTERNWELL_VERSION, parseLanternwellCatalog } from '../../packages/domain/src/lanternwell/catalog.ts'

import { createRehearsal, parseCampaign } from '../../packages/domain/src/lanternwell/campaign.ts'

import { canonicalLanternwell, lanternwellBookPath, LANTERNWELL_COMMAND_VERSION, LANTERNWELL_HOME_STORY_COMMAND_VERSION, LANTERNWELL_RELEASE_FILE,
  LANTERNWELL_REHEARSAL_RELEASE_FILE, parseLanternwellBook, parseLanternwellManifest } from '../../packages/domain/src/lanternwell/release.ts'

import { isLanternwellWebp, lanternwellAssetPath } from '../../packages/domain/src/lanternwell/presentation.ts'
import { standardFile } from './tier-release.mjs'

const repo = fileURLToPath(new URL('../../', import.meta.url))
const output = resolve(repo, 'content/lanternwell')

export function compileLanternwell({ world, places, heroines, teams, plan }, source) {
  const names = new Map([...world.quarters, ...world.cities, ...world.regions].map(a => [a.id, a]))
  names.set('green-belt', { name: 'Green Belt' })
  names.set('lantern-house', { name: 'Lantern House' })
  const counts = new Map()
  for (const place of places.places) counts.set(place.area, (counts.get(place.area) ?? 0) + 1)
  const cities = world.areas.filter(a => a.kind === 'city')
  const quarters = world.areas.filter(a => a.kind === 'quarter')
  if (cities.length !== 5 || quarters.length !== 5) throw new Error('Lanternwell needs five Road cities and five Home quarters.')
  if (world.areas.some(a => (counts.get(a.id) ?? 0) < a.min)) throw new Error('An area is below its authored place minimum.')
  for (const city of cities) {
    const local = places.places.filter(place => place.area === city.id)
    if (!world.regions.some(region => region.city === city.id) ||
      !local.some(place => place.kind === 'station') || !local.some(place => place.kind === 'base')) {
      throw new Error('A Road city is missing its station, base or mirror.')
    }
  }
  return parseLanternwellCatalog({
    version: LANTERNWELL_VERSION, source,
    areas: world.areas.map(({ id, kind }) => ({ id, kind, name: names.get(id)?.name, city: names.get(id)?.city || undefined, farm: names.get(id)?.farm || undefined })),
    places: places.places.map(({ id, name, area, kind }) => ({ id, name, area, kind })),
    people: heroines.heroines.map(({ key, name, quarter, team, romanceFloor }) => ({ id: key, name, quarter, team, romance: romanceFloor === 'route' })),
    teams: teams.teams.map(({ number, city, leader }) => ({ number, city, leader })),
    chapters: plan.chapters.map(({ id, order, act, kind, leads, cast, needs, battles, area, team }) =>
      ({ id, order, act, kind, leads, cast, needs, battles, area: area || undefined, team })),
  })
}

async function replaceFile(directory, file, text) {
  const temporary = resolve(directory, randomUUID() + '.tmp')
  try {
    await writeFile(temporary, text, { flag: 'wx' })
    await rename(temporary, resolve(directory, file))
  } finally {
    await rm(temporary, { force: true })
  }
}

async function prepare() {
  const { values } = parseArgs({ options: {
    draft: { type: 'boolean' }, rehearsal: { type: 'boolean' }, source: { type: 'string' },
    registers: { type: 'string' }, scripts: { type: 'string' }, profile: { type: 'string' }, out: { type: 'string' },
    'standard-assets': { type: 'string' },
  } })
  const book = resolve(values.source ?? resolve(repo, '../uma-story-authoring/content/farm/newworld'))
  if (values.rehearsal && (values.draft || values.scripts)) {
    throw new Error('The owner rehearsal uses the foundation projection and generated mechanics scenes.')
  }
  const source = values.rehearsal ? 'rehearsal' : values.draft ? 'draft' : 'accepted'
  if (source === 'accepted' && !values.scripts) throw new Error('An accepted Lanternwell release requires --scripts.')
  const registers = resolve(values.registers ?? resolve(book, source === 'accepted' ? 'kit/snapshots/nb1-accepted/registers' : 'registers'))
  const directory = resolve(values.out ?? output)
  const files = ['world', 'places', 'heroines', 'teams', 'plan']
  const entries = await Promise.all(files.map(async name => {
    try {
      return [name, JSON.parse(await readFile(resolve(registers, name + '.json'), 'utf8'))]
    } catch {
      throw new Error('Could not read the ' + source + ' ' + name + ' register.')
    }
  }))
  const catalog = compileLanternwell(Object.fromEntries(entries), source)
  let campaign
  if (values.scripts) {
    campaign = parseCampaign(JSON.parse(await readFile(resolve(values.scripts), 'utf8')), catalog)
  } else {
    const rehearsal = createRehearsal(catalog)
    const missing = catalog.chapters.find(chapter => !rehearsal.has(chapter.id))
    if (missing) throw new Error('A rehearsal chapter is missing an entrance or front: ' + missing.id)
    campaign = parseCampaign({ version: 1, scripts: [...rehearsal.values()] }, catalog)
  }

  const text = canonicalLanternwell({ ...catalog, campaign })
  parseLanternwellBook(text, source)
  const release = createHash('sha256').update(text).digest('hex')
  const manifest = parseLanternwellManifest({ version: 1, kind: source, profile: values.profile ?? source,
    commands: campaign.homeStories ? LANTERNWELL_HOME_STORY_COMMAND_VERSION : LANTERNWELL_COMMAND_VERSION, release, bytes: Buffer.byteLength(text) })
  const payload = lanternwellBookPath(release)
  const art = Object.values(campaign.presentation?.assets ?? {})
  if (art.length && !values['standard-assets']) throw new Error('Use --standard-assets for a campaign with standard presentation.')
  const stagedAssets = new Map()
  if (art.length) {
    const root = await realpath(resolve(values['standard-assets']))
    for (const asset of art) {
      const path = lanternwellAssetPath(asset.sha256)
      const bytes = await standardFile(root, path)
      if (bytes.length !== asset.bytes || !isLanternwellWebp(bytes) || createHash('sha256').update(bytes).digest('hex') !== asset.sha256) {
        throw new Error('Invalid standard asset: ' + path)
      }
      stagedAssets.set(path, bytes)
    }
  }
  await mkdir(directory, { recursive: true })
  for (const [path, bytes] of stagedAssets) {
    const existing = await readFile(resolve(directory, path)).catch(error => {
      if (error.code !== 'ENOENT') throw error
      return null
    })
    if (existing && !existing.equals(bytes)) throw new Error('Existing Lanternwell asset differs from ' + path)
    if (!existing) await replaceFile(directory, path, bytes)
  }
  const prior = await readFile(resolve(directory, payload), 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error
    return null
  })
  if (prior !== null && prior !== text) throw new Error('Existing Lanternwell archive differs from ' + payload)
  if (prior === null) await replaceFile(directory, payload, text)
  if (source === 'rehearsal') await replaceFile(directory, LANTERNWELL_REHEARSAL_FILE, JSON.stringify(catalog) + '\n')
  if (source === 'draft') await replaceFile(directory, LANTERNWELL_FILE, JSON.stringify({ ...catalog, campaign }) + '\n')
  await replaceFile(directory, source === 'rehearsal' ? LANTERNWELL_REHEARSAL_RELEASE_FILE : LANTERNWELL_RELEASE_FILE,
    JSON.stringify(manifest) + '\n')
  process.stdout.write('Lanternwell ' + source + ' ' + manifest.profile + ' ' + release + ': ' + catalog.areas.length +
    ' areas, ' + catalog.places.length + ' places, ' + catalog.people.length + ' people, ' + campaign.scripts.length + ' playable chapters.\n')
}

prepare().catch(error => { console.error(error.message); process.exitCode = 1 })
