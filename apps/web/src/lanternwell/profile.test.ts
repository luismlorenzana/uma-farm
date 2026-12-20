import { canonicalLanternwell, homeSceneFor, lanternwellCompatibility, LANTERNWELL_AUTHORED_COMMAND_VERSION,
  LANTERNWELL_HOUSEHOLD_COMMAND_VERSION, LANTERNWELL_OPENING_ACTOR, parseLanternwellBook, parseLanternwellEdition } from '@farm/domain'
import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it, vi } from 'vitest'
import { activeNode, homeStoryOptions, LANTERNWELL_COMMAND_VERSION, LANTERNWELL_HOME_STORY_COMMAND_VERSION,
  makeLanternwellRules, newLanternwellPlay, reduceLanternwell, regionalPhaseKey, type LanternwellCommand, type LanternwellPlay } from '@farm/domain'
import { legacyBook } from './book'
import { adoptProfile, importLegacyProfile, listCheckpoints, listProfiles, prepareProfile, profileRef, readProfile, restoreCheckpoint, settleProfile,
  StaleLanternwell } from './profile'
import { edition, fixture, foundation, homeStoryEdition } from './release-fixtures'

const offline = async () => { throw new Error('Offline') }
const raw = () => new Dexie('uma-farm-lanternwell')

it('imports the deployed rehearsal journal unchanged and keeps Valley, owners and accepted profiles separate', async () => {
  const origin = raw()
  origin.version(1).stores({ journals: 'id', books: 'id' })
  const owner = 'legacy-owner'
  const projected = foundation('rehearsal')
  const rehearsal = (await legacyBook(projected))!
  const oldId = JSON.stringify([owner, rehearsal.book.pin.release])
  const oldRow = { id: oldId, version: 1, commands: [{ kind: 'start', chapter: 'first-light' }, { kind: 'skip', node: 'opening' }] }
  const oldBook = { id: owner, edition: rehearsal.book.edition }
  await origin.table('journals').add(oldRow)
  await origin.table('books').add(oldBook)
  origin.close()

  const valley = new Dexie('uma-farm')
  valley.version(1).stores({ fixture: 'id' })
  await valley.table('fixture').put({ id: owner, progress: 21 })
  await importLegacyProfile(owner, rehearsal)
  const migrated = await readProfile(profileRef(owner, rehearsal), offline)
  const accepted = await prepareProfile(owner, (await fixture()).choice, offline)
  const otherOwner = await prepareProfile('other-owner', rehearsal, offline)
  expect(migrated.play.active?.node).toBe('choice')
  expect(migrated.ref.id).not.toBe(accepted.ref.id)
  expect(migrated.ref.id).not.toBe(otherOwner.ref.id)
  expect(accepted.revision).toBe(0)
  expect(otherOwner.revision).toBe(0)
  const persisted = raw()
  await persisted.open()
  try {
    expect(await persisted.table('journals').get(oldId)).toEqual(oldRow)
    expect(await persisted.table('books').get(owner)).toEqual(oldBook)
    expect(await valley.table('fixture').get(owner)).toEqual({ id: owner, progress: 21 })
  } finally { persisted.close(); valley.close() }
})

it('resumes an old choice and frozen fight, settles one receipt, then adopts an add-only book at idle', async () => {
  const first = (await fixture()).choice
  const candidate = (await fixture(edition(true))).choice
  let view = await prepareProfile('resume-owner', first, offline)
  const send = async (command: LanternwellCommand) => { view = await settleProfile(view, command) }
  await send({ kind: 'work', phase: regionalPhaseKey(view.play.home.turn), farm: 'plot-0', job: 'gather' })
  const home = view.play.home
  await send({ kind: 'start', chapter: 'first-light' })
  await send({ kind: 'skip', node: 'opening' })
  expect(await adoptProfile(view, candidate)).toMatchObject({ kind: 'busy' })
  view = await prepareProfile(view.ref.owner, candidate, offline)
  expect(view.pin).toEqual(first.book.pin)
  expect(activeNode(view.rules, view.play.active!)).toMatchObject({ id: 'choice', kind: 'choice' })
  await send({ kind: 'choose', node: 'choice', option: 'convoy' })
  await send({ kind: 'skip', node: 'convoy' })
  await send({ kind: 'deploy', node: 'camp-1' })
  await send({ kind: 'fight', node: 'front-1', action: { kind: 'light' } })
  const frozen = view.play.active?.battle
  expect(frozen?.input.fighters[0]?.id).toBe('reed')

  expect(await adoptProfile(view, candidate)).toMatchObject({ kind: 'busy' })
  view = await readProfile(view.ref, offline)
  expect(view.pin).toEqual(first.book.pin)
  expect(view.play.active?.battle).toEqual(frozen)
  expect(view.play.home).toEqual(home)
  for (let move = 0; move < 10 && view.play.active?.battle?.state.result === 'active'; move++) {
    const fight = view.play.active.battle.state
    await send({ kind: 'fight', node: 'front-1', action: { kind: fight.focus ? 'technique' : 'strike', actor: 'reed', target: 'shade-1' } })
  }
  expect(view.play.active?.battle?.state.result).toBe('victory')
  await send({ kind: 'advance-front', node: 'front-1' })
  const finish = { kind: 'finish', node: 'ending' } as const
  const results = await Promise.allSettled([settleProfile(view, finish), settleProfile(view, finish)])
  expect(results.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  expect(results.find(result => result.status === 'rejected')?.reason).toBeInstanceOf(StaleLanternwell)
  view = await readProfile(view.ref, offline)
  expect(Object.keys(view.play.journal)).toEqual(['first-light'])
  expect(view.play.fittings).toBe(2)
  expect(view.play.home).toEqual(home)
  expect(await adoptProfile(view, candidate)).toMatchObject({ kind: 'adopted', view: { pin: candidate.book.pin } })
  await expect(settleProfile(view, { kind: 'travel', place: 'station' })).rejects.toBeInstanceOf(StaleLanternwell)
  const updated = await readProfile(view.ref, offline)
  expect(updated.play).toEqual(view.play)
  expect(updated.pin).toEqual(candidate.book.pin)
  expect(updated.rules.scripts.has('second-light')).toBe(true)

  const [checkpoint] = await listCheckpoints(view.ref.owner)
  expect(checkpoint).toMatchObject({ release: first.book.pin.release, revision: view.revision })
  await expect(restoreCheckpoint('another-owner', checkpoint!.id, offline)).rejects.toThrow('unavailable')
  const disk = raw()
  await disk.open()
  try {
    await disk.table('pinnedBooks').delete(JSON.stringify([view.ref.owner, first.book.pin.release, first.book.pin.commands]))
  } finally { disk.close() }
  await expect(restoreCheckpoint(view.ref.owner, checkpoint!.id, offline)).rejects.toThrow('Offline')
  expect(await listProfiles(view.ref.owner)).toHaveLength(1)
  const archive = vi.fn(async () => first.book)
  const [a, b] = await Promise.all([
    restoreCheckpoint(view.ref.owner, checkpoint!.id, archive),
    restoreCheckpoint(view.ref.owner, checkpoint!.id, archive),
  ])
  expect(archive).toHaveBeenCalledWith(first.book.pin, 'accepted')
  expect(a).toEqual(b)
  expect(a.ref.id).not.toBe(updated.ref.id)
  expect(a.pin).toEqual(first.book.pin)
  expect(a.play).toEqual(view.play)
  expect(a.rules.scripts.has('second-light')).toBe(false)
  expect(await listProfiles(view.ref.owner)).toContainEqual({
    ...a.ref, release: a.pin.release, commands: a.pin.commands,
  })
  await settleProfile(a, { kind: 'travel', place: 'station' })
  expect((await restoreCheckpoint(view.ref.owner, checkpoint!.id, offline)).revision).toBe(a.revision + 1)
  expect((await readProfile(updated.ref, offline)).revision).toBe(updated.revision)
  expect(await listCheckpoints(view.ref.owner)).toEqual([checkpoint])
})

it('keeps an incompatible profile on its pin and recovers the exact prior archive after cache loss', async () => {
  const first = (await fixture()).choice
  const changed = edition()
  changed.people[0]!.name = 'Willow'
  const candidate = (await fixture(changed)).choice
  const view = await prepareProfile('retained-owner', first, offline)
  expect(await adoptProfile(view, candidate)).toEqual({ kind: 'incompatible', reason: 'actor reed changed.' })
  const disk = raw()
  await disk.open()
  try {
    await disk.table('pinnedBooks').delete(JSON.stringify([view.ref.owner, first.book.pin.release, first.book.pin.commands]))
    await expect(readProfile(view.ref, offline)).rejects.toThrow('Offline')
    const wrong = async () => candidate.book
    await expect(readProfile(view.ref, wrong)).rejects.toThrow('differs from this save')
    const archive = vi.fn(async () => first.book)
    expect((await readProfile(view.ref, archive)).pin).toEqual(first.book.pin)
    expect(archive).toHaveBeenCalledWith(first.book.pin, 'accepted')
    expect((await readProfile(view.ref, offline)).pin).toEqual(first.book.pin)
    const independent = (await fixture(changed, 'second-profile')).choice
    expect((await prepareProfile(view.ref.owner, independent, offline)).ref.id).not.toBe(view.ref.id)

    await disk.table('profiles').update(view.ref.id, { version: 99 })
    const future = await disk.table('profiles').get(view.ref.id)
    await expect(readProfile(view.ref, offline)).rejects.toThrow('newer build')
    await expect(prepareProfile(view.ref.owner, candidate, offline)).rejects.toThrow('newer build')
    expect(await disk.table('profiles').get(view.ref.id)).toEqual(future)
  } finally { disk.close() }
})

it('adopts a Home scene book at idle, recovers the version 2 checkpoint and settles a resumed decline once', async () => {
  const prior = (await fixture(homeStoryEdition(false), 'accepted', LANTERNWELL_COMMAND_VERSION)).choice
  const book = homeStoryEdition()
  const next = (await fixture(book, 'accepted', LANTERNWELL_HOME_STORY_COMMAND_VERSION)).choice
  const owner = 'authored-home-adoption-and-decline'
  let view = await prepareProfile(owner, prior, offline)
  const send = async (command: LanternwellCommand) => { view = await settleProfile(view, command) }
  const phase = () => regionalPhaseKey(view.play.home.turn)
  const move = () => send({ kind: 'home-advance', phase: phase() })
  const visit = () => send({ kind: 'spark-visit', actor: 'reed', phase: phase() })
  await visit()
  await move()
  await visit()
  while (view.play.home.turn.phase !== 'night') await move()
  await visit()
  await move()
  const previous = view.play
  const adoption = await adoptProfile(view, next)
  expect(adoption.kind).toBe('adopted')
  if (adoption.kind !== 'adopted') throw new Error('Expected the new Home story book')
  view = adoption.view
  expect(view.play).toEqual(previous)
  const checkpoints = await listCheckpoints(owner)
  expect(checkpoints).toHaveLength(1)
  const restored = await restoreCheckpoint(owner, checkpoints[0]!.id, offline)
  expect(restored.pin).toEqual(prior.book.pin)
  expect(restored.play).toEqual(previous)
  expect(restored.ref.id).not.toBe(view.ref.id)

  const start = (scene: string, day?: number) => send({ kind: 'start-home-story', actor: 'reed', scene, phase: phase(), day })
  const advance = () => {
    const open = view.play.home.activeStory!
    return send({ kind: 'next-home-story', key: open.key, line: open.line })
  }
  await start('reed-courtship')
  await advance()
  await send({ kind: 'book-date', actor: 'reed', day: 2, phase: phase() })
  while (view.play.home.turn.phase !== 'night') await move()
  await start('reed-date-invitation', 2)
  const invitation = view.play.home.activeStory!
  const decline = { kind: 'answer-home-story', key: invitation.key, line: 1, answer: 'decline' } as const
  await expect(send({ ...decline, line: 0 })).rejects.toThrow('date choice is unavailable')
  await advance()
  view = await readProfile(view.ref, offline)
  expect(view.play.home.activeStory).toMatchObject({ line: 1, scene: 'reed-date-invitation' })
  const before = view.play.home.bonds.reed
  await send(decline)
  expect(view.play.home.activeStory).toMatchObject({ event: 'decline', line: 0 })
  expect(view.play.home.bonds.reed).toEqual(before)
  await expect(send(decline)).rejects.toThrow('scene step is unavailable')
  view = await readProfile(view.ref, offline)
  await advance()
  const ending = view.play.home.activeStory!
  await advance()
  await expect(send({ kind: 'next-home-story', key: ending.key, line: ending.line })).rejects.toThrow('scene step is unavailable')
  expect(view.play.home.dates?.['reed:2']?.result).toBe('declined')
  expect(view.play.home.turn.spent).toBe(1)
  expect(homeStoryOptions(book, view.play.home, 'reed').some(row => row.event === 'followup')).toBe(false)
  await move()
  expect(homeStoryOptions(book, view.play.home, 'reed')).toContainEqual(expect.objectContaining({
    event: 'followup', scene: expect.objectContaining({ id: 'reed-next-decline' }), day: 2,
  }))
  await expect(start('reed-next-stay', 2)).rejects.toThrow('unavailable')
  await start('reed-next-decline', 2)
  await advance()
  expect(view.play.home.bonds.reed).toMatchObject({ spark: 30, romance: 1, trust: 3 })
  expect(view.play.home.turn.spent).toBe(1)
  await move()
  expect(homeStoryOptions(book, view.play.home, 'reed').some(row => row.event === 'followup')).toBe(false)
  expect((await readProfile(view.ref, offline)).play).toEqual(view.play)
})

it('lets a friendship resident join Home life and applies only authored fighters at the Hollow', () => {
  const rules = makeLanternwellRules(homeStoryEdition(), LANTERNWELL_HOME_STORY_COMMAND_VERSION)
  const play = newLanternwellPlay(rules)
  let view: LanternwellPlay = { ...play, home: { ...play.home, bonds: { fern: { trust: 3, romance: 0, spouse: 0 } } } }
  const send = (command: LanternwellCommand) => { view = reduceLanternwell(rules, view, command) }
  const phase = () => regionalPhaseKey(view.home.turn)
  expect(() => send({ kind: 'start-home-story', actor: 'fern', phase: phase(), scene: 'fern-house-invite' })).toThrow('unavailable')
  while (view.home.turn.phase !== 'night') send({ kind: 'home-advance', phase: phase() })
  send({ kind: 'open-route', chapter: 'first-light' })
  send({ kind: 'start-home-story', actor: 'fern', phase: phase(), scene: 'fern-house-invite' })
  expect(view.home.homeParticipants).toBeUndefined()
  const run = view.home.activeStory!
  send({ kind: 'next-home-story', key: run.key, line: 0 })
  expect(view.home.homeParticipants).toEqual(['fern'])
  expect(view.home.bonds.fern?.romance).toBe(0)
  expect(() => send({ kind: 'enter-front', node: 'camp', fighters: ['fern'] })).toThrow('eligible fighters')
  send({ kind: 'enter-front', node: 'camp', fighters: ['reed'] })
  expect(view.active?.battle?.input.fighters.map(row => row.id)).toEqual(['reed'])
})


it('keeps an authored opening and courtship decision on their pinned independent Home cursor', () => {
  const base = homeStoryEdition()
  const campaign = base.campaign!
  const main = campaign.homeStories![0]!
  const courtship = main.courtship!
  const scene = (id: string) => ({ id, place: courtship.place, lines: ['An invented line.'] })
  const openingPlace = base.places.find(place => place.area === 'lantern-house')!.id
  const edition = parseLanternwellEdition({ ...base, campaign: { ...campaign,
    opening: [{ id: 'invented-opening', place: openingPlace, lines: ['The invented opening.'] }],
    homeStories: [{ ...main, courtship: { ...courtship, choices: [
      { id: 'yes', label: 'Yes', scene: scene('invented-yes'), grantsCourtship: true },
      { id: 'not-yet', label: 'Not yet', scene: scene('invented-not-yet'), grantsCourtship: false },
    ] } }, ...campaign.homeStories!.slice(1)],
  } })
  const rules = makeLanternwellRules(edition, LANTERNWELL_AUTHORED_COMMAND_VERSION)
  let state = newLanternwellPlay(rules)
  state = { ...state, home: { ...state.home, bonds: { reed: { trust: 3, romance: 0, spouse: 0 } } } }
  const send = (cmd: LanternwellCommand) => { state = reduceLanternwell(rules, state, cmd) }
  const phase = () => regionalPhaseKey(state.home.turn)
  const advance = () => {
    const run = state.home.activeStory!
    send({ kind: 'next-home-story', key: run.key, line: run.line })
  }
  const choose = (answer: string) => {
    const run = state.home.activeStory!
    send({ kind: 'answer-home-story', key: run.key, line: run.line, answer })
  }
  const originalClock = state.home.turn
  send({ kind: 'start-home-story', actor: LANTERNWELL_OPENING_ACTOR, scene: 'invented-opening', phase: phase() })
  send({ kind: 'open-route', chapter: 'first-light' })
  expect(state.home.turn).toEqual(originalClock)
  expect(state.home.activeStory?.scene).toBe('invented-opening')
  advance()
  expect(state.home.turn).toEqual(originalClock)
  expect(state.active?.chapter).toBe('first-light')
  const startCourt = () => send({ kind: 'start-home-story', actor: 'reed', scene: courtship.id, phase: phase() })
  startCourt()
  for (let line = 1; line < courtship.lines.length; line++) advance()
  expect(advance).toThrow(/choose how to continue/i)
  choose('not-yet')
  advance()
  expect(state.home.bonds.reed?.romance).toBe(0)
  expect(state.home.turn.spent).toBe(1)
  while (!homeStoryOptions(edition, state.home, 'reed').some(row => row.scene.id === courtship.id)) {
    send({ kind: 'home-advance', phase: phase() })
  }
  startCourt()
  for (let line = 1; line < courtship.lines.length; line++) advance()
  choose('yes')
  advance()
  expect(state.home.bonds.reed?.romance).toBe(1)
  expect(state.home.dates).toBeUndefined()
})

it('keeps prior pins and settles each married evening and its morning once on the recorded household book', () => {
  const prior = homeStoryEdition()
  const scene = (id: string, ...lines: string[]) => ({ id, place: 'cafe', lines })
  const book = parseLanternwellEdition({ ...prior, campaign: { ...prior.campaign, households: [{
    actor: 'reed', invite: scene('reed-invitation', 'I will join the evening rounds.'),
    nights: [
      { kind: 'regular', number: 2, night: scene('reed-evening', 'Shall we turn out the lights?', 'I will leave one burning.'),
        morning: scene('reed-morning', 'The lamp is still warm.') },
      { kind: 'birthday', number: 1, night: scene('reed-cake', 'The cake is on the step.'),
        morning: scene('reed-cake-morning', 'There is a slice left.') },
    ],
  }] } })
  expect(lanternwellCompatibility(prior, book)).toEqual({ kind: 'compatible' })
  expect(() => parseLanternwellBook(canonicalLanternwell(book), 'accepted', 6)).toThrow('requires Lanternwell command version 7')
  const rules = makeLanternwellRules(book, LANTERNWELL_HOUSEHOLD_COMMAND_VERSION)
  const blank = newLanternwellPlay(rules)
  const base: LanternwellPlay = { ...blank, home: { ...blank.home, bonds: { reed: { trust: 3, romance: 5, spouse: 1 } } } }
  const journal: LanternwellCommand[] = []
  let state = base
  const options = () => homeStoryOptions(book, state.home, 'reed')
  const phase = () => regionalPhaseKey(state.home.turn)
  const send = (command: LanternwellCommand) => {
    state = reduceLanternwell(rules, state, command)
    journal.push(command)
  }
  const advance = () => send({ kind: 'home-advance', phase: phase() })
  const open = (id: string, day?: number) => send({ kind: 'start-home-story', actor: 'reed', phase: phase(), scene: id, day })
  const next = () => {
    const { key, line } = state.home.activeStory!
    send({ kind: 'next-home-story', key, line })
  }
  const earlierInvite = { kind: 'start-home-story', actor: 'reed', scene: 'reed-house-invite', phase: phase() } as const
  const earlierRules = makeLanternwellRules(prior, LANTERNWELL_HOME_STORY_COMMAND_VERSION)
  const resumeEarlierInvite = { kind: 'next-home-story', key: phase() + '/reed-house-invite', line: 0 } as const
  const replayEarlierInvite = (target: typeof rules) =>
    [earlierInvite, resumeEarlierInvite].reduce((play, command) => reduceLanternwell(target, play, command), base)
  expect(replayEarlierInvite(rules)).toEqual(replayEarlierInvite(earlierRules))
  expect(options()).not.toContainEqual(expect.objectContaining({ event: 'household-night' }))
  open('reed-invitation')
  next()
  expect(state.home.homeParticipants).toEqual(['reed'])
  while (state.home.turn.phase !== 'night') advance()
  expect(options().filter(row => row.event === 'household-night').map(row => row.label)).toEqual(['Married evening', 'Birthday evening'])
  open('reed-evening', state.home.turn.day)
  next()
  const reopened = journal.reduce((play, command) => reduceLanternwell(rules, play, command), base)
  expect(reopened).toEqual(state)
  expect(homeSceneFor(book, 'reed', reopened.home.activeStory!.scene)?.lines[1]).toBe('I will leave one burning.')
  next()
  expect(state.home.turn.spent).toBe(1)
  expect(state.home.bonds.reed?.spouse).toBe(2)
  expect(options().some(row => row.event === 'household-morning')).toBe(false)
  const previousDay = state.home.turn.day
  advance()
  expect(options()).toContainEqual(expect.objectContaining({ event: 'household-morning', root: 'reed-evening', day: previousDay }))
  open('reed-morning', previousDay)
  next()
  expect(state.home.turn.spent).toBe(1)
  expect(state.home.bonds.reed?.spouse).toBe(2)
  expect(state.home.storyLog?.filter(row => row.root === 'reed-evening').map(row => row.scene)).toEqual(['reed-evening', 'reed-morning'])
  while (state.home.turn.phase !== 'night') advance()
  expect(options().some(row => row.scene.id === 'reed-evening')).toBe(false)
  expect(() => open('reed-evening', state.home.turn.day)).toThrow('unavailable')
  expect(journal.reduce((play, command) => reduceLanternwell(rules, play, command), base)).toEqual(state)
})
