// The whole game with an invented story that has every kind of fight in it: from the title, through her opening lost and won, a team's
// fights and a coven woman's, closed in the middle of one and opened again. The moves come from the simulated players, and every one
// goes through a button on the screen.
import 'fake-indexeddb/auto'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import * as players from '../../../../packages/rules/sim/players'
import { playFight, readFight } from '../../scripts/fight'
import Game from '../Game'

vi.mock('../opening', async () => ({ openingPack: (await import('../../scripts/fight-story')).samplePack }))

let root: Root | undefined
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('fetch', async () => { throw new TypeError('offline') })
  Object.defineProperty(HTMLImageElement.prototype, 'decode', { value: async () => {}, configurable: true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  // The same luck every time: a fight takes its seed from here, and one in six never gives anybody the chance to pass the light.
  let luck = 7
  vi.spyOn(Math, 'random').mockImplementation(() => { luck = (luck * 48271) % 2147483647; return luck / 2147483647 })
})
afterEach(async () => { await act(async () => root?.unmount()); vi.unstubAllGlobals(); vi.restoreAllMocks() })

const settle = async (ms = 0) => { for (let i = 0; i < 3; i++) await act(async () => { await new Promise((r) => setTimeout(r, i ? 0 : ms)) }) }
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)
/** The same small hands the page check has, in jsdom. */
const page = {
  has: async (selector: string) => $(selector) !== null,
  press: async (selector: string) => { const button = $(selector); if (button) { await act(async () => button.click()); await settle() } return !!button },
  until: async (...selectors: string[]) => { for (let i = 0; i < 400; i++) { const there = selectors.find((one) => $(one)); if (there) return there; await settle(5) } throw new Error(`${selectors.join(' or ')} never came: ${document.body.textContent?.slice(0, 300)}`) },
  eval: async <T,>(script: string) => { const got = await (0, eval)(script) as T; await settle(); return got },
}
const open = async () => {
  await act(async () => root?.unmount())
  document.body.innerHTML = '<div id="root"></div>'
  root = createRoot(document.getElementById('root')!)
  await act(async () => { root!.render(<MemoryRouter><Routes><Route path="/*" element={<Game />} /></Routes></MemoryRouter>) })
  await page.until('.ue-title button')
}
const says = (words: RegExp) => [...document.querySelectorAll('button')].find((one) => !one.disabled && words.test(one.textContent ?? ''))!
/** The same, once it's there: the title shows Continue only after the save is read, and every module's loaded. */
const once = async (words: RegExp) => { for (let i = 0; i < 300; i++) { const button = says(words); if (button) return button; await settle(10) } throw new Error(`Nothing says ${words}`) }
/** Presses whatever says this, once it can be pressed. */
const tap = async (words: RegExp) => { for (let i = 0; i < 200; i++) { const button = says(words); if (button) { await act(async () => button.click()); await settle(); return } await settle(10) } throw new Error(`Nothing says ${words}`) }
/** Presses something that changes the page, and waits for what comes. On React's own clock: inside `act`, a screen that's still
 * loading as the page changes is tried again for ever. */
const turn = async (button: HTMLElement, to: string) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false); button.click()
  for (let i = 0; i < 300 && !$(to); i++) await new Promise((r) => setTimeout(r, 10))
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); await settle()
  if (!$(to)) throw new Error(`${to} never came: ${document.body.textContent?.slice(0, 200)}`)
}
/** Through the scene to its next fight. */
const toFight = async () => { for (let i = 0; i < 200; i++) { if ($('.hw-bloom, .hw-fight')) return; if (!await page.press('.ue-choices button, .ue-tap')) await settle(5) } throw new Error('no fight came') }

it('plays every kind of fight a story opens, and none is lost by closing the game', async () => {
  await open(); await tap(/^New game/); await page.until('input')
  await act(async () => { const box = $<HTMLInputElement>('input')!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, 'Rook'); box.dispatchEvent(new Event('input', { bubbles: true })) })
  await tap(/^That.s me/)
  if (await page.until('.ue-scene', '.ue-cards button') === '.ue-cards button') await page.press('.ue-cards button')

  // Her opening: lost by only striking, and won by the trick. She says her own lines from the pack.
  await toFight(); expect($('.hw-bloom')!.getAttribute('aria-label')).toBe('Adelaide. What’s this? Is this me? Oh, I could get used to this!')
  expect(await playFight(page, 'badly', players)).toBe('lost'); await page.press('[data-do=again]')
  expect(await playFight(page, 'well', players)).toBe('won'); expect($('.hw-card')!.textContent).toContain('Your first pane of glass'); await page.press('[data-do=done]')

  // All five of her team, by their names and their own sheets, in the fight that teaches passing.
  await toFight(); await page.until('.hw-fight[data-turn]')
  expect([...document.querySelectorAll('.hw-party b')].map((one) => one.textContent)).toEqual(['Adelaide', 'Bel', 'Rosalind', 'Dot', 'Eve']); expect($('.hw-commands [data-do=part]')).toBeNull()
  // Closed in the middle, it's still that fight, and still her turn.
  await page.press(`.hw-commands [data-do=strike]`); await page.press('.hw-tag button:not(:disabled)'); await page.until('.hw-fight[data-turn], .hw-card')
  const before = await readFight(page); await open()
  await turn(await once(/^Continue/), '.hw-fight[data-turn]')
  expect(await readFight(page)).toEqual(before); expect($('.hw-bloom')).toBeNull()
  expect(await playFight(page, 'well', players)).toBe('won'); await page.press('[data-do=done]')

  // Lost and left for later, it's still there to come back to.
  await toFight(); expect(await playFight(page, 'badly', players)).toBe('lost'); await turn($('[data-do=later]')!, '.ue-title button')
  await turn(await once(/^Continue/), '.hw-card-lost'); await page.press('[data-do=again]')

  // The next has a colour nobody has, and what each of them is for. Then a woman with a name.
  await toFight(); await page.until('.hw-commands [data-do=part]'); expect(await playFight(page, 'well', players)).toBe('won'); await page.press('[data-do=done]')
  await toFight(); await page.until('.hw-name'); expect($('.hw-name')!.textContent).toBe('Marrable Quillfeather')
  let end: 'won' | 'lost' = 'lost'
  for (let tries = 0; end === 'lost' && tries < 8; tries++) { if (tries) await page.press('[data-do=again]'); end = await playFight(page, 'well', players, { tries }) }
  expect(end).toBe('won'); expect($('.hw-card')!.textContent).toContain('her glass is yours: Tide'); await page.press('[data-do=done]')
}, 60_000)
