import { expect, it } from 'vitest'
import { plantTile, tillTile, waterTile } from '../fields/fields'
import { seedId } from '../goods/ids'
import { parseSave } from '../save/save'
import { parseEventJournal } from '../save/parse-event-journal'
import { bareTile, newLove, newRosterUma, newSave, type FarmSave } from '../save/v4'
import { checkBible, NIGHT_BEATS } from '../story/authored'
import { festivalsOf, noPack } from '../story/placeholders'
import { setFestivalPlan } from '../festivals/journal'
import { NO_BIRTHDAYS } from '../romance/days'
import { addGoods, goodCount } from '../save/warehouse'
import { visitBeats } from '../romance/long-game'
import { automaticFieldRows, automaticSeedOrder } from '../farm/farmhands'
import {
  editRegionalCrewPlan, estateVisitBlock, estateVisitOf, finishRegionalPlayPhase, houseRegionalSpouse, playRegionalFarmAction,
  movableTownStock, regionalFarm, skipRegionalDaytime, spendEstateVisit, startRegionalPlay, stayAtEstate,
} from './play'
import { regionalActionsLeft, regionalPhaseKey } from './turn'

it('returns exact exhibit stock to its supplying farm on replacement and expiry', () => {
  const original = { ...newSave('festival-valley', '2026-12-03T12:00:00Z'), calendar: { day: 19 } }
  const base = startRegionalPlay(original)
  const state = { ...base, edition: 'a'.repeat(64), farms: Object.fromEntries(Object.entries(base.farms).map(([town, farm]) =>
    [town, { ...farm, items: addGoods(farm.items, 'carrot', 2, 2) }])) }
  const days = { festivals: festivalsOf(noPack()), birthdays: NO_BIRTHDAYS }
  const pin = (save: FarmSave) => setFestivalPlan(save, { id: 'flower-show', day: 19, stock: [{ key: 'carrot@2', count: 1 }] }, days)
  const second = skipRegionalDaytime(state, regionalPhaseKey(state.turn), 'town-2')
  const reserved = playRegionalFarmAction(second, regionalPhaseKey(second.turn), 'town-2', pin)
  expect(reserved.save.eventJournal?.plan?.town).toBe('town-2')
  expect(parseEventJournal(JSON.parse(JSON.stringify(reserved.save.eventJournal)), 'eventJournal', new Set(), 19).plan?.town).toBe('town-2')
  expect(regionalFarm(reserved, 'town-1').eventJournal?.plan).toBeUndefined()
  expect(movableTownStock(regionalFarm(reserved, 'town-2'), 'carrot@2')).toBe(1)

  const third = skipRegionalDaytime(reserved, regionalPhaseKey(reserved.turn), 'town-5')
  const replaced = playRegionalFarmAction(third, regionalPhaseKey(third.turn), 'town-5', pin)
  expect(goodCount(regionalFarm(replaced, 'town-2').items, 'carrot')).toBe(2)
  expect(goodCount(regionalFarm(replaced, 'town-5').items, 'carrot')).toBe(1)
  const night = skipRegionalDaytime(replaced, regionalPhaseKey(replaced.turn), 'night')
  const morning = finishRegionalPlayPhase(night, regionalPhaseKey(night.turn))
  expect(morning.save.eventJournal?.plan).toBeUndefined()
  expect(goodCount(regionalFarm(morning, 'town-5').items, 'carrot')).toBe(2)
  expect(goodCount(regionalFarm(morning, 'town-1').items, 'carrot')).toBe(2)
})

it('plays the existing farm actions and ten earned night visits on the same regional date', () => {
  const id = '9900001'
  const original: FarmSave = {
    ...newSave('playtest', '2026-12-02T12:00:00Z'), calendar: { day: 2 },
    roster: { [id]: newRosterUma(1) }, love: { [id]: { ...newLove(), stage: 'spouse', wed: 1 } },
  }
  let state = houseRegionalSpouse(startRegionalPlay(original), id, { wing: 'wing-5', room: 1 })
  const plot = original.fields.plots[0]!.tiles.findIndex(tile => tile.ground === 'clear')
  const morning = regionalPhaseKey(state.turn)
  state = playRegionalFarmAction(state, morning, 'town-1', save => tillTile(save, plot))
  state = playRegionalFarmAction(state, morning, 'town-1', save => plantTile(save, plot, seedId('carrot')))
  expect(regionalActionsLeft(state.turn)).toBe(0)
  expect(() => playRegionalFarmAction(state, morning, 'town-1', save => waterTile(save, plot))).toThrow()
  expect(regionalFarm(state, 'town-2').fields.plots[0]!.tiles.every(tile => !tile.crop)).toBe(true)
  state = finishRegionalPlayPhase(state, morning)
  state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-1', save => waterTile(save, plot))
  expect(state.days['town-1']?.crew).toBeDefined()
  while (state.turn.phase !== 'night') state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn))
  expect(state.turn.day).toBe(2)
  expect(regionalActionsLeft(state.turn)).toBe(10)
  for (let i = 0; i < 10; i++) {
    const visit = estateVisitOf(state, id)!
    state = spendEstateVisit(state, regionalPhaseKey(state.turn), visit, i)
  }
  expect(estateVisitOf(state, id)).toBeNull()
  expect(state.save.longGame?.love[id]?.points).toBe(10)
  expect(state.save.longGame?.love[id]?.memories.length).toBeGreaterThan(0)
  expect(parseSave(JSON.parse(JSON.stringify(state.save))).longGame?.love[id]?.points).toBe(10)
  state = finishRegionalPlayPhase(stayAtEstate(state), regionalPhaseKey(state.turn))
  expect(state.save.calendar.day).toBe(3)
  expect(state.save.longGame?.love[id]?.points).toBe(11)
  expect(state.visitors).toEqual([])
  expect(regionalFarm(state, 'town-1').fields.plots[0]!.tiles[plot]?.crop).toBe('carrot')
})

it('starts one local seasonal row without touching another farm, and plans the next crew from anywhere', () => {
  const id = '9900001', other = '9900002'
  const base = newSave('valley-starter', '2026-12-09T12:00:00Z')
  const seed = { ...base, fields: { plots: [{ tiles: base.fields.plots[0]!.tiles.map(() => bareTile('clear')) }] },
    roster: { [id]: { ...newRosterUma(1), farmhand: 1, autoWork: true as const }, [other]: { ...newRosterUma(1), farmhand: 1 } },
  }
  const world = { ...startRegionalPlay(seed, { [id]: 'town-1', [other]: 'town-2' }), edition: 'invented' }
  expect(() => editRegionalCrewPlan(world, 'town-1', { worker: other, tasks: [] })).toThrow('assigned to this farm')
  const planned = editRegionalCrewPlan(world, 'town-2', { worker: other, tasks: [{ kind: 'forage', area: 'woods' }] })
  expect(planned.turn).toEqual(world.turn)
  expect(planned.save.gold).toBe(world.save.gold)
  const result = skipRegionalDaytime(planned, regionalPhaseKey(world.turn), 'night')
  const first = regionalFarm(result, 'town-1'), second = regionalFarm(result, 'town-2')
  expect(first.fields.plots[0]!.tiles.some(tile => tile.crop === 'carrot' && tile.watered)).toBe(true)
  expect(second.fields).toEqual(regionalFarm(world, 'town-2').fields)
  expect(second.today.crew?.jobs).toEqual(expect.arrayContaining([expect.objectContaining({ key: 'forage:woods', id: other })]))
})

it('expands the automatic field rows only on open land and stores crop policy on the selected farm', () => {
  const base = newSave('valley-field-policy', '2026-12-09T12:00:00Z')
  const ids = Array.from({ length: 16 }, (_, i) => String(9_900_001 + i))
  const seed = { ...base, gold: 600, roster: Object.fromEntries(ids.map(id => [id, { ...newRosterUma(1), farmhand: 1, autoWork: true as const }])),
    fields: { plots: [base.fields.plots[0]!, base.fields.plots[0]!, base.fields.plots[0]!] } }
  const world = { ...startRegionalPlay(seed, Object.fromEntries(ids.map(id => [id, 'town-1' as const]))), edition: 'invented' }
  expect(automaticFieldRows(regionalFarm(world, 'town-1')).size).toBe(3)
  const planned = editRegionalCrewPlan(world, 'town-1', { fieldPlan: { crop: 'carrot', grade: 1, harvestNext: false }, plot: 0, row: 0, season: 'spring' })
  expect(automaticFieldRows(regionalFarm(planned, 'town-1')).size).toBe(2)
  const capped = editRegionalCrewPlan(planned, 'town-1', { fieldsPolicy: { rows: 1, buySeeds: false } })
  const farm = regionalFarm(capped, 'town-1')
  expect(automaticFieldRows(farm).size).toBe(1)
  expect(automaticSeedOrder(farm, [...automaticFieldRows(farm).keys()][0]! * 8)).toBeUndefined()
  expect(regionalFarm(capped, 'town-2').farm.autoFields).toBeUndefined()
  expect(capped.turn).toEqual(world.turn)
  expect(capped.save.gold).toBe(world.save.gold)
  const remote = editRegionalCrewPlan(capped, 'town-2', { fieldPlan: { crop: 'carrot', grade: 1, harvestNext: false }, plot: 0, row: 0, season: 'spring' })
  expect(remote.turn).toEqual(capped.turn)
  expect(regionalFarm(remote, 'town-2').farm.fieldPlans?.['0:0:spring']?.crop).toBe('carrot')
  expect(regionalFarm(remote, 'town-1')).toEqual(farm)
  const paused = editRegionalCrewPlan(capped, 'town-1', { fieldsPolicy: { rows: 0, buySeeds: false } })
  expect(automaticFieldRows(regionalFarm(paused, 'town-1')).size).toBe(0)
  expect(regionalFarm(paused, 'town-1').farm.fieldPlans).toEqual(farm.farm.fieldPlans)
})

it('rotates validated solo night scripts and replays an earned variant after it retires', () => {
  const id = '9900001'
  const variants = ['a-quiet-start', 'b-another-night'].map(variant => ({ id: variant, kind: 'pajamas',
    beats: Object.fromEntries(NIGHT_BEATS.map(beat => [beat, [{ say: id, line: `${variant} · ${beat}`, emote: 'tender' }]])),
  }))
  const authored = checkBible({ nightVisits: { version: 1, variants } }, id, { umas: new Set([id]) })
  expect(authored.errors).toEqual([])
  const pack = { ...noPack(), bibles: new Map([[id, authored.value!]]) }
  const first = newSave('night-variant', '2026-12-09T12:00:00Z')
  const seed = { ...first, roster: { [id]: newRosterUma(1) }, love: { [id]: { ...newLove(), stage: 'spouse' as const, wed: 1 } } }
  const world = houseRegionalSpouse(startRegionalPlay(seed), id, { wing: 'wing-1', room: 1 })
  const night = skipRegionalDaytime(world, regionalPhaseKey(world.turn), 'night')
  const visit = estateVisitOf(night, id, pack)!
  expect(visit.variant).toBe('a-quiet-start')
  const next = spendEstateVisit(night, regionalPhaseKey(night.turn), visit, 0, pack)
  expect(estateVisitOf(next, id, pack)?.variant).toBe('b-another-night')
  expect(estateVisitBlock(next, id, pack, new Map())).toBeNull()
  const bible = authored.value!
  bible.nightVisits!.variants = bible.nightVisits!.variants.slice(1)
  expect(visitBeats(pack, next.visitors[0]!, true)[0]!.steps).toContainEqual(expect.objectContaining({ line: 'a-quiet-start · morning' }))
  const memory = parseSave(JSON.parse(JSON.stringify(next.save))).longGame?.love[id]?.memories[0]
  expect(memory?.variant).toBe('a-quiet-start')
  expect(memory?.script?.beats.morning[0]).toMatchObject({ line: 'a-quiet-start · morning' })

  const published = { ...pack, edition: 'a'.repeat(64) }
  const regionalVisit = estateVisitOf(night, id, published)!
  const regionalDone = spendEstateVisit(night, regionalPhaseKey(night.turn), regionalVisit, 0, published)
  const regionalMemory = parseSave(JSON.parse(JSON.stringify(regionalDone.save))).longGame?.love[id]?.memories[0]
  expect(regionalMemory).toMatchObject({ variant: 'b-another-night', storyEdition: published.edition })
  expect(regionalMemory?.script).toBeUndefined()
})
