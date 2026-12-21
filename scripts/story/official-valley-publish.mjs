// Stage or select the first official Valley using signed Farm storage. Existing Valley and player saves are read-only.
import { createHash } from 'node:crypto'
import { realpath, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { realGcloud } from './ship.mjs'
import { standardFile } from './tier-release.mjs'
import { applyApprovedStory, assertStoryOnly, officialStoryApprovalPin, readOfficialStoryApproval, same, verifiedJson } from './official-valley-dates.mjs'
import { releasedStoryPack } from '../../packages/domain/src/story/release.ts'
import { parseFarmPlates, parseTierRelease, OFFICIAL_VALLEY_POINTER, tierFiles, validateTierIndexes } from '../../packages/domain/src/region/tier-release.ts'

const farm = 'uma-farm-content'
const platform = 'uma-platform-content'
const prefix = 'regional/'
const hosted = 'https://uma-farm.web.app'
const hash = (bytes, algorithm = 'sha256', encoding = 'hex') => createHash(algorithm).update(bytes).digest(encoding)
const parse = bytes => JSON.parse(bytes.toString('utf8'))
const key = path => prefix + path

function cloud(token) {
  const service = 'https://storage.googleapis.com'
  const auth = { Authorization: 'Bearer ' + token }
  async function get(path, missing = false) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(service + path, { headers: auth, signal: AbortSignal.timeout(30_000) })
        if (res.ok) return res
        if (res.status === 404 && missing) return null
        if (res.status < 500 && res.status !== 429) throw new Error('Storage read returned ' + res.status)
      } catch (error) {
        if (attempt === 2 || !(error instanceof TypeError)) throw error
      }
    }
    throw new Error('Storage read did not complete.')
  }
  const object = (bucket, name) => '/storage/v1/b/' + bucket + '/o/' + encodeURIComponent(name)
  const meta = async (bucket, name) => (await get(object(bucket, name), true))?.json()
  const read = async (bucket, name, generation) =>
    Buffer.from(await (await get(object(bucket, name) + '?alt=media&generation=' + generation)).arrayBuffer())
  async function list(bucket, prefix) {
    const result = new Map()
    let page
    do {
      const params = new URLSearchParams({ prefix, fields: 'nextPageToken,items(name,generation,size,md5Hash)', maxResults: '1000' })
      if (page) params.set('pageToken', page)
      const data = await (await get('/storage/v1/b/' + bucket + '/o?' + params)).json()
      for (const row of data.items ?? []) result.set(row.name, row)
      page = data.nextPageToken
    } while (page)
    return result
  }
  async function put(name, bytes, generation, cacheControl) {
    const boundary = 'farm-official-valley-' + hash(bytes).slice(0, 24)
    const meta = JSON.stringify({ name, contentType: 'application/json', cacheControl })
    const body = Buffer.concat([Buffer.from('--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
      meta + '\r\n--' + boundary + '\r\nContent-Type: application/json\r\n\r\n'), bytes, Buffer.from('\r\n--' + boundary + '--\r\n')])
    const query = new URLSearchParams({ uploadType: 'multipart', ifGenerationMatch: String(generation) })
    const res = await fetch(service + '/upload/storage/v1/b/' + farm + '/o?' + query, {
      method: 'POST', headers: { ...auth, 'Content-Type': 'multipart/related; boundary=' + boundary }, body, signal: AbortSignal.timeout(30_000),
    })
    if (!res.ok && res.status !== 412) throw new Error('Conditional Farm upload returned ' + res.status)
    return res.ok
  }
  return { meta, read, list, put }
}
const matched = (row, bytes) => row && Number(row.size) === bytes.length && row.md5Hash === hash(bytes, 'md5', 'base64')
async function batch(items, size, run) {
  for (let at = 0; at < items.length; at += size) await Promise.all(items.slice(at, at + size).map(run))
}

async function ready(build) {
  const get = path => fetch(hosted + path, { cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(25_000) })
  const valley = await get('/api/ready/valley')
  const readiness = valley.status === 404 ? await get('/api/ready') : valley
  const status = await readiness.json()
  const [entry, content, save] = await Promise.all(['/official-valley', '/api/region-official/active.json', '/api/save/official-valley'].map(get))
  if (!readiness.ok || status.build !== build || status.regional !== true || !entry.ok || content.status !== 401 || save.status !== 401) {
    throw new Error('The exact production build, normal entry and private route guards did not verify.')
  }
  return status
}

export function composeOfficialStoryPointer(release, previousBytes, approval) {
  const previous = parseTierRelease(parse(previousBytes))
  const sha256 = hash(previousBytes)
  if (previous.family !== 'official' || sha256 !== approval.previous.sha256 ||
      previous.roster.sha256 !== approval.previous.edition || previous.roster.sha256 === release.roster.sha256) {
    throw new Error('The exact approved official predecessor is unavailable.')
  }
  const ref = { path: 'editions/snapshot.' + sha256 + '.json', sha256, bytes: previousBytes.length, edition: previous.roster.sha256 }
  const pointer = parseTierRelease({ ...release, retained: [ref, ...(previous.retained ?? [])] })
  return { previous, snapshot: { ref, bytes: previousBytes }, bytes: Buffer.from(JSON.stringify(pointer) + '\n') }
}

export async function prepareStorySelection(storage, selected, current, release, approval, roster, story, data) {
  if (!selected || !current) throw new Error('The official Valley predecessor is missing.')
  const isPrior = selected.generation === approval.previous.generation && hash(current) === approval.previous.sha256
  let previous = current
  if (!isPrior) {
    const actual = parseTierRelease(parse(current))
    const archive = actual.retained?.find(row => row.edition === approval.previous.edition && row.sha256 === approval.previous.sha256)
    if (!archive) throw new Error('The official selector changed since Story approval.')
    const stored = await storage.meta(farm, key(archive.path))
    if (!stored) throw new Error('The approved official predecessor archive is missing.')
    previous = await storage.read(farm, key(archive.path), stored.generation)
  }
  const plan = composeOfficialStoryPointer(release, previous, approval)
  if (!isPrior && hash(plan.bytes) !== hash(current)) throw new Error('A different official Valley selector is already live.')
  const read = async ref => {
    const stored = await storage.meta(farm, key(ref.path))
    if (!stored) throw new Error('A pinned official predecessor file is missing.')
    return verifiedJson(await storage.read(farm, key(ref.path), stored.generation), ref)
  }
  const [priorRoster, priorIndex] = await Promise.all([plan.previous.roster, plan.previous.story].map(read))
  const verified = validateTierIndexes(plan.previous, priorRoster, priorIndex)
  assertStoryOnly(plan.previous, release, verified.roster, roster, verified.story, story, approval)
  const pack = approval.kind === 'official-valley-personal-endings' ? await releasedStoryPack(verified.story, (_, ref) => read(ref)) : null
  await batch([...approval.byActor], 12, async ([actor, changes]) => {
    const name = 'route-' + actor
    const old = await read(verified.story.files[name])
    const next = verifiedJson(await data(story.files[name].path), story.files[name])
    if (!same(applyApprovedStory(verified.story, actor, old, changes, approval, pack), next)) {
      throw new Error('The staged Story route differs from the exact accepted Story events.')
    }
  })
  await batch(plan.previous.retained ?? [], 12, async ref => {
    const archived = parseTierRelease(await read(ref))
    if (archived.family !== 'official' || archived.roster.sha256 !== ref.edition) throw new Error('The retained official chain is invalid.')
  })
  return { ...plan, priorGeneration: isPrior ? selected.generation : null }
}

async function main() {
  const [operation, dir, artFile, expectedLegacy, approvalFile, approvalSha] = process.argv.slice(2)
  if (!['stage', 'select'].includes(operation) || !dir || !artFile || !/^[a-f0-9]{64}$/.test(expectedLegacy ?? '')) {
    throw new Error('Use stage|select <official candidate> <approved art receipt> <previous Valley pointer SHA-256> [<accepted Story receipt> <receipt SHA-256>].')
  }
  const root = await realpath(resolve(dir))
  const data = name => standardFile(root, name)
  const candidate = await data('active.json'), release = parseTierRelease(parse(candidate))
  if (release.family !== 'official' || release.retained?.length) throw new Error('Expected an unselected official Valley candidate.')
  const receipt = parse(await data('official-valley-receipt.json'))
  const approval = approvalFile && approvalSha ? await readOfficialStoryApproval(approvalFile, approvalSha) : null
  if (approval || receipt.storyApproval || approvalFile || approvalSha) {
    if (!approval || !same(receipt.storyApproval, officialStoryApprovalPin(approval))) {
      throw new Error('The candidate needs its exact independently pinned Story approval.')
    }
  }
  const mediaDir = await realpath(resolve(artFile, '..'))
  const media = parse(await standardFile(mediaDir, resolve(artFile).split(/[\\/]/).at(-1)))
  if (receipt.edition !== release.roster.sha256 || receipt.source.ranker.sha256 !== media.sourcePins.find(row => row.key === 'ranker/plan.json')?.sha256) {
    throw new Error('Exact official Valley candidate approvals differ.')
  }
  const [rosterJson, storyJson, platesJson] = await Promise.all([release.roster, release.story, release.plates].map(async file => parse(await data(file.path))))
  const { roster, story } = validateTierIndexes(release, rosterJson, storyJson)
  parseFarmPlates(platesJson, release, roster)
  const signed = realGcloud(['auth', 'print-access-token'])
  if (!signed.ok || !signed.stdout.trim()) throw new Error('The signed Farm operator is unavailable.')
  const storage = cloud(signed.stdout.trim())
  const outgoingBefore = await storage.meta(farm, key('active.json'))
  if (!outgoingBefore || hash(await storage.read(farm, key('active.json'), outgoingBefore.generation)) !== expectedLegacy) {
    throw new Error('The previous Valley selector changed.')
  }
  const pointer = key(OFFICIAL_VALLEY_POINTER)
  const selectedBefore = await storage.meta(farm, pointer)
  const currentBytes = selectedBefore && await storage.read(farm, pointer, selectedBefore.generation)
  const successor = approval && await prepareStorySelection(storage, selectedBefore, currentBytes, release, approval, roster, story, data)
  const bytes = successor?.bytes ?? candidate
  if (!approval && currentBytes && hash(currentBytes) !== hash(bytes)) throw new Error('A different official Valley selector is already live.')
  if (operation === 'select') {
    if (release.build === 'development') throw new Error('A development candidate cannot be selected.')
    await ready(release.build)
  }
  const mediaRows = new Map()
  for (const slot of media.slots) {
    if (!/^character-art\/uma-farm\/[a-z]+\/base-art\/images\/[a-z0-9.-]+\.png$/.test(slot.path)) {
      throw new Error('A plate is outside the approved standard Farm audio-visual catalog.')
    }
    mediaRows.set(slot.actor + '/' + slot.outfit, slot)
  }
  const byStory = new Map(receipt.bindings.map(row => [row.storyId, row]))
  if (byStory.size !== 200) throw new Error('Expected a complete official identity receipt.')
  const sources = new Map()
  for (const row of platesJson.plates) {
    const native = byStory.get(row.storyId)
    const slot = mediaRows.get(native?.actor + '/' + row.outfit)
    if (!slot || native.rankerId !== row.rankerId || slot.sha256 !== row.sha256) throw new Error('The selected plate differs from its approved character and outfit.')
    sources.set(row.sha256, slot)
  }
  const basePrefixes = [...new Set([...sources.values()].map(row => row.path.slice(0, row.path.lastIndexOf('/') + 1)))]
  const [gamePlates, ...publishedBases] = await Promise.all([
    storage.list(farm, 'regional/master/plate.'), ...basePrefixes.map(base => storage.list(platform, base)),
  ])
  const platformBases = new Map(publishedBases.flatMap(entries => [...entries]))
  const selectedPlates = []
  const localFiles = []
  const staged = []
  for (const file of tierFiles(release)) {
    if (file.path.endsWith('.json')) { localFiles.push(file); continue }
    const slot = sources.get(file.sha256)
    const copy = gamePlates.get(key(file.path)), source = platformBases.get(slot?.path)
    if (!slot || file.bytes !== slot.bytes || !copy || !source || Number(copy.size) !== file.bytes ||
      Number(source.size) !== file.bytes || !source.md5Hash || copy.md5Hash !== source.md5Hash) {
      throw new Error('A verified current Base Art generation is missing from Farm: ' + file.sha256)
    }
    selectedPlates.push({ key: key(file.path), generation: copy.generation, sha256: file.sha256, md5: copy.md5Hash })
  }
  const [existingStory, existingMaster, existingRoster] = await Promise.all(
    ['story/', 'master/object.', 'roster/'].map(part => storage.list(farm, key(part))))
  const existing = new Map([...existingStory, ...existingMaster, ...existingRoster])
  await batch(localFiles, 24, async ref => {
    const value = await data(ref.path)
    if (value.length !== ref.bytes || hash(value) !== ref.sha256) throw new Error('Local staged bytes differ.')
    let row = existing.get(key(ref.path)) ?? await storage.meta(farm, key(ref.path))
    if (!row) {
      await storage.put(key(ref.path), value, 0, 'private,max-age=31536000,immutable')
      row = await storage.meta(farm, key(ref.path))
    }
    if (!matched(row, value)) throw new Error('The immutable Farm object failed readback: ' + ref.path)
    staged.push({ key: key(ref.path), generation: row.generation, sha256: ref.sha256 })
  })
  if (successor) {
    const { ref, bytes: prior } = successor.snapshot
    let archived = await storage.meta(farm, key(ref.path))
    if (!archived) {
      await storage.put(key(ref.path), prior, 0, 'private,max-age=31536000,immutable')
      archived = await storage.meta(farm, key(ref.path))
    }
    if (!matched(archived, prior) || hash(await storage.read(farm, key(ref.path), archived.generation)) !== ref.sha256) {
      throw new Error('The exact official predecessor failed archive readback.')
    }
  }
  const previousStill = await storage.meta(farm, key('active.json'))
  if (previousStill?.generation !== outgoingBefore.generation) throw new Error('The prior Valley selector changed while staging.')
  const stageReceipt = { edition: release.roster.sha256, build: release.build, pointerSha256: hash(bytes),
    priorValley: { generation: outgoingBefore.generation, sha256: expectedLegacy },
    artSlots: platesJson.plates.length, selectedPlates, immutableJson: staged, selectorGeneration: selectedBefore?.generation ?? null,
    ...(successor && { storyApproval: receipt.storyApproval, archivedPredecessor: successor.snapshot.ref }) }
  if (operation === 'select') {
    await ready(release.build)
    const actual = await storage.meta(farm, pointer)
    if (actual?.generation !== selectedBefore?.generation) throw new Error('The official selector moved while verifying.')
    const generation = successor ? successor.priorGeneration : actual ? null : '0'
    if (generation !== null && !await storage.put(pointer, bytes, generation, 'private,no-store')) {
      throw new Error('The official selector changed before the generation-checked write.')
    }
    const current = await storage.meta(farm, pointer)
    if (!matched(current, bytes) || hash(await storage.read(farm, pointer, current.generation)) !== hash(bytes)) {
      throw new Error('The selected official Valley pointer failed exact readback.')
    }
    stageReceipt.selectorGeneration = current.generation
    for (let attempt = 0; attempt < 6; attempt++) {
      if ((await ready(release.build)).officialValley?.edition === release.roster.sha256) break
      if (attempt === 5) throw new Error('The selector is written, but the hosted official reader has not confirmed this edition.')
      await new Promise(resolve => setTimeout(resolve, 4000))
    }
    if ((await storage.meta(farm, pointer))?.generation !== current.generation ||
      (await storage.meta(farm, key('active.json')))?.generation !== outgoingBefore.generation) throw new Error('A Valley selector changed during hosted verification.')
    await writeFile(join(root, 'official-valley-selected-pointer.json'), bytes)
  }
  await writeFile(join(root, 'official-valley-' + operation + '-readback.json'), JSON.stringify(stageReceipt) + '\n')
  console.log(JSON.stringify({ operation, build: stageReceipt.build, edition: stageReceipt.edition, artSlots: stageReceipt.artSlots,
    immutableJson: staged.length, selectorGeneration: stageReceipt.selectorGeneration, priorValley: stageReceipt.priorValley }))
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) await main()
