// The city, played from the menu in a browser that can't draw it: everybody and every door is a button in a list, so what's tested is
// where they lead. The page check walks the drawn one.
import 'fake-indexeddb/auto'
import { goodsOf, PLACES, QUARTERS, type PlaceId } from '@farm/rules/world'
import { playOpening } from '@luismlorenzana/uma-engine/testing'
import { MAPS, plainName } from '@luismlorenzana/uma-life'
import type { PlaceDesign } from '@luismlorenzana/uma-stage/formats'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Game from '../Game'
import { cityKit } from './kit'
import { WORDS } from './words'
import { WORDS as NIGHT } from '../night/words'

/** The shared invented scene, which has no fight in it: `playOpening` only knows how to read. The playthrough plays the real one. */
vi.mock('../opening', async () => { const { samplePack } = await import('@luismlorenzana/uma-engine/sample'); return { openingPack: () => samplePack('farm') } })

let root: Root | undefined, path = ''
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('fetch', async () => { throw new TypeError('offline') })
  Object.defineProperty(HTMLImageElement.prototype, 'decode', { value: async () => {}, configurable: true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(async () => { await act(async () => root?.unmount()); vi.unstubAllGlobals(); vi.restoreAllMocks() })

const settle = async (ms = 0) => { for (let i = 0; i < 4; i++) await act(async () => { await new Promise((r) => setTimeout(r, i ? 0 : ms)) }) }
const Where = () => { path = useLocation().pathname; return null }
const open = async () => {
  await act(async () => root?.unmount())
  document.body.innerHTML = '<div id="root"></div>'
  root = createRoot(document.getElementById('root')!)
  await act(async () => { root!.render(<MemoryRouter><Where /><Routes><Route path="/*" element={<Game />} /></Routes></MemoryRouter>) })
  await settle(20)
}
const buttons = () => [...document.querySelectorAll('button')].filter((b) => !b.disabled), said = (b: Element) => b.getAttribute('aria-label') ?? b.textContent ?? ''
const press = async (b: HTMLElement) => { await act(async () => b.click()); await settle() }
const tap = async (words: string | RegExp) => {
  for (let i = 0; i < 200; i++) { const b = buttons().find((one) => (typeof words === 'string' ? said(one) === words : words.test(said(one)))); if (b) { await press(b); return } await settle(10) }
  throw new Error(`Nothing says ${words}. There’s ${buttons().map(said).join(', ')}`)
}
/** What somewhere's called when the pack hasn't said, by its place in Life's own list. */
const quarterName = (quarter: (typeof QUARTERS)[number]) => plainName(MAPS.farm.areas[QUARTERS.indexOf(quarter)]!.id), W = WORDS.places
const at = async (place: PlaceId) => { await vi.waitFor(() => expect(document.querySelector('.cy')?.getAttribute('data-at')).toBe(place)); expect(path).toBe(`/city/${place}`) }

it('has every piece and every floor its places ask for', () => {
  for (const place of Object.values(PLACES) as PlaceDesign[]) {
    const { names } = cityKit(place.kit)
    expect(place.props.filter((p) => !names.pieces.includes(p.piece)).map((p) => p.piece), place.id).toEqual([])
    expect([...Object.values(place.ground).map((g) => g.floor), place.around ?? 'path'].filter((f) => !names.floors.includes(f)), place.id).toEqual([])
  }
})

it('is walked from the kitchen to every quarter, the station and whoever’s looking for you', async () => {
  await playOpening({ open, settle, act: async (work) => { await act(async () => work()) } })
  await tap('Menu'); await tap(/^The city/); await vi.waitFor(() => expect(document.querySelector('.cy')?.getAttribute('data-at')).toBe('house'))
  // Out through the café by its doors, and home by the yard.
  await tap(/^Go to .*caf/i); await at('cafe'); await tap(`Go to ${quarterName('market')}`); await at('market'); await tap(`Go to ${W.yard}`); await at('yard')
  // The well in the yard is the way down by night, and it's only a well until a team has sat down together (docs/night.md).
  await tap(`Go to ${WORDS.doors.well}`); await vi.waitFor(() => expect(document.querySelector('.nw-well [role=status]')?.textContent).toBe(NIGHT.well.shut)); expect(path).toBe('/night')
  await tap(NIGHT.well.back); await at('yard'); await tap(`Go to ${W.house}`); await at('house')

  // There's a matter even on the first morning, and the pantry has what five carts brought in.
  await tap(`Go to ${WORDS.doors.desk}`); await vi.waitFor(() => expect(path).toBe('/life/desk')); await tap(/^Back/); await tap('Menu'); await tap(/^The city/); await vi.waitFor(() => expect(path).toBe('/city'))
  await tap(`Go to ${WORDS.doors.pantry}`); expect(document.querySelectorAll('.cy-shelf li')).toHaveLength(5); await tap('Close')
  // The workbench makes a keepsake, and the next waits a week (docs/night.md, "The night's extras").
  await tap(`Go to ${WORDS.doors.bench}`); await tap(WORDS.bench.make); expect(document.querySelector('.ue-sheet [role=status]')?.textContent).toBe(WORDS.bench.made); await tap(WORDS.bench.done)
  await tap(`Go to ${WORDS.doors.bench}`); expect(document.querySelector('.ue-sheet')!.textContent).toContain(WORDS.bench.wait(7)); await tap(WORDS.bench.done)
  await tap(`Go to ${WORDS.doors.radio}`); expect(document.querySelector('.ue-sheet p')?.textContent).toMatch(/\w/); await tap(WORDS.radio.off)

  // One tap from any quarter to any other.
  for (const quarter of [...QUARTERS, 'market'] as const) { await tap('Map'); expect(document.querySelectorAll('.cy-quarter')).toHaveLength(5); await press(document.querySelector<HTMLButtonElement>(`[data-of=${quarter}]`)!); await at(quarter) }
  await tap(`Go to ${quarterName('market')} farm`); const cart = document.querySelector('.ue-sheet')!.textContent!.toLowerCase(); for (const good of goodsOf('market')) expect(cart).toContain(WORDS.goods[good].toLowerCase()); await tap('Close')

  // The station has five lines, and none of them is running yet.
  await tap('Map'); await tap(/station$/i); await at('station'); await tap(`Go to ${WORDS.line(4)}`); expect(document.querySelector('.ue-sheet h2')?.textContent).toBe(WORDS.trains.title(WORDS.line(4))); await tap(WORDS.trains.done)

  // Somebody's about, and the map says where. Walking up to her is Life's to go on with.
  await tap('Map'); const hers = document.querySelector<HTMLButtonElement>('.cy-quarter:has(.cy-faces i)')!, quarter = hers.dataset.of as PlaceId; await press(hers); await at(quarter)
  if (!buttons().some((b) => said(b).startsWith('Talk to'))) await tap(quarter === 'market' ? /^Go to .*caf/i : /^Go to .*station/i)
  await tap(/^Talk to/); expect(path).toMatch(/^\/life\/visit\/\w/)
})
