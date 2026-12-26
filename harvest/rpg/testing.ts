import * as rpg from '@farm/rules/battle'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { vi } from 'vitest'
import { CAST, heroSpec } from './cast'
import { Fight } from './Fight'
import { HostProvider, type Host } from './host'
import type { Arena } from './stage/arena'

/** A fight on screen for the tests, on a stage where everything lands at once. */
export const fakeArena = () => ({
  still: false, hurry: false, many: true, onFrame: null, hang: vi.fn(), shine: vi.fn(), set: vi.fn(), jump: vi.fn(), lean: vi.fn(), pose: vi.fn(), flood: vi.fn(async () => undefined), wait: vi.fn(async () => undefined),
  settle: vi.fn(async () => undefined), won: vi.fn(async () => undefined), lost: vi.fn(async () => undefined), play: vi.fn(async (_event: rpg.FightEvent, land: () => void) => land()), where: () => ({ x: 0, y: 0, top: 0 }),
})
export const id = (name: string) => 'stand-in-' + name
export function table(encounter: 'five' | 'masks', more: Partial<rpg.Order> = {}) {
  // jsdom draws nothing, and nothing here looks at the pictures.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const box = document.body.appendChild(document.createElement('div')), played: string[] = [], reports: rpg.BattleReport[] = [], stage = fakeArena()
  let root: Root = createRoot(box), state = rpg.applyRpg(rpg.startRpg(), { type: 'rpg/begin', order: { party: CAST.map(one => one.id), bonds: [], encounter, seed: 3, heroes: CAST.map(one => heroSpec(one)), panes: ['dream', 'tide', 'thorn'], ...more } })
  const all = (selector: string) => [...box.querySelectorAll<HTMLButtonElement>(selector)]
  const at = {
    box, played, reports, stage, all, now: () => state.fight!.now,
    async draw() {
      const render = () => root.render(createElement(HostProvider, { value: { state, muted: false, mute: () => undefined, still: false, turned: false,
        send: command => { try { state = rpg.applyRpg(state, command) } catch (error) { return { ok: false, why: (error as Error).message } } render(); return { ok: true, state } },
        sound: { play: name => { played.push(name) }, music: () => undefined, layers: () => undefined, mute: () => undefined, close: () => undefined } } satisfies Host }, createElement(Fight, { arena: stage as unknown as Arena, onDone: report => { reports.push(report) } })))
      await act(async () => render())
    },
    /** Puts the fight at a moment, as if it had been closed there. */
    moment(turn: string, change: (fight: rpg.Fight) => void = () => undefined) {
      const now = structuredClone(state.fight!.now) as rpg.Fight
      Object.assign(now, { turn: id(turn), chain: { count: 0, held: [id(turn)] }, again: false, offer: false }); for (const one of now.heroes) Object.assign(one, { health: one.most.health, dazzled: false }); for (const foe of now.foes) Object.assign(foe, { dazzled: false, wary: false, swinging: false })
      change(now); state = { ...state, fight: { ...state.fight!, now, moves: [{ do: 'draw' }] } }
    },
    named(text: string) { const found = all('button').find(one => (one.getAttribute('aria-label') ?? one.textContent ?? '').includes(text)); if (!found) throw new Error('No button says ' + text); return found },
    click: (button: HTMLButtonElement) => act(async () => { button.click() }),
    async close() { await act(async () => root.unmount()); root = createRoot(box) },
    async clear() { await act(async () => root.unmount()); box.remove() },
  }
  return at
}
