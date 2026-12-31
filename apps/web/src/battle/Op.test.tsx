// A city's op on the screen (docs/op.md): the card that chooses who holds the second front, the bar naming who's holding it and which
// wave, and the loss card, which never replays an op to a mask and says when the whole op's lost.
import * as rpg from '@farm/rules/battle'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TableProvider } from './host'
import { NO_LINES } from './lines'
import { Lost } from './Moments'
import { frontsFrom, Fronts, TeamChooser } from './StoryBattle'
import { CAST, FIVE } from './testing'
import { WORDS } from './words'

let root: Root, box: HTMLElement
beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); box = document.body.appendChild(document.createElement('div')); root = createRoot(box) })
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.restoreAllMocks() })
const draw = async (state: rpg.RpgState, element: ReturnType<typeof createElement>) => { await act(async () => root.render(createElement(TableProvider, { value: { state, still: true, cast: CAST, lines: NO_LINES, face: () => null, leave: () => undefined, send: () => ({ ok: true, state }) } as never }, element))) }
const press = (selector: string) => act(async () => { box.querySelector<HTMLButtonElement>(selector)!.click() })
const OF = 'home/a-city/op/objective', [a, b, c, d, e] = FIVE
const HEROES = FIVE.map((id) => rpg.fighterOf(id, CAST.fighter(id).sheet))
const orderOf = (encounter: string, more: Partial<rpg.Order> = {}): rpg.Order => ({ party: [...FIVE], bonds: [], encounter, seed: 3, heroes: HEROES, panes: ['dream', 'tide', 'thorn'], ...more })
const op = (more: rpg.HeroSpec[][] = []) => rpg.applyRpg(rpg.startRpg(), { type: 'rpg/op', of: OF, first: orderOf('masks', { seed: 3 }), second: orderOf(rpg.NUMBERS.op.second, { seed: 3 }), more: more.map((heroes) => orderOf(rpg.NUMBERS.op.second, { seed: 4, heroes, party: heroes.map((one) => one.id) })) })

describe('who holds the second front', () => {
  it('takes each team without anybody on the first front, five at most, the most free first and the pack\'s order on a tie', () => {
    const teams = [{ name: 'One', members: [a!, b!, c!] }, { name: 'Two', members: ['x1', 'x2', 'x3', 'x4', 'x5', 'x6'] }, { name: 'Three', members: [d!, 'y1'] }, { name: 'Four', members: [e!] }, { name: 'Five', members: ['z1', 'z2'] }]
    expect(frontsFrom(teams, [a!, d!, e!])).toEqual([{ name: 'Two', members: ['x1', 'x2', 'x3', 'x4', 'x5'] }, { name: 'One', members: [b!, c!] }, { name: 'Five', members: ['z1', 'z2'] }, { name: 'Three', members: ['y1'] }])
    // With nobody free, there's no second front: the op is the first front alone.
    expect(frontsFrom([{ members: [a!, b!] }], [a!, b!])).toEqual([])
  })
  it('lists the teams with the first three in order, takes one out and puts it back at the end, and begins with that order', async () => {
    const teams = [{ name: 'One', members: ['x1', 'x2', 'x3', 'x4'] }, { name: 'Two', members: ['y1', 'y2'] }, { name: 'Three', members: ['z1'] }], chose = vi.fn()
    await draw(rpg.startRpg(), createElement(TeamChooser, { teams, cast: CAST, onChoose: chose }))
    const said = () => [...box.querySelectorAll('[data-team]')].map((one) => one.querySelector('span')!.textContent)
    expect(said()).toEqual(['1 · One', '2 · Two', '3 · Three'])
    await press('[data-team="0"]'); expect(said()).toEqual(['One', '1 · Two', '2 · Three'])
    await press('[data-team="0"]'); expect(said()).toEqual(['3 · One', '1 · Two', '2 · Three'])
    await press('[data-do=begin]'); expect(chose).toHaveBeenCalledWith([['y1', 'y2'], ['z1'], ['x1', 'x2', 'x3', 'x4']])
  })
})

describe('the bar at the top right', () => {
  it('names whoever\'s holding the second front in plain sight, and which wave it\'s on', async () => {
    const teams = [1, 2].map((n) => FIVE.map((id) => ({ ...rpg.fighterOf(id, CAST.fighter(id).sheet), id: `${id}-${n}` })))
    const state = op(teams)
    await draw(state, createElement(Fronts, { op: state.op!, fight: state.fight!.now, leaders: [...FIVE], onCarry: () => undefined }))
    const holder = box.querySelector('.hw-fronts-who')!
    expect(holder.textContent).toBe(state.op!.away.now.heroes.map((one) => CAST.fighter(one.id).name).join(', '))
    expect(box.textContent).toContain(WORDS.op.wave(1, 3))
  })
})

describe('losing an op (docs/op.md, "Losing")', () => {
  const lost = (state: rpg.RpgState, light: number): rpg.Fight => { const now = structuredClone(state.fight!.now) as rpg.Fight; now.over = 'lost'; now.light.now = light; for (const foe of now.foes) if (foe.masks) foe.mask = 1; return now }
  it('never offers the mask you reached: only trying again, or later', async () => {
    const state = op(), view = lost(state, 30)
    await draw(state, createElement(Lost, { view, onAgain: () => undefined }))
    expect(box.querySelector('[data-do=mask]')).toBeNull(); expect(box.querySelector('[data-do=again]')).not.toBeNull()
    expect(box.querySelector('.hw-op-lost')).not.toBeNull()
  })
  it('carries the lantern back from a lost second front with Light left, and says the op\'s lost when the Light\'s out', async () => {
    const there = rpg.applyRpg(op(), { type: 'rpg/carry' })
    await draw(there, createElement(Lost, { view: lost(there, 30), onAgain: () => undefined }))
    expect(box.querySelector('[data-do=later]')!.textContent).toBe(WORDS.lost.carry); expect(box.querySelector('.hw-op-lost')).toBeNull()
    await draw(there, createElement(Lost, { view: lost(there, 0), onAgain: () => undefined }))
    expect(box.querySelector('[data-do=later]')!.textContent).toBe(WORDS.lost.later); expect(box.querySelector('.hw-op-lost')!.textContent).toBe(WORDS.lost.opLost)
  })
})
