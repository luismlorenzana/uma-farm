// Compile exact Story-approved direct dates over a signed New Valley predecessor.
import { createHash } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, realpath, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { standardFile } from './tier-release.mjs'
import { checkRoute } from '../../packages/domain/src/story/authored.ts'
import { packContext } from '../../packages/domain/src/story/pack.ts'
import { parseStoryIndex, releasedStoryPack, storyFileName, storyFilePath } from '../../packages/domain/src/story/release.ts'
import { valleyDateRoutes } from '../../packages/domain/src/region/valley-dates.ts'
import { walkScene } from '../../packages/domain/src/romance/love.ts'
import { parseTierRelease, tierFiles, validateTierIndexes } from '../../packages/domain/src/region/tier-release.ts'

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const json = bytes => JSON.parse(bytes.toString('utf8'))
const encode = value => Buffer.from(JSON.stringify(value) + '\n')
const hash = /^[a-f0-9]{64}$/
const actorPattern = /^s?[1-9]\d{0,11}$/
const key = /^[a-z0-9][a-z0-9-]{0,79}$/
export const same = isDeepStrictEqual

export function verifiedJson(bytes, ref) {
  if (bytes.length !== ref.bytes || sha256(bytes) !== ref.sha256) throw new Error('The immutable official Story file differs from its pin.')
  return json(bytes)
}

export function parseDateApproval(raw) {
  if (raw?.version !== 1 || raw.kind !== 'official-valley-date-continuations' || raw.status !== 'accepted' ||
      !hash.test(raw.previous?.sha256 ?? '') || !hash.test(raw.previous?.edition ?? '') ||
      typeof raw.previous?.generation !== 'string' || !/^[1-9]\d*$/.test(raw.previous.generation) ||
      !Array.isArray(raw.events) || raw.events.length < 1) throw new Error('Expected the exact accepted official Valley date receipt.')
  const events = raw.events.map(row => {
    if (typeof row?.actorId !== 'string' || !actorPattern.test(row.actorId) || typeof row.routeId !== 'string' || !key.test(row.routeId) ||
      typeof row.venueId !== 'string' || !key.test(row.venueId) || typeof row.path !== 'string' || !row.path.endsWith('.json') ||
      typeof row.sha256 !== 'string' || !hash.test(row.sha256) || !Number.isSafeInteger(row.bytes) || row.bytes < 1) {
      throw new Error('An accepted date is missing its exact resident, route, venue or file.')
    }
    const { actorId, routeId, venueId, path, sha256, bytes } = row
    return { actorId, routeId, venueId, path, sha256, bytes }
  })
  if (new Set(events.map(row => row.actorId + '/' + row.routeId)).size !== events.length) throw new Error('A date is listed twice.')
  return { previous: raw.previous, events }
}

export async function readDateApproval(path, expectedSha) {
  const actual = await realpath(path)
  const root = dirname(actual)
  const bytes = await standardFile(root, actual.slice(root.length + 1))
  if (!hash.test(expectedSha ?? '') || sha256(bytes) !== expectedSha) throw new Error('Story approval does not match the independently supplied digest.')
  const approval = parseDateApproval(json(bytes))
  const byActor = new Map()
  for (const row of approval.events) {
    const event = verifiedJson(await standardFile(root, row.path), row)
    const list = byActor.get(row.actorId) ?? []
    list.push({ ...row, event })
    byActor.set(row.actorId, list)
  }
  return { ...approval, byActor, sha256: expectedSha }
}

export function assertCompletedDate(steps) {
  const stack = [{ picks: [], consent: undefined }]
  const outcomes = new Set()
  while (stack.length) {
    const { picks, consent } = stack.pop()
    const run = walkScene(steps, picks)
    if (run.steps.length > 4096 || run.steps.some(step => 'play' in step)) throw new Error('This date path cannot run in the selectable date player.')
    if (run.done) {
      if (!consent) throw new Error('A date can end without its authored stay or goodnight outcome.')
      outcomes.add(consent)
      continue
    }
    const current = run.steps.at(-1)
    if (!current || !('choice' in current) || picks.length === 128) throw new Error('A date branch cannot reach a closing step.')
    const answers = current.choice.filter(option => option.answer === 'yes' || option.answer === 'not-yet')
    if (answers.length && (consent || current.choice.length !== 2 || answers.length !== 2 ||
        answers[0].answer === answers[1].answer || answers.some(option => !option.then?.some(hasSpeech)))) {
      throw new Error('An invitation needs one stay and one goodnight with their own authored closure.')
    }
    current.choice.forEach((option, index) => stack.push({ picks: [...picks, index], consent: option.answer ?? consent }))
  }
  if (!outcomes.has('yes') || !outcomes.has('not-yet')) throw new Error('Both authored date outcomes must be reachable.')
}

function hasSpeech(step) {
  if ('say' in step || 'narrate' in step) return true
  if ('when' in step) return step.then.some(hasSpeech) || (step.else ?? []).some(hasSpeech)
  return 'choice' in step && step.choice.some(option => option.then?.some(hasSpeech))
}

function savedMarkers(steps) {
  return steps.flatMap(step => {
    if ('flag' in step) return [['flag', step.flag]]
    if ('when' in step) return [['when', step.when, savedMarkers(step.then), savedMarkers(step.else ?? [])]]
    if ('choice' in step) return [['choice', step.choice.map(option => [option.answer ?? null, savedMarkers(option.then ?? [])])]]
    return []
  })
}

export function applyApprovedDates(index, actor, route, changes) {
  const scripted = new Map([[actor, new Set(index.scripted[actor])]])
  const replacements = new Map()
  const options = valleyDateRoutes({ scripted }, actor, route)
  for (const row of changes) {
    const original = route.events.find(event => event.id === row.routeId)
    const existing = options.find(plan => plan.id === row.routeId && plan.venue === row.venueId)
    const event = row.event
    if (!original || !existing || existing.ready || !event || event.id !== row.routeId || !Array.isArray(event.steps)) {
      throw new Error('A Story approval must address an exact unready date in the selected edition.')
    }
    const { steps: oldSteps, ...stable } = original
    const { steps, ...updated } = event
    if (!same(stable, updated)) throw new Error('An approved continuation cannot change the date metadata.')
    const direct = { ...original, directDate: steps }
    const plan = valleyDateRoutes({ scripted }, actor, { events: [direct] })[0]
    if (!plan?.ready || plan.venue !== row.venueId) throw new Error('The approved date lacks its original venue or its two outcomes.')
    const before = savedMarkers(oldSteps)
    const after = savedMarkers(steps)
    let remaining = 0
    for (const marker of after) if (same(marker, before[remaining])) remaining++
    if (remaining !== before.length) throw new Error('An approved continuation cannot remove or reorder existing choices or flags.')
    assertCompletedDate(steps)
    replacements.set(row.routeId, direct)
  }
  return { ...route, events: route.events.map(event => replacements.get(event.id) ?? event) }
}

export function assertStoryOnly(previous, next, previousRoster, nextRoster, oldIndex, newIndex, approval) {
  const noStory = release => release.files.filter(row => !row.path.startsWith('story/'))
  const identity = ({ contentRevision: _, ...roster }) => roster
  if (previous.family !== 'official' || next.family !== 'official' || previous.roster.sha256 !== approval.previous.edition ||
      previous.roster.sha256 === next.roster.sha256 || previous.story.sha256 === next.story.sha256 ||
      !same(previous.master, next.master) || !same(previous.plates, next.plates) || !same(previous.nativeBaseline, next.nativeBaseline) ||
      !same(previous.splashHashes, next.splashHashes) || !same(noStory(previous), noStory(next)) ||
      !same(identity(previousRoster), identity(nextRoster))) throw new Error('The date update must preserve the official roster, master and art.')
  if (!same(Object.keys(oldIndex.files), Object.keys(newIndex.files)) ||
      !same(oldIndex.scripted, newIndex.scripted) || !same(oldIndex.pairs, newIndex.pairs)) {
    throw new Error('The date update must preserve Story files, event IDs and pair IDs.')
  }
  const routeFiles = new Set([...approval.byActor.keys()].map(storyFileName.route))
  const changed = Object.keys(oldIndex.files).filter(name => !same(oldIndex.files[name], newIndex.files[name]))
  if (changed.length !== routeFiles.size || changed.some(name => !routeFiles.has(name))) {
    throw new Error('The candidate changes Story outside the exact accepted route files.')
  }
}

export async function compileOfficialDateStory(base, out, approval, build) {
  const root = await realpath(base)
  const load = name => standardFile(root, name)
  let prior
  try { prior = await load('official-valley-selected-pointer.json') } catch (error) {
    if (error.code !== 'ENOENT') throw error
    prior = await load('active.json')
  }
  if (sha256(prior) !== approval.previous.sha256) throw new Error('The compile input is not the approved signed predecessor.')
  const previous = parseTierRelease(json(prior))
  const [rosterJson, storyJson] = await Promise.all([previous.roster, previous.story].map(async ref => verifiedJson(await load(ref.path), ref)))
  const { roster, story } = validateTierIndexes(previous, rosterJson, storyJson)
  const reader = async (_, ref) => verifiedJson(await load(ref.path), ref)
  const pack = await releasedStoryPack(story, reader)
  const changed = new Map(), files = { ...story.files }
  for (const [actor, changes] of approval.byActor) {
    const name = storyFileName.route(actor)
    if (!files[name]) throw new Error('The accepted date has no published Valley route.')
    const oldRoute = await reader(name, files[name])
    const route = applyApprovedDates(story, actor, oldRoute, changes)
    const checked = checkRoute(route, actor, pack.bibles.get(actor) ?? null, packContext(pack))
    if (checked.errors.length || !same(checked.value, route)) throw new Error('An accepted date fails the native Story compiler for actor ' + actor + '.')
    const bytes = Buffer.from(JSON.stringify(route))
    const sha = sha256(bytes)
    files[name] = { path: storyFilePath(name, sha), sha256: sha, bytes: bytes.length }
    changed.set(files[name].path, bytes)
  }
  const storyIndex = parseStoryIndex({ ...story, files,
    release: sha256(Buffer.from(Object.keys(files).sort().map(name => name + ' ' + files[name].sha256 + '\n').join(''))).slice(0, 8) })
  const artifact = (stem, value) => {
    const bytes = encode(value)
    const sha = sha256(bytes)
    const path = stem + '.' + sha + '.json'
    changed.set(path, bytes)
    return { path, sha256: sha, bytes: bytes.length }
  }
  const nextStory = artifact('story/index', storyIndex)
  const nextRoster = { ...roster, contentRevision: sha256(encode([nextStory.sha256, previous.master.sha256, previous.plates.sha256])) }
  const release = parseTierRelease({ ...previous, build, retained: undefined, roster: artifact('roster/selection', nextRoster), story: nextStory,
    files: [...Object.values(files), ...previous.files.filter(file => !file.path.startsWith('story/'))] })
  assertStoryOnly(previous, release, roster, nextRoster, story, storyIndex, approval)
  validateTierIndexes(release, nextRoster, storyIndex)
  await mkdir(out, { recursive: true })
  const stage = await mkdtemp(join(out, 'date-successor-'))
  await Promise.all(['story', 'roster', 'master'].map(name => mkdir(join(stage, name))))
  const jsonFiles = tierFiles(release).filter(row => row.path.endsWith('.json'))
  for (let at = 0; at < jsonFiles.length; at += 24) {
    await Promise.all(jsonFiles.slice(at, at + 24).map(async row => {
      const bytes = changed.get(row.path)
      if (bytes) await writeFile(join(stage, row.path), bytes, { flag: 'wx' })
      else {
        verifiedJson(await load(row.path), row)
        await copyFile(join(root, row.path), join(stage, row.path))
      }
    }))
  }
  const priorReceipt = json(await load('official-valley-receipt.json'))
  if (priorReceipt.edition !== previous.roster.sha256) throw new Error('The predecessor identity receipt differs from the edition.')
  const approvalPin = { previous: approval.previous, sha256: approval.sha256, dates: approval.events.length }
  await writeFile(join(stage, 'official-valley-receipt.json'), encode({ ...priorReceipt, edition: release.roster.sha256, storyApproval: approvalPin }))
  await writeFile(join(stage, 'active.json'), encode(release), { flag: 'wx' })
  return { stage, edition: release.roster.sha256, story: release.story.sha256, acceptedDates: approval.events.length, build }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [base, receipt, approvedSha, out, build = 'development'] = process.argv.slice(2)
  if (!base || !receipt || !approvedSha || !out || !resolve(out).split(/[\\/]/).includes('content')) {
    throw new Error('Use official-valley-dates.mjs <verified predecessor> <Story-approved receipt> <receipt SHA-256> <ignored content output> [build].')
  }
  console.log(JSON.stringify(await compileOfficialDateStory(base, out, await readDateApproval(receipt, approvedSha), build)))
}
