import 'fake-indexeddb/auto'
import { activateRegionalTier, addGoods, boardOpen, CAST_REVISION, checkTierStory, encodeRegionalSave, FARM_RANK_POINTS, finishRegionalPlayPhase, goToTown, isRegionalSave, newLove, newRelationshipCredits, newRosterUma, newSave, OPENING_SCENE_ID, openRegionalSave, pairKey, payBuild, placeBuilt, playRegionalFarmAction, projectTierStory, regionalActionView, regionalFarm, regionalPhaseKey, REGION_TOWNS, skipRegionalDaytime, spend, tierStories, upgradeRoster } from '@farm/domain'
import { KitStage } from '@luismlorenzana/uma-kit/ui'
import { act, Suspense, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { BRIDGE_ID, FIRST_ID, FIXTURE_EDITION, TIER_MEMBERS, tierFixture, tierStoryFixture } from '../../../../packages/domain/src/region/tier.fixture'
import type { MasterView } from '../master/master'
import type { RegionalEdition } from '../story/regional-delivery'

const fixture = vi.hoisted(() => ({ view: null as MasterView | null, edition: null as RegionalEdition | null }))
vi.mock('../story/load', async (original) => ({
  ...await original<typeof import('../story/load')>(), loadStoryPack: async () => fixture.edition!.pack,
  regionalEdition: () => fixture.edition,
}))
vi.mock('../master/master', async (original) => ({
  ...await original<typeof import('../master/master')>(), useMaster: () => ({ status: 'ready', view: fixture.view }),
  masterReady: async () => fixture.view!,
  setMasterLens: () => undefined,
}))
vi.mock('../loop/FarmMap', () => ({ default: () => <div data-local-farm /> }))

const { default: LibraryPage } = await import('../library/LibraryPage')
const { default: BookPage } = await import('../book/BookPage')
const { default: DiaryPage } = await import('../loop/DiaryPage')
const { default: WhatNext } = await import('../loop/WhatNext')
const { default: WarehousePage } = await import('../loop/WarehousePage')
const { default: FieldScreen } = await import('../loop/FieldScreen')
const { default: ValleyMorning } = await import('./ValleyMorning')
const { default: TownPage } = await import('../town/TownPage')
const { default: RegionalEntry } = await import('./RegionalEntry')
const { FarmEntry } = await import('../app/RouteEntries')
const { Shell } = await import('../shell/Shell')
const { boot, useGame, resetGame, openCurrentEdition, syncNow, useLoopSave } = await import('../save/game')
const { db, readSaveRow, safetyCopies } = await import('../save/db')
const { saveApi } = await import('../api/client')
const { selectStoryEdition, storyReady } = await import('../story/story')
const { nameOfAnyone } = await import('../story/people')
const { castLens } = await import('../story/load')
const { albumFixture } = await import('../album/testing')

function installEdition(edition: RegionalEdition) {
  const pack = { ...edition.pack, castRevision: CAST_REVISION, coreCast: edition.pack.cast.umas.map(uma => uma.characterId) }
  selectStoryEdition({ edition: { ...edition, pack }, pack, resolve: id => id, install: () => () => undefined })()
}

const roster = tierFixture()
const active = roster.members.filter(member => member.tier === 'T1')
let host: HTMLDivElement
let root: Root
const $ = (selector: string) => document.body.querySelector<HTMLElement>(selector)
const covers = () => [...document.querySelectorAll<HTMLElement>('[data-book-cover]')].map(book => book.dataset.bookCover)
const render = async (node: ReactNode, at: string) => {
  await act(async () => root.render(<MemoryRouter key={at} initialEntries={[at]}>
    <Routes><Route path="*" element={<KitStage layout="landscape">{node}</KitStage>} /></Routes>
  </MemoryRouter>))
}
const select = async (label: string, value: string) => {
  const picker = document.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!
  expect(picker).toBeTruthy()
  await act(async () => {
    picker.value = value
    picker.dispatchEvent(new Event('change', { bubbles: true }))
  })
}
const click = async (selector: string) => {
  const element = $(selector)
  expect(element).toBeTruthy()
  await act(async () => element!.click())
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const { pack: authored } = checkTierStory(projectTierStory(tierStoryFixture(), roster), roster)
  const pack = { ...authored, castRevision: CAST_REVISION, coreCast: active.map(member => member.storyId) }
  fixture.edition = { id: FIXTURE_EDITION, roster, pack, forTown: tierStories(pack, roster).forTown }
  fixture.view = (await albumFixture()).view
  await storyReady()
  const ids = [...active.map(member => member.storyId), BRIDGE_ID]
  const fresh = newSave('test-valley-ux', '2026-12-03T00:00:00Z')
  const save = upgradeRoster({ ...fresh, items: addGoods(fresh.items, 'pine-plank', 3, 2),
    farmer: { name: 'Robin' },
    roster: Object.fromEntries(ids.map(id => [id, { ...newRosterUma(1), farmhand: 1 }])),
    love: Object.fromEntries(ids.map((id, i) => [id, { ...newLove(), level: i % 5 }])),
  })
  resetGame()
  useGame.setState({ uid: save.account.uid, status: 'ready', save: activateRegionalTier(save, roster, FIXTURE_EDITION) })
  await openCurrentEdition()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  resetGame()
  vi.unstubAllGlobals()
})

it('opens a local HD-2D farm section in a regional save', async () => {
  await render(<Suspense fallback={null}><FarmEntry /></Suspense>, '/?region=farm')
  await vi.waitFor(() => expect($('[data-local-farm]')).toBeTruthy())
})

it('carries a browsed farm from its ring shelf through transfer without touching the active pass', async () => {
  const saved = useGame.getState().save!
  if (!isRegionalSave(saved)) throw new Error('Expected the regional test edition.')
  const first = openRegionalSave({ ...saved, arrivals: Object.keys(saved.roster), diary: { ...saved.diary, read: [OPENING_SCENE_ID] } })
  const second = first.farms['town-2']!
  await act(async () => useGame.setState({ save: encodeRegionalSave({ ...first, farms: {
    ...first.farms, 'town-2': { ...second, items: addGoods(second.items, 'ring-g1', 1, 1) },
  } }) }))
  await act(async () => root.render(<MemoryRouter initialEntries={['/warehouse?town=town-2&shelf=rings']}>
    <KitStage layout="landscape"><Routes><Route element={<Shell />}>
      <Route path="warehouse" element={<WarehousePage />} /><Route path="book" element={<BookPage />} />
    </Route></Routes></KitStage>
  </MemoryRouter>))
  expect($('[data-warehouse-town="town-2"] [data-item="ring-g1"]')).toBeTruthy()
  await click('a[href="/book?transfer=rings&town=town-2"]')
  await vi.waitFor(() => expect($('[data-stock-transfer] [data-farm-context="town-2"]')).toBeTruthy())
  expect($('[data-stock-transfer] option[value="ring-g1@1"]')).toBeTruthy()
  expect($('[data-send-stock]')).toBeNull()
  expect(useGame.getState().save?.region?.turn).toEqual(first.turn)
})

it('opens a named remote town counter and local kitchen before its pass without offering mutations', async () => {
  const saved = useGame.getState().save!
  if (!isRegionalSave(saved)) throw new Error('Expected the regional test edition.')
  const first = openRegionalSave({ ...saved, arrivals: Object.keys(saved.roster), diary: { ...saved.diary, read: [OPENING_SCENE_ID] } })
  const second = first.farms['town-2']!
  await act(async () => useGame.setState({ save: encodeRegionalSave({ ...first, farms: {
    ...first.farms, 'town-2': { ...second, buildings: { ...second.buildings, kitchen: 1 } },
  } }) }))
  await render(<TownPage />, '/town?town=town-2&at=rancher&sheet=rancher')
  expect($('[data-town-destination="rancher"]')).toBeTruthy()
  expect($('[data-rancher]')).toBeNull()

  await act(async () => root.render(<MemoryRouter initialEntries={['/valley?view=farm&town=town-2&sheet=kitchen']}>
    <KitStage layout="landscape"><Routes><Route element={<Shell />}>
      <Route path="valley" element={<RegionalEntry />} />
    </Route></Routes></KitStage>
  </MemoryRouter>))
  await vi.waitFor(() => expect($('[data-kitchen-sheet="1"] [data-farm-context="town-2"]')).toBeTruthy())
  expect($('[data-action="kitchen-play"]')).toBeNull()
  expect(useGame.getState().save?.region?.turn).toEqual(first.turn)
})

it('uses residents of the receiving town for the Requests board unlock', () => {
  const saved = useGame.getState().save!
  if (!isRegionalSave(saved)) throw new Error('Expected the regional test edition.')
  const first = openRegionalSave(saved)
  const ids = Object.keys(first.save.roster).filter(id => first.homeTown[id] === 'town-2')
  const state = { ...first, save: { ...first.save, roster: Object.fromEntries(ids.map(id => [id, first.save.roster[id]!])) } }
  expect(boardOpen(regionalActionView(state, fixture.edition!.forTown))).toBe(false)
  const next = skipRegionalDaytime(state, regionalPhaseKey(state.turn), 'town-2', fixture.edition!.forTown)
  expect(boardOpen(regionalActionView(next, fixture.edition!.forTown))).toBe(true)
})

it('keeps the master character name when an active Uma has no outfit row', () => {
  const pack = fixture.edition!.pack
  const master = { ...fixture.view!, album: new Map(), names: new Map([[FIRST_ID, 'Juniper Vale']]) }
  const view = castLens(pack)(master)
  expect(view.album.get(FIRST_ID)?.name).toBe('Juniper Vale')
  expect(nameOfAnyone(view, pack, FIRST_ID)).toBe('Juniper Vale')
})

it('browses warehouse stock for the selected farm without offering writes during another farm’s turn', async () => {
  await render(<WarehousePage />, '/warehouse?town=town-2&pick=bin&good=pine-plank')
  expect($('[data-warehouse-town]')?.dataset.warehouseTown).toBe('town-2')
  expect($('[data-item="pine-plank"]')).toBeNull()
  expect($('[data-pick-bar], [data-action="ship-all"]')).toBeNull()

  await render(<WarehousePage />, '/warehouse?town=town-1&good=pine-plank')
  expect($('[data-item="pine-plank"]')).toBeTruthy()
  expect($('[data-action="ship-all"]')).toBeTruthy()
})

it('keeps the Coop purchase, Farm Rank, and wedding ring shelf scoped through the five-farm night', async () => {
  const saved = useGame.getState().save!
  if (!isRegionalSave(saved)) throw new Error('Expected the regional test edition.')
  const storyFor = fixture.edition!.forTown
  let state = openRegionalSave({ ...saved, gold: 10_000, diary: { ...saved.diary, read: [OPENING_SCENE_ID] } })
  state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-1', farm => payBuild({ ...farm,
    items: addGoods(addGoods(addGoods(farm.items, 'pine-log', 1, 30), 'carrot', 1, 20), 'ring-g1', 1, 1),
    farm: { ...farm.farm, points: FARM_RANK_POINTS[1]! },
  }, 'coop'))
  expect(regionalFarm(state, 'town-1').farm.builds).toContain('coop')
  expect(regionalFarm(state, 'town-2').farm.builds).not.toContain('coop')
  expect(regionalFarm(state, 'town-2').gold).toBe(8_000)
  const night = skipRegionalDaytime(state, regionalPhaseKey(state.turn), 'night', storyFor)
  const next = finishRegionalPlayPhase(night, regionalPhaseKey(night.turn), storyFor)
  expect(placeBuilt(regionalFarm(next, 'town-1'), 'coop')).toBe(true)
  expect(placeBuilt(regionalFarm(next, 'town-2'), 'coop')).toBe(false)
  await act(async () => useGame.setState({ save: encodeRegionalSave(next) }))

  await render(<RegionalEntry />, '/valley?view=farm&town=town-2')
  expect($('[data-farm-sector="town-2"]')?.textContent).toContain('Rank 1')
  expect($('[data-farm-sector="town-2"] a[href*="sheet=next"]')).toBeTruthy()
  expect($('[data-farm-sector="town-2"] a[href*="shelf=rings"]')).toBeNull()
  expect($('[data-farm-sector="town-2"] a[href="/warehouse?town=town-2"]')).toBeTruthy()
  await render(<WarehousePage />, '/warehouse?town=town-2')
  await select('Warehouse shelf', 'rings')
  expect($('[data-shelf-rows="rings"]')).toBeTruthy()
  expect(host.textContent).toContain('No wedding rings in this Warehouse.')
  await render(<WarehousePage />, '/warehouse?town=town-1&shelf=rings')
  expect($('[data-item="ring-g1"]')).toBeTruthy()
})

it('buys from the in-turn valley shop using the correct held stock without a second arrival step', async () => {
  const saved = useGame.getState().save!
  if (!isRegionalSave(saved)) throw new Error('Expected the regional test edition.')
  const state = openRegionalSave({ ...saved, arrivals: Object.keys(saved.roster), diary: { ...saved.diary, read: [OPENING_SCENE_ID] } })
  const first = state.farms['town-1']!
  const second = state.farms['town-2']!
  await act(async () => useGame.setState({ save: encodeRegionalSave({ ...state, farms: { ...state.farms,
    'town-1': { ...first, items: { ...first.items, 'seed-carrot': [3, 0, 0, 0, 0] } },
    'town-2': { ...second, items: { ...second.items, 'seed-carrot': [17, 0, 0, 0, 0] } },
  } }) }))
  await render(<Routes><Route element={<Shell />}><Route path="valley" element={<RegionalEntry />} /></Route></Routes>, '/valley?view=town&town=town-1&sheet=shop')
  await vi.waitFor(() => expect($('[data-row="seed-carrot"]')?.textContent).toContain('3 held'))
  expect($('[data-into-town]')).toBeNull()
  await click('[data-row="seed-carrot"]')
  const panel = $('[data-kit="buy-sheet"]')?.closest('[role="dialog"]')
  expect(panel?.textContent).toContain('3 held')
  const button = [...panel!.querySelectorAll('button')].find(item => item.textContent?.startsWith('Buy 1'))!
  await act(async () => button.click())
  const next = openRegionalSave(useGame.getState().save! as typeof saved)
  expect(regionalFarm(next, 'town-1').items['seed-carrot']?.[0]).toBe(4)
  expect(regionalFarm(next, 'town-2').items['seed-carrot']?.[0]).toBe(17)
  expect(next.turn).toEqual(state.turn)
})

it('opens the selected farm’s complete planning pages while another farm has the turn', async () => {
  const turn = useGame.getState().save?.region?.turn
  await render(<FieldScreen />, '/field?town=town-2&row=1')
  expect($('[data-row-panel]')).toBeTruthy()
  expect($('[data-row-panel] legend')?.textContent).toBe('Seasonal row plan')
  expect($('[data-bar-chip="actions"]')).toBeNull()
  expect($('[data-action="work-board"]')?.getAttribute('href')).toBe('/book?view=work&town=town-2')

  await render(<WhatNext onClose={() => undefined} />, '/valley?view=farm&town=town-2&sheet=next')
  expect($('[data-next-farm]')?.dataset.nextFarm).toBe('town-2')
  expect($('[data-next-action] a')?.getAttribute('href')).toBe('/book?view=work&town=town-2')
  await act(async () => [...document.querySelectorAll('button')].find(button => button.textContent === 'Farm path')?.click())
  expect($('[data-next-rank="10"]')).toBeTruthy()
  expect(useGame.getState().save?.region?.turn).toEqual(turn)
})

it('opens People from the map, meets a visitor with a cross-town bond, and advances only after her scene closes', async () => {
  const previous = fixture.edition!
  const twoTiers = tierFixture(['T1', 'T2'])
  const { pack: authored } = checkTierStory(projectTierStory(tierStoryFixture(), twoTiers), twoTiers)
  const pack = { ...authored, ties: { ties: [{ a: FIRST_ID, b: BRIDGE_ID, kind: 'friends' as const, strength: 2 as const }] } }
  const { forTown } = tierStories(pack, twoTiers)
  const initial = newSave('test-regional-introduction', '2026-12-05T12:00:00Z')
  const seed = upgradeRoster({ ...initial, farmer: { name: 'Robin' }, arrivals: [BRIDGE_ID],
    roster: { [BRIDGE_ID]: newRosterUma(1) }, love: { [BRIDGE_ID]: newLove() },
    diary: { ...initial.diary, read: [OPENING_SCENE_ID, ...REGION_TOWNS.map(town => `scene:region:${town}`)] } })
  const start = openRegionalSave(activateRegionalTier(seed, twoTiers, FIXTURE_EDITION))
  let world = skipRegionalDaytime(start, regionalPhaseKey(start.turn), 'town-2', forTown)
  world = playRegionalFarmAction(world, regionalPhaseKey(world.turn), 'town-2', farm => spend(goToTown(farm), 'forage'))
  const put = vi.spyOn(saveApi, 'put').mockImplementation(async (revision, played) => ({ revision: revision + 1, save: played }))
  installEdition({ id: FIXTURE_EDITION, roster: twoTiers, pack, forTown })
  try {
    useGame.setState({ uid: seed.account.uid, save: encodeRegionalSave(world) })
    await act(async () => root.render(<MemoryRouter initialEntries={['/valley']}><KitStage layout="landscape"><Routes>
      <Route element={<Shell />}>
        <Route path="valley" element={<RegionalEntry />} />
        <Route path="town" element={<TownPage />} />
      </Route>
    </Routes></KitStage></MemoryRouter>))
    expect(document.querySelectorAll('[data-valley-panorama] [data-region-target]')).toHaveLength(11)
    expect($('[data-region-target="farm-2"]')?.getAttribute('href')).toBe('/valley?view=farm&town=town-2')
    expect($('.region-top, .region-foot')).toBeNull()
    expect($('[data-bar-end]')).toBeNull()
    expect(document.querySelectorAll('[data-bar-chip="actions"]')).toHaveLength(1)
    await click('[data-region-target="town-2"]')
    await click('[aria-label="Map controls"] a[href*="view=people"]')
    await click(`[data-person-row="${FIRST_ID}"]`)
    await click('[data-her-menu] [data-action="menu-introduce"]')
    await vi.waitFor(() => expect($(`[data-scene="arrival:${FIRST_ID}"]`)).toBeTruthy())
    const met = useGame.getState().save!
    expect(met.bonds[pairKey(FIRST_ID, BRIDGE_ID)]).toBe(50)
    expect(met.region?.turn).toMatchObject({ day: 1, index: 1, phase: 'morning', spent: 2 })
    expect($('[data-scene] [data-scene-phase]')?.dataset.scenePhase).toBe('morning')
    await click('[data-scene] [data-action="skip"]')
    await click('[data-scene] [data-option="0"]')
    await click('[data-scene] [data-action="welcome"]')
    await vi.waitFor(() => expect($('[data-scene]')).toBeNull())
    await click('[data-her-menu] [data-action="back"]')
    await vi.waitFor(() => expect(useGame.getState().save?.region?.turn).toMatchObject({ index: 1, phase: 'afternoon', spent: 0 }))
    expect($('[data-people-town="town-2"]')).toBeTruthy()
    const afternoon = useGame.getState().save!
    if (!isRegionalSave(afternoon)) throw new Error('Expected the Valley save')
    world = openRegionalSave(afternoon)
    for (let action = 0; action < 3; action++) {
      world = playRegionalFarmAction(world, regionalPhaseKey(world.turn), 'town-2', farm => spend(farm, 'forage'))
    }
    await act(async () => useGame.setState({ save: encodeRegionalSave(world) }))
    await vi.waitFor(() => expect(useGame.getState().save?.region?.turn).toMatchObject({ day: 1, index: 2, phase: 'morning', spent: 0 }))
    await vi.waitFor(() => expect($('[aria-label="Map controls"] a[href*="town=town-5"]')).toBeTruthy())
    await syncNow()
  } finally {
    put.mockRestore()
    await act(async () => installEdition(previous))
  }
})

it('jumps to a later town and shared night through the action counter, then ends an empty night in one tap', async () => {
  const save = useGame.getState().save!
  const read = [...save.diary.read, OPENING_SCENE_ID, ...REGION_TOWNS.map(town => `scene:region:${town}`)]
  useGame.setState({ save: { ...save, arrivals: Object.keys(save.roster), diary: { ...save.diary, read } } })
  const put = vi.spyOn(saveApi, 'put').mockImplementation(async (revision, played) => ({ revision: revision + 1, save: played }))
  function Location() {
    const { pathname, search } = useLocation()
    return <div data-location={pathname + search} />
  }
  try {
    await act(async () => root.render(<MemoryRouter initialEntries={['/valley']}><KitStage layout="landscape"><Routes>
      <Route element={<Shell />}><Route path="*" element={<Location />} /></Route>
    </Routes></KitStage></MemoryRouter>))
    const actions = '[data-bar-chip="actions"]'
    await click(actions)
    await act(async () => vi.dynamicImportSettled())
    await vi.waitFor(() => expect([...document.querySelectorAll<HTMLElement>('[aria-label="Continue in a later town"] [data-advance-to]')]
      .map(button => button.dataset.advanceTo)).toEqual(['town-2', 'town-5', 'town-4', 'town-3']))
    await click('[data-advance-next]')
    await vi.waitFor(() => expect(useGame.getState().save?.region?.turn).toMatchObject({ day: 1, index: 0, phase: 'afternoon', spent: 0 }))
    await vi.waitFor(() => expect($('[data-location]')?.dataset.location).toBe('/valley'))
    await click('[data-bar-chip="actions"]')
    await vi.waitFor(() => expect($('[data-advance-to="town-4"]')).toBeTruthy())
    await click('[data-advance-to="town-4"]')
    await vi.waitFor(() => expect($('[data-location]')?.dataset.location).toBe('/valley?view=town&town=town-4'))
    expect(useGame.getState().save?.region?.turn).toMatchObject({ day: 1, index: 3, phase: 'morning', spent: 0 })
    await click(actions)
    await vi.waitFor(() => expect($('[data-advance-to="night"]')).toBeTruthy())
    await click('[data-advance-to="night"]')
    await vi.waitFor(() => expect($('[data-location]')?.dataset.location).toBe('/valley?view=estate'))
    expect(useGame.getState().save?.region?.turn).toMatchObject({ day: 1, phase: 'night', spent: 0 })
    await click('[data-bar-end]')
    await vi.waitFor(() => expect(useGame.getState().save?.region?.turn).toMatchObject({ day: 2, index: 0, phase: 'morning', spent: 0 }))
    expect($('[data-action="end-anyway"]')).toBeNull()
    await vi.waitFor(() => expect($('[data-location]')?.dataset.location).toBe('/valley?view=farm'))
    await vi.waitFor(() => expect($('[aria-label="Valley morning"] a[href="/valley?sheet=fast-advance"]')).toBeTruthy())
    await syncNow()
  } finally {
    put.mockRestore()
  }
})

it('counts town residents separately from scheduled visitors and keeps service roles out of People', async () => {
  const mayor = '2000001'
  const twoTiers = tierFixture(['T1', 'T2'])
  const { pack: authored } = checkTierStory(projectTierStory(tierStoryFixture(), twoTiers), twoTiers)
  const pack = { ...authored, town: { ...authored.town!, people: [{ characterId: mayor, game: 'hollis-pryor' }] } }
  const { forTown } = tierStories(pack, twoTiers)
  const previous = fixture.edition!
  let state = openRegionalSave(activateRegionalTier(upgradeRoster(newSave('test-people', '2026-12-05T12:00:00Z')), twoTiers, FIXTURE_EDITION))
  state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown)
  state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown)
  state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-2', goToTown)
  installEdition({ id: FIXTURE_EDITION, roster: twoTiers, pack, forTown })
  try {
    useGame.setState({ save: encodeRegionalSave(state) })
    await render(<TownPage />, '/town?view=people&town=town-2')
    expect($('[data-found]')?.textContent).toBe('20 residents · 1 visiting')
    expect($(`[data-person-row="${FIRST_ID}"]`)?.textContent).toContain('From Home Town')
    expect($(`[data-person-row="${mayor}"]`)).toBeNull()
    expect(nameOfAnyone(null, pack, mayor)).toBe('The mayor')
    await select('People town', 'town-3')
    expect($('[data-found]')?.textContent).toBe('20 residents')
    await select('People town', 'all')
    expect($('[data-found]')?.textContent).toBe('100 residents')
  } finally {
    await act(async () => installEdition(previous))
  }
})

it('shows the selected town’s Inn residents and credit recipients, and keeps a remote Uma’s social actions available', async () => {
  const current = useGame.getState().save!
  const resident = active.find(member => member.town === 'rookhaven')!.storyId
  const home = active.find(member => member.town === 'willowmere')!.storyId
  useGame.setState({ save: { ...current, arrivals: [...current.arrivals, resident],
    love: { ...current.love, [resident]: { ...newLove(), points: 1000 } }, relationshipCredits: newRelationshipCredits(300) } })
  await render(<TownPage />, '/town?at=harbour-inn&sheet=inn&town=town-2')
  expect($('[data-inn-town="town-2"]')).toBeTruthy()
  expect(document.querySelectorAll('[data-inn-resident]')).toHaveLength(10)
  expect($(`[data-inn-resident="${home}"]`)).toBeNull()
  expect($(`[data-inn-resident="${resident}"] a[href*="town=town-2"]`)).toBeTruthy()

  await render(<TownPage />, '/town?view=people')
  const credits = () => $('button[aria-label="Relationship Credits"]')!
  const recipients = () => [...document.querySelectorAll<HTMLElement>('[aria-label="Relationship Credits"] details button [data-uma-identity]')]
    .map(option => option.dataset.umaIdentity)
  await act(async () => credits().click())
  await click('summary[aria-label="Recipient"]')
  await vi.waitFor(() => expect(recipients()).toContain(home))
  expect(recipients()).not.toContain(resident)
  await select('People town', 'town-2')
  await act(async () => credits().click())
  await click('summary[aria-label="Recipient"]')
  await vi.waitFor(() => expect(recipients()).toContain(resident))
  expect(recipients()).not.toContain(home)

  await render(<LibraryPage />, `/library?uma=${resident}&page=profile`)
  expect($('[data-find-today]')?.textContent).not.toContain('At home')
  await render(<TownPage />, `/town?view=people&uma=${resident}&town=town-2`)
  expect($('[data-her-menu] [data-action="menu-talk"]')?.hasAttribute('disabled')).toBe(false)
  expect($('[data-her-menu] [data-action="menu-event"]')?.getAttribute('href')).toContain(`event=${resident}`)
  expect($('[data-her-menu] [data-action="menu-evening"]')?.hasAttribute('disabled')).toBe(true)
})

it('loads a restarted cloud farm with credits and keeps the phone’s unfinished old farm', async () => {
  const uid = 'test-restarted-valley'
  const fresh = newSave(uid, '2026-12-03T00:00:00Z')
  const local = { ...fresh, calendar: { day: 50, start: 8 }, gold: 1_500,
    today: { ...fresh.today, actions: 1 } }
  const cloud = activateRegionalTier({
    ...upgradeRoster(fresh), version: 8, relationshipCredits: newRelationshipCredits(37_778),
  }, roster, FIXTURE_EDITION)
  const load = vi.spyOn(saveApi, 'load').mockResolvedValue({ revision: 9, save: cloud })
  const put = vi.spyOn(saveApi, 'put').mockRejectedValue(new Error('The restarted farm needs no upload'))
  try {
    resetGame()
    await db.save.put({ id: 'main', uid, revision: 7, dirty: true, save: local })
    await boot(uid)
    await syncNow()
    expect(put).not.toHaveBeenCalled()
    expect(useGame.getState()).toMatchObject({ sync: 'synced', revision: 9, dirty: false, save: {
      version: 9, calendar: { day: 1 }, relationshipCredits: { available: 37_778 },
    } })
    expect((await readSaveRow(uid))?.revision).toBe(9)
    expect(await safetyCopies(uid)).toContainEqual(expect.objectContaining({
      reason: 'replaced', revision: 7, save: expect.objectContaining({ gold: 1_500, calendar: local.calendar }),
    }))
  } finally {
    load.mockRestore()
    put.mockRestore()
    await db.save.clear()
    await db.safety.clear()
  }
})

it('opens five collections, preserves the shelf through book pages, and keeps dormant books out', async () => {
  await render(<LibraryPage />, '/library')
  expect(covers()).toHaveLength(10)
  for (const [index, town] of ['willowmere', 'rookhaven', 'larkcliff', 'emberwick', 'heronsford'].entries()) {
    const sector = `town-${index + 1}`
    await select('Library town', sector)
    expect($('[data-library-town]')?.dataset.libraryTown).toBe(sector)
    expect(new Set(covers())).toEqual(new Set(active.filter(row => row.town === town).map(row => row.storyId)))
  }
  await select('Sort books', 'tier')
  const first = TIER_MEMBERS.find(member => member.town === 'heronsford')!.storyId
  await click(`[data-book-cover="${first}"]`)
  expect($('[data-book-town]')?.dataset.bookTown).toBe('town-5')
  await click('nav[aria-label="Book pages"] a[href*="page=profile"]')
  await click('a[href*="shelf=1"]')
  expect($('[data-library-town]')?.dataset.libraryTown).toBe('town-5')
  expect((document.querySelector('select[aria-label="Sort books"]') as HTMLSelectElement).value).toBe('tier')
  await select('Library town', 'all')
  expect($('[data-library-town]')?.textContent).toContain('50 of 50 met')
  await render(<LibraryPage />, `/library?uma=${BRIDGE_ID}`)
  expect($('[data-open-book]')).toBeNull()
})

it('switches towns from an open book, carries the scope to the Ledger and calendar, and leaves the active pass alone', async () => {
  const saved = useGame.getState().save!
  if (!isRegionalSave(saved)) throw new Error('Expected the regional test edition.')
  const hometown = active.filter(member => member.town === 'willowmere').map(member => member.storyId)
  const promoted = hometown[0]!
  const unseen = active.find(member => member.town === 'larkcliff')!.storyId
  const changed = { ...saved,
    diary: { ...saved.diary, read: [...saved.diary.read, OPENING_SCENE_ID] },
    arrivals: Object.keys(saved.roster),
    roster: Object.fromEntries(Object.entries(saved.roster).filter(([id]) => id !== unseen)),
    love: { ...saved.love, [promoted]: { ...newLove(), stage: 'spouse' as const, wed: 1 } },
  }
  await act(async () => useGame.setState({ save: changed }))
  await act(async () => root.render(<MemoryRouter initialEntries={[`/library?uma=${promoted}&page=profile&sort=tier`]}>
    <KitStage layout="landscape"><Routes><Route element={<Shell />}>
      <Route path="library" element={<LibraryPage />} />
      <Route path="book" element={<BookPage />} />
    </Route></Routes></KitStage>
  </MemoryRouter>))
  await click('[data-town-chip]')
  await act(async () => vi.dynamicImportSettled())
  await vi.waitFor(() => expect([...document.querySelectorAll<HTMLElement>('[data-town-option]')]
    .map(option => option.dataset.townOption)).toEqual(['town-1', 'town-2', 'town-5', 'town-4', 'town-3']))
  const portraits = (town: number) => [...document.querySelectorAll<HTMLElement>(`[data-town-option="town-${town}"] [data-avatar]`)].map(node => node.dataset.avatar)
  expect(portraits(1)).toHaveLength(5)
  expect(portraits(1)[0]).toBe(promoted)
  expect(portraits(3)).toHaveLength(5)
  expect(portraits(3)).not.toContain(unseen)
  expect($('[data-town-option="town-1"]')?.textContent).toContain('Active pass')
  await click('[data-town-option="town-3"] a[aria-label^="Browse "]')
  expect($('[data-open-book]')).toBeNull()
  expect($('[data-library-town]')?.dataset.libraryTown).toBe('town-3')
  expect((document.querySelector('select[aria-label="Sort books"]') as HTMLSelectElement).value).toBe('tier')
  expect($('nav[aria-label="Pages"] a[aria-label="Town"]')?.getAttribute('href')).toBe('/valley?view=town&town=town-3')
  await click('nav[aria-label="Pages"] a[aria-label="Ledger"]')
  expect($('[data-ledger-town]')?.dataset.ledgerTown).toBe('town-3')
  expect($('[data-work-planning]')).toBeTruthy()
  await click('a[aria-label^="Calendar"]')
  await act(async () => vi.dynamicImportSettled())
  await vi.waitFor(() => expect($('[data-calendar]')?.dataset.calendarTown).toBe('town-3'))
  expect(useGame.getState().save).toBe(changed)
})

it('shows the selected local work board and enables planning for another farm', async () => {
  await render(<BookPage />, '/book?view=work')
  expect($('[data-hands]')?.dataset.hands).toBe('10')
  await select('Ledger farm', 'town-2')
  expect($('[data-ledger-town]')?.dataset.ledgerTown).toBe('town-2')
  expect($('[data-hands]')?.dataset.hands).toBe('10')
  expect($('[data-work-planning]')).toBeTruthy()
  await select('Ledger farm', 'town-1')
  expect($('[data-hands]')?.dataset.hands).toBe('10')
})

it('switches Diary farm, history and projects without redirecting build actions', async () => {
  await render(<DiaryPage />, '/diary')
  expect($('[data-farm-name]')?.textContent).toBe('Home Farm')
  expect($('[data-rank-link]')).toBeTruthy()
  await select('Diary farm', 'town-2')
  expect($('[data-farm-name]')?.textContent).toBe('Farm 2')
  expect($('a[data-project]')).toBeNull()
  expect($('[data-rank-link]')).toBeNull()
  expect($('[data-diary-valley]')).toBeTruthy()
})

it('sends the selected grade directly from the active Ledger, with no action charged', async () => {
  await render(<BookPage />, '/book?transfer=1')
  await vi.waitFor(() => expect($('[data-stock-transfer]')).toBeTruthy())
  await select('Destination farm', 'town-3')
  const lot = document.querySelector('option[value="pine-plank@3"]')?.closest('select')
  expect(lot).toBeTruthy()
  await act(async () => {
    Object.assign(lot!, { value: 'pine-plank@3' })
    lot!.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await click('[data-send-stock]')
  await vi.waitFor(() => expect($('[data-transfer-success]')?.textContent).toContain('★3 sent to Farm 3'))
  const saved = useGame.getState().save!
  expect(saved.items['pine-plank']).toEqual([0, 0, 1, 0, 0])
  expect(saved.region?.farms['town-3']?.items['pine-plank']).toEqual([0, 0, 1, 0, 0])
  expect(saved.region?.turn.spent).toBe(0)
})

it('shows local What Next work and a shared forecast, then a dismissible event-first morning', async () => {
  await render(<WhatNext onClose={() => undefined} />, '/valley?sheet=next')
  expect($('[data-next-night-gold]')?.textContent).toContain('valley shipping')
  const saved = useGame.getState().save!
  if (!isRegionalSave(saved)) throw new Error('Expected the regional test edition.')
  let state = openRegionalSave(saved)
  while (state.turn.day === 1) state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), fixture.edition?.forTown)
  await act(async () => useGame.setState({ save: encodeRegionalSave(state) }))
  function Morning() {
    const view = useLoopSave()
    return view && <ValleyMorning save={view} />
  }
  await render(<Morning />, '/valley')
  expect($('[data-valley-morning]')?.dataset.valleyMorning).toBe('2')
  expect($('[data-section="events-today"]')).toBeTruthy()
  await click('[data-action="start-day"]')
  await vi.waitFor(() => expect($('[data-valley-morning]')).toBeNull())
})

it('links an overnight spouse scene from the Valley morning and her book', async () => {
  const saved = useGame.getState().save!
  if (!isRegionalSave(saved)) throw new Error('Expected the regional test edition.')
  let state = openRegionalSave(saved)
  while (state.turn.day === 1) state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), fixture.edition?.forTown)
  const spouse = { ...state.save.love[FIRST_ID]!, stage: 'spouse' as const, level: 2, wed: 1 }
  const day = encodeRegionalSave({ ...state, save: { ...state.save, love: { ...state.save.love, [FIRST_ID]: spouse },
    summary: { ...state.save.summary!, hearts: [{ kind: 'level', id: FIRST_ID, rung: 's2' }] } } })
  await act(async () => useGame.setState({ save: day }))

  function Morning() {
    const save = useLoopSave()
    return save && <ValleyMorning save={save} />
  }
  await render(<Morning />, '/valley')
  expect($(`[data-valley-morning] a[href="/valley?level=${FIRST_ID}:s2"]`)).toBeTruthy()
  await render(<LibraryPage />, `/library?uma=${FIRST_ID}&page=married`)
  const bookLink = `a[href="/library?uma=${FIRST_ID}&page=married&level=${FIRST_ID}:s2"]`
  await vi.waitFor(() => expect($(bookLink)).toBeTruthy())
})
