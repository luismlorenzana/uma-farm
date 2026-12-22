import { rpg } from '@farm/domain'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CAST, heroSpec } from './cast'
import { Fight } from './Fight'
import { HostProvider, type Host } from './host'
import type { Arena } from './stage/arena'

const arena = () => ({
  still: false, hurry: false, onFrame: null, hang: vi.fn(), shine: vi.fn(), set: vi.fn(), jump: vi.fn(), pose: vi.fn(), flood: vi.fn(async () => undefined), wait: vi.fn(async () => undefined),
  settle: vi.fn(async () => undefined), won: vi.fn(async () => undefined), lost: vi.fn(async () => undefined), play: vi.fn(async (_event: rpg.FightEvent, land: () => void) => land()), where: () => ({ x: 0, y: 0, top: 0 }),
}) as unknown as Arena
const order: rpg.Order = { party: CAST.map(one => one.id), bonds: [], encounter: 'five', seed: 3, heroes: CAST.map(one => heroSpec(one)), panes: ['dream', 'tide', 'thorn'] }
const id = (name: string) => 'stand-in-' + name

let root: Root, box: HTMLElement, state: rpg.RpgState, played: string[]
const draw = async () => {
  const render = () => root.render(createElement(HostProvider, { value: { state, muted: false, mute: () => undefined, still: false, turned: false,
    send: command => { try { state = rpg.applyRpg(state, command) } catch (error) { return { ok: false, why: (error as Error).message } } render(); return { ok: true, state } },
    sound: { play: name => { played.push(name) }, music: () => undefined, layers: () => undefined, mute: () => undefined, close: () => undefined } } satisfies Host }, createElement(Fight, { arena: arena(), onDone: () => undefined })))
  await act(async () => render())
}
/** Puts the fight at a moment, as if it had been closed there. */
const moment = (turn: string, change: (fight: rpg.Fight) => void = () => undefined) => {
  const now = structuredClone(state.fight!.now) as rpg.Fight
  Object.assign(now, { turn: id(turn), chain: { count: 0, held: [id(turn)] }, again: false, offer: false }); for (const one of now.heroes) Object.assign(one, { health: one.most.health, dazzled: false }); for (const foe of now.foes) Object.assign(foe, { dazzled: false, wary: false, swinging: false })
  change(now); state = { ...state, fight: { ...state.fight!, now, moves: [{ do: 'draw' }] } }
}
const all = (selector: string) => [...box.querySelectorAll<HTMLButtonElement>(selector)]
const named = (text: string) => { const found = all('button').find(one => (one.getAttribute('aria-label') ?? one.textContent ?? '').includes(text)); if (!found) throw new Error('No button says ' + text); return found }
const click = (button: HTMLButtonElement) => act(async () => { button.click() })
const now = () => state.fight!.now

beforeEach(() => {
  // jsdom draws nothing, and nothing here looks at the pictures.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  box = document.body.appendChild(document.createElement('div')); root = createRoot(box); played = []
  state = rpg.applyRpg(rpg.startRpg(), { type: 'rpg/begin', order })
})
afterEach(async () => { await act(async () => root.unmount()); box.remove() })

it('passes the light with one tap, to a friend who asks for it', async () => {
  moment('bryony'); await draw()
  expect(named('Tansy').disabled).toBe(true)
  await click(named('Thunderhead')); await click(named('Lost umbrella'))
  expect(box.querySelector('[data-helper]')!.getAttribute('aria-label')).toContain('Tansy')
  expect(box.textContent).toContain('Give it to me')
  await click(named('Tansy'))
  expect(now().turn).toBe(id('tansy'))
  expect(played).toContain('pass')
})

it('shines glass from the lantern, once a round, and asks for it when nobody has the colour', async () => {
  moment('tansy', fight => { for (const foe of fight.foes) foe.dazzled = foe.element !== 'steel' }); await draw()
  expect(box.querySelector('[data-hint]')).not.toBeNull()
  await click(named('Your lantern')); await click(named('Dream'))
  expect(now()).toMatchObject({ tint: 'dream', lantern: { used: true } })
  await click(named('Crosswind')); await click(named('Lost suitcase'))
  expect(now().offer).toBe(true)
  await click(named('Full Bloom'))
  expect(played).toContain('bloom.full')
  expect(now().moments).toContainEqual({ kind: 'full-bloom', by: id('tansy') })
})

it('stands in front of a friend or of the lantern', async () => {
  moment('linnet'); await draw()
  await click(named('Behind me')); expect(box.querySelector('[data-pick=friend]')).not.toBeNull()
  await click(named('Marlow'))
  expect(played).toContain('guard.up')
  moment('sorrel'); await act(async () => root.unmount()); root = createRoot(box); await draw()
  await click(named('Guard')); await click(named('Your lantern'))
  expect(played.filter(name => name === 'guard.up')).toHaveLength(2)
})

it('brings somebody back, and says why it can\'t do two things', async () => {
  moment('tansy', fight => { fight.heroes.find(one => one.id === id('marlow'))!.health = 0 }); await draw()
  await click(named('Your lantern')); await click(named('Bring Marlow back'))
  expect(now().heroes.find(one => one.id === id('marlow'))!.health).toBeGreaterThan(0)
  await click(named('Your lantern'))
  expect(named('Draw it in').disabled).toBe(true)
})

it('hits everybody at once with a staff, without asking who', async () => {
  moment('marlow'); await draw()
  const before = now().foes.map(foe => foe.health)
  await click(named('Cold snap'))
  expect(now().foes.every((foe, i) => foe.health < before[i]!)).toBe(true)
})
