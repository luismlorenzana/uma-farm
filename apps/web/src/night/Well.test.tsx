// The well's page (docs/night.md, "Going down"): the pack's street line by day as well as by night, tonight's list with the street each
// thing is on, and rush only once you've had a night out. The game is a stand-in shell; the team is invented.
import * as rpg from '@farm/rules/battle'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CAST, FIVE } from '../battle/testing'
import Well from './Well'
import { WORDS as W } from './words'

let root: Root | undefined, life: { day: number; seed: number; part: string; cast: object; bonds: object }, mine: rpg.RpgState
const game = { library: {}, state: (id: string) => (id === 'life' ? life : id === 'rpg' ? mine : id === 'story' ? { played: [] } : undefined), send: () => ({ ok: true }), go: vi.fn(), person: (id: string) => ({ name: id }), place: () => undefined }
vi.mock('@luismlorenzana/uma-engine/react', () => ({ useGame: () => game }))
vi.mock('../battle/cast', async (original) => ({ ...(await original<typeof import('../battle/cast')>()), readCast: async () => CAST }))
vi.mock('./team', async (original) => ({ ...(await original<typeof import('./team')>()), teamsReady: async () => [{ number: 1, members: [...FIVE] }], streetLine: async () => 'The trams run late on this side of town.' }))

const mount = async () => { document.body.innerHTML = '<div id="root"></div>'; root = createRoot(document.getElementById('root')!); await act(async () => root!.render(<Well />)); for (let i = 0; i < 4; i++) await act(async () => { await new Promise((r) => setTimeout(r, 0)) }) }
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); life = { day: 3, seed: 5, part: 'first', cast: {}, bonds: {} }; mine = rpg.startRpg() })
afterEach(async () => { await act(async () => root?.unmount()); vi.unstubAllGlobals() })

it('reads the pack\'s street line by day, and says it\'s only a well until dark', async () => {
  await mount()
  expect(document.querySelector('.nw-street-line')!.textContent).toBe('The trams run late on this side of town.')
  expect(document.querySelector('[role=status]')!.textContent).toBe(W.well.day)
  expect(document.querySelector('[data-do=down]')).toBeNull()
})
it('names tonight\'s three things in the evening, and the street each is on', async () => {
  life = { ...life, part: 'evening' }
  await mount()
  expect(document.querySelector('.nw-street-line')).not.toBeNull()
  expect([...document.querySelectorAll('.nw-tonight li')].map((li) => li.textContent)).toEqual(rpg.LOST.map((one, street) => W.well.onStreet(W.lost[one], street)))
})
it('offers rush once you\'ve had a night out, and not before', async () => {
  life = { ...life, part: 'evening' }
  await mount()
  expect(document.body.textContent).not.toContain(W.well.rush)
  await act(async () => root?.unmount())
  mine = { ...rpg.startRpg(), downs: { [FIVE[0]!]: 1 } }
  await mount()
  expect(document.body.textContent).toContain(W.well.rush)
})
