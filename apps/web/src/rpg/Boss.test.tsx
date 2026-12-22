import { rpg } from '@farm/domain'
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { CAST, heroSpec } from './cast'
import { Evening, type Tonight } from './Evening'
import { HostProvider, type Host } from './host'
import { Page } from './Page'
import { SILENT } from './sound'
import { id, table } from './testing'

let at: ReturnType<typeof table>
afterEach(() => at?.clear())
const love = (who: string): rpg.BondView[] => [{ heroine: id(who), tier: 'true-love', bar: 100, perks: { friend: true, trusted: true, dating: true, trueLove: true } }]

it('turns an evening into what your bonds do at night', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const box = document.createElement('div'), root = createRoot(box), onDone = vi.fn<(tonight: Tonight) => void>()
  await act(async () => root.render(createElement(HostProvider, { value: { state: rpg.startRpg(), send: () => ({ ok: false, why: '' }), muted: true, mute: () => undefined, still: true, turned: false, sound: SILENT } satisfies Host }, createElement(Evening, { onDone }))))
  const lit = (n: number) => onDone.mock.calls[n]![0].bonds.map(bond => Object.values(bond.perks).filter(Boolean).length)
  for (const text of ['You worked late', 'Supper for six', 'Bryony']) await act(async () => { [...box.querySelectorAll('button')].find(one => one.textContent!.startsWith(text))!.click() })
  expect(onDone.mock.calls[0]![0]).toEqual({ bonds: [], noticed: true })
  expect(lit(1)).toEqual(CAST.map(() => 2))
  expect(lit(2)).toEqual(CAST.map(one => (one.name === 'Bryony' ? 4 : 1)))
  await act(async () => root.unmount())
})

it('hears her out, and turns her down', async () => {
  at = table('masks'); at.moment('tansy', fight => { fight.deal = 1 }); await at.draw()
  // Reopened in the middle of an offer, she's already leaning in.
  expect(at.stage.lean).toHaveBeenCalledWith('herald')
  expect(at.box.textContent).toContain('I\'d only want the glass')
  expect(at.all('.hw-deal button')).toHaveLength(2)
  await at.click(at.named('It isn\'t for sale'))
  expect(at.now().deal).toBeNull(); expect(at.box.querySelector('.hw-deal')).toBeNull()
})

it('says what you noticed by day, only when you did', async () => {
  at = table('masks', { noticed: true }); at.moment('tansy', fight => { fight.deal = 1; fight.round = 2 }); await at.draw()
  const before = at.now().foes[0]!.health
  await at.click(at.named('You lost a glove'))
  expect(at.now().foes[0]!.health).toBeLessThan(before)
  // She answers on screen, since nothing's said out loud.
  expect(at.box.querySelector('.hw-say')!.textContent).toBe('Who told you about that?')
})

it('blooms with you once her ring\'s full, and then the ring\'s empty', async () => {
  at = table('masks', { bonds: love('tansy') }); at.moment('tansy'); await at.draw()
  expect(() => at.named('Duo Bloom')).toThrow()
  await at.close(); at.moment('tansy', fight => { fight.heroes.find(one => one.id === id('tansy'))!.ring = 100 }); await at.draw()
  await at.click(at.named('Duo Bloom')); if (at.box.querySelector('[data-pick=foe]')) await at.click(at.named('Herald'))
  expect(at.now().moments).toContainEqual({ kind: 'duo-bloom', by: id('tansy') })
  expect(at.now().heroes.find(one => one.id === id('tansy'))!.did.duo).toBe(true)
  expect(() => at.named('Duo Bloom')).toThrow()
})

it('marks whoever the lightning\'s coming for, and nobody when it isn\'t', async () => {
  at = table('masks'); at.moment('linnet', fight => { fight.foes[0]!.bolt = true; fight.marked = id('sorrel') }); await at.draw()
  expect(at.all('.hw-marked')).toHaveLength(1); expect(at.named('Sorrel').querySelector('.hw-marked')).not.toBeNull()
  await at.close(); at.moment('linnet', fight => { fight.foes[0]!.bolt = false }); await at.draw()
  expect(at.all('.hw-marked')).toHaveLength(0)
})

it('offers the mask you\'d reached after a loss, or the start', async () => {
  at = table('masks'); at.moment('tansy', fight => { fight.over = 'lost'; fight.foes[0]!.mask = 1 }); await at.draw()
  expect(at.all('.hw-card button').map(one => one.textContent)).toEqual(['From her second mask', 'Start over'])
  await at.click(at.named('Start over'))
  expect(at.now()).toMatchObject({ over: null, round: 1 }); expect(at.box.querySelector('.hw-card')).toBeNull()
})

it('turns a petal over on her page, and takes it down with her', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  const box = document.createElement('div'), root = createRoot(box); let state = rpg.startRpg()
  const render = () => root.render(createElement(HostProvider, { value: { state, send: command => { state = rpg.applyRpg(state, command); render(); return { ok: true, state } }, muted: true, mute: () => undefined, still: true, turned: false, sound: SILENT } satisfies Host }, createElement(Page, { onDone: () => undefined })))
  await act(async () => render())
  const press = (text: string) => act(async () => { [...box.querySelectorAll('button')].find(one => (one.getAttribute('aria-label') ?? one.textContent)!.startsWith(text))!.click() })
  await press('Linnet'); expect(box.textContent).toContain('Whoever she covers gets 6 Breath')
  await press('All of you'); expect(state.petals).toEqual({ 'stand-in-linnet': [0, 1] })
  expect([...box.querySelectorAll('[aria-pressed=true] b')].map(one => one.textContent)).toEqual(['Right through', 'All of you'])
  expect(heroSpec(CAST[3]!, false, state.petals!['stand-in-linnet']).petals).toEqual(['through', 'wall'])
  expect(heroSpec(CAST[3]!, true, state.petals!['stand-in-linnet']).petals).toBeUndefined()
  await act(async () => root.unmount())
})
it('says whose rule it was when a flourish does something', async () => {
  at = table('five'); at.moment('tansy', fight => { fight.foes[0]!.health = 1; fight.line = [id('sorrel')] }); await at.draw()
  await at.click(at.named('Strike')); await at.click(at.named('Lost umbrella'))
  expect(at.now()).toMatchObject({ again: true, turn: id('tansy') }); expect([...at.box.querySelectorAll('.hw-pop')].map(one => one.textContent)).toContain('And another!')
})
