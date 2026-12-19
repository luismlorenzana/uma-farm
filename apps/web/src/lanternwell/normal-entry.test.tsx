import 'fake-indexeddb/auto'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { regionalPhaseKey, type LanternwellCommand } from '@farm/domain'
import { Workspace } from './Lanternwell'
import { GameProvider } from './GameContext'
import { prepareProfile, readProfile, settleProfile, type ProfileView } from './profile'
import { fixture, homeRoadEdition } from './release-fixtures'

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

it('connects the People, Calendar, Road checkpoint, Hollow result and read-only Journal screens', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  const { choice } = await fixture(homeRoadEdition(), 'accepted', 2)
  let view = await prepareProfile('lanternwell-normal-entry', choice, offline)
  ref = view.ref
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
