import { expect, it } from 'vitest'
import { plantTile, tillTile, waterTile } from '../fields/fields'
import { seedId } from '../goods/ids'
import { newRelationshipCredits } from '../romance/relationship-credits'
import { parseSave, parseSavePut } from '../save/save'
import { upgradeRoster } from '../save/upgrade-roster'
import { newLove, newRosterUma, newSave, type SaveV9 } from '../save/v4'
import { estateVisitOf, finishRegionalPlayPhase, playRegionalFarmAction, regionalFarm, spendEstateVisit } from './play'
import { encodeRegionalSave, migrateRegionalSave, openRegionalSave } from './snapshot'
import { regionalPhaseKey, townInPlay } from './turn'

const AT = '2026-12-02T12:00:00Z'
const SPOUSE = '9900011'
const roundTrip = (save: SaveV9): SaveV9 => parseSavePut(JSON.parse(JSON.stringify({ baseRevision: 4, save }))).save as SaveV9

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
  next()
  const tomorrow = roundTrip(encodeRegionalSave(state))
  expect(tomorrow.calendar.day).toBe(13)
  expect(tomorrow.region.visitors).toEqual([])
  expect(tomorrow.region.farms['town-2']?.fields.plots[0]?.tiles[plot]?.crop).toBe('carrot')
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
