import { rpg } from '@farm/domain'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CAST, heroSpec } from './cast'
import { Fight } from './Fight'
import { HostProvider, type Host } from './host'
import extension from './next'
import type { Arena } from './stage/arena'

// A stage that shows everything at once: the screen and the rules are what's tested here.
const arena = () => ({
  still: false, hurry: false, onFrame: null, hang: vi.fn(), shine: vi.fn(), set: vi.fn(), jump: vi.fn(), flood: vi.fn(async () => undefined), wait: vi.fn(async () => undefined),
  settle: vi.fn(async () => undefined), pose: vi.fn(), won: vi.fn(async () => undefined), lost: vi.fn(async () => undefined), play: vi.fn(async (_event: rpg.FightEvent, land: () => void) => land()), where: () => ({ x: 0, y: 0, top: 0 }),
}) as unknown as Arena
const order = (seed: number): rpg.Order => ({ party: [CAST[0]!.id], bonds: [], encounter: 'first', seed, heroes: [heroSpec(CAST[0]!, true)] })

let root: Root, box: HTMLElement, state: rpg.RpgState, played: string[], done: rpg.BattleReport[]
const draw = async (stage = arena()) => {
  const render = () => {
    const host: Host = { state, muted: false, mute: () => undefined, still: false, turned: false,
      send: command => { try { state = rpg.applyRpg(state, command) } catch (error) { return { ok: false, why: (error as Error).message } } render(); return { ok: true, state } },
      sound: { play: name => { played.push(name) }, music: () => undefined, layers: () => undefined, mute: () => undefined, close: () => undefined } }
    root.render(createElement(HostProvider, { value: host }, state.fight ? createElement(Fight, { arena: stage, onDone: report => { done.push(report) } }) : null))
  }
  await act(async () => render())
  return stage
}
const $ = (selector: string) => [...box.querySelectorAll<HTMLButtonElement>(selector)]
const click = (button: HTMLButtonElement) => act(async () => { button.click() })
const command = (name: 'colour' | 'strike') => $('.hw-commands button')[name === 'colour' ? 0 : 1]!
const foe = (id: string) => $(`.hw-tag[data-at=${id}] button`)[0]!

beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  box = document.body.appendChild(document.createElement('div')); root = createRoot(box); played = []; done = []
  state = rpg.applyRpg(rpg.startRpg(), { type: 'rpg/begin', order: order(5) })
})
afterEach(async () => { await act(async () => root.unmount()); box.remove() })

it('takes two taps a turn, and knocking somebody down keeps it her turn', async () => {
  await draw()
  expect(foe('big').disabled).toBe(true)
  await click(command('colour')); await click(foe('big'))
  expect(foe('big').getAttribute('aria-label')).toContain('Dazzled')
  expect(played).toEqual(expect.arrayContaining(['hit.weak', 'dazzle.1', 'kindle']))
  await click(command('colour')); await click(foe('small'))
  expect(played).toContain('dazzle.2')
})

it('warns before the blow lands, and says what went wrong after a loss', async () => {
  const stage = await draw()
  await click(command('strike')); await click(foe('small'))
  expect(box.textContent).toContain('Going for your lantern')
  for (let i = 0; i < 9 && !$('.hw-card').length; i++) { await click(command('strike')); if ($('.hw-fight[data-pick]').length) await click(foe('small')) }
  expect(stage.lost).toHaveBeenCalled()
  expect(box.textContent).toContain('my colour')
  await click($('.hw-card button')[0]!)
  expect(state.fight).toMatchObject({ tries: 2, moves: [] })
  expect($('.hw-card')).toHaveLength(0)
  expect(command('colour').disabled).toBe(false)
})

it('opens a fight you closed in the middle just as you left it', async () => {
  state = rpg.applyRpg(state, { type: 'rpg/move', move: { do: 'colour', at: 'big' } })
  const stage = await draw()
  expect(stage.play).not.toHaveBeenCalled()
  expect(foe('big').getAttribute('aria-label')).toContain('Dazzled')
  expect(command('strike').disabled).toBe(false)
})

it('hands back its report when the fight is won', async () => {
  await draw()
  for (let i = 0; i < 20 && !$('.hw-card').length; i++) {
    const now = state.fight!.now, up = now.foes.filter(one => one.health > 0), open = up.filter(one => rpg.wouldDazzle(now, now.heroes[0]!, one))
    await click(command(now.heroes[0]!.breath >= rpg.NUMBERS.colourCost ? 'colour' : 'strike'))
    if (up.length > 1) await click(foe((open.find(one => one.plan === 'swing') ?? open[0] ?? up[0]!).id))
  }
  expect(box.textContent).toContain('Your first pane of glass')
  await click($('.hw-card button')[0]!)
  expect(done).toEqual([expect.objectContaining({ encounter: 'first', won: true })])
  expect(state.fight).toBeUndefined()
})

it('loads nothing until the shell opens it', () => {
  expect(extension.screens.map(screen => screen.path)).toEqual(['rpg'])
  expect(extension.battle.load).toBeTypeOf('function')
})
