import * as rpg from '@farm/rules/battle'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { Charm, HowSheFights } from './HerBattle'
import { WORDS } from './words'

it('says how she fights, and turns a petal over only at home', async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const box = document.createElement('div'), root = createRoot(box), sheet: rpg.HeroineSheet = { element: 'radiance', style: 'blade', part: 'guard', habit: 'cover', flourish: 'feeds' }
  let state = rpg.applyRpg({ ...rpg.startRpg(), downs: { her: 4 } }, { type: 'rpg/petal', who: 'her', petals: [] }), away = false
  const draw = () => act(async () => root.render(<HowSheFights sheet={sheet} up={rpg.petalsUp(state, 'her')} away={away} onTurn={(petals) => { state = rpg.applyRpg(state, { type: 'rpg/petal', who: 'her', petals }) }} />))
  await draw(); expect(box.textContent).toContain('Whoever she covers gets 6 Breath'); expect(box.textContent).toContain('covering somebody'); expect(box.textContent).toContain('After nine nights')
  const up = () => [...box.querySelectorAll('[aria-pressed=true] b')].map((one) => one.textContent), button = (text: string) => [...box.querySelectorAll('button')].find((one) => one.textContent!.startsWith(text))!
  expect(up()).toEqual(['Easy does it', 'Try me']); await act(async () => button('Quietly').click()); await draw(); expect(up()).toEqual(['Easy does it', 'Quietly'])
  expect(rpg.readyFor(state, 'her', sheet).petals).toEqual(['thrift', 'hushed'])
  away = true; await draw(); expect(button('Try me').disabled).toBe(true)
  await act(async () => root.unmount())
})

it('puts your keepsakes in her charm, as many as it holds, only at home (docs/night.md)', async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const box = document.createElement('div'), root = createRoot(box)
  let state: rpg.RpgState = { ...rpg.startRpg(), keepsakes: ['quick', 'gift', 'clings'] }, away = false
  const draw = () => act(async () => root.render(<Charm have={state.keepsakes ?? []} hers={state.charms?.['her'] ?? []} holds={rpg.charmHolds(state)} away={away} onChange={(keepsakes) => { state = rpg.applyRpg(state, { type: 'rpg/charm', who: 'her', keepsakes }) }} />))
  const tap = async (one: string) => { await act(async () => box.querySelector<HTMLButtonElement>(`[data-keepsake=${one}]`)!.click()); await draw() }
  await draw(); expect(box.textContent).toContain('0 of 2')
  await tap('quick'); await tap('clings'); expect(state.charms).toEqual({ her: ['quick', 'clings'] })
  expect(box.querySelector<HTMLButtonElement>('[data-keepsake=gift]')!.disabled).toBe(true)
  await tap('quick'); expect(state.charms).toEqual({ her: ['clings'] })
  away = true; await draw(); expect(box.querySelector<HTMLButtonElement>('[data-keepsake=clings]')!.disabled).toBe(true)
  await act(async () => root.render(<Charm have={[]} hers={[]} holds={2} away={false} onChange={() => undefined} />)); expect(box.textContent).toContain('Nothing for her charm yet')
  await act(async () => root.unmount())
})

it('has a word for everything the rules can say', () => {
  for (const keepsake of rpg.KEEPSAKES) { expect(WORDS.keepsake[keepsake]).toBeTruthy(); expect(WORDS.keepsakeAbout[keepsake]).toBeTruthy() }
  for (const flourish of Object.values(rpg.FLOURISHES).flat()) expect(WORDS.flourish[flourish][1]).toMatch(/\.$/)
  for (const petal of Object.values(rpg.PETALS).flat()) expect(WORDS.petal[petal]).toHaveLength(2)
  for (const habit of rpg.HABITS) expect(WORDS.page.habit[habit]).toBeTruthy()
  for (const coven of rpg.ELEMENTS) expect(WORDS.says[coven as keyof typeof WORDS.says]).toBeTruthy()
  // What's stamped on somebody has to fit over her.
  for (const [name] of Object.values(WORDS.flourish)) expect(name.length).toBeLessThan(20)
})
