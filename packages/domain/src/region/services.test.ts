import { expect, it } from 'vitest'
import { goToTown } from '../farm/actions'
import { discoverOutput } from '../goods/discovery'
import { finishPlay, kitchenBase, menuLine, startKitchenPlay } from '../kitchen/kitchen'
import { knowsRecipe } from '../kitchen/recipes'
import { upgradeRoster } from '../save/upgrade-roster'
import { newLove, newRosterUma, newSave } from '../save/v4'
import { addGoods, goodCount } from '../save/warehouse'
import { noPack } from '../story/placeholders'
import { acceptRequest, CAFE_TUTORIAL, deliverRequest, learnTroutGrill, requestCards, TROUT_GRILL } from '../town/requests'
import { finishRegionalPlayPhase, playRegionalFarmAction, regionalFarm } from './play'
import { encodeRegionalSave, migrateRegionalSave, openRegionalSave } from './snapshot'
import { REGION_TOWNS, regionalPhaseKey, townInPlay } from './turn'

it('teaches, cooks, delivers and pays for an order on one farm without using another farm’s stock', () => {
  const ids = Array.from({ length: 5 }, (_, index) => String(9950201 + index))
  const pack = { ...noPack(), town: { professions: [{
    id: 'cook', name: 'Cook', at: 'cafe', off: 'sunday' as const, partners: [ids[0]!, ids[1]!] as const,
  }] } }
  const legacy = upgradeRoster({
    ...newSave('regional-services', '2026-12-02T12:00:00Z'),
    roster: Object.fromEntries(ids.map(id => [id, newRosterUma(1)])),
    love: Object.fromEntries(ids.map(id => [id, newLove()])),
  })
  let state = openRegionalSave(migrateRegionalSave(legacy, Object.fromEntries(ids.map(id => [id, 'town-2']))))
  const next = () => { state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), () => pack) }
  const act = (rule: Parameters<typeof playRegionalFarmAction>[3]) => {
    state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-2', rule)
  }
  next()
  next()
  act(save => {
    const kitchen = discoverOutput({ ...save, buildings: { ...save.buildings, kitchen: 1 } }, 'trout')
    const items = addGoods(addGoods(kitchen.items, 'trout', 1, 12), 'basil', 1, 12)
    return { ...kitchen, items }
  })
  act(save => learnTroutGrill(goToTown(save), true))
  act(save => acceptRequest(save, pack, 'food', CAFE_TUTORIAL))
  act(save => startKitchenPlay(save, [menuLine(save, TROUT_GRILL, kitchenBase(save))], null, pack))
  state = openRegionalSave(encodeRegionalSave(state))
  act(save => finishPlay(save, null, { story: pack }).save)
  expect(goodCount(regionalFarm(state, 'town-2').items, TROUT_GRILL)).toBeGreaterThan(0)
  act(save => deliverRequest(save, pack, 'food', CAFE_TUTORIAL))
  const held = regionalFarm(state, 'town-2')
  const payment = held.farm.requests!.pending
  expect(payment).toBeGreaterThan(0)
  expect(requestCards(held, pack)[0]).toMatchObject({ status: 'delivered', worker: ids[0] })
  expect(state.turn.spent).toBe(2)
  expect(knowsRecipe(regionalFarm(state, 'town-1'), TROUT_GRILL)).toBe(false)
  expect(regionalFarm(state, 'town-1').items).toEqual(legacy.items)
  while (state.turn.phase !== 'night') next()
  next()
  const saved = encodeRegionalSave(state)
  expect(saved.calendar.day).toBe(2)
  expect(saved.region.farms['town-2']!.farm.requests!.pending).toBe(0)
  expect(saved.farm.accounts?.at(-1)).toMatchObject({ townOrders: payment, shipping: 0 })
})

it('runs the Library, Kitchen and Café in every town with unattended service counters', () => {
  const residents = Object.fromEntries(REGION_TOWNS.flatMap((town, sector) => Array.from({ length: 10 }, (_, slot) =>
    [String(9950301 + sector * 10 + slot), town] as const)))
  const legacy = upgradeRoster({
    ...newSave('regional-counters', '2026-12-03T00:00:00Z'), gold: 30_000,
    roster: Object.fromEntries(Object.keys(residents).map(id => [id, newRosterUma(1)])),
    love: Object.fromEntries(Object.keys(residents).map(id => [id, newLove()])),
  })
  const pack = { ...noPack(), town: { professions: [{
    id: 'cook', name: 'Cook', at: 'cafe', off: 'sunday' as const, partners: [null, null] as const,
  }] } }
  let play = openRegionalSave(migrateRegionalSave(legacy, residents))
  const advance = () => { play = finishRegionalPlayPhase(play, regionalPhaseKey(play.turn), () => pack) }
  let payment = 0
  for (const town of play.turn.towns) {
    expect(townInPlay(play.turn)).toBe(town)
    const act = (action: Parameters<typeof playRegionalFarmAction>[3]) => {
      play = playRegionalFarmAction(play, regionalPhaseKey(play.turn), town, action)
    }
    act(save => {
      const stocked = discoverOutput({ ...save, buildings: { ...save.buildings, kitchen: 1 } }, 'trout')
      return { ...stocked, items: addGoods(addGoods(stocked.items, 'trout', 1, 12), 'basil', 1, 12) }
    })
    act(save => learnTroutGrill(goToTown(save), true))
    act(save => acceptRequest(save, pack, 'food', CAFE_TUTORIAL))
    act(save => startKitchenPlay(save, [menuLine(save, TROUT_GRILL, kitchenBase(save))], null, pack))
    act(save => finishPlay(save, null, { story: pack }).save)
    act(save => deliverRequest(save, pack, 'food', CAFE_TUTORIAL))
    const account = regionalFarm(play, town).farm.requests
    expect(account?.pending).toBeGreaterThan(0)
    payment += account?.pending ?? 0
    advance()
    advance()
  }
  expect(play.turn.phase).toBe('night')
  advance()
  expect(play.turn.day).toBe(2)
  expect(play.save.farm.accounts?.at(-1)?.townOrders).toBe(payment)
})
