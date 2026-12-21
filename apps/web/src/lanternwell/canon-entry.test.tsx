import 'fake-indexeddb/auto'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { FRONT_SPARK, homeScheduledPlace, homeStoryOptions, lanternwellCommandsFor, nextHomeMeeting, parseLanternwellEdition, regionalPhaseKey, reduceLanternwell, type LanternwellCommand } from '@farm/domain'
import { ROUTES } from '../app/router'
import { readLanternwellAsset } from './art-load'
import { loadCanonRelease } from './delivery'
import { syncCanonSave } from './cloud-save'
import { mayorIdentity as validateIdentity } from './identity'
import { adoptProfile, prepareCanonProfile, prepareProfile, readCanonProfile, readProfile, rememberCanonLocation, settleProfile } from './profile'
import { fixture, homeStoryEdition, twoPartyEdition } from './release-fixtures'

const account = vi.hoisted(() => ({ uid: 'canon-root-test', cloud: false }))
vi.mock('@luismlorenzana/uma-kit/auth', async importOriginal => ({
  ...await importOriginal<typeof import('@luismlorenzana/uma-kit/auth')>(),
  useAuth: () => ({ user: { uid: account.uid }, authRequired: account.cloud, signOut: vi.fn() }),
}))
vi.mock('./cloud-save', async importOriginal => ({
  ...await importOriginal<typeof import('./cloud-save')>(),
  syncCanonSave: vi.fn(),
}))
vi.mock('@luismlorenzana/uma-kit/places', async importOriginal => ({
  ...await importOriginal<typeof import('@luismlorenzana/uma-kit/places')>(),
  BootGates: ({ children }: { children: ReactNode }) => children,
}))
vi.mock('./art-load', () => ({ readLanternwellAsset: vi.fn(async () => new Uint8Array(24)) }))
vi.mock('./delivery', async importOriginal => ({
  ...await importOriginal<typeof import('./delivery')>(),
  loadCanonRelease: vi.fn(),
  loadLanternwellVisuals: vi.fn(async () => undefined),
}))

async function openingFixture(added = false) {
  const base = homeStoryEdition()
  const homeSchedules = ['reed', 'fern'].map(actor => ({
    actor, home: 'well', job: { at: 'cafe', days: [1, 2, 3], seasons: ['spring'] }, routine: [{ at: 'well', days: [2] }],
  }))
  const edition = parseLanternwellEdition({ ...base, campaign: { ...base.campaign, homeSchedules, presentation: {
    version: 1, assets: { 'house-map': { sha256: 'd'.repeat(64), bytes: 24 } }, portraits: [],
    places: [], scenes: [], fronts: [], dates: [],
    areaMaps: [{ area: 'lantern-house', plate: 'house-map', width: 1846, height: 852,
      anchors: [{ place: 'cafe', x: 0.25, y: 0.64 }, { place: 'well', x: 0.39, y: 0.53 }] }],
  }, opening: [
    { id: 'rain', place: 'cafe', lines: ['The glass is wet.', 'Welcome, {farmer}.'], speakers: [{ label: 'Porter' }, null] },
    { id: 'light', place: 'well', lines: ['A light comes on.'] },
  ], ...(added && { perks: [...base.campaign!.perks!, { actor: 'ivy', lines: {
      early: 'A new morning.', middle: 'By the light.', romance: 'Here together.', top: 'Follow the path.',
    } }] }) } })
  return fixture(edition, 'selected-book', lanternwellCommandsFor(edition))
}

beforeAll(() => import('./CanonEntry').then(() => {}), 20_000)

const offline = async () => { throw new Error('Offline') }
let root: Root | undefined
let host: HTMLElement

afterEach(async () => {
  if (root) await act(async () => root?.unmount())
  root = undefined
  host?.remove()
  sessionStorage.clear()
  account.uid = 'canon-root-test'
  account.cloud = false
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

async function mount(path: string) {
  if (root) await act(async () => root?.unmount())
  host?.remove()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  const router = createMemoryRouter(ROUTES, { initialEntries: [path] })
  await act(async () => root?.render(<RouterProvider router={router} />))
  return router
}

function button(text: string) {
  return [...host.querySelectorAll('button')].find(item => item.textContent?.trim() === text)
}

async function click(find: () => HTMLElement | undefined) {
  for (let check = 0; !find() && check < 80; check++) {
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 15)) })
  }
  const target = find()
  if (!target) throw new Error('Expected a control in ' + host.textContent)
  await act(async () => { target.click(); await new Promise(resolve => setTimeout(resolve, 20)) })
}

it('opens canon through the actual root, saves identity before the opening, and resumes the exact line without a profile picker', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const urls = window.URL
  vi.stubGlobal('URL', class extends urls {
    static override createObjectURL = () => 'blob:invented-farm-map'
    static override revokeObjectURL = () => {}
  })
  const { choice } = await openingFixture()
  vi.mocked(loadCanonRelease).mockResolvedValue(choice)
  const rootRouter = await mount('/')
  await click(() => button('Play'))
  expect(rootRouter.state.location.pathname).toBe('/lanternwell/home')
  expect(host.querySelector('select')?.value).toBe('they')
  const input = host.querySelector('input')!
  const select = host.querySelector('select')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Alba $&')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    select.value = 'she'
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await click(() => button('Begin'))
  await vi.waitFor(() => expect(host.textContent).toContain('The glass is wet.'))
  expect(host.querySelector('nav')).toBeNull()
  expect(host.querySelector('.lw-dialogue strong')?.textContent).toBe('Porter')
  expect(host.querySelector('.lw-dialogue .lw-standard-portrait')).toBeNull()
  await vi.waitFor(() => expect(host.querySelector('[data-lw-consumer="home-rain"]')?.getAttribute('data-lw-asset')).toBe('house-map'))
  await click(() => button('Continue scene'))
  await vi.waitFor(() => expect(host.textContent).toContain('Welcome, Alba $&.'))
  const saved = (await readCanonProfile('canon-root-test', offline))!
  expect(saved.identity).toEqual({ name: 'Alba $&', pronouns: 'she' })
  expect(saved.play.home.turn.day).toBe(1)
  expect(saved.play.home.turn.spent).toBe(0)
  expect(saved.play.home.activeStory?.line).toBe(1)

  vi.mocked(loadCanonRelease).mockRejectedValue(new Error('Offline'))
  const reopen = await mount('/roster?uma=9000001')
  await click(() => button('Continue'))
  await vi.waitFor(() => expect(host.textContent).toContain('Welcome, Alba $&.'))
  expect(reopen.state.location.pathname + reopen.state.location.search).toBe('/lanternwell/home')
  expect(loadCanonRelease).toHaveBeenCalledTimes(1)
  await click(() => button('Continue scene'))
  await click(() => button('Open Home'))
  await vi.waitFor(() => expect(reopen.state.location.pathname).toBe('/lanternwell/home/lantern-house'))
  await vi.waitFor(() => expect(host.querySelector('[data-lw-consumer="map-lantern-house"]')).not.toBeNull())
  expect(readLanternwellAsset).toHaveBeenCalledWith({ sha256: 'd'.repeat(64), bytes: 24 })
  const cafe = host.querySelector<HTMLAnchorElement>('.lw-map-target[href="/lanternwell/home/lantern-house/cafe"]')
  expect(cafe?.textContent).toBe('Candle Cafe')
  expect(cafe?.style.left).toBe('25%')
  expect(host.querySelector('[aria-label="House directory"]')).not.toBeNull()
  expect(host.querySelector('.lw-pin')).toBeNull()
  expect([...host.querySelectorAll('.lw-rail a, .lw-rail button')].map(node => node.textContent?.trim())).toEqual(
    ['Home', 'Calendar', 'Heroines', 'Chapters', 'Menu'],
  )
  const navLink = (href: string) => [...host.querySelectorAll<HTMLAnchorElement>('.lw-rail a')].find(node => node.getAttribute('href') === href)
  const calendar = () => [...host.querySelectorAll<HTMLAnchorElement>('.lw-rail a')].find(node => node.textContent?.includes('Calendar'))
  await click(calendar)
  await vi.waitFor(() => expect(host.textContent).toContain('Home calendar'))
  await click(() => navLink('/lanternwell/people'))
  await vi.waitFor(() => expect(host.textContent).toContain('Heroines'))
  await click(() => navLink('/lanternwell/chapters'))
  await click(() => button('Journal'))
  await vi.waitFor(() => expect(host.textContent).toContain('First morning at the Lantern House'))
  const recorded = (await readCanonProfile('canon-root-test', offline))!
  expect(recorded.play.home.storyLog?.map(row => row.scene)).toEqual(['rain', 'light'])
  expect(recorded.play.home.turn).toEqual(saved.play.home.turn)
  await act(async () => { await reopen.navigate('/lanternwell/menu') })
  expect(reopen.state.location.pathname).toBe('/lanternwell/home')
  expect(host.querySelector('[role="dialog"]')).toBeNull()
  await act(async () => { await reopen.navigate('/lanternwell/home/lantern-house') })
  await click(() => host.querySelector<HTMLAnchorElement>('.lw-map-target[href$="/cafe"]') ?? undefined)
  await click(() => host.querySelector<HTMLAnchorElement>('[aria-label="Home scenes here"] a') ?? undefined)
  expect(reopen.state.location.pathname + reopen.state.location.search).toBe('/lanternwell/people/reed?at=cafe')
  await click(() => button('Introduce yourself'))
  const met = (await readCanonProfile(account.uid, offline))!
  expect(met.play.home.activeStory).toMatchObject({ scene: 'reed-intro', line: 0 })
  await click(() => [...host.querySelectorAll('a')].find(link => link.textContent === '‹ Candle Cafe'))
  expect(reopen.state.location.pathname).toBe('/lanternwell/home/lantern-house/cafe')
}, 25_000)

it('isolates the canon journal, gates the Bloom on the exact meeting, and preserves the Home clock in a reopened front', async () => {
  const { choice } = await openingFixture()
  const legacy = await prepareProfile('canon-proof', choice, offline)
  const restarted = await prepareCanonProfile('canon-proof', choice.book, validateIdentity({ name: 'Rook', pronouns: 'they' }), offline)
  const again = await prepareCanonProfile('canon-proof', choice.book, { name: 'Ash', pronouns: 'he' }, offline)
  expect(again.identity).toEqual(restarted.identity)
  expect(restarted.ref.id).not.toBe(legacy.ref.id)
  expect(await readCanonProfile('other-owner', offline)).toBeUndefined()
  expect((await readProfile(legacy.ref, offline)).revision).toBe(0)
  let view = restarted
  const send = async (command: LanternwellCommand) => { view = await settleProfile(view, command) }
  const start = { kind: 'open-route', chapter: 'first-light', returnTo: '/lanternwell/home/lantern-house/well' } as const
  await expect(send(start)).rejects.toThrow('first morning')
  await expect(adoptProfile(view, { ...choice, book: (await openingFixture(true)).choice.book })).resolves.toMatchObject({ kind: 'busy' })
  const next = async () => {
    const run = view.play.home.activeStory!
    await send({ kind: 'next-home-story', key: run.key, line: run.line })
  }
  while (view.play.home.activeStory) await next()
  await expect(send(start)).rejects.toThrow('introduction')
  const updated = await openingFixture(true)
  const accepted = await adoptProfile(view, updated.choice)
  expect(accepted.kind, 'reason' in accepted ? accepted.reason : undefined).toBe('adopted')
  if (!('view' in accepted)) throw new Error('Expected a compatible canon update.')
  expect(accepted.view.play).toEqual(view.play)
  expect(accepted.view.identity).toEqual(view.identity)
  view = accepted.view
  const offDay = { ...view.play, home: { ...view.play.home, turn: { ...view.play.home.turn, day: 2 } } }
  expect(homeScheduledPlace(view.rules.edition, 'reed', 2)).toBe('well')
  expect(nextHomeMeeting(view.rules.edition, 'reed', 'cafe', 2)).toBe(3)
  expect(homeStoryOptions(view.rules.edition, offDay.home, 'reed', true)).toEqual([])
  expect(() => reduceLanternwell(view.rules, offDay, { kind: 'start-home-story', actor: 'reed', scene: 'reed-intro',
    phase: regionalPhaseKey(offDay.home.turn), place: 'cafe' })).toThrow()
  const phase = regionalPhaseKey(view.play.home.turn)
  const meeting = { kind: 'start-home-story', actor: 'reed', scene: 'reed-intro', phase } as const
  await expect(send({ kind: 'spark-visit', actor: 'reed', phase })).rejects.toThrow('introduction')
  await expect(send(meeting)).rejects.toThrow('meeting place')
  await send({ ...meeting, place: 'cafe' })
  await expect(send(start)).rejects.toThrow('introduction')
  while (view.play.home.activeStory) await next()
  const clock = view.play.home.turn
  const paid = { ...view.play, home: { ...view.play.home, bonds: {
    ...view.play.home.bonds, reed: { ...view.play.home.bonds.reed!, romance: 1 },
  } } }
  const bookDate = { kind: 'book-date', actor: 'reed', day: clock.day, phase } as const
  const directDate = { kind: 'choose-home-date', actor: 'reed', place: 'cafe', scene: 'reed-date-invitation', phase, instance: 1 } as const
  const reserved = reduceLanternwell(view.rules, paid, bookDate)
  expect(() => reduceLanternwell(view.rules, reserved, directDate)).toThrow('already has a date')
  let completedDate = reduceLanternwell(view.rules, paid, directDate)
  while (completedDate.home.activeStory) {
    const { key, line, event, scene } = completedDate.home.activeStory
    const current = event === 'invitation' && scene === 'reed-date-invitation' && line === 1
    completedDate = reduceLanternwell(view.rules, completedDate, current
      ? { kind: 'answer-home-story', key, line, answer: 'stay' }
      : { kind: 'next-home-story', key, line })
  }
  expect(() => reduceLanternwell(view.rules, completedDate, { ...bookDate, day: clock.day + 1 })).toThrow('already has a date')
  const bookings = view.play.home.dates
  await send(start)
  await send({ kind: 'enter-front', node: 'camp', fighters: ['reed'] })
  await send({ kind: 'fight', node: 'front', action: { kind: 'light' } })
  const reopened = (await readCanonProfile('canon-proof', offline))!
  expect(reopened.pin).toEqual(view.pin)
  expect(reopened.play.active?.battle).toEqual(view.play.active?.battle)
  expect(reopened.play.active?.entry.returnTo).toBe(start.returnTo)
  expect(reopened.play.home.turn).toEqual(clock)
  expect(reopened.play.home.dates).toEqual(bookings)
  await expect(send({ kind: 'travel', place: 'station' })).rejects.toThrow('open Road stop')
}, 25_000)

it.each([[844, 390], [667, 375]])('pauses and resumes normal canon navigation at %i × %i', async (width, height) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  account.uid = 'canon-pause-fixture-' + width
  account.cloud = true
  vi.mocked(syncCanonSave).mockResolvedValue({ kind: 'synced' })
  const { choice } = await openingFixture()
  vi.mocked(loadCanonRelease).mockResolvedValue(choice)
  let profile = await prepareCanonProfile(account.uid, choice.book, { name: 'River', pronouns: 'they' }, offline)
  const scene = profile.play.home.activeStory!
  profile = await settleProfile(profile, { kind: 'next-home-story', key: scene.key, line: scene.line })

  const router = await mount('/')
  const press = (name: string) => click(() => button(name))
  const sheet = () => host.querySelector<HTMLDialogElement>('dialog[open]')
  const pane = () => sheet()?.querySelector('h2')?.textContent
  const state = () => readCanonProfile(account.uid, offline)
  await press('Continue')
  expect(host.textContent).toContain('Welcome, River.')
  const menu = button('Menu')!
  menu.focus()
  await press('Menu')
  expect(pane()).toBe('Menu')
  expect([...sheet()!.querySelectorAll('nav button')].map(node => node.textContent)).toEqual(['Journal', 'Profile', 'Settings', 'Title'])
  expect(document.activeElement?.textContent).toBe('Menu')
  await press('Title')
  await press('Continue')
  expect((await state())?.play).toEqual(profile.play)
  await press('Continue scene')
  await press('Open Home')

  const expected = await state()
  const tour = [
    '/lanternwell/home/lantern-house/cafe',
    '/lanternwell/home?service=calendar',
    '/lanternwell/people/reed',
    '/lanternwell/chapters/first-light',
  ]
  for (const location of tour) {
    await act(async () => { await router.navigate(location) })
    const before = router.state.location.pathname + router.state.location.search
    button('Menu')!.focus()
    await press('Menu')
    await press('Journal')
    expect(pane()).toBe('Journal')
    expect(sheet()?.textContent).toContain('First morning at the Lantern House')
    const replay = sheet()?.querySelector<HTMLElement>('summary')
    await act(async () => replay?.click())
    expect(sheet()?.textContent).toContain('Welcome, River.')
    await press('Back to Menu')
    await press('Close')
    expect(sheet()).toBeNull()
    expect(document.activeElement).toBe(button('Menu'))
    expect(router.state.location.pathname + router.state.location.search).toBe(before)
    expect((await state())?.play).toEqual(expected?.play)
  }

  await press('Menu')
  await press('Profile')
  expect(pane()).toBe('Profile')
  const input = sheet()!.querySelector<HTMLInputElement>('input')!
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Hazel')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await press('Save profile')
  await vi.waitFor(async () => expect((await state())?.identity?.name).toBe('Hazel'))
  await press('Back to Menu')
  await press('Settings')
  expect(pane()).toBe('Settings')
  expect(sheet()?.textContent).toContain('Save & Sync')
  expect(sheet()?.textContent).toContain('Check for Story update')
  vi.mocked(syncCanonSave).mockRejectedValueOnce(new Error('Offline'))
  await press('Sync now')
  await vi.waitFor(() => expect(sheet()?.textContent).toContain('Cloud sync is unavailable.'))
  vi.mocked(syncCanonSave).mockResolvedValueOnce({ kind: 'conflict', cloudRevision: 7 })
  await press('Sync now')
  await vi.waitFor(() => expect(sheet()?.textContent).toContain('The other device has a different save.'))
  expect(sheet()?.textContent).toContain('Use other device save')
  await press('Sync now')
  await vi.waitFor(() => expect(sheet()?.textContent).toContain('Synced'))
  await press('Close')
  expect((await state())?.play).toEqual(expected?.play)
  const originalOwner = account.uid
  account.uid = originalOwner + '-switch'
  await mount('/')
  await vi.waitFor(() => expect(button('Play')).toBeDefined())
  expect(await readCanonProfile(account.uid, offline)).toBeUndefined()
  expect((await readCanonProfile(originalOwner, offline))?.identity?.name).toBe('Hazel')
}, 25000)


it.each(['direct', 'booked', 'legacy-booked'] as const)(
  'keeps a %s Home date and Hollow front through the canonical pause menu and settles only on Finish scene', async mode => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  account.uid = 'canon-pause-active-' + mode
  const opening = await openingFixture()
  const authored = structuredClone(opening.choice.book.edition)
  const campaign = authored.campaign!
  const route = campaign.scripts[0]!
  route.nodes.unshift({ id: 'pause-approach', kind: 'scene', lines: [{ speaker: 'reed', text: 'The lantern is ready.' }], next: route.start })
  route.start = 'pause-approach'
  const original = campaign.homeStories![0]!.date!
  const from = campaign.dates![0]!
  const copy = (scene: typeof original.invitation) => ({ ...scene, id: 'pause-' + scene.id })
  campaign.dates!.push({ ...from, id: 'fixture-cooking', label: 'Cooking', story: {
    invitation: copy(original.invitation), stay: copy(original.stay), decline: copy(original.decline),
  } })
  const edition = parseLanternwellEdition(authored)
  const { choice } = await fixture(edition, 'active-book', lanternwellCommandsFor(edition))
  vi.mocked(loadCanonRelease).mockResolvedValue(choice)
  let view = await prepareCanonProfile(account.uid, choice.book, { name: 'River', pronouns: 'they' }, offline)
  const send = async (command: LanternwellCommand) => { view = await settleProfile(view, command) }
  const phase = () => regionalPhaseKey(view.play.home.turn)
  const finish = async () => {
    for (let check = 0; view.play.home.activeStory && check < 20; check++) {
      const scene = view.play.home.activeStory
      await send({ kind: 'next-home-story', key: scene.key, line: scene.line })
    }
    expect(view.play.home.activeStory).toBeUndefined()
  }
  await finish()
  for (const event of ['first', 'visit', 'visit', 'courtship'] as const) {
    let option = homeStoryOptions(edition, view.play.home, 'reed', true).find(row => row.event === event)
    for (let time = 0; !option && time < 20; time++) {
      await send({ kind: 'home-advance', phase: phase() })
      option = homeStoryOptions(edition, view.play.home, 'reed', true).find(row => row.event === event)
    }
    expect(option).toBeDefined()
    await send({ kind: 'start-home-story', actor: 'reed', scene: option!.scene.id, place: option!.scene.place, phase: phase() })
    await finish()
  }
  if (mode !== 'direct') {
    const day = view.play.home.turn.day + 1
    await send({ kind: 'book-date', actor: 'reed', route: 'fixture-cooking', day, phase: phase() })
    while (view.play.home.turn.day !== day || view.play.home.turn.phase !== 'night') {
      await send({ kind: 'home-advance', phase: phase() })
    }
    if (mode === 'legacy-booked') {
      await send({ kind: 'start-home-story', actor: 'reed', scene: copy(original.invitation).id, phase: phase(), day })
      const cursor = view.play.home.activeStory!
      await send({ kind: 'next-home-story', key: cursor.key, line: cursor.line })
      await send({ kind: 'answer-home-story', key: cursor.key, line: 1, answer: 'stay' })
      expect(view.play.home.activeDate).toBeUndefined()
      const paid = view.play.home.bonds.reed
      const legacy = await mount('/')
      await click(() => button('Continue'))
      expect(legacy.state.location.search).toBe('?service=calendar')
      await click(() => button('Continue scene'))
      await click(() => button('Finish scene'))
      expect((await readCanonProfile(account.uid, offline))?.play.home.bonds.reed).toEqual(paid)
      return
    }
    const calendar = await mount('/')
    await click(() => button('Continue'))
    await act(async () => { await calendar.navigate('/lanternwell/home?service=calendar') })
    await click(() => button('Attend date'))
    await click(() => button('Continue scene'))
    view = (await readCanonProfile(account.uid, offline))!
  } else {
    await send({ kind: 'choose-home-date', actor: 'reed', route: 'fixture-cooking', place: from.place,
      scene: copy(original.invitation).id, phase: phase(), instance: 1 })
    const date = view.play.home.activeStory!
    await send({ kind: 'next-home-story', key: date.key, line: date.line })
  }
  await send({ kind: 'open-route', chapter: 'first-light', returnTo: '/lanternwell/home/lantern-house/well' })
  expect(view.play.active?.node).toBe('pause-approach')
  let expected = view
  const router = await mount('/')
  const press = (name: string) => click(() => button(name))
  const check = async () => {
    const saved = (await readCanonProfile(account.uid, offline))!
    expect(saved.pin).toEqual(expected.pin)
    expect(saved.revision).toBe(expected.revision)
    expect(saved.play.home.turn).toEqual(expected.play.home.turn)
    expect(saved.play.home.dates).toEqual(expected.play.home.dates)
    expect(saved.play.home.activeStory).toEqual(expected.play.home.activeStory)
    expect(saved.play.active).toEqual(expected.play.active)
  }
  await press('Continue')
  expect(router.state.location.search).toBe('?service=calendar')
  expect(host.textContent).toContain('Stay awhile?')
  await press('Menu')
  await press('Journal')
  await press('Close')
  expect(host.textContent).toContain('Stay awhile?')
  await check()
  await click(() => [...host.querySelectorAll('a')].find(link => link.textContent === 'Continue chapter'))
  expect(router.state.location.pathname).toBe('/lanternwell/chapters/first-light')
  expect(host.textContent).toContain('The lantern is ready.')
  await press('Auto')
  await press('Menu')
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 2400)) })
  await check()
  await press('Close')
  await press('Auto')
  await press('Continue')
  await press('Enter the Hollow')
  await press('Light the lantern')
  expected = (await readCanonProfile(account.uid, offline))!
  expect(expected.play.active?.battle).toBeDefined()
  expect(host.querySelector('.lw-hollow')).not.toBeNull()
  await press('Menu')
  await press('Settings')
  await press('Close')
  expect(host.querySelector('.lw-hollow')).not.toBeNull()
  await check()
  await act(async () => { await router.navigate('/lanternwell/home?service=calendar') })
  await press(mode === 'booked' ? 'Stay' : 'Not tonight')
  const chosen = (await readCanonProfile(account.uid, offline))!
  expect(chosen.play.home.bonds.reed).toEqual(expected.play.home.bonds.reed)
  expect(chosen.play.home.dates?.[chosen.play.home.activeDate!]?.result).toBeUndefined()
  await press('Continue scene')
  const morning = (await readCanonProfile(account.uid, offline))!
  const reopened = await mount('/')
  await press('Continue')
  expect(reopened.state.location.search).toBe('?service=calendar')
  expect((await readCanonProfile(account.uid, offline))?.play).toEqual(morning.play)
  await press('Finish scene')
  const finished = (await readCanonProfile(account.uid, offline))!
  const result = Object.values(finished.play.home.dates ?? {})[0]
  expect(result?.result).toBe(mode === 'booked' ? 'accepted' : 'declined')
  expect(finished.play.active).toEqual(expected.play.active)
  expect(finished.play.home.bonds.reed?.romance).toBe(mode === 'booked' ? 2 : 1)
  await press('Replay date')
  expect((await readCanonProfile(account.uid, offline))?.revision).toBe(finished.revision)
  if (mode !== 'direct') return
  let homeVisit = finished
  let option = homeStoryOptions(edition, homeVisit.play.home, 'reed', true).find(row => row.event === 'visit')
  while (!option) {
    homeVisit = await settleProfile(homeVisit, { kind: 'home-advance', phase: regionalPhaseKey(homeVisit.play.home.turn) })
    option = homeStoryOptions(edition, homeVisit.play.home, 'reed', true).find(row => row.event === 'visit')
  }
  homeVisit = await settleProfile(homeVisit, { kind: 'start-home-story', actor: 'reed', scene: option.scene.id,
    phase: regionalPhaseKey(homeVisit.play.home.turn), place: option.scene.place, calendar: 1 })
  await rememberCanonLocation(homeVisit.ref, '/lanternwell/people/reed?at=cafe')
  const fromVisit = await mount('/')
  await press('Continue')
  expect(fromVisit.state.location.pathname + fromVisit.state.location.search).toBe('/lanternwell/people/reed?at=cafe')
  expect((await readCanonProfile(account.uid, offline))?.play).toEqual(homeVisit.play)
}, 25000)


it.each([[844, 390], [667, 375]] as const)(
  'keeps the exact map, date, Journal and Hollow return routes at %i × %i', async (width, height) => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('innerWidth', width)
    vi.stubGlobal('innerHeight', height)
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    account.uid = 'canon-map-navigation-' + width
    const original = (await openingFixture()).choice.book.edition
    const book = structuredClone(original)
    const quarter = book.areas.find(row => row.id === 'plot-1')!
    quarter.id = 'rookhaven'
    quarter.name = 'Rookhaven'
    book.people.filter(row => row.quarter === 'plot-1').forEach(row => { row.quarter = quarter.id })
    const place = 'juniper-terraces'
    book.places.push({ id: place, name: 'Juniper Terraces', kind: 'home', area: quarter.id },
      { id: 'crest-turn', name: 'Crest Turn', kind: 'plaza', area: quarter.id })
    book.campaign!.presentation!.areaMaps!.push({ area: quarter.id, plate: 'house-map', width: 1846, height: 852,
      anchors: [{ place: 'crest-turn', x: .17, y: .73 }] })
    const generic = book.campaign!.homeStories![0]!.date!
    const native = (scene: typeof generic.invitation) => ({ ...scene, id: 'terrace-' + scene.id, place })
    book.campaign!.dates!.push({ ...book.campaign!.dates![0]!, id: 'terrace-tea', label: 'Terrace tea', place,
      story: { invitation: native(generic.invitation), stay: native(generic.stay), decline: native(generic.decline) } })
    const edition = parseLanternwellEdition(book)
    const { choice } = await fixture(edition, 'map-navigation', lanternwellCommandsFor(edition))
    vi.mocked(loadCanonRelease).mockResolvedValue(choice)
    let view = await prepareCanonProfile(account.uid, choice.book, { name: 'River', pronouns: 'they' }, offline)
    const send = async (cmd: LanternwellCommand) => { view = await settleProfile(view, cmd) }
    const finishHome = async () => {
      while (view.play.home.activeStory) {
        const { key, line } = view.play.home.activeStory
        await send({ kind: 'next-home-story', key, line })
      }
    }
    await finishHome()
    for (const event of ['first', 'visit', 'visit', 'courtship'] as const) {
      let option = homeStoryOptions(edition, view.play.home, 'reed', true).find(row => row.event === event)
      for (let check = 0; !option && check < 24; check++) {
        await send({ kind: 'home-advance', phase: regionalPhaseKey(view.play.home.turn) })
        option = homeStoryOptions(edition, view.play.home, 'reed', true).find(row => row.event === event)
      }
      expect(option).toBeDefined()
      await send({ kind: 'start-home-story', actor: 'reed', scene: option!.scene.id, place: option!.scene.place,
        calendar: 1, atVenue: true, phase: regionalPhaseKey(view.play.home.turn) })
      await finishHome()
    }
    const open = (label: string) => click(() => [...host.querySelectorAll('a')].find(a => a.textContent?.trim() === label))
    const press = (label: string) => click(() => button(label))
    const path = (router: Awaited<ReturnType<typeof mount>>) => router.state.location.pathname + router.state.location.search
    const rookhaven = '/lanternwell/home/rookhaven'
    const terraces = rookhaven + '/' + place
    const router = await mount('/')
    await press('Continue')
    await act(async () => { await router.navigate(rookhaven + '/terrace-walk') })
    expect(host.querySelector('h1')?.textContent).toBe('Location unavailable')
    await open('Back to map')
    expect(path(router)).toBe(rookhaven)
    expect(host.querySelector('.lw-map-target[href$="/crest-turn"]')).not.toBeNull()
    expect(host.querySelector('.lw-map-target[href$="/juniper-terraces"]')).toBeNull()
    await click(() => host.querySelector<HTMLAnchorElement>('[aria-label="Rookhaven directory"] a[href$="/juniper-terraces"]') ?? undefined)
    expect(path(router)).toBe(terraces)
    await open('Dates here')
    expect(new URLSearchParams(router.state.location.search).get('place')).toBe(place)
    await click(() => host.querySelector<HTMLButtonElement>('[aria-label="Start date: Terrace tea"]') ?? undefined)
    await press('Continue scene')
    const invitation = (await readCanonProfile(account.uid, offline))!
    expect(invitation.play.home.activeStory).toMatchObject({ scene: 'terrace-reed-date-invitation', line: 1 })
    const resumed = await mount('/')
    await press('Continue')
    expect(new URLSearchParams(resumed.state.location.search).get('from')).toBe(terraces)
    expect((await readCanonProfile(account.uid, offline))?.play).toEqual(invitation.play)
    await press('Not tonight')
    await press('Continue scene')
    await press('Finish scene')
    const settled = (await readCanonProfile(account.uid, offline))!
    expect(settled.play.home.dates?.['chosen:1']).toMatchObject({ route: 'terrace-tea', place, result: 'declined' })
    await press('Replay date')
    await press('Menu')
    await press('Journal')
    await click(() => [...host.querySelectorAll('summary')].find(entry => entry.textContent?.endsWith(' · Not tonight')))
    await press('Close')
    expect((await readCanonProfile(account.uid, offline))?.revision).toBe(settled.revision)
    await open('‹ Juniper Terraces')
    expect(path(resumed)).toBe(terraces)

    const well = '/lanternwell/home/lantern-house/well'
    await act(async () => { await resumed.navigate(well) })
    await click(() => host.querySelector<HTMLAnchorElement>('[aria-label="Around this stop"] a[href*="area=lantern-house"]') ?? undefined)
    await click(() => host.querySelector<HTMLAnchorElement>('[aria-label="Chapter results"] a[href*="/first-light"]') ?? undefined)
    await press('Start chapter')
    await press('Enter the Hollow')
    await press('Light the lantern')
    const inHollow = (await readCanonProfile(account.uid, offline))!
    expect(inHollow.play.active?.entry.returnTo).toBe(well)
    expect(inHollow.play.active?.battle).toBeDefined()
    expect(inHollow.play.home).toMatchObject({ turn: settled.play.home.turn, dates: settled.play.home.dates,
      storyLog: settled.play.home.storyLog })
    expect(inHollow.play.home.bonds.reed?.spark).toBe(settled.play.home.bonds.reed!.spark! - FRONT_SPARK)
    await open('Pause and return')
    expect(path(resumed)).toBe(well)
    const duringHollow = await mount('/')
    await press('Continue')
    expect(duringHollow.state.location.pathname).toBe('/lanternwell/chapters/first-light')
    expect((await readCanonProfile(account.uid, offline))?.play).toEqual(inHollow.play)
    await open('Pause and return')
    expect(path(duringHollow)).toBe(well)
  }, 25000,
)


it.each([[844, 390], [667, 375]] as const)('starts the same heroine chapter from Party and Heroines at %i × %i', async (width, height) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  account.uid = 'canon-party-' + width
  const book = twoPartyEdition()
  const { choice } = await fixture(book, 'canon-parties', 10)
  vi.mocked(loadCanonRelease).mockResolvedValue(choice)
  const initial = await prepareCanonProfile(account.uid, choice.book, { name: 'River', pronouns: 'they' }, offline)
  const held = await settleProfile(initial, { kind: 'next-home-story', key: initial.play.home.activeStory!.key, line: 0 })
  const press = (label: string) => click(() => button(label))
  const follow = (label: string) => click(() => [...host.querySelectorAll<HTMLAnchorElement>('a')].find(a => a.textContent?.trim() === label))
  const router = await mount('/')
  await press('Continue')
  await follow('Chapters')
  const select = async (label: string, value: string) => {
    const node = [...host.querySelectorAll('label')].find(row => row.textContent?.startsWith(label))?.querySelector('select')
    expect(node).toBeDefined()
    await act(async () => {
      node!.value = value
      node!.dispatchEvent(new Event('change', { bubbles: true }))
    })
  }
  await select('Party', '1')
  await select('Heroine', 'reed')
  await follow('Start her chapter')
  expect(router.state.location.pathname).toBe('/lanternwell/chapters/market-awakening')
  await act(async () => { await router.navigate('/lanternwell/people/reed') })
  await follow('Start her chapter')
  expect(router.state.location.pathname).toBe('/lanternwell/chapters/market-awakening')
  await press('Start chapter')
  expect(host.querySelector('[aria-label="Lanternwell attack"]')).not.toBeNull()
  await press('Continue')
  await press('Under the arch')
  expect(host.querySelector('[aria-label="Awakening"]')).not.toBeNull()
  const paused = (await readCanonProfile(account.uid, offline))!
  const resumed = await mount('/')
  await press('Continue')
  expect(resumed.state.location.pathname).toBe('/lanternwell/chapters/market-awakening')
  const loaded = (await readCanonProfile(account.uid, offline))!
  expect(loaded.pin).toEqual(held.pin)
  expect(loaded.play.active).toEqual(paused.play.active)
  await press('Continue')
  await press('Record result and return')
  expect(resumed.state.location.pathname).toBe('/lanternwell/people/reed')
  const settled = (await readCanonProfile(account.uid, offline))!
  expect(settled.play.journal['market-awakening']?.choices).toEqual({ 'hold-gate': 'left' })
  expect(settled.play.home).toEqual(held.play.home)
}, 25000)

it('books the same daily route from a heroine and Calendar and cancels it before attendance', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  account.uid = 'canon-daily-catalogue'
  const book = twoPartyEdition()
  const { choice } = await fixture(book, 'canon-parties', 10)
  vi.mocked(loadCanonRelease).mockResolvedValue(choice)
  let view = await prepareCanonProfile(account.uid, choice.book, { name: 'River', pronouns: 'they' }, offline)
  const send = async (command: LanternwellCommand) => { view = await settleProfile(view, command) }
  const finish = async () => {
    while (view.play.home.activeStory) {
      const { key, line } = view.play.home.activeStory
      await send({ kind: 'next-home-story', key, line })
    }
  }
  await finish()
  for (const event of ['first', 'visit', 'visit', 'courtship'] as const) {
    let option = homeStoryOptions(book, view.play.home, 'reed', true).find(row => row.event === event)
    for (let i = 0; !option && i < 70; i++) {
      await send({ kind: 'home-advance', phase: regionalPhaseKey(view.play.home.turn) })
      option = homeStoryOptions(book, view.play.home, 'reed', true).find(row => row.event === event)
    }
    expect(option).toBeDefined()
    await send({ kind: 'start-home-story', actor: 'reed', scene: option!.scene.id, place: option!.scene.place,
      calendar: 1, atVenue: true, phase: regionalPhaseKey(view.play.home.turn) })
    await finish()
  }
  const router = await mount('/')
  const press = (label: string) => click(() => button(label))
  const follow = (label: string) => click(() => [...host.querySelectorAll<HTMLAnchorElement>('a')].find(a => a.textContent?.trim() === label))
  await press('Continue')
  await act(async () => { await router.navigate('/lanternwell/people/reed') })
  expect(host.querySelector('[aria-label="Relationship tier"]')?.textContent).toBe('Dating')
  await follow('Dates')
  expect(host.querySelector('[aria-label="Start date: Café supper"]')).toHaveProperty('disabled', true)
  await press('Book tonight')
  const booked = (await readCanonProfile(account.uid, offline))!
  const key = 'reed:' + view.play.home.turn.day
  expect(booked.play.home.dates?.[key]).toMatchObject({ route: 'cafe-supper', reservation: 1 })
  expect(booked.play.home.turn).toEqual(view.play.home.turn)
  await press('Cancel reservation')
  const cancelled = (await readCanonProfile(account.uid, offline))!
  expect(cancelled.play.home.dates?.[key]).toBeUndefined()
  expect(cancelled.play.home.turn).toEqual(view.play.home.turn)
  await act(async () => { await router.navigate('/lanternwell/home?service=calendar') })
  await follow('Dates')
  const partner = [...host.querySelectorAll('label')].find(row => row.textContent?.startsWith('Partner'))?.querySelector('select')
  expect(partner).toBeDefined()
  await act(async () => {
    partner!.value = 'reed'
    partner!.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await press('Book tonight')
  expect((await readCanonProfile(account.uid, offline))?.play.home.dates?.[key]).toMatchObject({
    route: 'cafe-supper', reservation: 2, place: 'cafe',
  })
}, 25000)
