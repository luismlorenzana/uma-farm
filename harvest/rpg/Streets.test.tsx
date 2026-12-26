import * as rpg from '@farm/rules/battle'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CAST, heroSpec } from './cast'
import { HostProvider, type Host } from './host'
import { SILENT } from './sound'
import type { Arena } from './stage/arena'
import type { RoamEvents } from './stage/roam'
import { Out } from './Streets'
import { fakeArena } from './testing'

let root: Root, box: HTMLElement, state: rpg.RpgState, events: RoamEvents, roam: ReturnType<typeof fakeRoam>, done: ReturnType<typeof vi.fn>
const fakeRoam = (plan: rpg.StreetPlan, night: rpg.Night) => {
  const list = (now: rpg.Night) => rpg.tonight(now.order.seed, now.street).out.filter(one => !now.clear.includes(now.street + ':' + one.id)).map(one => ({ id: one.id, mood: 'stroll' }))
  const made = { plan, walker: { x: 12, z: 0.5 }, input: { x: 0, y: 0, raised: false }, paused: true, flashable: null, ids: list(night), flash: vi.fn(), beckon: vi.fn(), know: vi.fn(), resume: vi.fn((now: rpg.Night) => { made.ids = list(now) }) }
  return made
}
const arena = Object.assign(fakeArena(), {
  sendTram: vi.fn(),
  roam: null as unknown, resting: false, stand: vi.fn(), stroll: vi.fn(), keep: vi.fn(), lightLamp: vi.fn(), over: () => null,
  openStreet: vi.fn((plan: rpg.StreetPlan, _what: unknown, night: rpg.Night, _team: unknown, on: RoamEvents) => { events = on; arena.roam = roam = fakeRoam(plan, night) }),
})
const draw = async () => {
  const render = () => root.render(createElement(HostProvider, { value: { state, muted: true, mute: () => undefined, still: true, turned: false, sound: SILENT,
    send: command => { try { state = rpg.applyRpg(state, command) } catch (error) { return { ok: false, why: (error as Error).message } } render(); return { ok: true, state } } } satisfies Host },
  state.night ? createElement(Out, { arena: arena as unknown as Arena, night: state.night, onDone: done as () => void }) : null))
  await act(async () => render())
}
const says = (text: string) => { const found = [...box.querySelectorAll('button')].find(one => one.textContent!.includes(text)); if (!found) throw new Error('No button says ' + text); return found }
const click = (text: string) => act(async () => { says(text).click() })
/** Ends the fight as if it had been played, and reopens the game there. */
const finish = async (over: 'won' | 'lost') => {
  const now = structuredClone(state.fight!.now) as rpg.Fight; now.over = over; if (over === 'won') for (const foe of now.foes) foe.health = 0
  state = { ...state, fight: { ...state.fight!, now, moves: [{ do: 'draw' }] } }
  await act(async () => root.unmount()); root = createRoot(box); await draw()
}

beforeEach(async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  box = document.body.appendChild(document.createElement('div')); root = createRoot(box); done = vi.fn()
  state = rpg.applyRpg(rpg.startRpg(), { type: 'rpg/night', order: { party: CAST.map(one => one.id), bonds: [], seed: 5, heroes: CAST.map(one => heroSpec(one)), panes: ['dream', 'tide', 'thorn'] } })
  await draw()
})
afterEach(async () => { await act(async () => root.unmount()); box.remove() })

it('opens the street, and nobody moves until it\'s there', () => {
  expect(box.querySelector('h1')!.textContent).toBe('The market row')
  expect(roam.paused).toBe(false); expect(box.querySelectorAll('[data-mark]')).toHaveLength(2)
})
it('raises the lantern', async () => {
  await click('Raise'); expect(roam.input.raised).toBe(true)
  await click('Lower'); expect(roam.input.raised).toBe(false)
})
it('fights where you met, and gives you the street back with one fewer on it', async () => {
  const [first] = roam.ids
  await act(async () => { events.met(first!.id, 'caught') })
  expect(arena.stand).toHaveBeenCalled(); expect(state.fight!.order).toMatchObject({ start: 'caught' }); expect(state.night!.light.now).toBe(rpg.NIGHT.light - rpg.NIGHT.caught)
  await finish('won'); await click('Carry on')
  expect(state.fight).toBeUndefined(); expect(roam.resume).toHaveBeenLastCalledWith(state.night)
  expect([...box.querySelectorAll<HTMLElement>('[data-mark]')].map(one => one.dataset['mark'])).not.toContain(first!.id)
  expect(roam.paused).toBe(false)
})
it('gets over running into somebody who isn\'t there', async () => {
  await act(async () => { events.met('nobody', 'met') })
  expect(state.fight).toBeUndefined(); expect(box.querySelector('.hw-cry')).toBeNull(); expect(roam.paused).toBe(false)
})
it('lights the lamp once, and leads to the next street', async () => {
  await act(async () => { events.lamp(true) })
  expect(box.textContent).toContain('+12 Light'); expect(arena.lightLamp).toHaveBeenCalledWith(true); expect(roam.paused).toBe(true)
  await click('Look around'); expect(roam.paused).toBe(false)
  await act(async () => { events.lamp(true) })
  expect(box.textContent).toContain('Still lit'); expect(box.textContent).not.toContain('+12 Light')
  // Standing by it, you can always ask for it again.
  await click('Look around'); await click('The lamp'); expect(box.textContent).toContain('Still lit')
  await click('Carry on'); expect(state.night!.street).toBe(1); expect(box.querySelector('h1')!.textContent).toBe('The tram bend')
})
it('wakes you at the last lamp when you\'re beaten and don\'t want to try again', async () => {
  await act(async () => { events.lamp(true) }); await click('Carry on')
  await act(async () => { events.met(roam.ids[0]!.id, 'met') }); await finish('lost')
  await click('Back to the lamp')
  expect(state.night).toMatchObject({ street: 0, over: null }); expect(box.querySelector('h1')!.textContent).toBe('The market row')
})
it('goes home from anywhere, with what you found', async () => {
  await act(async () => { events.found('lost') })
  expect(box.querySelector('.hw-found')!.textContent).toContain('house key')
  await click('Go home'); expect(state.night!.over).toBeNull()
  await click('Go home'); expect(state.night!.over).toBe('home')
  expect(box.querySelector('.hw-homeward')!.textContent).toContain('A house key')
  await click('Goodnight'); expect(done).toHaveBeenCalled()
})

/** Walks on to a street, as if the ones before it were done. */
const onto = async (street: number) => { state = { ...state, night: { ...state.night!, street } }; await act(async () => root.unmount()); root = createRoot(box); await draw() }
it('coaxes the shy one out, and says how', async () => {
  state = { ...state, night: { ...state.night!, light: { now: 60, most: 100 } } }
  await act(async () => { events.shy('bright') }); expect(box.querySelector('.hw-aside')!.textContent).toContain('blinding it')
  await act(async () => { events.shy('out') })
  expect(state.night!.light.now).toBe(60 + rpg.NIGHT.shy); expect(box.querySelector('.hw-found')!.textContent).toContain('+8 Light'); expect(box.querySelector('.hw-aside')).toBeNull()
})
it('rings the tram away, and keeps it gone', async () => {
  await onto(1)
  await act(async () => { events.stop('tram') }); await click('Ring the bell')
  expect(arena.sendTram.mock.calls[0]![0].props.some((prop: rpg.Prop) => prop.kind === 'tram')).toBe(false)
  expect([...box.querySelectorAll('button')].some(one => one.textContent === 'Ring the bell')).toBe(false)
  await onto(1); expect(arena.openStreet.mock.lastCall![0].props.some(prop => prop.kind === 'tram')).toBe(false)
})
it('sits down with one of them, and gets up again', async () => {
  await onto(2)
  await act(async () => { events.stop('table') }); await click('Sit down'); expect(roam.paused).toBe(true)
  await click('Marlow')
  expect(box.textContent).toContain('Ten minutes with Marlow'); expect(roam.beckon).toHaveBeenCalledWith('stand-in-marlow'); expect(state.night!.team['stand-in-marlow']!.ring).toBe(100)
  await click('Back to it'); expect(roam.paused).toBe(false)
})
