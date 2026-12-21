import 'fake-indexeddb/auto'
import { createHash } from 'node:crypto'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { lanternwellCommandsFor, lotId, parseDerivedVisuals, parseLanternwellEdition, regionalPhaseKey, type LanternwellCommand } from '@farm/domain'
import { readLanternwellAsset } from './art-load'
import { loadLanternwellVisuals } from './delivery'
import { Workspace } from './Lanternwell'
import { GameProvider } from './GameContext'
import { adoptProfile, prepareProfile, readProfile, settleProfile, type ProfileView } from './profile'
import { fixture, homeRoadEdition, homeStoryEdition } from './release-fixtures'

vi.mock('./art-load', () => ({ readLanternwellAsset: vi.fn() }))
vi.mock('./delivery', async importOriginal => ({ ...await importOriginal<typeof import('./delivery')>(),
  loadLanternwellVisuals: vi.fn(async () => undefined) }))

const offline = async () => { throw new Error('Offline') }
let root: Root | undefined
let host: HTMLElement
let ref: ProfileView['ref']

function Location() {
  const location = useLocation()
  return <output data-path={location.pathname + location.search} />
}

function Run({ initial }: { initial: ProfileView }) {
  const [view, setView] = useState(initial)
  return <GameProvider view={view} changeView={setView} chooseProfile={() => {}}>
    <Workspace catalog={view.rules.edition} chooseProfile={() => {}} />
    <Location />
  </GameProvider>
}

async function mount(view: ProfileView, path: string) {
  if (root) await act(async () => root?.unmount())
  host?.remove()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root?.render(<MemoryRouter initialEntries={[path]}>
    <Routes><Route path="/lanternwell/*" element={<Run initial={view} />} /></Routes>
  </MemoryRouter>))
}

afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  host?.remove()
  sessionStorage.clear()
  vi.restoreAllMocks()
  vi.mocked(loadLanternwellVisuals).mockResolvedValue(undefined)
  vi.unstubAllGlobals()
})

async function tick() {
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 5)) })
}

async function click(select: () => HTMLElement | undefined) {
  let target: HTMLElement | undefined
  for (let attempt = 0; attempt < 40; attempt++) {
    target = select()
    if (target && (!(target instanceof HTMLButtonElement) || !target.disabled)) break
    await tick()
  }
  if (!target || (target instanceof HTMLButtonElement && target.disabled)) {
    throw new Error('The expected action is unavailable. ' + host.textContent)
  }
  await act(async () => {
    target.click()
    await new Promise(resolve => setTimeout(resolve, 20))
  })
}

const button = (label: string) => [...host.querySelectorAll('button')].find(node => node.textContent?.trim() === label)
const link = (href: string) => [...host.querySelectorAll('a')].find(node => node.getAttribute('href') === href)

async function readyReed(view: ProfileView) {
  const send = async (command: LanternwellCommand) => { view = await settleProfile(view, command) }
  const phase = () => regionalPhaseKey(view.play.home.turn)
  const advance = () => send({ kind: 'home-advance', phase: phase() })
  const talk = () => send({ kind: 'spark-visit', actor: 'reed', phase: phase() })
  await talk()
  await advance()
  await talk()
  while (view.play.home.turn.phase !== 'night') await advance()
  await talk()
  await advance()
  await send({ kind: 'visit', actor: 'reed', visit: 'court', phase: phase() })
  return view
}

it('connects the People, Calendar, Road checkpoint, Hollow result and read-only Journal screens', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const art = vi.mocked(readLanternwellAsset)
  art.mockClear()
  const { choice } = await fixture(homeRoadEdition(), 'accepted', 2)
  let view = await prepareProfile('lanternwell-normal-entry', choice, offline)
  ref = view.ref
  view = await readyReed(view)

  await mount(view, '/lanternwell/people/reed')
  await click(() => button('Book date night'))
  await click(() => link('/lanternwell/home?service=calendar'))
  for (let i = 0; i < 5; i++) {
    await click(() => button('Run crew shift'))
    await click(() => button('Finish pass'))
  }
  await click(() => button('Attend date'))
  await mount(await readProfile(ref, offline), '/lanternwell/home?service=calendar')
  expect(host.textContent).toContain('Stay and watch the lamps with me?')
  expect(host.querySelector('[data-lw-fallback="date-invitation"]')).not.toBeNull()
  await click(() => button('Yes'))
  expect(host.textContent).toContain('The last lamp went out as you talked.')
  await click(() => link('/lanternwell/people/reed'))
  expect(host.textContent).toContain('Spark 100/100')
  expect(host.textContent).toContain('I know the way back to you.')
  const bookmark = (await readProfile(ref, offline)).play.home

  await click(() => link('/lanternwell/road'))
  await click(() => link('/lanternwell/road/marsh'))
  await click(() => link('/lanternwell/road/marsh/station'))
  expect(host.querySelector('[data-lw-fallback="venue"]')).not.toBeNull()
  const station = host.querySelector('[data-path]')?.getAttribute('data-path')
  await click(() => button('Check in here'))
  await click(() => link('/lanternwell/chapters/second-light'))
  expect(host.textContent).toContain('Needs chapters')
  expect(button('Start chapter')).toBeUndefined()
  await click(() => link('/lanternwell/chapters/first-light'))
  await click(() => button('Start chapter'))
  await click(() => button('Record result and return'))
  // Use the Road rail's saved stop after the Home prerequisite.
  await click(() => link(station!))
  await click(() => link('/lanternwell/chapters/second-light'))
  await click(() => button('Start chapter'))
  await click(() => button('Hold the gate'))
  expect(host.textContent).toContain('Uses 25')
  await click(() => button('Enter the Hollow'))
  expect(host.querySelector('[data-lw-fallback="arena"]')).not.toBeNull()
  expect(host.querySelector('img[data-lw-consumer]')).toBeNull()
  await click(() => button('Light the lantern'))
  await click(() => button('Technique · 1 Focus'))
  await click(() => button('Kindle · Reed'))
  await click(() => button('Technique · 1 Focus'))
  await click(() => button('Technique · 1 Focus'))
  await click(() => button('Continue after victory'))
  await click(() => button('Record result and return'))
  expect(host.querySelector('[data-path]')?.getAttribute('data-path')).toBe(station)
  const settled = await readProfile(ref, offline)
  expect(settled.play.home.turn).toEqual(bookmark.turn)
  expect(settled.play.home.dates).toEqual(bookmark.dates)
  expect(settled.play.journal['second-light']?.entry.returnTo).toBe(station)
  await click(() => link('/lanternwell/menu'))
  await click(() => link('/lanternwell/chapters?view=journal'))
  await click(() => link('/lanternwell/chapters/second-light?view=journal'))
  expect(host.textContent).toContain('Journal · Completed')
  await click(() => [...host.querySelectorAll('summary')].find(node => node.textContent === 'Replay front 1'))
  await click(() => button('Next move'))
  expect((await readProfile(ref, offline)).revision).toBe(settled.revision)
  expect(art).not.toHaveBeenCalled()
})

const swatches = [
  'UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQzN51t/+BiOh/AAA=',
  'UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAdQos60qv+BiOh/AAA=',
  'UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAdQsK6WqP+BiOh/AAA=',
  'UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQu1a1qv+BiOh/AAA=',
  'UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQ5q42ov+BiOh/AAA=',
  'UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQiEZ0pv+BiOh/AAA=',
  'UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQ7u6Wuf+BiOh/AAA=',
].map(value => Buffer.from(value, 'base64'))
const swatch = (bytes: Buffer) => ({ sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length })

function mockStandardSwatches() {
  let objectId = 0
  vi.stubGlobal('URL', class extends URL {
    static override createObjectURL() { return 'blob:fixture-' + ++objectId }
    static override revokeObjectURL() {}
  })
  const art = vi.mocked(readLanternwellAsset)
  art.mockImplementation(async asset => {
    const bytes = swatches.find(value => swatch(value).sha256 === asset.sha256)
    if (!bytes || bytes.length !== asset.bytes) throw new Error('Unexpected fixture asset')
    return new Uint8Array(bytes)
  })
  return art
}

function soloPresentation(newer = false) {
  const book = homeRoadEdition()
  book.places.push({ id: 'cafe', kind: 'cafe', area: 'lantern-house', name: 'Cafe' })
  Object.assign(book.chapters[0]!, { kind: 'bloom', battles: 1 })
  const campaign = book.campaign!
  const date = campaign.dates![0]!
  const [portrait, expression, cafe, scene, arena, fighter] = swatches
  return parseLanternwellEdition({ ...book, campaign: { ...campaign, dates: [{ ...date, place: 'cafe' }],
    scripts: [{ chapter: 'first-light', entry: 'well', start: 'opening', nodes: [
      { id: 'opening', kind: 'scene', lines: [{ speaker: 'reed', text: 'My light goes with you.' }], next: 'prepare' },
      { id: 'prepare', kind: 'choice', prompt: 'Prepare the lamp', options: [
        { id: 'focus', label: 'Steady the spark', stance: 'focus', next: 'camp' },
        { id: 'guard', label: 'Shield the lantern', stance: 'guard', next: 'camp' },
      ] },
      { id: 'camp', kind: 'camp', next: 'front' },
      { id: 'front', kind: 'encounter', place: 'breach', next: 'ending', seats: 1, rationGrade: 1,
        fighters: [{ id: 'reed', style: 'blade', element: 'flame' }],
        enemies: [{ id: 'test-foe', name: 'Mist Guard', weak: 'shot', element: 'frost', hp: 14, shield: 2, power: 8 }] },
      { id: 'ending', kind: 'ending', text: 'The lamp leads home.' },
    ] }], presentation: {
      version: 1,
      assets: { regular: swatch(portrait!), smile: swatch(expression!), cafe: swatch(cafe!), opening: swatch(scene!),
        arena: swatch(arena!), transformed: swatch(newer ? swatches[6]! : fighter!),
        awakened: swatch(arena!), 'night-dress': swatch(cafe!) },
      master: { version: '123456abcdef', artSha256: 'a'.repeat(64) },
      portraits: [{ actor: 'reed', base: 'regular', expressions: { smile: 'smile' }, outfits: {
        pajamas: { base: 'night-dress', expressions: { smile: 'smile' } },
        'magical-transformation-var01': { base: 'transformed' },
        'magical-transformation-var02': { base: 'awakened' },
      } }],
      places: [{ place: 'cafe', plate: 'cafe' }, { place: 'breach', plate: 'arena' }],
      scenes: [{ chapter: 'first-light', node: 'opening', plate: 'opening', actor: 'reed', expression: 'smile' }],
      dates: [{ actor: 'reed', beat: 'invitation', plate: 'opening', outfit: 'pajamas', expression: 'smile' }],
    } } })
}

async function visibleAsset(consumer: string, asset: string) {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (host.querySelector('img[data-lw-consumer="' + consumer + '"][data-lw-asset="' + asset + '"]')) return
    await tick()
  }
  throw new Error('The expected standard asset is unavailable: ' + consumer + ' / ' + asset)
}

it.each([false, true])('resumes the pinned Home date and solo Bloom and returns to the original Well (old layers retired: %s)', async retired => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const art = mockStandardSwatches()
  const { choice, manifest } = await fixture(soloPresentation(), 'accepted', 2)
  const { choice: successor } = await fixture(soloPresentation(true), 'accepted', 2)
  const neutral = swatch(swatches[6]!)
  const oldRegular = swatch(swatches[0]!), oldFighter = swatch(swatches[5]!), oldScene = swatch(swatches[3]!)
  if (retired) {
    const policy = parseDerivedVisuals({ version: 1, scope: 'lanternwell', pins: [manifest.release],
      retired: [oldRegular.sha256, oldFighter.sha256, oldScene.sha256], portraits: ['spring', 'magical-transformation-var01'].map(outfit =>
        ({ actor: 'reed', outfit, ...neutral, sourceSha256: 'a'.repeat(64) })) }, 'lanternwell')
    vi.mocked(loadLanternwellVisuals).mockImplementation(async release => policy.pins.has(release) ? policy : undefined)
  }
  const regularly = retired ? neutral.sha256 : 'regular'
  const transformed = retired ? neutral.sha256 : 'transformed'
  const owner = 'lanternwell-normal-presentation-' + retired
  let view = await readyReed(await prepareProfile(owner, choice, offline))
  const advance = async () => { view = await settleProfile(view, { kind: 'home-advance', phase: regionalPhaseKey(view.play.home.turn) }) }
  while ((view.play.home.bonds.reed?.romance ?? 0) < 7) {
    await advance()
    if (view.play.home.turn.phase === 'night' || view.play.home.turn.index === 0) {
      view = await settleProfile(view, { kind: 'visit', actor: 'reed', visit: 'date', phase: regionalPhaseKey(view.play.home.turn) })
    }
  }
  while (view.play.home.turn.phase !== 'morning' || view.play.home.turn.index !== 0) await advance()
  const home = '/lanternwell/home'
  const cafe = home + '/lantern-house/cafe'
  const well = home + '/lantern-house/well'
  const bloom = '/lanternwell/chapters/first-light'
  await mount(view, cafe)
  await visibleAsset('place-cafe', 'cafe')
  await click(() => link(home + '?service=visits'))
  await click(() => link('/lanternwell/people/reed'))
  await visibleAsset('profile-reed', regularly)
  await click(() => button('Book date night'))
  await click(() => link(home + '?service=calendar'))
  for (let pass = 0; pass < 5; pass++) {
    await click(() => button('Run crew shift'))
    await click(() => button('Finish pass'))
  }
  await click(() => button('Attend date'))
  await mount(await readProfile(view.ref, offline), home + '?service=calendar')
  await visibleAsset('date-invitation', retired ? 'cafe' : 'opening')
  await visibleAsset('date-invitation-portrait', 'night-dress')
  expect(host.querySelector('[data-lw-consumer="date-invitation-portrait-expression"]')).toBeNull()
  await click(() => button('Yes'))
  await visibleAsset('date-accept', 'cafe')
  await visibleAsset('date-accept-portrait', regularly)
  expect(host.querySelector('[data-lw-consumer="date-accept-portrait-expression"]')).toBeNull()
  const afterDate = await readProfile(view.ref, offline)

  await click(() => link(cafe))
  await click(() => link(home + '/lantern-house?district=commons'))
  await click(() => link(well))
  await click(() => link(bloom))
  await click(() => button('Start chapter'))
  if (retired) {
    expect(host.querySelector('[data-lw-fallback="scene-opening"]')).not.toBeNull()
    expect(art).not.toHaveBeenCalledWith(oldScene)
  } else await visibleAsset('scene-opening', 'opening')
  if (retired) await visibleAsset('scene-opening-portrait', regularly)
  else await visibleAsset('scene-opening-portrait-expression', 'smile')
  await click(() => button('Continue'))
  await click(() => button('Steady the spark'))
  await click(() => button('Enter the Hollow'))
  await visibleAsset('front-front', 'arena')
  await visibleAsset('fighter-reed', regularly)
  await click(() => button('Light the lantern'))
  await visibleAsset('fighter-reed', transformed)
  expect(host.querySelector('[data-lw-fallback="foe-test-foe"]')).not.toBeNull()
  const paused = await readProfile(view.ref, offline)
  const resumed = await prepareProfile(owner, successor, offline)
  expect(resumed.pin.release).toBe(manifest.release)
  expect(resumed.play.active).toEqual(paused.play.active)
  art.mockClear()
  await mount(resumed, bloom)
  await visibleAsset('front-front', 'arena')
  await visibleAsset('fighter-reed', transformed)
  expect(art).toHaveBeenCalledWith(retired ? neutral : oldFighter)
  expect(art).not.toHaveBeenCalledWith(retired ? oldFighter : neutral)
  if (retired) expect(art).not.toHaveBeenCalledWith(oldRegular)

  await click(() => button('Technique · 1 Focus'))
  await click(() => button('Kindle · Reed'))
  await click(() => button('Duo Bloom \u00b7 2 Focus'))
  await visibleAsset('fighter-reed', 'awakened')
  await mount(await readProfile(view.ref, offline), bloom)
  await visibleAsset('fighter-reed', 'awakened')
  await click(() => button('Continue after victory'))
  await click(() => button('Record result and return'))
  expect(host.querySelector('[data-path]')?.getAttribute('data-path')).toBe(well)
  const settled = await readProfile(view.ref, offline)
  expect(settled.play.home.turn).toEqual(afterDate.play.home.turn)
  expect(settled.play.home.dates).toEqual(afterDate.play.home.dates)
  expect(settled.play.journal['first-light']?.entry.returnTo).toBe(well)
  expect(settled.rules.scripts.has('second-light')).toBe(false)
})

async function selectValue(label: string, value: string) {
  const select = [...host.querySelectorAll('label')].find(node => node.firstChild?.textContent === label)?.querySelector('select')
  if (!select || ![...select.options].some(option => option.value === value)) throw new Error('Missing stock option ' + label + ' / ' + value)
  await act(async () => {
    select.value = value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

it.each([false, true])('takes a fresh resident through Home to the recorded solo return (named route: %s)', async named => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const art = mockStandardSwatches()
  const authored = homeStoryEdition()
  const campaign = authored.campaign!
  if (named) {
    authored.areas.push({ id: 'green-belt', kind: 'farms', name: 'Green Belt' })
    authored.places.push({ id: 'glasshouse', kind: 'cafe', area: 'green-belt', name: 'Glasshouse' },
      { id: 'floodgate', kind: 'street', area: 'plot-0', name: 'Floodgate' })
    const legacy = campaign.homeStories![0]!.date!
    const at = (scene: typeof legacy.invitation) => ({ ...scene, id: 'farm-' + scene.id, place: 'glasshouse' })
    const nextDay = at(legacy.nextDay!.stay)
    campaign.dates!.push({ ...campaign.dates![0]!, id: 'garden-night', label: 'Garden night', place: 'glasshouse', story: {
      invitation: at(legacy.invitation), stay: at(legacy.stay), decline: at(legacy.decline),
      nextDay: { stay: { ...nextDay, choices: [
        { id: 'tea', label: 'Share tea', scene: { ...nextDay, id: 'farm-next-tea', lines: ['A cup from the garden.'] } },
        { id: 'walk', label: 'Take a walk', scene: { ...nextDay, id: 'farm-next-walk', lines: ['A path through the garden.'] } },
      ] }, decline: at(legacy.nextDay!.decline) },
    } })
    const script = campaign.scripts[0]!
    script.sceneEntry = 'glasshouse'
    script.nodes.unshift({ id: 'opening', kind: 'scene', next: script.start, lines: [
      { speakerLabel: 'The Glasskeeper', text: 'The glasshouse is lit.' },
      { speaker: 'reed', text: 'I can see the lamp.' },
    ] })
    script.start = 'opening'
    const front = script.nodes.find(node => node.kind === 'encounter')!
    front.place = 'floodgate'
    front.arena = 'surface'
  }
  const book = parseLanternwellEdition({ ...authored, campaign: { ...authored.campaign, presentation: {
    version: 1, master: { version: '123456abcdef', artSha256: 'd'.repeat(64) },
    assets: { reed: swatch(swatches[0]!), 'reed-work': swatch(swatches[1]!) },
    portraits: [{ actor: 'reed', base: 'reed', outfits: { 'farm-work': { base: 'reed-work' } } }],
    homeScenes: [{ scene: 'reed-intro', outfit: 'farm-work' }],
    ...(named && { scenes: [{ chapter: 'first-light', node: 'opening', actor: 'reed' }], dates: [
      { actor: 'reed', beat: 'invitation', plate: 'reed' },
      { actor: 'reed', route: 'garden-night', beat: 'invitation', plate: 'reed-work' },
    ] }),
  } } })
  const version = lanternwellCommandsFor(book)
  const { choice, manifest } = await fixture(book, 'accepted', version)
  const alternate = structuredClone(book)
  alternate.campaign!.homeStories![0]!.first.lines[1] = 'A later edition changed this line.'
  const { choice: advertised } = await fixture(alternate, 'accepted', version)
  const owner = 'lanternwell-authored-home-to-hollow-' + named
  const initial = await prepareProfile(owner, choice, offline)
  const read = () => readProfile(initial.ref, offline)
  const open = async (path: string) => mount(await read(), path)
  const home = '/lanternwell/home'
  const work = home + '?service=work'
  const visits = home + '?service=visits'
  const calendar = home + '?service=calendar'
  const person = '/lanternwell/people/reed'
  const well = home + '/lantern-house/well'
  const bloom = '/lanternwell/chapters/first-light'
  const iron = lotId('plot-0', 'iron', 1)
  const ration = lotId('plot-0', 'ration', 1)
  const choose = (text: string) => click(() => button(text))
  const go = (href: string) => click(() => link(href))
  const scene = async (label: string) => { await choose(label); await choose('Finish scene') }
  const enterVisit = async () => { await open(visits); await go(person) }
  const finishDayPasses = async () => {
    for (let pass = 1; pass < 5; pass++) {
      await choose('Run crew shift')
      await choose('Finish pass')
    }
  }

  await mount(initial, work)
  await choose('Plant greens')
  await go(visits)
  await go(person)
  await choose('Introduce yourself')
  await choose('Continue scene')
  const meeting = await read()
  expect(meeting.play.home.activeStory).toMatchObject({ scene: 'reed-intro', line: 1 })
  expect(meeting.play.home.turn.spent).toBe(2)
  expect(meeting.play.home.bonds.reed).toBeUndefined()
  await expect(settleProfile(meeting, { kind: 'home-advance', phase: regionalPhaseKey(meeting.play.home.turn) })).rejects
    .toThrow('Finish the open Home scene')
  expect((await adoptProfile(meeting, advertised)).kind).toBe('busy')
  const reopened = await prepareProfile(owner, advertised, offline)
  expect(reopened.pin.release).toBe(manifest.release)
  await mount(reopened, visits)
  await click(() => [...host.querySelectorAll('a')].find(node => node.textContent === 'Continue visit'))
  expect(host.querySelector('[aria-label="Introduce yourself"]')?.textContent).toContain('Let me show you the mark.')
  await visibleAsset('home-reed-intro-portrait', 'reed-work')
  expect(art).toHaveBeenCalledWith(swatch(swatches[1]!))
  await choose('Finish scene')
  expect((await read()).play.home.bonds.reed?.trust).toBe(1)

  await open(work)
  await choose('Run crew shift')
  await choose('Smelt iron')
  await enterVisit()
  await scene('Visit')
  await open(work)
  await choose('Finish pass')
  await finishDayPasses()
  await enterVisit()
  await scene('Visit')
  expect((await read()).play.home.bonds.reed).toMatchObject({ trust: 3, spark: 30 })

  await open(work)
  await choose('Start next day')
  await choose('Harvest greens')
  await enterVisit()
  await scene('Ask to court')
  if (named) await selectValue('Date plan', 'garden-night')
  await choose('Book date night')
  await open(work)
  await choose('Run crew shift')
  await selectValue('Source lot', lotId('plot-0', 'greens', 1))
  await choose('Cook ration')
  await choose('Cook ration')
  await enterVisit()
  await scene('Share meal')
  const fed = await read()
  expect(fed.play.home.lots[ration]?.quantity).toBe(1)
  expect(fed.play.home.bonds.reed).toMatchObject({ trust: 4, spark: 50, romance: 1 })

  await open(calendar)
  await choose('Finish pass')
  await finishDayPasses()
  await choose('Attend date')
  await choose('Continue scene')
  const paused = await read()
  expect(paused.play.home.activeStory).toMatchObject({ scene: named ? 'farm-reed-date-invitation' : 'reed-date-invitation', line: 1, day: 2 })
  if (named) {
    expect(paused.play.home.dates?.['reed:2']).toMatchObject({ route: 'garden-night', place: 'glasshouse' })
    await visibleAsset('date-invitation', 'reed-work')
  }
  expect(paused.play.home.turn.spent).toBe(1)
  await open(calendar)
  expect(host.querySelector('[aria-label="Date invitation"]')?.textContent).toContain('Stay awhile?')
  await choose('Stay')
  await open(calendar)
  expect(host.querySelector('[aria-label="Stay"]')?.textContent).toContain('We stayed until the lamp went out.')
  await choose('Continue scene')
  await choose('Finish scene')
  const afterDate = await read()
  expect(afterDate.play.home.dates?.['reed:2']?.result).toBe('accepted')
  expect(afterDate.play.home.bonds.reed).toMatchObject({ romance: 2, spark: 100 })
  expect(afterDate.play.home.turn.spent).toBe(1)
  await choose('Replay date')
  expect(host.textContent).toContain('We stayed until the lamp went out.')
  expect((await read()).revision).toBe(afterDate.revision)

  await choose('Start next day')
  await enterVisit()
  if (named) {
    await choose('Next-day visit')
    await choose('Share tea')
    await choose('Finish scene')
    await open(calendar)
    await choose('Replay date')
    expect(host.textContent).toContain('We stayed until the lamp went out.')
    expect(host.textContent).not.toContain('Last night was lovely.')
    expect(host.textContent).not.toContain('A cup from the garden.')
  } else await scene('Next-day visit')
  expect((await read()).play.home.storyLog?.filter(entry => entry.event === 'followup')).toMatchObject([
    { scene: named ? 'farm-next-tea' : 'reed-next-stay', day: 2 },
  ])
  await open(work)
  await choose('Run crew shift')
  await enterVisit()
  await scene('Invite to Lantern House')
  expect((await read()).play.home.homeParticipants).toEqual(['reed'])
  await open(work)
  await choose('Finish pass')
  await finishDayPasses()
  await open(visits)
  expect(host.querySelector('[aria-label="Lantern House participants"] a')?.textContent).toBe('Reed')
  await go(person)
  await choose('House visit')
  await choose('Continue scene')
  const pausedHouse = await read()
  expect(pausedHouse.play.home.activeStory).toMatchObject({ scene: 'reed-house-visit', line: 1 })
  await choose('Book date night')
  const rebooked = await read()
  expect(rebooked.play.home.activeStory).toEqual(pausedHouse.play.home.activeStory)
  expect(rebooked.play.home.dates?.['reed:8']).toMatchObject({ actor: 'reed', day: 8 })
  expect(rebooked.play.home.turn).toEqual(pausedHouse.play.home.turn)
  await open(well)
  await go(bloom)
  if (named) expect(host.textContent).toContain('Scene opens at Glasshouse')
  await choose('Start chapter')
  if (named) {
    await vi.waitFor(() => expect(host.textContent).toContain('The glasshouse is lit.'))
    expect(host.querySelector('.lw-dialogue strong')?.textContent).toBe('The Glasskeeper')
    expect(host.querySelector('.lw-dialogue .lw-standard-portrait')).toBeNull()
    await choose('Continue')
    expect(host.querySelector('.lw-dialogue strong')?.textContent).toBe('Reed')
    await visibleAsset('scene-opening-portrait', 'reed')
    await choose('Continue')
  }
  const beforeFront = await read()
  await selectValue('Fit equipment', iron)
  await selectValue('Pack ration', ration)
  await choose(named ? 'Enter the breach' : 'Enter the Hollow')
  const deployed = await read()
  const frozen = deployed.play.active?.battle?.input
  expect(frozen?.fighters).toEqual([{ id: 'reed', style: 'blade', element: 'flame', hp: 16, guard: 2, power: 4 }])
  expect(frozen?.preparation).toEqual({ spark: { reed: 25 }, gear: { reed: ['blade'] },
    fitting: { actor: 'reed', gear: 'blade', lot: iron, grade: 1 }, ration: { lot: ration, grade: 1 } })
  expect(deployed.play.home.bonds.reed?.spark).toBe(75)
  expect(deployed.play.home.lots[iron]?.quantity).toBe(0)
  expect(deployed.play.home.lots[ration]?.quantity).toBe(0)
  await open(bloom)
  expect((await read()).play.active?.battle?.input).toEqual(frozen)
  if (named) expect(host.textContent).toContain('Floodgate')
  await choose('Light the lantern')
  const lit = await read()
  expect(lit.play.home.activeStory).toMatchObject({ scene: 'reed-house-visit', line: 1 })
  await click(() => [...host.querySelectorAll('a')].find(node => node.textContent === 'Continue visit'))
  expect(host.querySelector('[aria-label="House visit"]')?.textContent).toContain('The lamp has a home.')
  await choose('Finish scene')
  const homeSettled = await read()
  expect(homeSettled.play.home.bonds.reed).toMatchObject({ spark: 85, romance: 2 })
  expect(homeSettled.play.active?.battle).toEqual(lit.play.active?.battle)
  await click(() => [...host.querySelectorAll('a')].find(node => node.textContent === 'Continue chapter'))
  for (let move = 0; move < 6 && !button('Continue after victory'); move++) {
    const kindle = button('Kindle \u00b7 Reed')
    const technique = button('Technique \u00b7 1 Focus')
    await click(() => kindle && !kindle.disabled ? kindle : technique && !technique.disabled ? technique : button('Strike'))
  }
  await choose('Continue after victory')
  await choose('Record result and return')
  const result = await read()
  expect(host.querySelector('[data-path]')?.getAttribute('data-path')).toBe(well)
  expect(result.play.journal['first-light']?.entry.returnTo).toBe(well)
  expect(result.play.home.turn).toEqual(beforeFront.play.home.turn)
  expect(result.play.home.dates).toEqual(beforeFront.play.home.dates)
  expect(result.play.home.storyLog).toEqual(homeSettled.play.home.storyLog)
  expect(result.play.home.storyLog?.length).toBe((beforeFront.play.home.storyLog?.length ?? 0) + 1)
}, 30_000)

it('chooses a named Home date today, reloads the exact instance, and leaves a scheduled booking intact', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const authored = homeStoryEdition()
  const dates = authored.campaign!.dates!
  const original = authored.campaign!.homeStories![0]!.date!
  authored.places.push({ id: 'garden', kind: 'venue', area: 'lantern-house', name: 'Garden' })
  const copy = (scene: typeof original.invitation) => ({ ...scene, id: 'garden-' + scene.id, place: 'garden' })
  dates.push({ ...dates[0]!, id: 'garden-choice', label: 'Garden choice', place: 'garden',
    story: { invitation: { ...copy(original.invitation), lines: ['I saved a bench by the pond.', 'Stay awhile?'] },
      stay: copy(original.stay), decline: copy(original.decline) } })
  const edition = parseLanternwellEdition(authored)
  const { choice } = await fixture(edition, 'accepted', lanternwellCommandsFor(edition))
  let view = await readyReed(await prepareProfile('lanternwell-direct-date', choice, offline))
  view = await settleProfile(view, { kind: 'home-advance', phase: regionalPhaseKey(view.play.home.turn) })
  const phase = regionalPhaseKey(view.play.home.turn)
  view = await settleProfile(view, { kind: 'book-date', actor: 'reed', day: view.play.home.turn.day + 1, phase })
  const read = () => readProfile(view.ref, offline)
  const path = '/lanternwell/home?service=calendar'
  await mount(view, '/lanternwell/people/reed')
  await click(() => link('/lanternwell/home?service=dates&actor=reed'))
  await click(() => host.querySelector('[aria-label="Start date: Garden choice"]') as HTMLElement | undefined)
  expect(host.textContent).toContain('I saved a bench by the pond.')
  expect((await read()).play.home.turn).toEqual(view.play.home.turn)
  await click(() => button('Continue scene'))
  const paused = await read()
  const onRoad = await settleProfile(paused, { kind: 'travel', place: 'station' })
  expect(onRoad.play.road.stop).toBe('station')
  expect(onRoad.play.home).toEqual(paused.play.home)
  await mount(await read(), path)
  expect(host.textContent).toContain('Stay awhile?')
  await click(() => button('Not tonight'))
  await click(() => button('Continue scene'))
  await click(() => button('Finish scene'))
  const settled = await read()
  expect(settled.play.home.turn).toEqual({ ...view.play.home.turn, spent: view.play.home.turn.spent + 1 })
  expect(settled.play.home.bonds.reed?.romance).toBe(view.play.home.bonds.reed?.romance)
  expect(settled.play.home.dates).toMatchObject({ ...view.play.home.dates,
    'chosen:1': { route: 'garden-choice', place: 'garden', result: 'declined' } })
  await click(() => button('Replay date'))
  expect((await read()).revision).toBe(settled.revision)
  await click(() => link('/lanternwell/home?service=dates'))
  await selectValue('Partner', 'reed')
  const legacy = host.querySelector('[aria-label="Start date: Candle Cafe"]') as HTMLButtonElement | null
  expect(legacy?.disabled).toBe(false)
  expect((await read()).play.home.activeStory).toBeUndefined()
  await click(() => legacy ?? undefined)
  expect((await read()).play.home.dates?.['chosen:2']).toMatchObject({ day: view.play.home.turn.day, place: 'cafe' })
})
