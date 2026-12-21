// Compile exact Story-approved dates and personal endings over a signed New Valley predecessor.
import { createHash } from 'node:crypto'
import { copyFile, mkdir, mkdtemp, realpath, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { standardFile } from './tier-release.mjs'
import { checkRoute, PERSONAL_ENDING, STORY_PLACES, YOU } from '../../packages/domain/src/story/authored.ts'
import { packContext } from '../../packages/domain/src/story/pack.ts'
import { parseStoryIndex, releasedStoryPack, storyFileName, storyFilePath } from '../../packages/domain/src/story/release.ts'
import { valleyDateRoutes } from '../../packages/domain/src/region/valley-dates.ts'
import { valleyEndingRoute } from '../../packages/domain/src/region/valley-endings.ts'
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

const DATE_APPROVAL = 'official-valley-date-continuations'
const ENDING_APPROVAL = 'official-valley-personal-endings'
const ENDING_EVENTS = [PERSONAL_ENDING, 'wedding', 's5']

export function parseOfficialStoryApproval(raw) {
  if (raw?.version !== 1 || ![DATE_APPROVAL, ENDING_APPROVAL].includes(raw.kind) || raw.status !== 'accepted' ||
      !hash.test(raw.previous?.sha256 ?? '') || !hash.test(raw.previous?.edition ?? '') ||
      typeof raw.previous?.generation !== 'string' || !/^[1-9]\d*$/.test(raw.previous.generation) ||
      !Array.isArray(raw.events) || raw.events.length < 1) throw new Error('Expected the exact accepted official Valley Story receipt.')
  const events = raw.events.map(row => {
    if (typeof row?.actorId !== 'string' || !actorPattern.test(row.actorId) || typeof row.routeId !== 'string' || !key.test(row.routeId) ||
      typeof row.venueId !== 'string' || !key.test(row.venueId) || typeof row.path !== 'string' || !row.path.endsWith('.json') ||
      typeof row.sha256 !== 'string' || !hash.test(row.sha256) || !Number.isSafeInteger(row.bytes) || row.bytes < 1) {
      throw new Error('An accepted event is missing its exact resident, route, venue or file.')
    }
    const { actorId, routeId, venueId, path, sha256, bytes } = row
    return { actorId, routeId, venueId, path, sha256, bytes }
  })
  if (new Set(events.map(row => row.actorId + '/' + row.routeId)).size !== events.length) throw new Error('A Story event is listed twice.')
  if (raw.kind === ENDING_APPROVAL) {
    const actors = new Set(events.filter(row => row.routeId === PERSONAL_ENDING).map(row => row.actorId))
    if (events.some(row => !actors.has(row.actorId) || !ENDING_EVENTS.includes(row.routeId))) {
      throw new Error('An ending receipt may only include a personal ending and its own wedding or S5 dependencies.')
    }
  }
  return { kind: raw.kind, previous: raw.previous, events }
}

export const officialStoryApprovalPin = approval => ({
  previous: approval.previous,
  sha256: approval.sha256,
  ...(approval.kind === ENDING_APPROVAL ? { endingEvents: approval.events.length } : { dates: approval.events.length }),
})

export async function readOfficialStoryApproval(path, expectedSha) {
  const actual = await realpath(path)
  const root = dirname(actual)
  const bytes = await standardFile(root, actual.slice(root.length + 1))
  if (!hash.test(expectedSha ?? '') || sha256(bytes) !== expectedSha) throw new Error('Story approval does not match the independently supplied digest.')
  const approval = parseOfficialStoryApproval(json(bytes))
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

function expectedScripted(index, approval) {
  if (approval.kind !== ENDING_APPROVAL) return index.scripted
  const scripted = { ...index.scripted }
  for (const [actor, changes] of approval.byActor) {
    scripted[actor] = [...new Set([...index.scripted[actor], ...changes.map(row => row.routeId)])]
  }
  return scripted
}

function verifyEndingSteps(steps, identity, ctx) {
  let count = 0, choices = 0
  const availableSpeakers = new Set([...ctx.umas, ...(ctx.town ?? []), YOU])
  const walk = (steps, closes = false) => {
    for (const step of [...steps].reverse()) {
      if (++count > 4096) throw new Error('The personal ending exceeds its checkpoint size.')
      if ('say' in step) {
        if (!availableSpeakers.has(step.say)) throw new Error('A personal ending speaker is missing from this edition.')
        closes = true
      } else if ('narrate' in step || 'thought' in step) closes = true
      else if ('when' in step) {
        const yes = walk(step.then, closes)
        const no = walk(step.else ?? [], closes)
        closes = yes && no
      } else if ('choice' in step) {
        if (++choices > 128 || step.choice.length > 3 ||
            step.choice.some(option => ['answer', 'gives', 'reveals', 'friendship', 'romance'].some(key => key in option))) {
          throw new Error('Personal endings use wording choices only.')
        }
        const paths = step.choice.map(option => walk(option.then ?? [], closes))
        closes = paths.every(Boolean)
      } else if ('place' in step) {
        if (!STORY_PLACES.includes(step.place)) throw new Error('A personal ending venue is missing from this edition.')
      } else if (!('flag' in step) && !('wait' in step) && step.illustration !== 'none') {
        throw new Error('Unsupported personal ending step.')
      }
    }
    return closes
  }
  if (!walk(steps.slice(1)) || !steps.length) throw new Error('The personal ending for ' + identity + ' needs playable closure.')
}

function applyApprovedEndings(index, actor, route, changes, ctx) {
  if (route.characterId !== undefined && route.characterId !== actor) throw new Error('The existing route belongs to a different actor.')
  const events = new Map(route.events.map(event => [event.id, event]))
  for (const { event, venueId, routeId } of changes) {
    if (event?.id !== routeId || !Array.isArray(event.steps) || event.steps[0]?.place !== venueId || !STORY_PLACES.includes(venueId) ||
        events.has(PERSONAL_ENDING) && routeId === PERSONAL_ENDING) {
      throw new Error('The approved ending event needs its exact new event ID and native venue.')
    }
    events.set(routeId, event)
  }
  const next = { ...route, events: [...events.values()] }
  const authored = new Set([...index.scripted[actor], ...changes.map(row => row.routeId)])
  const pack = { scripted: new Map([[actor, authored]]) }
  const plan = valleyEndingRoute(pack, actor, next)
  if (!plan || !['s5', 'wedding'].every(id => authored.has(id) && events.has(id))) {
    throw new Error('A personal ending needs its authored S5 and wedding events.')
  }
  const date = valleyDateRoutes(pack, actor, next).find(row => row.id === plan.dateId && row.venue === plan.dateVenue && row.ready)
  if (!date) throw new Error('The required selected date and venue must have both authored outcomes.')
  // The predecessor's ordinary events keep their historical speakers. Newly delivered events use the current cast or town NPCs.
  for (const { event } of changes) {
    if (event.id === PERSONAL_ENDING) verifyEndingSteps(event.steps, actor, ctx)
    else {
      const speakers = steps => steps.flatMap(step => 'say' in step ? [step.say] : 'when' in step ?
        [...speakers(step.then), ...speakers(step.else ?? [])] : 'choice' in step ? step.choice.flatMap(option => speakers(option.then ?? [])) : [])
      if (speakers(event.steps).some(speaker => speaker !== YOU && !ctx.umas.has(speaker) && !ctx.town?.has(speaker))) {
        throw new Error('A newly delivered dependency speaker is missing from this edition.')
      }
    }
  }
  return next
}

export function applyApprovedStory(index, actor, route, changes, approval, pack) {
  if (!pack && approval.kind === DATE_APPROVAL) return applyApprovedDates(index, actor, route, changes)
  const ctx = packContext(pack)
  if (!ctx.umas.has(actor)) throw new Error('The accepted Story actor is outside the official cast.')
  const next = approval.kind === ENDING_APPROVAL
    ? applyApprovedEndings(index, actor, route, changes, ctx)
    : applyApprovedDates(index, actor, route, changes)
  const checked = checkRoute(next, actor, pack.bibles.get(actor) ?? null, ctx)
  if (checked.errors.length || !same(checked.value, next)) throw new Error('The accepted event fails the native Story compiler for actor ' + actor + '.')
  return next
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
      !same(expectedScripted(oldIndex, approval), newIndex.scripted) || !same(oldIndex.pairs, newIndex.pairs)) {
    throw new Error('The Story update must preserve file and pair IDs and change only approved event IDs.')
  }
  const routeFiles = new Set([...approval.byActor.keys()].map(storyFileName.route))
  const changed = Object.keys(oldIndex.files).filter(name => !same(oldIndex.files[name], newIndex.files[name]))
  if (changed.length !== routeFiles.size || changed.some(name => !routeFiles.has(name))) {
    throw new Error('The candidate changes Story outside the exact accepted route files.')
  }
}

export async function compileOfficialStory(base, out, approval, build) {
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
    if (!files[name]) throw new Error('The accepted event has no published Valley route.')
    const oldRoute = await reader(name, files[name])
    const route = applyApprovedStory(story, actor, oldRoute, changes, approval, pack)
    const bytes = Buffer.from(JSON.stringify(route))
    const sha = sha256(bytes)
    files[name] = { path: storyFilePath(name, sha), sha256: sha, bytes: bytes.length }
    changed.set(files[name].path, bytes)
  }
  const storyIndex = parseStoryIndex({ ...story, files, scripted: expectedScripted(story, approval),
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
  const stage = await mkdtemp(join(out, approval.kind === ENDING_APPROVAL ? 'ending-successor-' : 'date-successor-'))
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
  const approvalPin = officialStoryApprovalPin(approval)
  await writeFile(join(stage, 'official-valley-receipt.json'), encode({ ...priorReceipt, edition: release.roster.sha256, storyApproval: approvalPin }))
  await writeFile(join(stage, 'active.json'), encode(release), { flag: 'wx' })
  return { stage, edition: release.roster.sha256, story: release.story.sha256, ...(approval.kind === ENDING_APPROVAL ? { acceptedEndings: approval.events.filter(row => row.routeId === PERSONAL_ENDING).length }
    : { acceptedDates: approval.events.length }), build }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [base, receipt, approvedSha, out, build = 'development'] = process.argv.slice(2)
  if (!base || !receipt || !approvedSha || !out || !resolve(out).split(/[\\/]/).includes('content')) {
    throw new Error('Use official-valley-dates.mjs <verified predecessor> <Story-approved receipt> <receipt SHA-256> <ignored content output> [build].')
  }
  console.log(JSON.stringify(await compileOfficialStory(base, out, await readOfficialStoryApproval(receipt, approvedSha), build)))
}
