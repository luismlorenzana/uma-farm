import { expect, it } from 'vitest'
import { plantTile, tillTile, waterTile } from '../fields/fields'
import { seedId } from '../goods/ids'
import { newRelationshipCredits } from '../romance/relationship-credits'
import { parseSave, parseSavePut } from '../save/save'
import { upgradeRoster } from '../save/upgrade-roster'
import { newLove, newRosterUma, newSave, pairKey, type SaveV9 } from '../save/v4'
import { estateVisitOf, finishRegionalPlayPhase, forecastRegionalNight, playRegionalFarmAction, regionalActionView, regionalFarm, sendRegionalStock, skipRegionalDaytime, spendEstateVisit, stayAtEstate } from './play'
import { encodeRegionalSave, migrateRegionalSave, openRegionalSave } from './snapshot'
import { REGION_TOWNS, regionalPhaseKey, townInPlay } from './turn'
import { addGoods } from '../save/warehouse'
import { farmRankOf } from '../farm/farm'
import { issueCredit, payCredit } from '../farm/credit'
import { introduce } from '../romance/meeting'
import { noPack } from '../story/placeholders'
import { worksOn } from '../town/town'

const AT = '2026-12-02T12:00:00Z'
const SPOUSE = '9900011'
const roundTrip = (save: SaveV9): SaveV9 => parseSavePut(JSON.parse(JSON.stringify({ baseRevision: 4, save }))).save as SaveV9

it('introduces a resident tied to someone in another town and round-trips the social receipt without moving farmhands', () => {
  const other = '9900003', newcomer = '9900004'
  const starting = newSave('cross-town-intro', AT)
  const legacy = upgradeRoster({ ...starting, roster: { [other]: { ...newRosterUma(1), farmhand: 1 } }, love: { [other]: newLove() } })
  const pack = { ...noPack(), cast: { version: 1 as const, umas: [{ characterId: newcomer, home: 'plaza' }] },
    ties: { ties: [{ a: other, b: newcomer, kind: 'friends' as const, strength: 2 as const }] } }
  const story = () => pack
  let state = openRegionalSave(migrateRegionalSave(legacy, { [other]: 'town-1', [newcomer]: 'town-2' }, 'a'.repeat(64)))
  state = skipRegionalDaytime(state, regionalPhaseKey(state.turn), 'town-2', story)
  const phase = regionalPhaseKey(state.turn)
  const view = regionalActionView(state, story)
  expect(worksOn(view, null, other)).toBe(false)
  const met = introduce({ ...view, today: { ...view.today, town: true } }, pack, newcomer)
  state = playRegionalFarmAction(state, phase, 'town-2', () => met)
  const key = pairKey(other, newcomer)
  const saved = roundTrip(encodeRegionalSave(state))
  expect(saved.region.turn.spent).toBe(1)
  expect(saved.region.days['town-2']?.bonds[key]).toBe(0)
  expect(saved.bonds[key]).toBe(50)
  expect(saved.roster[newcomer]?.joined).toBe(1)
  expect(regionalFarm(openRegionalSave(saved), 'town-2').roster[other]).toBeUndefined()
  const day = saved.region.days['town-2']!
  expect(() => parseSave({ ...saved, region: { ...saved.region, days: { ...saved.region.days,
    'town-2': { ...day, bonds: { [pairKey(newcomer, '9900005')]: 0 } },
  } } })).toThrow(/expected two roster ids/)
})

it('upgrades an established farm, resumes a different town, and saves all ten visits through the regular envelope', () => {
  const legacy = upgradeRoster({
    ...newSave('test-region', AT), gold: 18_400, calendar: { day: 12, start: 2 },
    farmer: { name: 'Robin' },
    diary: { shipped: { 'carrot': 70 }, milestones: [], records: {}, read: [], notes: [] },
    roster: { [SPOUSE]: { ...newRosterUma(1), farmhand: 1 } },
    love: { [SPOUSE]: { ...newLove(), stage: 'spouse', wed: 6, house: 0 } },
    memories: { [SPOUSE]: ['f1', 'f2'] }, arrivals: [SPOUSE],
  })
  const old = parseSave({ ...legacy, version: 8, relationshipCredits: newRelationshipCredits(2000) })
  const upgraded = roundTrip(migrateRegionalSave(old, { [SPOUSE]: 'town-1' }))
  expect(upgraded.account).toEqual(old.account)
  expect(upgraded).toMatchObject({
    farmer: old.farmer, calendar: old.calendar, gold: old.gold, roster: old.roster, love: old.love, memories: old.memories,
    items: old.items, diary: old.diary, relationshipCredits: old.relationshipCredits,
    region: { estate: { residents: { [SPOUSE]: { wing: 'wing-1', room: 1 } } } },
  })
  expect(upgraded.region.farms['town-1']).toBeUndefined()
  expect(migrateRegionalSave(upgraded, {})).toBe(upgraded)
  let state = openRegionalSave(upgraded)
  const next = () => { state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn)) }
  next()
  next()
  expect(townInPlay(state.turn)).toBe('town-2')
  const plot = regionalFarm(state, 'town-2').fields.plots[0]!.tiles.findIndex(tile => tile.ground === 'clear')
  const morning = regionalPhaseKey(state.turn)
  state = playRegionalFarmAction(state, morning, 'town-2', save => tillTile(save, plot))
  state = playRegionalFarmAction(state, morning, 'town-2', save => plantTile(save, plot, seedId('carrot')))
  state = openRegionalSave(roundTrip(encodeRegionalSave(state)))
  expect(state.turn).toMatchObject({ phase: 'morning', spent: 2, index: 1 })
  expect(() => playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-2', save => waterTile(save, plot))).toThrow()
  expect(regionalFarm(state, 'town-1').fields).toEqual(old.fields)
  next()
  state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-2', save => waterTile(save, plot))
  while (state.turn.phase !== 'night') next()
  for (let slot = 0; slot < 10; slot++) {
    const visit = estateVisitOf(state, SPOUSE)!
    state = spendEstateVisit(state, regionalPhaseKey(state.turn), visit, slot)
    if (slot === 5 || slot === 9) state = openRegionalSave(roundTrip(encodeRegionalSave(state)))
  }
  expect(state.visitors).toHaveLength(10)
  expect(state.save.longGame?.love[SPOUSE]?.points).toBe(10)
  expect(estateVisitOf(state, SPOUSE)).toBeNull()
  state = stayAtEstate(state)
  next()
  const tomorrow = roundTrip(encodeRegionalSave(state))
  expect(tomorrow.calendar.day).toBe(13)
  expect(tomorrow.region.visitors).toEqual([])
  expect(tomorrow.summary?.day).toBe(13)
  expect(tomorrow.longGame?.morning?.who).toEqual([SPOUSE])
  expect(tomorrow.longGame?.love[SPOUSE]?.points).toBe(11)
  expect(tomorrow.region.farms['town-2']?.fields.plots[0]?.tiles[plot]?.crop).toBe('carrot')
})

it('keeps earned valley history and requires each farm to earn its own rank on migration and reload', () => {
  const old = upgradeRoster(newSave('test-region-rank', AT))
  const milestones = [10000, 50000, 100000, 250000, 500000, 1000000].map(amount => 'shipped:' + amount)
  const legacy = { ...old, diary: { ...old.diary, milestones },
    farm: { ...old.farm, counts: { ...old.farm.counts, 'gold-shipped': 1000000 }, points: 10150 } }
  let state = openRegionalSave(roundTrip(migrateRegionalSave(legacy, {})))
  const origin = state.farms['town-2']!
  state = { ...state, farms: { ...state.farms, 'town-2': { ...origin,
    farm: { ...origin.farm, counts: { ...origin.farm.counts, 'gold-shipped': 10000 } },
  } } }
  const forecast = forecastRegionalNight(state)
  expect(state.save.calendar.day).toBe(1)
  while (state.turn.day === 1) state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn))
  state = openRegionalSave(roundTrip(encodeRegionalSave(state)))
  expect(state.save.diary.milestones).toEqual(milestones)
  expect(state.save.gold).toBe(forecast.gold)
  expect(regionalFarm(state, 'town-1').farm.points).toBe(10150)
  expect(regionalFarm(state, 'town-2').farm.points).toBe(125)
  expect(regionalFarm(state, 'town-2').diary.milestones).toEqual(['shipped:10000'])
  for (const town of REGION_TOWNS.slice(2)) {
    expect(farmRankOf(regionalFarm(state, town).farm.points)).toBe(1)
    expect(regionalFarm(state, town).diary.milestones).toEqual([])
  }
})

it('commits warehouse transfers atomically with exact stars and enforces the source pass and reserves', () => {
  const old = upgradeRoster(newSave('test-region-transfer', AT))
  const migrated = migrateRegionalSave({ ...old, items: addGoods(old.items, 'pine-plank', 3, 5),
    farm: { ...old.farm, reserves: { 'pine-plank': 2 } } }, {})
  const state = openRegionalSave(migrated)
  const phase = regionalPhaseKey(state.turn)
  expect(() => sendRegionalStock(state, phase, 'town-2', 'town-1', 'pine-plank@3', 1)).toThrow('source farm')
  expect(() => sendRegionalStock(state, phase, 'town-1', 'town-2', 'pine-plank@3', 4)).toThrow('unreserved stock')
  const sent = sendRegionalStock(state, phase, 'town-1', 'town-2', 'pine-plank@3', 3)
  const restored = openRegionalSave(roundTrip(encodeRegionalSave(sent)))
  expect(restored.turn).toEqual(state.turn)
  expect(restored.save.gold).toBe(state.save.gold)
  expect(regionalFarm(restored, 'town-1').items['pine-plank']).toEqual([0, 0, 2, 0, 0])
  expect(regionalFarm(restored, 'town-2').items['pine-plank']).toEqual([0, 0, 3, 0, 0])
  expect(() => sendRegionalStock(finishRegionalPlayPhase(state, phase), phase, 'town-1', 'town-2', 'pine-plank@3', 1)).toThrow('source farm')
})

it('opens and repays loans from different towns in one account and keeps the numbered ledger through reload', () => {
  const old = upgradeRoster(newSave('test-region-credit', AT))
  let state = openRegionalSave(migrateRegionalSave(old, {}))
  state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-1', farm => issueCredit(farm, 'First', 'gold', 5000, 0))
  for (let pass = 0; pass < 2; pass++) state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn))
  state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-2', farm => issueCredit(farm, 'Second', 'gold', 10000, 0))
  state = openRegionalSave(roundTrip(encodeRegionalSave(state)))
  expect(state.save.farm.loans.map(loan => loan.for)).toEqual(['credit:1', 'credit:2'])
  expect(state.save.farm.financeLog?.map(row => row.amount)).toEqual([5000, 10000])
  state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-2', farm => payCredit(farm, farm.farm.loans[0]!, 300, 'manual'))
  state = openRegionalSave(roundTrip(encodeRegionalSave(state)))
  expect(state.save.farm.loans[0]?.owed).toBe(5200)
  expect(state.save.farm.financeLog?.at(-1)?.amount).toBe(300)
  expect(regionalFarm(state, 'town-1').farm.loans).toEqual(state.save.farm.loans)
})

it('refuses cutover during a regular day and rejects a damaged regional save', () => {
  const legacy = upgradeRoster(newSave('test-region', AT))
  expect(() => migrateRegionalSave({ ...legacy, today: { ...legacy.today, actions: 1 } }, {})).toThrow('Finish this day')
  const save = migrateRegionalSave(legacy, {})
  expect(() => parseSave({ ...save, region: { ...save.region, turn: { ...save.region.turn, day: 2 } } })).toThrow('one shared date')
  expect(() => parseSave({ ...save, region: { ...save.region, farms: {} } })).toThrow('farms.town-2')
  const child = save.region.farms['town-2']!
  expect(() => parseSave({ ...save, region: { ...save.region, farms: {
    ...save.region.farms, 'town-2': { ...child, farm: { ...child.farm, loans: [] } },
  } } })).toThrow('loans belong to the shared account')
  expect(() => parseSave({ ...save, region: { ...save.region, turn: { ...save.region.turn, spent: 1 } } })).toThrow('work and actions')
})
