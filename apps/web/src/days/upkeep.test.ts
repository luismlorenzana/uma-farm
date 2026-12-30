// docs/city.md, "Upkeep: power, lantern fuel and the budget" and "Gathering". The city's stores beside Life in the real game's modules:
// they settle on Life's new day by the dial, a district the grid can't keep lit closes its afternoon visits, and the city's other rules
// pay into and draw on them: a ribbon, an evening's shift, a meal from the garden menu, what the Hollow gives back.
import { createRules, story, type World } from '@luismlorenzana/uma-engine'
import { MAPS, STRANGER, type StoresState } from '@luismlorenzana/uma-life'
import { rpg } from '@farm/rules/battle'
import { GATHER, ribbonCost, UPKEEP, type Project } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { cityOf, farmLife, quarterNow, type Town } from './projects'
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
    expect(stores().have).toEqual({ power: 19, fuel: 11, budget: 32 }); expect(stores().last?.changed).toEqual(UPKEEP.orders.steady)
    send({ type: 'stores/order', order: 'bright' }); day()
    expect(stores().have).toEqual({ power: 21, fuel: 13, budget: 28 })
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

describe('gathering in the game (docs/city.md, "Gathering")', () => {
  it('works an evening\'s shift with her, supper after: her evening, the budget\'s pay and the quarter\'s standing', () => {
    const area = MAPS.farm.areas[0]!.id
    const start = { ...farmLife.start({ game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World), cast: { one: { party: 1, area } }, bonds: { one: { ...STRANGER, tier: 'friend' as const } } } as Town
    const world = { game: 'farm', random: () => () => .32, read: (id: string) => (id === 'stores' ? { have: { budget: 30 }, short: {}, open: {} } : undefined) } as unknown as World
    const shift = { type: 'life/shift', quarter: 'market', with: 'one' } as never
    expect(() => farmLife.apply(start, shift, world)).toThrow('evening')
    const evening = { ...start, part: 'evening' as const }, worked = farmLife.apply(evening, shift, world)
    expect(worked.state.evening).toMatchObject({ as: 'supper', with: ['one'] }); expect(worked.state.bonds.one!.bar).toBeGreaterThan(evening.bonds.one!.bar)
    expect(cityOf(worked.state).standing.market).toBe(cityOf(evening).standing.market + GATHER.shift.standing)
    expect(worked.events).toContainEqual({ type: 'farm/stores', add: { budget: GATHER.shift.budget } })
    expect(() => farmLife.apply(worked.state, shift, world)).toThrow('taken'); expect(() => farmLife.apply(worked.state, { type: 'life/evening', as: 'early', with: [] } as never, world)).toThrow()
  })
  it('pays a ribbon from the budget, refuses it when the budget can\'t, and sets the shops up with her first', () => {
    const project: Project = { id: 'hers/one', quarter: 'market', her: 'one', kind: 'shop', step: 'build', since: -99 }
    const state = { ...farmLife.start({ game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World), city: { standing: { market: 5, hill: 5, river: 5, works: 5, shore: 5 }, projects: [project], brought: ['one'] } } as Town
    const world = (budget: number) => ({ game: 'farm', random: () => () => .32, read: (id: string) => (id === 'stores' ? { have: { budget }, short: {}, open: {} } : undefined) }) as unknown as World
    expect(() => farmLife.apply(state, { type: 'life/ribbon', project: project.id } as never, world(ribbonCost(project) - 1))).toThrow('budget')
    expect(farmLife.apply(state, { type: 'life/ribbon', project: project.id } as never, world(ribbonCost(project))).events).toEqual([{ type: 'farm/stores', spend: { budget: ribbonCost(project) }, open: 'shops' }])
  })
  it('serves the garden menu at a meal with her once the gardens have stocked the café, and sends a supper more down tonight', () => {
    const area = MAPS.farm.areas[0]!.id
    const state = { ...farmLife.start({ game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World), cast: { one: { party: 1, area } }, bonds: { one: { ...STRANGER, tier: 'friend' as const } } } as Town
    const world = (crop: number) => ({ game: 'farm', random: () => () => .32, read: (id: string) => (id === 'stores' ? { have: {}, short: {}, open: { gardens: { budget: crop } } } : undefined) }) as unknown as World
    const meal = { type: 'life/visit', with: ['one'], as: 'eat' } as never
    const served = farmLife.apply(state, meal, world(GATHER.menu.crop))
    expect(served.state.menu).toBe(state.day); expect(served.events).toContainEqual({ type: 'farm/stores', draw: { source: 'gardens', amounts: { budget: GATHER.menu.crop } } })
    expect(farmLife.apply(state, meal, world(GATHER.menu.crop - 1)).state.menu).toBeUndefined()
  })
  it('turns what the Hollow gives back into lamp fuel for the city', () => {
    const world = { game: 'farm', random: () => () => .32, read: (id: string) => (id === 'life' ? { day: 3, seed: 1 } : undefined) } as unknown as World
    const back = rpg.apply({ ...rpg.start({} as never), back: [{ id: 'comb', by: 'one', day: 2 }] } as never, { type: 'rpg/return', id: 'comb' } as never, world)
    expect(back.events).toContainEqual({ type: 'farm/stores', add: { fuel: GATHER.back.fuel } })
  })
})
