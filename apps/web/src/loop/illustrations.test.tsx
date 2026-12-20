// Her illustrations in the game, the switch on: her meeting opens on its picture and ends on her bust; her confession
// shows the question's picture, then her yes's; the wedding shows its picture and the wedding night its two, as it
// begins and as it fades; the morning greeting opens on the night's companion; each one shown joins her gallery, which
// her profile opens, seen ones as pictures (full screen on a tap) and the rest locked with their titles. An Uma without
// illustrations plays as before. The invented stand-in pack (9000001–9000003), invented outfits, and uma-data's synthetic
// illustrations for 9000001; master data and the server are stubs.
import 'fake-indexeddb/auto'
import { costOf, duoNightSceneId, meet, newSave, readScene, TRUE_LOVE, type Visit, type Love, type SaveV4, type StoryPack } from '@farm/domain'
import { ILLUSTRATION_MOMENTS } from '@luismlorenzana/uma-data'
import { syntheticIllustrations } from '@luismlorenzana/uma-data/testing'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MasterView } from '../master/master'

const fixture = vi.hoisted(() => ({ view: null as MasterView | null, pack: null as StoryPack | null }))
vi.mock('../master/master', async (importOriginal) => ({
  ...await importOriginal<typeof import('../master/master')>(),
  masterReady: vi.fn(async () => fixture.view),
  useMaster: () => ({ status: 'ready', view: fixture.view }), retryMaster: () => undefined, setMasterLens: () => undefined,
}))
vi.mock('@luismlorenzana/uma-kit/auth', async (importOriginal) => ({
  ...await importOriginal<typeof import('@luismlorenzana/uma-kit/auth')>(), useAuth: () => ({ user: { name: 'Owner' } }),
}))
vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return { ...actual, saveApi: { load: vi.fn(async () => ({ revision: 0, save: null })), put: vi.fn(async (_: number, save: unknown) => ({ revision: 1, save })) } }
})

const { albumFixture } = await import('../album/testing')
const { useGame, resetGame } = await import('../save/game')
const { storyReady } = await import('../story/story')
const { castLens } = await import('../story/load')
const { Shell } = await import('../shell/Shell')
const { default: HeartsPage } = await import('./HeartsPage')
const { default: LibraryPage } = await import('../library/LibraryPage')
const { setIllustrationSource } = await import('../dialogue/illustrations')
const { moveSpouse } = await import('@farm/domain')

const AT = '2026-11-11T10:00:00.000Z'
const DAY = 21
const [ONE, TWO, THREE] = ['9000001', '9000002', '9000003']
/** Her synthetic illustrations: one per moment, each id its moment's. */
const NIGHT_ART = ['date-look-spring'] as const
const RETIRED_NIGHT_ART = ['night-pajamas-1-couch', 'night-pajamas-3-bed', 'pajamas-window'] as const
const ILLS = syntheticIllustrations(Number(ONE), [...ILLUSTRATION_MOMENTS])
for (const scene of ILLS.scenes) {
  scene.thumbnail = { ...scene, path: scene.path.replace('.webp', '.thumb.webp'), width: 320, height: 180 }
}
const ART = { artUrl: vi.fn(async (path: string) => `blob:${path}`), hold: () => () => undefined }
const save = (): SaveV4 => useGame.getState().save as SaveV4

function retirePictures(...scenes: (typeof ILLS.scenes)[number][]) {
  const view = fixture.view!
  const files = scenes.flatMap(scene => [scene, ...(scene.thumbnail ? [scene.thumbnail] : [])])
    .map((image, index) => ({ path: image.path, bytes: 1, sha256: (index + 1).toString(16).padStart(64, '0') }))
  fixture.view = { ...view, manifest: { ...view.manifest, files: [...view.manifest.files, ...files] },
    derived: { scope: 'valley', pins: new Set(), portraits: new Map(), retired: new Set(files.map(file => file.sha256)) } }
}

/** A named farm on day 21, the stand-in's three home and their arrivals played; 9000001 at `love`. */
function farm(love: Partial<Love> = {}, more: Partial<SaveV4> = {}): SaveV4 {
  const fresh = readScene({ ...newSave('u1', AT), farmer: { name: 'Robin' }, calendar: { day: DAY } }, 'scene:1:open')
  const joined = [ONE, TWO, THREE].reduce((s, id) => meet(s, id, fixture.pack!).save, fresh)
  const out = { ...joined, arrivals: [ONE, TWO, THREE], today: { ...joined.today, bonds: {} }, love: { ...joined.love, [ONE]: { ...joined.love[ONE]!, ...love } }, ...more }
  return out.buildings.forge !== undefined ? readScene(out, 'scene:bench') : out
}

let offset = 0
const later = (ms: number) => { offset += ms }
let host: HTMLDivElement
let root: Root
let path = ''
function Where() {
  const location = useLocation()
  path = `${location.pathname}${location.search}`
  return null
}
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })
async function render(node: ReactNode, at: string) {
  await act(async () => root.render(
    <MemoryRouter key={at} initialEntries={[at]}>
      <Routes><Route element={<Shell />}><Route path="*" element={<>{node}<Where /></>} /></Route></Routes>
    </MemoryRouter>,
  ))
  await settle()
}
const $ = (selector: string) => document.body.querySelector(selector) as HTMLElement | null
const $$ = (selector: string) => [...document.body.querySelectorAll(selector)] as HTMLElement[]
const until = async (ok: () => boolean, tries = 150) => {
  for (let i = 0; i < tries && !ok(); i++) await act(async () => { await new Promise((r) => setTimeout(r, 10)) })
  expect(ok()).toBe(true)
}
const find = async (selector: string): Promise<HTMLElement> => {
  await until(() => $(selector) !== null)
  return $(selector)!
}
const click = async (el: HTMLElement | null | undefined) => {
  expect(el).toBeTruthy()
  await act(async () => el!.click())
  await settle()
}
/** What's up: the illustration's id, or null for her bust. */
const up = (): string | null => {
  const layer = $('[data-illustration]')
  return layer && !['loading', 'leaving'].includes(layer.dataset.illustration!) ? layer.dataset.illustration! : null
}
/** Taps the line until `selector` shows. */
async function tapUntil(selector: string) {
  for (let i = 0; i < 40 && !$(selector); i++) {
    const line = $('button[data-step]:not([disabled])')
    if (line) await click(line)
    else await act(async () => { await new Promise((r) => setTimeout(r, 10)) })
  }
  return find(selector)
}

function twoSpouses(memory?: Visit): SaveV4 {
  const joined = farm({ stage: 'spouse', wed: 2, house: 0 })
  const heart = { points: TRUE_LOVE, trueDay: 3, pajamas: 0, anniversaries: 0, memories: memory ? [memory] : [] }
  return { ...joined, love: { ...joined.love, [TWO]: { ...joined.love[TWO]!, stage: 'spouse', wed: 2, house: 0 } },
    longGame: { weddings: [ONE, TWO], celebrations: {}, duos: [[ONE, TWO]], love: { [ONE]: heart, [TWO]: heart } } }
}

describe('duo night fallbacks', () => {
  it('starts a live duo when a manifest stalls and saves both memories without art receipts', async () => {
    setIllustrationSource({ illustrationsOf: id => id === ONE ? new Promise(() => undefined) : Promise.resolve(null),
      listed: id => id === ONE, art: ART })
    useGame.setState({ uid: 'u1', status: 'ready', save: twoSpouses() })
    await render(<p>Farm</p>, '/?visits=' + TWO)
    const button = (word: string) => $$('button').find(el => el.textContent === word)
    await until(() => !!button('Duo visit'))
    if (button('Start night')) {
      await click(button('Start night'))
      await until(() => !button('Start night'))
    }
    await click(button('Duo visit'))
    await until(() => !!button('Stand-in 1 & Stand-in 2'))
    await click(button('Stand-in 1 & Stand-in 2'))
    await find(`[data-visit-speaker="${TWO}"][data-visit-beat="sitting"]`)
    await tapUntil(`[data-visit-speaker="${ONE}"][data-visit-beat="farewell"]`)
    const goodnight = () => $('button[aria-label="Goodnight"]')
    for (let n = 0; n < 5 && !goodnight(); n++) await click($('button[data-step]'))
    await click(goodnight())
    await until(() => save().longGame?.night?.visits.length === 1)
    const visit = save().longGame!.night!.visits[0]!
    expect(visit.who).toEqual([TWO, ONE])
    for (const id of visit.who) expect(save().longGame!.love[id]?.memories).toEqual([visit])
    expect(visit.duoArt).toBeUndefined()
    expect(save().gallery).toEqual({})
  }, 15_000)

  it.each([false, true])('keeps the saved Duo replay and valid alternatives when one shared splash is unavailable (%s retired)', async retired => {
    const couch = duoNightSceneId(TWO, 'couch')
    const recline = duoNightSceneId(TWO, 'recline')
    const rival = duoNightSceneId(ONE, 'recline')
    const kiss = duoNightSceneId(ONE, 'kiss')
    const reciprocalKiss = duoNightSceneId(TWO, 'kiss')
    const first = syntheticIllustrations(Number(ONE), [couch, recline, reciprocalKiss, ...NIGHT_ART])
    const second = syntheticIllustrations(Number(TWO), [rival, kiss])
    const shared = first.scenes.find(scene => scene.id === recline)!
    if (retired) retirePictures(shared)
    const counterpart = second.scenes[0]!
    counterpart.path = shared.path
    counterpart.sha256 = shared.sha256
    const ownedKiss = second.scenes.find(scene => scene.id === kiss)!
    const otherKiss = first.scenes.find(scene => scene.id === reciprocalKiss)!
    otherKiss.path = ownedKiss.path
    otherKiss.sha256 = ownedKiss.sha256
    const load = vi.fn(async (path: string) => 'blob:' + path)
    const decode = vi.fn(async function (this: HTMLImageElement) {
      if (this.src.includes(recline)) throw new Error('could not decode shared art')
    })
    vi.stubGlobal('Image', class {
      src = ''
      decode = decode
    })
    setIllustrationSource({ illustrationsOf: async id => id === ONE ? first : second, art: { ...ART, artUrl: load } })
    const memory: Visit = { day: DAY - 1, kind: 'pajamas', who: [ONE, TWO], looks: [1, 1], duoArt: 'recline', duoCouch: true }
    useGame.setState({ uid: 'u1', status: 'ready', save: twoSpouses(memory) })
    await render(<LibraryPage />, `/library?uma=${ONE}&visitReplay=${ONE}:0`)
    await find('[data-visit-beat="sitting"] [data-beat]')
    const missingHalf = first.scenes.find(scene => scene.id === couch)!
    expect(load).not.toHaveBeenCalledWith(missingHalf.path)
    await tapUntil(`[data-visit-speaker="${ONE}"][data-visit-beat="bedside"]`)
    await find('[data-illustration-picture="date-look-spring"]')
    if (retired) expect(load).not.toHaveBeenCalledWith(shared.path)
    else expect(load).toHaveBeenCalledWith(shared.path)
    await until(() => NIGHT_ART.every(id => save().gallery[ONE]?.includes(id)))
    expect(save().gallery[ONE]).not.toContain(recline)
    expect(save().gallery[ONE]).not.toContain(couch)
    expect(save().gallery[TWO]).toBeUndefined()
    await tapUntil(`[data-visit-speaker="${TWO}"][data-visit-beat="bedside"]`)
    await find(`[data-illustration-picture="${kiss}"]`)
    await until(() => !!save().gallery[TWO]?.includes(kiss) && !!save().gallery[ONE]?.includes(reciprocalKiss))
    expect(save().longGame!.love[ONE]?.memories).toEqual([memory])
    expect(save().longGame!.love[TWO]?.memories).toEqual([memory])
  }, 15_000)
})

describe('numbered night art', () => {
  it('keeps the same bedside splash on screen from the first line through farewell in a saved visit replay', async () => {
    const nightArt = syntheticIllustrations(Number(ONE), [...NIGHT_ART, ...RETIRED_NIGHT_ART])
    setIllustrationSource({ illustrationsOf: async id => id === ONE ? nightArt : null, listed: id => id === ONE, art: ART })
    const prior = farm({ stage: 'spouse', wed: 1, house: 0 })
    useGame.setState({ uid: 'u1', status: 'ready', save: { ...prior, longGame: {
      weddings: [ONE], celebrations: {}, love: { [ONE]: { points: 2, pajamas: 1, anniversaries: 0,
        memories: [{ day: DAY - 1, kind: 'pajamas', who: [ONE], looks: [1] }] } },
    } } })
    await render(<p>Farm</p>, '/?visitReplay=' + ONE + ':0')
    await find('[data-visit-beat="sitting"] [data-beat]')
    const picture = await find('[data-illustration-picture="date-look-spring"]')
    for (const beat of ['bedside', 'farewell']) {
      await tapUntil(`[data-visit-beat="${beat}"]`)
      expect($('[data-illustration-picture="date-look-spring"]')).toBe(picture)
      expect($('[data-stage-bust]')).toBeNull()
    }
    await until(() => NIGHT_ART.every(id => save().library?.[ONE]?.first['art:' + id] === DAY))
    expect(save().gallery[ONE]).toEqual([...NIGHT_ART])
    expect(save().longGame?.love[ONE]?.memories).toHaveLength(1)
    expect(save().longGame?.love[ONE]?.points).toBe(2)
  })
})

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const pack = await storyReady()
  fixture.pack = pack
  fixture.view = castLens(pack)((await albumFixture()).view)
  setIllustrationSource({ illustrationsOf: async (id) => (id === ONE ? ILLS : null), listed: (id) => id === ONE, art: ART })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  resetGame()
  offset = 0
  const real = performance.now.bind(performance)
  vi.spyOn(performance, 'now').mockImplementation(() => real() + offset)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  setIllustrationSource(null)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('her big moments, full screen', () => {
  it('her meeting opens on its picture, the text box over it and no bust; it ends on her bust; the picture joins her gallery', async () => {
    const pack = await storyReady()
    useGame.setState({ uid: 'u1', status: 'ready', save: meet(readScene({ ...newSave('u1', AT), farmer: { name: 'Robin' } }, 'scene:1:open'), ONE, pack).save })
    await render(<p />, '/')
    await find(`[data-scene="arrival:${ONE}"] [data-art-box] [data-beat]`)
    await until(() => up() === 'meeting')
    expect($('[data-illustration]')?.getAttribute('aria-label')).toBe('Scene meeting')
    expect($('[data-stage-bust]')).toBeNull()
    await until(() => (save().gallery[ONE] ?? []).includes('meeting'))
    // Her choice sits over the picture too; then her last lines, and the end on her bust.
    await click($('[data-action="skip"]'))
    expect($('[data-art-box] [data-option="0"]')).not.toBeNull()
    expect(up()).toBe('meeting')
    await click($('[data-option="0"]'))
    await tapUntil('[data-arrival-done]')
    expect($('[data-arrival-done] [data-stage-bust]')).not.toBeNull()
    await until(() => $('[data-illustration]') === null)
    await click($('[data-action="welcome"]'))
    await until(() => save().arrivals.includes(ONE))
    expect(save().gallery).toEqual({ [ONE]: ['meeting'] })
  })

  it('an Uma without illustrations plays her meeting as before: her bust, nothing in her gallery', async () => {
    const pack = await storyReady()
    useGame.setState({ uid: 'u1', status: 'ready', save: meet(readScene({ ...newSave('u1', AT), farmer: { name: 'Robin' } }, 'scene:1:open'), TWO, pack).save })
    await render(<p />, '/')
    await find(`[data-scene="arrival:${TWO}"] [data-beat]`)
    expect($('[data-stage-bust]')).not.toBeNull()
    expect($('[data-illustration]')).toBeNull()
    expect($('[data-art-box]')).toBeNull()
    await click($('[data-action="skip"]'))
    await click(await find('[data-option="0"]'))
    await tapUntil('[data-arrival-done]')
    expect($('[data-illustration]')).toBeNull()
    expect(save().gallery).toEqual({})
  })

  it.each([false, true])('records both confession reveals and the same choice with the normal stage (%s retired)', async retired => {
    const pictures = ILLS.scenes.filter(scene => scene.id === 'confession' || scene.id === 'confession-yes')
    if (retired) {
      ART.artUrl.mockClear()
      retirePictures(...pictures)
    }
    useGame.setState({ uid: 'u1', status: 'ready', save: farm({ stage: 'confession', level: 10, points: 0, last: DAY - 1 }) })
    await render(<HeartsPage />, `/hearts?event=${ONE}`)
    await until(() => $('[data-event-title]')?.textContent === 'The Overlook · Her confession')
    // Her bust until the question.
    expect($('[data-stage-bust]')).not.toBeNull()
    expect(up()).toBeNull()
    await click($('[data-action="skip"]'))
    await click(await find('[data-action="play-start"]'))
    for (const fork of [0, 1]) {
      await find(`[data-fork="${fork}"]`)
      await click($('[data-turn][data-place="fields"]'))
    }
    await click(await find('[data-action="play-done"]'))
    await click($('[data-action="skip"]'))
    await click(await find('[data-option="0"]'))
    await click($('[data-action="skip"]'))
    await click(await find('[data-action="play-start"]'))
    later(20_000)
    await until(() => $('[data-play-result]') !== null)
    await click($('[data-action="play-done"]'))
    // The question: her line before the answer, over its picture.
    const question = 'Robin, I like you. More than a friend. I wanted you to know.'
    const answer = 'Then let’s walk back together. Slowly.'
    await until(() => retired ? $('[data-line]')?.dataset.line === question : up() === 'confession')
    expect($(retired ? '[data-line]' : '[data-art-box] [data-line]')?.dataset.line).toBe(question)
    if (retired) expect($('[data-stage-bust]')).not.toBeNull()
    else expect($('[data-stage-bust]')).toBeNull()
    await click($('[data-action="skip"]'))
    expect($(retired ? '[data-choice]' : '[data-art-box] [data-choice]')).not.toBeNull()
    expect(up()).toBe(retired ? null : 'confession')
    await click($('[data-option="0"]'))
    await until(() => retired ? $('[data-line]')?.dataset.line === answer : up() === 'confession-yes')
    expect($(retired ? '[data-line]' : '[data-art-box] [data-line]')?.dataset.line).toBe(answer)
    await tapUntil('[data-level-up]')
    await until(() => $('[data-illustration]') === null)
    expect(save().love[ONE]).toMatchObject({ stage: 'romance', level: 0 })
    expect(save().gallery[ONE]).toEqual(['confession', 'confession-yes'])
    if (retired) for (const scene of pictures) expect(ART.artUrl).not.toHaveBeenCalledWith(scene.path)
  })

  it('plays the wedding and wedding night on the regular Wedding art', async () => {
    const splash = 'date-look-wedding'
    const current = syntheticIllustrations(Number(ONE), [splash])
    setIllustrationSource({ illustrationsOf: async id => id === ONE ? { ...ILLS, scenes: [...ILLS.scenes, ...current.scenes] } : null, art: ART })
    useGame.setState({ uid: 'u1', status: 'ready', save: farm({ stage: 'wedding', level: 10, points: 0, last: DAY - 1, ring: 3 }, { buildings: { dorm: 1, forge: 0 } }) })
    await render(<HeartsPage />, `/hearts?event=${ONE}`)
    await click(await find('[data-place-picker] [data-place="fields"]'))
    await until(() => up() === splash)
    expect($('[data-stage-bust]')).toBeNull()
    await click($('[data-action="skip"]'))
    await click(await find('[data-option="0"]'))
    await click($('[data-action="skip"]'))
    await click(await find('[data-action="play-start"]'))
    later(20_000)
    await until(() => $('[data-play-result]') !== null)
    await click($('[data-action="play-done"]'))
    expect(up()).toBe(splash)
    await click($('[data-action="skip"]'))
    await click(await find('[data-option="2"]'))
    await tapUntil('[data-reception]')
    await click($('[data-action="cake"]'))
    await click(await find('[data-action="continue"]'))
    // The wedding night (the default story's): its picture as it begins…
    await find('[data-wedding-night]')
    await until(() => up() === splash)
    expect($('[data-wedding-night] [data-stage-bust]')).toBeNull()
    await tapUntil('[data-choice]')
    expect(up()).toBe(splash)
    await click($('[data-option="0"]'))
    expect($('[data-line]')?.dataset.line).toBe('Good. Neither am I.')
    expect(up()).toBe(splash)
    const closingLine = 'She takes your hand, and the night closes softly around you both.'
    for (let i = 0; i < 4 && $('[data-line]')?.dataset.line !== closingLine; i++) await click($('button[data-step]'))
    expect($('[data-line]')?.dataset.line).toBe(closingLine)
    expect(up()).toBe(splash)
    await click($('[data-action="skip"]'))
    await find('[data-moving-in]')
    await until(() => $('[data-illustration]') === null)
    expect(save().gallery[ONE]).toEqual([splash])
  }, 20_000)

  it('the night’s companion: the morning opens on her picture, then her greeting on her bust', async () => {
    const current = syntheticIllustrations(Number(ONE), ['date-look-spring'])
    setIllustrationSource({ illustrationsOf: async id => id === ONE ? current : null, art: ART })
    // She was your companion last night: this morning she greets you.
    const wed = moveSpouse(farm({ stage: 'spouse', level: 0, points: 0, wed: 2, night: DAY - 1 }), ONE, 0)
    useGame.setState({ uid: 'u1', status: 'ready', save: wed })
    await render(<p />, `/?life=morning:${ONE}`)
    await find('[data-life="morning"]')
    await until(() => up() === 'date-look-spring')
    expect($('[data-step]')?.dataset.step).toBe('narrate')
    await tapUntil('[data-stage-bust]')
    expect($('[data-step]')?.dataset.step).toBe('say')
    expect(save().gallery[ONE]).toEqual(['date-look-spring'])
  })

  it('a morning link the night didn\'t give plays nothing, and her picture stays locked', async () => {
    for (const night of [undefined, DAY - 2]) {
      const wed = moveSpouse(farm({ stage: 'spouse', level: 0, points: 0, wed: 2, ...(night ? { night } : {}) }), ONE, 0)
      useGame.setState({ uid: 'u1', status: 'ready', save: wed })
      await render(<p />, `/?stale=${night ?? 0}&life=morning:${ONE}`)
      await until(() => path === `/?stale=${night ?? 0}`)
      expect($('[data-life]')).toBeNull()
      expect(save().gallery[ONE]).toBeUndefined()
    }
  })
})

describe('her gallery', () => {
  const visible = ['meeting', 'beach', 'confession', 'confession-yes', 'wedding']
  beforeEach(() => { ART.artUrl.mockClear() })
  it('opens an earned Library illustration by its old ID with the normal portrait when both files retire', async () => {
    const meeting = ILLS.scenes.find(scene => scene.id === 'meeting')!
    retirePictures(meeting)
    useGame.setState({ uid: 'u1', status: 'ready', save: farm({}, { gallery: { [ONE]: ['meeting'] } }) })
    await render(<LibraryPage />, `/library?uma=${ONE}&page=scenes&group=art&gallery=${ONE}&art=meeting`)
    await find('[data-viewer="meeting"] [data-gallery-fallback]')
    expect(save().gallery[ONE]).toEqual(['meeting'])
    expect(ART.artUrl).not.toHaveBeenCalledWith(meeting.path)
    expect(ART.artUrl).not.toHaveBeenCalledWith(meeting.thumbnail!.path)
  })
  it('her profile counts it; the gallery shows the seen ones as pictures and the rest locked with their titles; a tap opens one full screen', async () => {
    useGame.setState({ uid: 'u1', status: 'ready', save: { ...farm(), gallery: { [ONE]: ['confession', 'meeting'] } } })
    await render(<HeartsPage />, `/hearts?uma=${ONE}`)
    await until(() => $('[data-action="gallery"]')?.textContent === `2 of ${visible.length}Open ›`)
    await click($('[data-action="gallery"]'))
    expect(path).toBe(`/hearts?uma=${ONE}&gallery=${ONE}`)
    await find(`[data-gallery="${ONE}"] [data-tiles]`)
    expect($('[data-gallery-seen]')?.textContent).toBe(`2 of ${visible.length}`)
    // In the art's order: the seen ones open, the rest locked with their titles.
    expect($$('[data-tile]').map((t) => [t.dataset.tile, t.dataset.unlocked === undefined ? 'locked' : 'seen'])).toEqual(
      visible.map((m) => [m, m === 'meeting' || m === 'confession' ? 'seen' : 'locked']))
    expect($('[data-tile="beach"]')?.textContent).toBe('Scene beach')
    expect($('[data-tile="beach"] svg')?.getAttribute('aria-label')).toBe('Locked: Scene beach')
    await until(() => $('[data-tile="meeting"] img') !== null)
    const meeting = ILLS.scenes.find(scene => scene.id === 'meeting')!
    expect($('[data-tile="meeting"] img')?.getAttribute('src')).toBe(`blob:${meeting.thumbnail!.path}`)
    expect(ART.artUrl).not.toHaveBeenCalledWith(meeting.path)
    expect(ART.artUrl).not.toHaveBeenCalledWith(ILLS.scenes.find(scene => scene.id === 'beach')!.thumbnail!.path)
    await click($('[data-tile="meeting"]'))
    const viewer = await find('[data-viewer="meeting"]')
    await until(() => viewer.querySelector('img') !== null)
    expect(viewer.querySelector('img')?.getAttribute('src')).toBe(`blob:${meeting.path}`)
    expect($('[data-viewer-title]')?.textContent).toBe('Scene meeting 1 / 2')
    expect($('[data-action="previous"]')).toBeNull()
    await click($('[data-action="next"]'))
    expect($('[data-viewer="confession"]')).not.toBeNull()
    await click($('[data-action="close-viewer"]'))
    expect($('[data-viewer]')).toBeNull()
    await click($('[data-action="close-gallery"]'))
    await until(() => !$('[data-gallery]'))
  })

  it('uses the regular Spring art for the companion morning and resolves old Gallery links to its single earned tile', async () => {
    const old = 'pajamas-recline'
    const bedside = 'date-look-spring'
    const scenes = syntheticIllustrations(Number(ONE), ['companion', bedside]).scenes
    scenes[0]!.id = old
    setIllustrationSource({ illustrationsOf: async id => id === ONE ? { ...ILLS, scenes } : null, art: ART })
    useGame.setState({ uid: 'u1', status: 'ready', save: farm({ stage: 'spouse', wed: 2, house: 0, night: DAY - 1 }, {
      gallery: { [ONE]: [old] },
    }) })
    const library = `/library?uma=${ONE}&page=scenes&group=art`
    await render(<LibraryPage />, library)
    await find(`[data-library-art="${bedside}"]`)
    expect($(`[data-library-art="${old}"]`)).toBeNull()
    await render(<LibraryPage />, `${library}&gallery=${ONE}&art=${old}`)
    await find(`[data-viewer="${bedside}"]`)
    expect($('[data-gallery-seen]')?.textContent).toBe('1 of 1')
    expect(save().gallery[ONE]).toEqual([old])
    await render(<p />, `/?life=morning:${ONE}`)
    await until(() => up() === bedside)
  })

  it('replays the original wedding night from the Library with the regular Wedding art', async () => {
    const bedside = 'date-look-wedding'
    const art = syntheticIllustrations(Number(ONE), ['wedding-night', bedside])
    setIllustrationSource({ illustrationsOf: async id => id === ONE ? art : null, art: ART })
    useGame.setState({ uid: 'u1', status: 'ready', save: farm({ stage: 'spouse', wed: 2 }, {
      library: { [ONE]: { first: { 'life:wedding-night': 2 }, totals: {}, recent: [] } },
    }) })
    await render(<LibraryPage />, `/library?uma=${ONE}&page=scenes&scene=life:wedding-night`)
    await until(() => up() === bedside)
  })

  it('keeps Library card downloads separate from the full-size viewer', async () => {
    useGame.setState({ uid: 'u1', status: 'ready', save: { ...farm(), gallery: { [ONE]: ['meeting'] } } })
    await render(<LibraryPage />, `/library?uma=${ONE}&page=scenes&group=art`)
    const meeting = ILLS.scenes.find(scene => scene.id === 'meeting')!
    await find('[data-library-art="meeting"] img')
    expect(ART.artUrl).toHaveBeenCalledWith(meeting.thumbnail!.path)
    expect(ART.artUrl).not.toHaveBeenCalledWith(meeting.path)
    expect(ART.artUrl).not.toHaveBeenCalledWith(ILLS.scenes.find(scene => scene.id === 'beach')!.thumbnail!.path)

    await click($('[data-library-art="meeting"]'))
    await find('[data-viewer="meeting"] img')
    expect(ART.artUrl).toHaveBeenCalledWith(meeting.path)
  })

  it('an Uma without illustrations has no gallery on her profile', async () => {
    useGame.setState({ uid: 'u1', status: 'ready', save: farm() })
    await render(<HeartsPage />, `/hearts?uma=${TWO}`)
    await find(`[data-profile="${TWO}"]`)
    await find('[data-action="album"]')
    expect($('[data-action="gallery"]')).toBeNull()
  })
})
