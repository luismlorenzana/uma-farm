import 'fake-indexeddb/auto'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { homeScheduledPlace, homeStoryOptions, lanternwellCommandsFor, nextHomeMeeting, parseLanternwellEdition, regionalPhaseKey, reduceLanternwell, type LanternwellCommand } from '@farm/domain'
import { ROUTES } from '../app/router'
import { readLanternwellAsset } from './art-load'
import { loadCanonRelease } from './delivery'
import { mayorIdentity as validateIdentity } from './identity'
import { adoptProfile, prepareCanonProfile, prepareProfile, readCanonProfile, readProfile, settleProfile } from './profile'
import { fixture, homeStoryEdition } from './release-fixtures'

vi.mock('@luismlorenzana/uma-kit/auth', async importOriginal => ({
  ...await importOriginal<typeof import('@luismlorenzana/uma-kit/auth')>(),
  useAuth: () => ({ user: { uid: 'canon-root-test' }, authRequired: false }),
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
    { id: 'rain', place: 'cafe', lines: ['The glass is wet.', 'Welcome, {farmer}.'] },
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
  expect([...host.querySelectorAll('.lw-rail a')].map(node => node.textContent?.trim())).toEqual(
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
