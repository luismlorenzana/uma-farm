// A fight on screen for the tests, with five who aren't anybody, on a stage where everything lands at once.
import * as rpg from '@farm/rules/battle'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { vi } from 'vitest'
import { lookOf, type Cast, type Fighter, type Rival } from './cast'
import { Fight } from './Fight'
import { TableProvider, type Table } from './host'
import { NO_LINES, type Lines } from './lines'
import { Flat } from './stage/flat'

const sheet = (element: rpg.Element, style: rpg.Style, part: rpg.Part, habit: rpg.Habit, flourish: rpg.Flourish): rpg.HeroineSheet => ({ element, style, part, habit, flourish })
const SHEETS = { ada: sheet('gale', 'blade', 'striker', 'held', 'finisher'), bel: sheet('storm', 'shot', 'trickster', 'weak', 'jumps'), cass: sheet('flame', 'spell', 'blaster', 'trouble', 'spots'), dot: sheet('radiance', 'blade', 'guard', 'cover', 'feeds'), eve: sheet('frost', 'spell', 'support', 'heal', 'lowlight') }
export type Who = keyof typeof SHEETS
export const FIVE = Object.keys(SHEETS) as Who[]
const fighters = new Map<string, Fighter>(FIVE.map((id) => [id, { id, name: id[0]!.toUpperCase() + id.slice(1), sheet: SHEETS[id], look: lookOf(SHEETS[id], '#884466', 'long') }]))
const rivals = new Map<string, Rival>([['a.l-1', { slot: 'a.l-1', name: 'Marrable', sheet: { coven: 'storm', rank: 'lieutenant' }, hair: '#333344', cut: 'wave' }]])
export const CAST: Cast = { fighter: (id) => fighters.get(id)!, rival: (slot) => (slot ? rivals.get(slot) : undefined) }
export const lead = (coven: rpg.Element, rank: rpg.Rank = 'lieutenant'): rpg.Lead => ({ slot: 'a.l-1', coven, rank, ...(rank === 'queen' && { other: 'steel' as const }) })
/** Their bond with you, with this many perks lit. */
export const bond = (heroine: Who, lit: number): rpg.BondView => {
  const perks = { friend: lit > 0, trusted: lit > 1, dating: lit > 2, trueLove: lit > 3 }
  return { heroine, tier: (['met', 'friend', 'trusted', 'dating', 'true-love'] as const)[lit]!, bar: 100, lights: 4, earned: perks, perks, ties: [] }
}
/** Everything there is to learn has been met, so every button's there. */
export const MET = ['pass', 'bloom', 'glass', 'guard', 'part', 'second', 'other', 'lantern', 'ask', 'first', 'five', 'masks', 'swing', 'again', 'wary', 'low', 'blow', 'floored', 'guttered', 'ring', 'trouble', 'duo', 'storm', 'steel', 'tide', 'dream', 'flame', 'radiance', 'shade', 'frost', 'gale', 'thorn']

export function table(encounter: string, more: Partial<rpg.Order> = {}, { met = MET, lines = NO_LINES, art, picture, ...rest }: Partial<rpg.RpgState> & { lines?: Lines } & Pick<Table, 'art' | 'picture'> = {}) {
  // jsdom draws nothing, and nothing here looks at the pictures.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const box = document.body.appendChild(document.createElement('div')), played: string[] = [], reports: rpg.BattleReport[] = [], stage = new Flat(document.createElement('canvas')), alone = encounter === 'first'
  const heroes = (alone ? FIVE.slice(0, 1) : FIVE).map((id) => (alone ? rpg.aloneOf(id, SHEETS[id]) : rpg.fighterOf(id, SHEETS[id])))
  let root: Root = createRoot(box), left = 0
  let state = rpg.applyRpg({ ...rpg.startRpg(), met: [...met], ...rest }, { type: 'rpg/begin', order: { party: heroes.map((one) => one.id), bonds: [], encounter, seed: 5, heroes, panes: alone ? [] : ['dream', 'tide', 'thorn'], ...more } })
  const all = (selector: string) => [...box.querySelectorAll<HTMLButtonElement>(selector)]
  const at = {
    box, played, reports, stage, all, left: () => left, state: () => state, now: () => state.fight!.now,
    async draw() {
      const render = () => root.render(createElement(TableProvider, { value: { state, still: false, cast: CAST, lines, face: () => null, ...(art && { art }), ...(picture && { picture }), leave: () => { left++ },
        sound: { play: (name) => { played.push(name) }, music: () => undefined },
        send: (command) => { try { state = rpg.applyRpg(state, command) } catch (error) { return { ok: false, why: (error as Error).message } } render(); return { ok: true, state } } } satisfies Table }, state.fight ? createElement(Fight, { stage, more: false, onDone: (report) => { reports.push(report) } }) : null))
      await act(async () => render())
    },
    /** Puts the fight at a moment, as if it had been closed there: her turn, everybody well, and nobody down. */
    moment(turn: Who, change: (fight: rpg.Fight) => void = () => undefined) {
      const now = structuredClone(state.fight!.now)
      Object.assign(now, { turn, marked: turn, chain: { count: 0, held: [turn] }, again: false, offer: false, light: { now: now.light.most, most: now.light.most } })
      for (const one of now.heroes) Object.assign(one, { health: one.most.health, breath: one.most.breath, dazzled: false, guards: [], states: {} })
      for (const foe of now.foes) Object.assign(foe, { health: foe.most, dazzled: false, wary: false, swinging: false, states: {}, trouble: null })
      change(now); state = { ...state, fight: { ...state.fight!, now, moves: [{ do: 'draw' }] } }
    },
    find: (selector: string) => { const found = box.querySelector<HTMLButtonElement>(selector); if (!found) throw new Error(`Nothing at ${selector}`); return found },
    foe: (id: string) => at.find(`.hw-tag [data-foe='${id}']`), her: (id: Who) => at.find(`.hw-party [data-hero='${id}']`), command: (how: string) => at.find(`.hw-commands [data-do='${how}']`),
    has: (selector: string) => box.querySelector(selector) !== null,
    click: (button: HTMLElement) => act(async () => { button.click() }),
    /** A command, and whoever it's for. */
    async does(how: string, whom?: string) { await at.click(at.command(how)); if (whom && box.querySelector('[data-pick]')) await at.click(whom === 'lantern' ? at.find('button.hw-lantern') : box.querySelector<HTMLButtonElement>(`.hw-tag [data-foe='${whom}'], .hw-party [data-hero='${whom}']`)!) },
    async lantern(act: string) { await at.click(at.find('button.hw-lantern')); await at.click(at.find(`[data-act='${act}']`)) },
    says: () => box.querySelector('.hw-say, .hw-offer p')?.textContent ?? null, stamps: () => all('.hw-pop').map((one) => one.textContent),
    async close() { await act(async () => root.unmount()); root = createRoot(box) },
    async clear() { await act(async () => root.unmount()); box.remove() },
  }
  return at
}
