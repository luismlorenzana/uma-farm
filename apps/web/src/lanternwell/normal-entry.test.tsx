import 'fake-indexeddb/auto'
import { createHash } from 'node:crypto'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { parseLanternwellEdition, regionalPhaseKey, type LanternwellCommand } from '@farm/domain'
import { readLanternwellAsset } from './art-load'
import { Workspace } from './Lanternwell'
import { GameProvider } from './GameContext'
import { prepareProfile, readProfile, settleProfile, type ProfileView } from './profile'
import { fixture, homeRoadEdition } from './release-fixtures'

vi.mock('./art-load', () => ({ readLanternwellAsset: vi.fn() }))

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
  await click(() => button('Yes'))
  expect(host.textContent).toContain('The last lamp went out as you talked.')
  await click(() => link('/lanternwell/people/reed'))
  expect(host.textContent).toContain('Spark 100/100')
  expect(host.textContent).toContain('I know the way back to you.')
  const bookmark = (await readProfile(ref, offline)).play.home

  await click(() => link('/lanternwell/road'))
  await click(() => link('/lanternwell/road/marsh'))
  await click(() => link('/lanternwell/road/marsh/station'))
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

function soloPresentation(newer = false) {
  const book = homeRoadEdition()
  book.places.push({ id: 'cafe', kind: 'cafe', area: 'lantern-house', name: 'Cafe' })
  Object.assign(book.chapters[0]!, { kind: 'bloom', battles: 1 })
  const campaign = book.campaign!
  const date = campaign.dates![0]!
  const [portrait, expression, cafe, scene, arena, fighter] = swatches
  return parseLanternwellEdition({ ...book, campaign: { ...campaign, dates: [{ ...date, place: 'cafe' }],
    scripts: [{ chapter: 'first-light', entry: 'well', start: 'opening', nodes: [
      { id: 'opening', kind: 'scene', lines: [{ speaker: 'reed', text: 'My light goes with you.' }], next: 'camp' },
      { id: 'camp', kind: 'camp', next: 'front' },
      { id: 'front', kind: 'encounter', place: 'breach', next: 'ending', seats: 1, rationGrade: 1,
        fighters: [{ id: 'reed', style: 'blade', element: 'flame' }],
        enemies: [{ id: 'test-foe', name: 'Mist Guard', weak: 'shot', element: 'frost', hp: 14, shield: 2, power: 8 }] },
      { id: 'ending', kind: 'ending', text: 'The lamp leads home.' },
    ] }], presentation: {
      version: 1,
      assets: { regular: swatch(portrait!), smile: swatch(expression!), cafe: swatch(cafe!), opening: swatch(scene!),
        arena: swatch(arena!), transformed: swatch(newer ? swatches[6]! : fighter!) },
      portraits: [{ actor: 'reed', base: 'regular', expressions: { smile: 'smile' } }],
      places: [{ place: 'cafe', plate: 'cafe' }, { place: 'breach', plate: 'arena' }],
      scenes: [{ chapter: 'first-light', node: 'opening', plate: 'opening', actor: 'reed', expression: 'smile' }],
      dates: [{ actor: 'reed', beat: 'invitation', plate: 'opening', expression: 'smile' }],
      fronts: [{ chapter: 'first-light', node: 'front', fighters: { reed: 'transformed' } }],
    } } })
}

async function visibleAsset(consumer: string, asset: string) {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (host.querySelector('img[data-lw-consumer="' + consumer + '"][data-lw-asset="' + asset + '"]')) return
    await tick()
  }
  throw new Error('The expected standard asset is unavailable: ' + consumer + ' / ' + asset)
}

it('uses exact standard visuals from the pinned Home date and solo Bloom and returns to the original Well', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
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

  const { choice, manifest } = await fixture(soloPresentation(), 'accepted', 2)
  const { choice: successor } = await fixture(soloPresentation(true), 'accepted', 2)
  const owner = 'lanternwell-normal-presentation'
  const view = await readyReed(await prepareProfile(owner, choice, offline))
  const home = '/lanternwell/home'
  const cafe = home + '/lantern-house/cafe'
  const well = home + '/lantern-house/well'
  const bloom = '/lanternwell/chapters/first-light'
  await mount(view, cafe)
  await visibleAsset('place-cafe', 'cafe')
  await click(() => link(home + '?service=visits'))
  await click(() => link('/lanternwell/people/reed'))
  await visibleAsset('profile-reed', 'regular')
  await click(() => button('Book date night'))
  await click(() => link(home + '?service=calendar'))
  for (let pass = 0; pass < 5; pass++) {
    await click(() => button('Run crew shift'))
    await click(() => button('Finish pass'))
  }
  await click(() => button('Attend date'))
  await mount(await readProfile(view.ref, offline), home + '?service=calendar')
  await visibleAsset('date-invitation', 'opening')
  await visibleAsset('date-invitation-portrait-expression', 'smile')
  await click(() => button('Yes'))
  await visibleAsset('date-accept', 'cafe')
  await visibleAsset('date-accept-portrait', 'regular')
  expect(host.querySelector('[data-lw-consumer="date-accept-portrait-expression"]')).toBeNull()
  const afterDate = await readProfile(view.ref, offline)

  await click(() => link(cafe))
  await click(() => link(home + '/lantern-house?district=commons'))
  await click(() => link(well))
  await click(() => link(bloom))
  await click(() => button('Start chapter'))
  await visibleAsset('scene-opening', 'opening')
  await visibleAsset('scene-opening-portrait-expression', 'smile')
  await click(() => button('Continue'))
  await click(() => button('Enter the Hollow'))
  await visibleAsset('front-front', 'arena')
  await visibleAsset('fighter-reed', 'transformed')
  expect(host.querySelector('[data-lw-fallback="foe-test-foe"]')).not.toBeNull()
  const paused = await readProfile(view.ref, offline)
  const resumed = await prepareProfile(owner, successor, offline)
  expect(resumed.pin.release).toBe(manifest.release)
  expect(resumed.play.active).toEqual(paused.play.active)
  art.mockClear()
  await mount(resumed, bloom)
  await visibleAsset('front-front', 'arena')
  await visibleAsset('fighter-reed', 'transformed')
  expect(art).toHaveBeenCalledWith(swatch(swatches[5]!))
  expect(art).not.toHaveBeenCalledWith(swatch(swatches[6]!))

  await click(() => button('Light the lantern'))
  await click(() => button('Technique · 1 Focus'))
  await click(() => button('Kindle · Reed'))
  await click(() => button('Technique · 1 Focus'))
  await click(() => button('Technique · 1 Focus'))
  await click(() => button('Continue after victory'))
  await click(() => button('Record result and return'))
  expect(host.querySelector('[data-path]')?.getAttribute('data-path')).toBe(well)
  const settled = await readProfile(view.ref, offline)
  expect(settled.play.home.turn).toEqual(afterDate.play.home.turn)
  expect(settled.play.home.dates).toEqual(afterDate.play.home.dates)
  expect(settled.play.journal['first-light']?.entry.returnTo).toBe(well)
  expect(settled.rules.scripts.has('second-light')).toBe(false)
})
