import { expect, it } from 'vitest'
import { plantTile, tillTile, waterTile } from '../fields/fields'
import { seedId } from '../goods/ids'
import { parseSave } from '../save/save'
import { newLove, newRosterUma, newSave, type FarmSave } from '../save/v4'
import {
  estateVisitOf, finishRegionalPlayPhase, houseRegionalSpouse, playRegionalFarmAction,
  regionalFarm, spendEstateVisit, startRegionalPlay,
} from './play'
import { regionalActionsLeft, regionalPhaseKey } from './turn'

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
  state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn))
  expect(state.save.calendar.day).toBe(3)
  expect(state.visitors).toEqual([])
  expect(regionalFarm(state, 'town-1').fields.plots[0]!.tiles[plot]?.crop).toBe('carrot')
})
