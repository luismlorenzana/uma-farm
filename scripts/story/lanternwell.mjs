// Read the foundation registers; the story repo remains the source of truth.
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE, LANTERNWELL_VERSION, parseLanternwellCatalog } from '../../packages/domain/src/lanternwell/catalog.ts'

import { createRehearsal, parseCampaign } from '../../packages/domain/src/lanternwell/campaign.ts'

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

async function prepare() {
  const { values } = parseArgs({ options: { draft: { type: 'boolean' }, rehearsal: { type: 'boolean' }, source: { type: 'string' }, scripts: { type: 'string' } } })
  const book = resolve(values.source ?? resolve(repo, '../uma-story-authoring/content/farm/newworld'))
  if (values.rehearsal && (values.draft || values.scripts)) {
    throw new Error('The owner rehearsal uses the foundation projection and generated mechanics scenes.')
  }
  const source = values.rehearsal ? 'rehearsal' : values.draft ? 'draft' : 'accepted'
  const registers = resolve(book, source === 'accepted' ? 'kit/snapshots/nb1-accepted/registers' : 'registers')
  const files = ['world', 'places', 'heroines', 'teams', 'plan']
  const entries = await Promise.all(files.map(async name => {
    try {
      return [name, JSON.parse(await readFile(resolve(registers, name + '.json'), 'utf8'))]
    } catch {
      throw new Error('Could not read the ' + source + ' ' + name + ' register.')
    }
  }))
  const catalog = compileLanternwell(Object.fromEntries(entries), source)
  if (values.scripts) catalog.campaign = parseCampaign(JSON.parse(await readFile(resolve(values.scripts), 'utf8')), catalog)
  if (source !== 'accepted' && !catalog.campaign) {
    const rehearsal = createRehearsal(catalog)
    if (rehearsal.size !== catalog.chapters.length) throw new Error('A rehearsal chapter is missing an entrance or front.')
    parseCampaign({ version: 1, scripts: [...rehearsal.values()] }, catalog)
  }
  await mkdir(output, { recursive: true })
  const temporary = resolve(output, randomUUID() + '.tmp')
  try {
    await writeFile(temporary, JSON.stringify(catalog) + '\n', { flag: 'wx' })
    await rename(temporary, resolve(output, source === 'rehearsal' ? LANTERNWELL_REHEARSAL_FILE : LANTERNWELL_FILE))
  } finally {
    await rm(temporary, { force: true })
  }
  process.stdout.write('Lanternwell ' + source + ': ' + catalog.areas.length + ' areas, ' + catalog.places.length +
    ' places, ' + catalog.people.length + ' people, ' + catalog.chapters.length + ' chapters.\n')
}

prepare().catch(error => { console.error(error.message); process.exitCode = 1 })
