// docs/city.md, "The four steps" and "Never a trade" (docs/life.md): a save's first file is settled as the save begins, and nothing
// the desk, the council, a ribbon or the stores do ever moves a bond.
import { createRules, story } from '@luismlorenzana/uma-engine'
import { MAPS, STRANGER, type StoresState } from '@luismlorenzana/uma-life'
import { isCouncilDay, stepOf } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { cityOf, deskMatter, farmLife, type Town } from './projects'
import { upkeep } from './upkeep'

const rules = createRules('farm', [story, farmLife, upkeep])
function game() {
  let save = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0464', seed: 5, at: 0 })
  const send = (command: unknown) => { save = rules.send(save, command as never, 1) }
  const life = () => save.state['life'] as Town, stores = () => save.state['stores'] as StoresState
  const patch = (change: Partial<Town>) => { save = { ...save, state: { ...save.state, life: { ...life(), ...change } } } }
  return { send, life, stores, patch }
}
const area = MAPS.farm.areas[0]!.id

describe('a save\'s first file', () => {
  it('is settled as the save begins, and a woman reaching Friend that day doesn\'t change it', () => {
    const { life, patch } = game(), first = deskMatter(life())
    expect(cityOf(life()).deskOn).toEqual({ day: life().day, matter: first }); expect(first.kind).toBe('door')
    patch({ cast: { ana: { party: 1, area } }, bonds: { ana: { ...STRANGER, tier: 'friend' } } })
    expect(deskMatter(life())).toEqual(first)
  })
})

describe('never a trade', () => {
  it('leaves every bond as it was through the desk, the council, every ribbon and every stores command', () => {
    const { send, life, stores, patch } = game()
    patch({ cast: { ana: { party: 1, area }, bea: { party: 1, area } }, bonds: { ana: { ...STRANGER, tier: 'friend' }, bea: { ...STRANGER, tier: 'dating', bar: 40 } } })
    const still = (command: unknown) => {
      const before = life().bonds
      try { send(command) } catch { /* a refusal changes nothing either */ }
      expect(life().bonds, JSON.stringify(command)).toEqual(before)
    }
    still({ type: 'stores/order', order: 'bright' }); still({ type: 'stores/order', order: 'steady' }); still({ type: 'stores/buy', store: 'fuel' }); still({ type: 'stores/build', source: 'gardens' }); still({ type: 'stores/send', run: 'trade', who: ['a-city'] })
    for (let n = 0; n < 16; n++) {
      still({ type: 'life/desk', matter: 0, choice: n % 2 })
      if (isCouncilDay(life().day)) still({ type: 'life/council' })
      for (const one of cityOf(life()).projects) if (stepOf(one, life().day) === 'ribbon') still({ type: 'life/ribbon', project: one.id })
      still({ type: 'stores/gather' })
      for (const command of [{ type: 'life/turn' }, { type: 'life/turn' }, { type: 'life/evening', as: 'early', with: [] }, { type: 'life/turn' }]) send(command)
      if (life().morning) send({ type: 'life/morning-done' })
    }
    expect(cityOf(life()).projects.some((one) => one.step === 'open')).toBe(true); expect(stores().have.budget).toBeGreaterThanOrEqual(0)
  })
})
