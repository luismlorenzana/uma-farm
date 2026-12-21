import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import './register-resolver.mjs'
import { buildRelease } from './release.mjs'

const { compileOfficialStory, readOfficialStoryApproval, verifiedJson, assertCompletedDate, sha256 } = await import('./official-valley-dates.mjs')
const { composeOfficialStoryPointer, prepareStorySelection } = await import('./official-valley-publish.mjs')
const { activeTierMembers, FARM_TIERS } = await import('../../packages/domain/src/region/tier.ts')
const { FIRST_ID, BRIDGE_ID, tierFixture, tierStoryFixture } = await import('../../packages/domain/src/region/tier.fixture.ts')
const { projectTierStory, tierStories } = await import('../../packages/domain/src/region/tier-story.ts')
const { releasedStoryPack } = await import('../../packages/domain/src/story/release.ts')
const domain = await import('../../packages/domain/src/region/valley-dates.ts')
const { activateRegionalTier, encodeRegionalSave, openRegionalSave } = await import('../../packages/domain/src/region/snapshot.ts')
const { finishRegionalPlayPhase } = await import('../../packages/domain/src/region/play.ts')
const { regionalPhaseKey } = await import('../../packages/domain/src/region/turn.ts')
const { upgradeRoster } = await import('../../packages/domain/src/save/upgrade-roster.ts')
const { parseSave } = await import('../../packages/domain/src/save/save.ts')
const { newLove, newRosterUma, newSave } = await import('../../packages/domain/src/save/v4.ts')

const routeId = 'date-look-farm-work'
const initial = actor => ({ id: routeId, outfit: 'work', steps: [{ place: 'plaza' }, { say: actor, line: 'We found a quiet place.' }] })
const approved = (actor, label) => ({
  ...initial(actor), steps: [...initial(actor).steps, { choice: [
    { text: 'Stay', answer: 'yes', then: [{ narrate: label + ' morning.' }] },
    { text: 'Goodnight', answer: 'not-yet', then: [{ say: actor, line: label + ' goodnight.' }] },
  ] }],
})
const encode = value => Buffer.from(JSON.stringify(value) + '\n')
const load = async (root, path) => JSON.parse(await readFile(join(root, path), 'utf8'))
const stamp = '2026-01-01T00:00:00.000Z'
const read = root => async (_, ref) => verifiedJson(await readFile(join(root, ref.path)), ref)

async function fixture(root) {
  for (const child of ['roster', 'master']) await mkdir(join(root, child), { recursive: true })
  const all = tierFixture(FARM_TIERS.slice(0, 4))
  const roster = { ...all, members: activeTierMembers(all) }
  const source = tierStoryFixture()
  for (const actor of [FIRST_ID, BRIDGE_ID]) source.routes[actor].events.push(initial(actor))
  const { index } = await buildRelease({ out: root, edition: projectTierStory(source, roster), builtAt: stamp })
  const artifact = async (stem, value) => {
    const bytes = encode(value), sha = sha256(bytes), path = stem + '.' + sha + '.json'
    await writeFile(join(root, path), bytes)
    return { path, sha256: sha, bytes: bytes.length }
  }
  const release = { family: 'official', nativeBaseline: [], version: 1, compatibility: 2, build: 'development', save: 9,
    roster: await artifact('roster/selection', roster), story: await artifact('story/index', index),
    master: await artifact('master/index', { fixtures: true }), plates: await artifact('master/plates', { fixtures: true }),
    files: Object.values(index.files), splashHashes: [],
  }
  await writeFile(join(root, 'active.json'), encode(release))
  await writeFile(join(root, 'official-valley-receipt.json'), encode({ edition: release.roster.sha256, bindings: [] }))
  return release
}

async function receipt(root, previous, actor, event, generation) {
  await mkdir(root)
  const eventBytes = encode(event)
  await writeFile(join(root, 'event.json'), eventBytes)
  const thisPath = join(root, 'acceptance.json')
  const bytes = encode({ version: 1, kind: 'official-valley-date-continuations', status: 'accepted',
    previous: { edition: JSON.parse(previous).roster.sha256, generation, sha256: sha256(previous) },
    events: [{ actorId: actor, routeId, venueId: 'plaza', path: 'event.json', bytes: eventBytes.length, sha256: sha256(eventBytes) }],
  })
  await writeFile(thisPath, bytes)
  await assert.rejects(readOfficialStoryApproval(thisPath, '0'.repeat(64)), /independently supplied digest/)
  return readOfficialStoryApproval(thisPath, sha256(bytes))
}

test('publishes compatible groups, resumes a paused pinned date and preserves replay and future bookings', async t => {
  const root = await mkdtemp(join(tmpdir(), 'farm-official-date-fixture-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const original = join(root, 'original'), out = join(root, 'candidates')
  const initialRelease = await fixture(original)
  const initialBytes = await readFile(join(original, 'active.json'))
  const groupOne = await receipt(join(root, 'approval-one'), initialBytes, FIRST_ID, approved(FIRST_ID, 'First'), '11')
  const one = await compileOfficialStory(original, out, groupOne, 'development')
  const releaseOne = await load(one.stage, 'active.json')
  const first = composeOfficialStoryPointer(releaseOne, initialBytes, groupOne)
  assert.equal(first.snapshot.ref.edition, initialRelease.roster.sha256)
  assert.deepEqual(first.snapshot.bytes, initialBytes)
  await writeFile(join(one.stage, 'official-valley-selected-pointer.json'), first.bytes)

  const groupTwo = await receipt(join(root, 'approval-two'), first.bytes, BRIDGE_ID, approved(BRIDGE_ID, 'Second'), '12')
  const two = await compileOfficialStory(one.stage, out, groupTwo, 'development')
  const releaseTwo = await load(two.stage, 'active.json')
  const selected = composeOfficialStoryPointer(releaseTwo, first.bytes, groupTwo)
  assert.deepEqual(JSON.parse(selected.bytes).retained, [selected.snapshot.ref, first.snapshot.ref])
  assert.equal(selected.snapshot.ref.sha256, sha256(first.bytes))
  assert.deepEqual(releaseTwo.plates, initialRelease.plates)
  assert.deepEqual(releaseTwo.master, initialRelease.master)
  const objects = new Map([[first.snapshot.ref.path, initialBytes], [selected.snapshot.ref.path, first.bytes]])
  for (const ref of [releaseOne.roster, releaseOne.story, (await read(one.stage)('index', releaseOne.story)).files['route-' + BRIDGE_ID]]) {
    objects.set(ref.path, await readFile(join(one.stage, ref.path)))
  }
  const storage = {
    meta: async (_, key) => objects.has(key.slice('regional/'.length)) ? { generation: '22' } : undefined,
    read: async (_, key) => objects.get(key.slice('regional/'.length)),
  }
  const choose = (generation, bytes) => prepareStorySelection(storage, { generation }, bytes, releaseTwo,
    groupTwo, secondRosterForSelection, secondIndex, name => readFile(join(two.stage, name)))
  const secondRosterForSelection = await read(two.stage)('roster', releaseTwo.roster)
  const secondIndex = await read(two.stage)('story', releaseTwo.story)
  assert.equal((await choose('12', first.bytes)).priorGeneration, '12')
  await assert.rejects(choose('13', first.bytes), /selector changed/)
  assert.equal((await choose('13', selected.bytes)).priorGeneration, null)
  assert.throws(() => composeOfficialStoryPointer(releaseTwo, initialBytes, groupTwo), /exact approved official predecessor/)
  await assert.rejects(compileOfficialStory(original, out, groupTwo, 'development'), /signed predecessor/)

  const published = async (rootDir, release) => {
    const get = read(rootDir)
    return { ...await releasedStoryPack(await get('index', release.story), get), edition: release.roster.sha256 }
  }
  const oldPack = await published(original, initialRelease)
  const firstPack = await published(one.stage, releaseOne)
  const secondPack = await published(two.stage, releaseTwo)
  assert.equal(domain.valleyDateRoutes(oldPack, FIRST_ID, await oldPack.route(FIRST_ID))[0].ready, false)
  assert.equal(domain.valleyDateRoutes(firstPack, FIRST_ID, await firstPack.route(FIRST_ID))[0].ready, true)
  assert.equal(domain.valleyDateRoutes(firstPack, BRIDGE_ID, await firstPack.route(BRIDGE_ID))[0].ready, false)
  assert.equal(domain.valleyDateRoutes(secondPack, BRIDGE_ID, await secondPack.route(BRIDGE_ID))[0].ready, true)
  const firstRoute = await firstPack.route(FIRST_ID)
  const secondRoute = await secondPack.route(FIRST_ID)
  assert.deepEqual(firstRoute, secondRoute)
  assert.deepEqual(firstRoute.events.find(event => event.id === routeId).steps, initial(FIRST_ID).steps)
  const ordinary = await (await import('../../packages/domain/src/story/placeholders.ts')).eventOf(firstPack, FIRST_ID, routeId)
  assert.deepEqual(ordinary.steps, initial(FIRST_ID).steps)

  const base = upgradeRoster({ ...newSave('official-date-fixture', stamp),
    roster: Object.fromEntries([FIRST_ID, BRIDGE_ID].map(id => [id, newRosterUma(1)])),
    love: {
      [FIRST_ID]: { ...newLove(), stage: 'romance', level: 5 },
      [BRIDGE_ID]: { ...newLove(), stage: 'wedding', level: 10, ring: 1, weddingDay: 12 },
    },
  })
  const firstRoster = await read(one.stage)('roster', releaseOne.roster)
  const secondRoster = await read(two.stage)('roster', releaseTwo.roster)
  const fresh = activateRegionalTier(base, firstRoster, one.edition)
  const open = openRegionalSave({ ...fresh, region: { ...fresh.region, family: 'official' } })
  let paused = domain.playValleyDate(open, firstPack, firstRoute, {
    kind: 'start', instance: 1, edition: one.edition, actor: FIRST_ID, route: routeId, venue: 'plaza', phase: regionalPhaseKey(open.turn), visuals: 'base',
  })
  paused = domain.playValleyDate(paused, firstPack, firstRoute, { kind: 'advance', instance: 1, line: 0 })
  const saved = parseSave(JSON.parse(JSON.stringify(encodeRegionalSave(paused))))
  assert.equal(activateRegionalTier(saved, secondRoster, two.edition), saved)
  assert.equal(saved.region.family, 'official')
  assert.equal(saved.region.dates.open.edition, one.edition)
  paused = openRegionalSave(saved)
  assert.throws(() => domain.playValleyDate(paused, secondPack, secondRoute, { kind: 'advance', instance: 1, line: paused.dates.open.line, choice: 0 }), /recorded Valley edition/)
  for (const [choice, outcome] of [[0, 'stay'], [1, 'leave']]) {
    const turn = paused.turn
    let state = domain.playValleyDate(paused, firstPack, firstRoute, { kind: 'advance', instance: 1, line: paused.dates.open.line, choice })
    const plan = domain.valleyDateRoutes(firstPack, FIRST_ID, firstRoute)[0]
    const closure = choice === 0 ? { narrate: 'First morning.' } : { say: FIRST_ID, line: 'First goodnight.' }
    assert.deepEqual(domain.valleyDateCursor(plan, state.dates.open).step, closure)
    state = domain.playValleyDate(state, firstPack, firstRoute, { kind: 'advance', instance: 1, line: state.dates.open.line })
    const finish = { kind: 'finish', instance: 1, line: state.dates.open.line }
    state = domain.playValleyDate(state, firstPack, firstRoute, finish)
    assert.equal(domain.playValleyDate(state, firstPack, firstRoute, finish), state)
    assert.equal(state.turn.day, turn.day)
    assert.equal(state.turn.spent, 2)
    assert.equal(state.dates.history[0].outcome, outcome)
    assert.equal(state.save.love[BRIDGE_ID].weddingDay, 12)
    if (choice === 1) assert.deepEqual(state.save.love[FIRST_ID], open.save.love[FIRST_ID])
    else assert.ok(state.save.love[FIRST_ID].points > open.save.love[FIRST_ID].points)
    const { forTown } = tierStories(firstPack, firstRoster)
    for (let pass = 0; pass < 11; pass++) state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown)
    const adopted = activateRegionalTier(encodeRegionalSave(state), secondRoster, two.edition)
    assert.equal(adopted.region.edition, two.edition)
    assert.equal(adopted.region.dates.history[0].edition, one.edition)
    const archived = await published(one.stage, JSON.parse(selected.snapshot.bytes))
    const previousPlan = domain.valleyDateRoutes(archived, FIRST_ID, await archived.route(FIRST_ID))[0]
    const beforeReplay = JSON.stringify(adopted)
    assert.deepEqual(domain.valleyDateCursor(previousPlan, adopted.region.dates.history[0]).steps.at(-1), closure)
    assert.equal(JSON.stringify(adopted), beforeReplay)
  }
})

test('refuses a missing or unreachable consent branch and preserves exact approved venue and metadata', async t => {
  const root = await mkdtemp(join(tmpdir(), 'farm-official-date-refusal-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const original = join(root, 'original'), out = join(root, 'candidates')
  await fixture(original)
  const previous = await readFile(join(original, 'active.json'))
  for (const [name, event, reason] of [
    ['no-continuation', { ...initial(FIRST_ID), steps: [...initial(FIRST_ID).steps, { choice: [
      { text: 'Stay', answer: 'yes' }, { text: 'Goodnight', answer: 'not-yet', then: [{ narrate: 'Goodnight.' }] },
    ] }] }, /lacks its original venue or its two outcomes/],
    ['changed-outfit', { ...approved(FIRST_ID, 'Other'), outfit: 'spring' }, /cannot change the date metadata/],
    ['changed-venue', { ...approved(FIRST_ID, 'Other'), steps: [{ place: 'market' }, ...approved(FIRST_ID, 'Other').steps.slice(1)] }, /lacks its original venue or its two outcomes/],
    ['unreachable', { ...initial(FIRST_ID), steps: [...initial(FIRST_ID).steps, {
      when: 'not-set', then: [approved(FIRST_ID, 'Hidden').steps.at(-1)]
    }] }, /lacks its original venue or its two outcomes/],
  ]) {
    const approval = await receipt(join(root, name), previous, FIRST_ID, event, '11')
    await assert.rejects(compileOfficialStory(original, out, approval, 'development'), reason)
  }
  assert.throws(() => assertCompletedDate([{ narrate: 'No invitation.' }]), /without its authored/)
})

test('admits a scoped ending and native dependencies, resumes after dawn adoption and settles once', async t => {
  const root = await mkdtemp(join(tmpdir(), 'farm-official-ending-fixture-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const original = join(root, 'original'), out = join(root, 'candidates')
  await fixture(original)
  const bytes = await readFile(join(original, 'active.json'))
  const dates = await receipt(join(root, 'dates'), bytes, FIRST_ID, approved(FIRST_ID, 'First'), '21')
  const dated = await compileOfficialStory(original, out, dates, 'development')
  const datedRelease = await load(dated.stage, 'active.json')
  const previous = composeOfficialStoryPointer(datedRelease, bytes, dates)
  await writeFile(join(dated.stage, 'official-valley-selected-pointer.json'), previous.bytes)

  const { playValleyEnding, valleyEndingCursor, valleyEndingRoute } = await import('../../packages/domain/src/region/valley-endings.ts')
  const ending = {
    id: 'personal-ending', ending: { dateId: routeId, dateVenue: 'plaza' }, steps: [
      { place: 'dorm' }, { say: FIRST_ID, line: 'Do you remember the first harvest?' },
      { when: 'harvest-together', then: [{ say: BRIDGE_ID, line: 'I remember both of you.' }], else: [{ narrate: 'The room was quiet.' }] },
      { choice: [{ text: 'Keep the note' }, { text: 'Put it by the window', then: [{ narrate: 'The window caught the light.' }] }] },
      { narrate: 'We sat together until dark.' },
    ],
  }
  const wedding = { id: 'wedding', steps: [{ place: 'chapel-bell' }, { say: FIRST_ID, line: 'I do.' }] }
  const s5 = { id: 's5', steps: [{ place: 'dorm' }, { say: FIRST_ID, line: 'We have a home.' }] }
  const folder = join(root, 'ending-receipt')
  await mkdir(folder)
  async function endingApproval(events) {
    const reviewed = await Promise.all(events.map(async event => {
      const body = encode(event), path = event.id + '.json'
      await writeFile(join(folder, path), body)
      return { actorId: FIRST_ID, routeId: event.id, venueId: event.steps[0].place, path, sha256: sha256(body), bytes: body.length }
    }))
    const receiptBytes = encode({ version: 1, kind: 'official-valley-personal-endings', status: 'accepted', events: reviewed,
      previous: { edition: dated.edition, generation: '22', sha256: sha256(previous.bytes) } })
    const approvalPath = join(folder, 'accepted.json')
    await writeFile(approvalPath, receiptBytes)
    return readOfficialStoryApproval(approvalPath, sha256(receiptBytes))
  }

  await assert.rejects(compileOfficialStory(dated.stage, out, await endingApproval([ending, s5]), 'development'), /authored S5 and wedding/)
  await assert.rejects(compileOfficialStory(dated.stage, out,
    await endingApproval([{ ...ending, ending: { ...ending.ending, dateVenue: 'orchard-bench' } }, wedding, s5]), 'development'), /date and venue/)
  await assert.rejects(compileOfficialStory(dated.stage, out,
    await endingApproval([{ ...ending, steps: [{ place: 'dorm' }, { say: '9900000', line: 'A missing speaker.' }] }, wedding, s5]),
    'development'), /speaker is missing/)
  const approval = await endingApproval([ending, wedding, s5])
  const candidate = await compileOfficialStory(dated.stage, out, approval, 'development')
  assert.equal(candidate.acceptedEndings, 1)
  const release = await load(candidate.stage, 'active.json')
  const select = composeOfficialStoryPointer(release, previous.bytes, approval)
  assert.equal(select.snapshot.ref.edition, dated.edition)
  assert.deepEqual(release.plates, datedRelease.plates)

  const index = await read(candidate.stage)('index', release.story)
  const roster = await read(candidate.stage)('roster', release.roster)
  const priorObjects = new Map([[previous.snapshot.ref.path, bytes]])
  for (const ref of [datedRelease.roster, datedRelease.story, ...datedRelease.files]) {
    priorObjects.set(ref.path, await readFile(join(dated.stage, ref.path)))
  }
  const storage = {
    meta: async (_, key) => priorObjects.has(key.slice(9)) ? { generation: '22' } : undefined,
    read: async (_, key) => priorObjects.get(key.slice(9)),
  }
  const choose = generation => prepareStorySelection(storage, { generation }, previous.bytes, release, approval, roster, index,
    name => readFile(join(candidate.stage, name)))
  assert.equal((await choose('22')).priorGeneration, '22')
  await assert.rejects(choose('23'), /selector changed/)
  const pack = { ...await releasedStoryPack(index, read(candidate.stage)), edition: candidate.edition }
  const route = await pack.route(FIRST_ID)
  assert.deepEqual(route.events.find(event => event.id === routeId).steps, initial(FIRST_ID).steps)
  assert.deepEqual(route.events.find(event => event.id === 'wedding'), wedding)

  const base = upgradeRoster({ ...newSave('official-ending-fixture', stamp),
    roster: { [FIRST_ID]: newRosterUma(1) },
    love: { [FIRST_ID]: { ...newLove(), stage: 'spouse', level: 5, wed: 1, flags: ['harvest-together'] } },
    memories: { [FIRST_ID]: ['s5'] },
  })
  const fresh = activateRegionalTier(base, roster, candidate.edition)
  const start = { kind: 'start', actor: FIRST_ID, edition: candidate.edition, venue: 'dorm' }
  assert.throws(() => playValleyEnding(openRegionalSave(fresh), pack, route, start), /New Valley/)
  let state = openRegionalSave({ ...fresh, region: { ...fresh.region, family: 'official' } })
  assert.throws(() => playValleyEnding(state, pack, route, start), /required date/)
  state = domain.playValleyDate(state, pack, route, {
    kind: 'start', instance: 1, edition: candidate.edition, actor: FIRST_ID, route: routeId, venue: 'plaza', phase: regionalPhaseKey(state.turn),
  })
  state = domain.playValleyDate(state, pack, route, { kind: 'advance', instance: 1, line: 0 })
  const afterChoice = choice => {
    let date = domain.playValleyDate(state, pack, route, { kind: 'advance', instance: 1, line: state.dates.open.line, choice })
    date = domain.playValleyDate(date, pack, route, { kind: 'advance', instance: 1, line: date.dates.open.line })
    return domain.playValleyDate(date, pack, route, { kind: 'finish', instance: 1, line: date.dates.open.line })
  }
  assert.throws(() => playValleyEnding(afterChoice(1), pack, route, start), /choose to stay/)
  state = afterChoice(0)
  assert.throws(() => playValleyEnding({ ...state, save: { ...state.save, memories: {} } }, pack, route, start), /final relationship scene/)
  assert.throws(() => playValleyEnding({ ...state, estate: { ...state.estate, residents: {} } }, pack, route, start), /share a home/)
  state = playValleyEnding(state, pack, route, start)
  assert.equal(playValleyEnding(state, pack, route, start), state)
  assert.throws(() => playValleyEnding(state, pack, route, { ...start, kind: 'finish', line: 0 }), /Finish the authored/)
  state = playValleyEnding(state, pack, route, { ...start, kind: 'advance', line: 0 })
  const plan = valleyEndingRoute(pack, FIRST_ID, route)
  assert.equal(valleyEndingCursor(plan, state.endings.open).step.say, BRIDGE_ID)
  const { forTown } = tierStories(pack, roster)
  for (let pass = 0; pass < 11; pass++) state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown)
  const successor = 'f'.repeat(64)
  const adopted = activateRegionalTier(encodeRegionalSave(state), roster, successor)
  assert.equal(adopted.region.edition, successor)
  const persisted = JSON.parse(JSON.stringify(adopted))
  assert.throws(() => parseSave({ ...persisted, region: { ...persisted.region,
    endings: { completed: [], open: { ...persisted.region.endings.open, date: 2 } } } }), /completed stay/)
  state = openRegionalSave(parseSave(persisted))
  assert.equal(state.endings.open.edition, candidate.edition)
  assert.deepEqual(state.endings.open.flags, ['harvest-together'])
  const wrongPack = { ...pack, edition: successor }
  assert.throws(() => playValleyEnding(state, wrongPack, route, { ...start, kind: 'advance', line: 2 }), /recorded New Valley edition/)
  const before = state
  const advance = choice => {
    state = playValleyEnding(state, pack, route, { ...start, kind: 'advance', line: state.endings.open.line, choice })
  }
  advance()
  advance(1)
  advance()
  advance()
  const finish = { ...start, kind: 'finish', line: state.endings.open.line }
  state = playValleyEnding(state, pack, route, finish)
  assert.equal(playValleyEnding(state, pack, route, finish), state)
  assert.deepEqual(state.save, before.save)
  assert.deepEqual(state.turn, before.turn)
  assert.deepEqual(state.dates, before.dates)
  const reopened = parseSave(JSON.parse(JSON.stringify(encodeRegionalSave(state))))
  const record = reopened.region.endings.completed[0]
  const replay = valleyEndingCursor(plan, { ...record, line: 0 })
  assert.ok(replay.steps.some(step => step.narrate === 'The window caught the light.'))
  assert.ok(replay.steps.some(step => step.say === BRIDGE_ID))
  assert.equal(record.edition, candidate.edition)
})
