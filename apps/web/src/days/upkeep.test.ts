// docs/city.md, "Upkeep: power, lantern fuel and the budget". The city's stores beside Life in the real game's modules: they settle on
// Life's new day by the dial, and a district the grid can't keep lit closes its afternoon visits.
import { createRules, story, type World } from '@luismlorenzana/uma-engine'
import { MAPS, STRANGER, type StoresState } from '@luismlorenzana/uma-life'
import { rpg } from '@farm/rules/battle'
import { UPKEEP } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { farmLife, quarterNow, type Town } from './projects'
import { upkeep } from './upkeep'

describe('the city\'s upkeep in the game', () => {
  it('settles at Life\'s new day by the dial, and turning the dial changes the next day\'s', () => {
    const rules = createRules('farm', [story, farmLife, upkeep, rpg])
    let save = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0011', seed: 1, at: 0 })
    const send = (command: unknown) => { save = rules.send(save, command as never, 1) }
    const stores = () => save.state['stores'] as StoresState
    expect(stores().have).toEqual({ power: 20, fuel: 12, budget: 30 })
    const day = () => { for (const command of [{ type: 'life/turn' }, { type: 'life/turn' }, { type: 'life/evening', as: 'early', with: [] }, { type: 'life/turn' }]) send(command); if ((save.state['life'] as Town).morning) send({ type: 'life/morning-done' }) }
    day()
    expect(stores().have).toEqual({ power: 19, fuel: 11, budget: 33 }); expect(stores().last?.changed).toEqual(UPKEEP.orders.steady)
    send({ type: 'stores/order', order: 'bright' }); day()
    expect(stores().have).toEqual({ power: 21, fuel: 13, budget: 29 })
  })
  it('closes the afternoon\'s visits in a district the grid can\'t keep lit, and only in the afternoon', () => {
    const ids = ['one'], area = MAPS.farm.areas[0]!.id
    const state = { ...farmLife.start({ game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World), cast: { one: { party: 1, area } }, bonds: { one: { ...STRANGER, tier: 'friend' as const } }, part: 'second' as const } as Town
    const dark = { have: { power: 0, fuel: 5, budget: 5 }, short: { power: 1 } }
    const world = (stores: unknown) => ({ game: 'farm', random: () => () => .32, read: (id: string) => (id === 'stores' ? stores : undefined) }) as unknown as World
    const quarter = quarterNow(state, 'one')!
    const lowest = { ...state, city: { standing: { market: 5, hill: 5, river: 5, works: 5, shore: 5, [quarter]: 0 }, projects: [], brought: [] } } as Town
    expect(() => farmLife.apply(lowest, { type: 'life/visit', with: ids, as: 'talk' } as never, world(dark))).toThrow('lights are down')
    expect(() => farmLife.apply(lowest, { type: 'life/visit', with: ids, as: 'talk' } as never, world({ ...dark, short: {} }))).not.toThrow('lights are down')
    expect(() => farmLife.apply({ ...lowest, part: 'first' }, { type: 'life/visit', with: ids, as: 'talk' } as never, world(dark))).not.toThrow('lights are down')
  })
})
