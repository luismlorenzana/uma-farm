// Your glass, beside the workbench (docs/rpg/definition.md, HR18): the panes you'll carry, up to what the lantern holds, and two melted
// into a third at the Lantern House. Each choice sends the rules' own command, and the rules say yes or no.
import * as rpg from '@farm/rules/battle'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { InTheCity } from './City'
import { Glass } from './Pages'
import { WORDS } from './words'

let root: Root | undefined, mine: rpg.RpgState, sent: rpg.RpgCommand[] = []
const inTheCity = (): InTheCity => ({ state: (id: string) => (id === 'rpg' ? mine : undefined), send: (command: rpg.RpgCommand) => { sent.push(command); try { mine = rpg.applyRpg(mine, command); return { ok: true } } catch (e) { return { ok: false, reason: (e as Error).message } } } }) as unknown as InTheCity
const mount = async (at = 'house' as const) => { document.body.innerHTML = '<div id="root"></div>'; root = createRoot(document.getElementById('root')!); await act(async () => root!.render(<Glass it={inTheCity()} at={at} onClose={() => undefined} />)) }
const button = (selector: string) => document.querySelector<HTMLButtonElement>(selector)!
const press = async (selector: string) => { await act(async () => button(selector).click()) }
beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); mine = { ...rpg.startRpg(), glass: ['flame', 'tide', 'dream', 'gale'] }; sent = [] })
afterEach(async () => { await act(async () => root?.unmount()); vi.unstubAllGlobals() })

it('chooses three of four panes to carry, as many as the lantern holds, and sends them', async () => {
  await mount()
  expect(rpg.holds(rpg.rankOf(mine))).toBe(3); expect(document.body.textContent).toContain(WORDS.glass.itself)
  for (const pane of ['gale', 'dream', 'flame']) await press(`[data-pane="${pane}"]`)
  expect(button('[data-pane="tide"]').disabled).toBe(true)
  await press('[data-do=hold]')
  expect(sent).toEqual([{ type: 'rpg/hold', panes: ['gale', 'dream', 'flame'] }]); expect(mine.held).toEqual(['gale', 'dream', 'flame'])
  expect(document.querySelector('[role=status]')!.textContent).toContain('Carrying')
})

it('melts two into a third, the first one\'s colour cut the way you choose, at the Lantern House', async () => {
  await mount()
  await press('[data-melt="tide"]'); await press('[data-melt="gale"]'); await press('[data-cut="ward"]'); await press('[data-do=melt]')
  expect(sent).toEqual([{ type: 'rpg/melt', of: ['tide', 'gale'], cut: 'ward', at: 'house' }])
  expect(mine.glass).toEqual(['flame', 'dream', 'tide-ward'])
})

it('never offers her own pane for melting', async () => {
  mine = { ...mine, glass: [...mine.glass, 'storm-hers-spite'] }
  await mount()
  expect(document.querySelector('[data-pane="storm-hers-spite"]')).not.toBeNull(); expect(document.querySelector('[data-melt="storm-hers-spite"]')).toBeNull()
})
