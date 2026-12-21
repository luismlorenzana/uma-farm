// Compile the first official Valley edition from signed inputs in ignored content.
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { buildRelease, releaseCheck } from './release.mjs'
import { standardFile } from './tier-release.mjs'

const { parseTierRoster, TOWN_LANES, activeTierMembers } = await import('../../packages/domain/src/region/tier.ts')
const { parseFarmPlates, parseTierRelease, tierFiles, TIER_COMPATIBILITY, validateTierIndexes } =
  await import('../../packages/domain/src/region/tier-release.ts')
const { projectTierStory, tierStories, tierStoryParts } = await import('../../packages/domain/src/region/tier-story.ts')
const { readStoryPack } = await import('../../packages/domain/src/story/pack.ts')
const { FARM_BASE_SLOTS } = await import('../../packages/domain/src/story/farm-base-art.ts')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const encoded = value => Buffer.from(JSON.stringify(value) + '\n')
const parse = bytes => JSON.parse(bytes.toString('utf8'))
const TIERS = ['T1', 'T2', 'T3', 'T4']

function officialMembers(ranker) {
  const rows = ranker.rankerCanon.officialRoster.flatMap((board, index) => board.tiers.flatMap(tier =>
    tier.slots.map(({ pick }) => ({ pick, tier: tier.tier, town: TOWN_LANES[index][0] }))))
  if (rows.length !== 200 || new Set(rows.map(row => row.pick.id)).size !== 200) throw new Error('Expected 200 exact official Ranker picks.')
  return rows
}

export function placeOfficialValley(ranker, sourceRoster, crosswalk) {
  const previous = new Map(activeTierMembers(parseTierRoster(sourceRoster)).map(row => [row.storyId, row]))
  const official = officialMembers(ranker)
  const accepted = new Map(crosswalk.map(row => [row.rankerPickId, row]))
  const rows = official.map(({ pick, tier, town }) => {
    const match = accepted.get(pick.id)
    const old = match?.existingValley && previous.get(match.existingValley.storyId)
    if (!match || match.officialTier !== tier || (match.existingValley && (!old ||
      old.rankerId !== match.existingValley.rankerId || old.town !== match.existingValley.town))) {
      throw new Error('The identity crosswalk differs from the pinned Valley or Ranker.')
    }
    return { rankerId: pick.id, actor: match.officialActorId, name: pick.name, tier, preferredTown: town,
      storyId: old?.storyId ?? null, town: old?.town ?? null, old }
  })
  const incoming = rows.filter(row => !row.old).sort((a, b) => a.rankerId.localeCompare(b.rankerId))
  // Reserved numeric Valley IDs for this initial cohort, persisted in the roster beside the official picks.
  // Carry these identities forward with the normal regional compatibility check.
  incoming.forEach((row, index) => {
    const id = String(9_700_001 + index)
    if (previous.has(id)) throw new Error('The official Valley native ID range is already occupied.')
    row.storyId = id
  })
  for (const tier of TIERS) {
    const local = rows.filter(row => row.tier === tier)
    const areas = new Map(TOWN_LANES.map(([town, lane]) => [town, { lane, rows: local.filter(row => row.town === town) }]))
    if ([...areas.values()].some(area => area.rows.length > 10)) throw new Error('A shared Valley tier overfills a town.')
    for (const row of local.filter(row => !row.old)) {
      const at = [row.preferredTown, ...areas.keys()].find(town => areas.get(town).rows.length < 10)
      if (!at) throw new Error('There is no town seat for an official pick.')
      row.town = at
      areas.get(at).rows.push(row)
    }
    for (const area of areas.values()) {
      area.rows.forEach((row, index) => { row.slot = index + 1; row.lane = area.lane })
    }
  }
  const roster = parseTierRoster({
    version: 1, tiers: TIERS, ranker: { revision: ranker.rankerCanon.revision, sha256: sha(encoded(ranker.rankerCanon.officialRoster)) },
    members: rows,
  })
  return { roster, rows, previous }
}

function forbidden(value, removed) {
  if (typeof value === 'string') {
    return removed.has(value) || [...value.matchAll(/\{(?:uma|name|who):([s0-9]+)\}/g)].some(([, id]) => removed.has(id))
  }
  if (Array.isArray(value)) return value.some(item => forbidden(item, removed))
  return value !== null && typeof value === 'object' &&
    Object.entries(value).some(([key, item]) => removed.has(key) || forbidden(item, removed))
}

function populateStaff(town, rows) {
  const actors = new Map(rows.map(row => [row.storyId, row.town]))
  const offices = structuredClone(town.professions)
  for (const [area] of TOWN_LANES) {
    const staff = new Set()
    const openSeats = []
    offices.forEach(job => {
      const shifts = area === TOWN_LANES[0][0] ? job.partners : job.partnersByTown[area]
      shifts.forEach((id, index) => {
        if (actors.get(id) === area) staff.add(id)
        else {
          shifts[index] = null
          openSeats.push([shifts, index])
        }
      })
    })
    rows.filter(row => row.town === area && !staff.has(row.storyId)).forEach((row, index) => {
      if (!openSeats[index]) throw new Error('There is no compatible office for an official resident.')
      const [seats, shift] = openSeats[index]
      seats[shift] = row.storyId
    })
  }
  return { ...town, professions: offices }
}

export function projectOfficialValley(source, roster, rows, previous) {
  const cast = new Map(source.cast.umas.map(row => [row.characterId, row]))
  const selected = new Set(rows.map(row => row.storyId))
  const removed = new Set([...previous.keys()].filter(id => !selected.has(id)))
  const baseline = new Map()
  const acceptedRoutes = {}, acceptedBibles = {}
  const outcomes = new Map()
  const { umas, routes, pairs, ...shared } = source
  for (const row of rows) {
    const id = row.storyId
    const bible = umas[id], route = routes[id]
    if (!row.old || !bible || !route) {
      baseline.set(id, row.old ? 'no-published-route' : 'incoming')
      continue
    }
    const availableRungs = (bible.route ?? []).filter(rung => !forbidden(rung, removed))
    const removedRungs = new Set((bible.route ?? []).filter(rung => !availableRungs.includes(rung)).map(rung => rung.id))
    const events = route.events.filter(event => !removedRungs.has(event.id) && !forbidden(event, removed))
    if (!events.length || forbidden({ ...bible, route: availableRungs }, removed)) {
      baseline.set(id, 'unavailable-actor-dependency')
      continue
    }
    acceptedBibles[id] = { ...bible, ...(bible.route ? { route: availableRungs } : {}) }
    acceptedRoutes[id] = { ...route, events }
    outcomes.set(id, { acceptedEventCount: events.length, omittedEventCount: route.events.length - events.length,
      nativeArrival: !events.some(event => event.id === 'arrival') })
  }
  const filter = (values, keep) => Object.fromEntries(Object.entries(values).filter(([id, item]) => keep(id, item)))
  const safeCast = rows.map(row => {
    const entry = cast.get(row.storyId)
    if (!entry) return { characterId: row.storyId, town: row.town, name: row.name }
    const { chapters, meet, routine, ...identity } = entry
    const available = new Set(acceptedRoutes[row.storyId]?.events.map(event => event.id))
    const compatibleChapters = chapters?.filter(chapter => !forbidden(chapter.gate, removed)).map(chapter => ({
      ...chapter, events: chapter.events?.filter(event => available.has(event)),
    })).filter(chapter => chapter.events?.length)
    return { ...identity, town: row.town, ...(routine ? { routine: routine.filter(stop => !forbidden(stop, removed)) } : {}),
      ...(compatibleChapters?.length ? { chapters: compatibleChapters } : {}),
      ...(meet && !forbidden(meet, removed) ? { meet } : {}) }
  })
  const household = shared.household && {
    ...shared.household,
    scenes: shared.household.scenes?.filter(scene => !forbidden({ ...scene, each: undefined }, removed)),
    houseLines: filter(shared.household.houseLines ?? {}, (id, item) => selected.has(id) && !forbidden(item, removed)),
    duoLines: filter(shared.household.duoLines ?? {}, (_, item) => !forbidden(item, removed)),
  }
  const projected = projectTierStory({
    ...shared,
    cast: { version: 1, umas: safeCast },
    town: populateStaff(shared.town, rows),
    opening: forbidden(shared.opening, removed) ? undefined : shared.opening,
    ...(household ? { household } : {}),
    umas: acceptedBibles,
    routes: acceptedRoutes,
    pairs: filter(pairs, (id, item) => id.split('-').every(actor => selected.has(actor)) && !forbidden(item, removed)),
  }, roster, new Set(baseline.keys()))
  const read = readStoryPack(projected)
  tierStories(read.pack, roster)
  return { projected, baseline, outcomes }
}

async function compile(input, artFile, crosswalkFile, out, build) {
  const source = name => standardFile(input, name).then(parse)
  const [pointer, ranker, oldRoster, oldStory, master, crosswalk, art] = await Promise.all([
    source('previous-pointer.json'), source('ranker.json'), source('roster.json'), source('story.json'), source('master.json'),
    readFile(crosswalkFile).then(parse), readFile(artFile).then(parse),
  ])
  const inputs = [['roster.json', pointer.roster], ['story.json', pointer.story], ['master.json', pointer.master],
    ...Object.entries(oldStory.files).map(([name, ref]) => ['story/' + name + '.json', ref])]
  const signed = new Map()
  for (let at = 0; at < inputs.length; at += 32) {
    await Promise.all(inputs.slice(at, at + 32).map(async ([name, ref]) => {
      const bytes = await standardFile(input, name)
      if (sha(bytes) !== ref.sha256 || bytes.length !== ref.bytes) throw new Error('Verified Valley source differs: ' + name)
      signed.set(name, parse(bytes))
    }))
  }
  const authority = art.sourcePins.find(pin => pin.key === 'ranker/plan.json')
  if (sha(await standardFile(input, 'ranker.json')) !== authority?.sha256) throw new Error('The plate receipt and Ranker snapshot disagree.')
  if (crosswalk.currentEdition.sha256 !== pointer.roster.sha256) throw new Error('The identity crosswalk does not pin the outgoing Valley.')
  const { roster, rows, previous } = placeOfficialValley(ranker, oldRoster, crosswalk.crosswalk)
  const projected = projectOfficialValley(tierStoryParts(oldStory, name => signed.get('story/' + name + '.json')), roster, rows, previous)
  const checked = releaseCheck(projected.projected)
  if (checked.errors.length) {
    await writeFile(join(input, 'projection-errors.json'), encoded(checked.errors))
    throw new Error(`The Valley Story projection has ${checked.errors.length} validation errors. See the private receipt.`)
  }
  await mkdir(out, { recursive: true })
  const stage = await mkdtemp(join(out, 'candidate-'))
  await Promise.all(['roster', 'master'].map(name => mkdir(join(stage, name))))
  for (const [id, route] of Object.entries(checked.files.routes)) {
    const accepted = new Map(projected.projected.routes[id].events.map(event => [event.id, event]))
    if (route.events.length !== accepted.size || route.events.some(event => !isDeepStrictEqual(event, accepted.get(event.id)))) {
      throw new Error('The compiler altered a published Valley event.')
    }
  }
  const story = await buildRelease({ edition: projected.projected, out: stage, builtAt: oldStory.builtAt, validate: ({ pack, errors }) => {
    if (errors.length || pack.cast.umas.length !== 200) throw new Error('The projected Valley story lost a resident or released scene.')
    tierStories(pack, roster)
  } })
  const files = new Map(Object.values(story.index.files).map(file => [file.path, file]))
  const index = async (name, value) => {
    const bytes = encoded(value), sha256 = sha(bytes), path = name + '.' + sha256 + '.json'
    await writeFile(join(stage, path), bytes)
    return { path, sha256, bytes: bytes.length }
  }
  const sourceSets = master.sets, sets = {}, logical = []
  const allowed = new Set([...rows.map(row => row.storyId), ...(projected.projected.town.people ?? []).map(row => row.characterId)])
  const legacyMaster = await readdir(join(input, 'master-legacy'))
  const byHash = new Map()
  for (const file of legacyMaster) {
    const bytes = await standardFile(input, 'master-legacy/' + file)
    byHash.set(sha(bytes), bytes)
  }
  for (const [set, sourcePath] of Object.entries(sourceSets)) {
    const sourceFile = master.files.find(file => file.path === sourcePath)
    const original = byHash.get(sourceFile.sha256)
    if (!original || original.length !== sourceFile.bytes) throw new Error('Missing signed Valley master set ' + set)
    const value = parse(original)
    if (set === 'characters') value.items = value.items.filter(row => allowed.has(String(row.id)))
    if (set === 'outfits') value.items = value.items.filter(row => allowed.has(String(row.characterId)))
    const target = await index('master/object', value)
    const path = 'data/' + set + '.' + target.sha256.slice(0, 16) + '.json'
    files.set(target.path, target)
    sets[set] = path
    logical.push({ ...target, path })
  }
  const version = sha(Buffer.from(logical.map(file => file.sha256).sort().join(''))).slice(0, 12)
  const scopedMaster = await index('master/index', { schemaMajor: master.schemaMajor, schemaVersion: master.schemaVersion,
    version, createdAt: master.createdAt, sources: master.sources, sets, art: null, files: logical })
  const approved = new Map(art.slots.map(row => [row.actor + '/' + row.outfit, row]))
  if (art.count !== 2200 || art.slots.length !== 2200 || approved.size !== 2200) throw new Error('Expected 2,200 exact approved Base Art rows.')
  const plates = rows.flatMap(row => Object.keys(FARM_BASE_SLOTS).map(outfit => {
    const slot = approved.get(row.actor + '/' + outfit)
    if (!slot) throw new Error('A current official actor or outfit is missing its approved file.')
    const { sha256, bytes } = slot
    const path = 'master/plate.' + sha256 + '.png'
    if (files.has(path) && files.get(path).bytes !== bytes) throw new Error('Conflicting plate object sizes.')
    files.set(path, { path, sha256, bytes })
    return { storyId: row.storyId, rankerId: row.rankerId, outfit, sha256 }
  }))
  const plateIndex = await index('master/plates', { version: 1, plates })
  const storyIndex = await index('story/index', story.index)
  const finalRoster = { ...roster, contentRevision: sha(encoded([storyIndex.sha256, scopedMaster.sha256, plateIndex.sha256])) }
  const release = parseTierRelease({
    version: 1, compatibility: TIER_COMPATIBILITY, build, save: 9, family: 'official',
    nativeBaseline: [...projected.baseline.keys()], roster: await index('roster/selection', finalRoster),
    story: storyIndex, master: scopedMaster, plates: plateIndex, files: [...files.values()], splashHashes: [],
  })
  validateTierIndexes(release, finalRoster, story.index)
  parseFarmPlates({ version: 1, plates }, release, finalRoster)
  await writeFile(join(stage, 'active.json'), encoded(release))
  await writeFile(join(stage, 'official-valley-receipt.json'), encoded({ edition: release.roster.sha256,
    source: { roster: pointer.roster, story: pointer.story, master: pointer.master, ranker: authority },
    objects: tierFiles(release).length, plates: plates.length, inheritedRoutes: story.summary.routes,
    nativeBaseline: projected.baseline.size, bindings: rows.map(row => ({
      actor: row.actor, rankerId: row.rankerId, storyId: row.storyId, town: row.town,
      baseline: projected.baseline.get(row.storyId) ?? null, prior: row.old?.storyId ?? null, ...projected.outcomes.get(row.storyId),
    })) }))
  console.log(JSON.stringify({ stage, edition: release.roster.sha256, residents: roster.members.length,
    inheritedRoutes: story.summary.routes, nativeBaseline: projected.baseline.size, plates: plates.length }))
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [input, art, crosswalk, out, build = 'development'] = process.argv.slice(2)
  if (!input || !art || !crosswalk || !out || !resolve(out).split(/[\\/]/).includes('content')) throw new Error(
    'Use official-valley.mjs <signed-input-directory> <approved-art-receipt> <identity-crosswalk> <ignored-content-output> [build].')
  await compile(await realpath(input), resolve(art), resolve(crosswalk), resolve(out), build)
}
