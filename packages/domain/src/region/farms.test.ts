import { expect, it } from 'vitest'
import { newSave } from '../save/v4'
import { addGoods } from '../save/warehouse'
import { startTownFarms, transferTownStock, withTownFarm } from './farms'

it('keeps the original farm intact, shares the account and transfers exact stock between farms', () => {
  const fresh = newSave('farmer', '2026-12-02T12:00:00.000Z')
  const save = {
    ...fresh, calendar: { day: 19 }, gold: 3210, items: addGoods(fresh.items, 'carrot', 4, 3),
    farm: { ...fresh.farm, points: 150 },
  }
  const farms = startTownFarms(save, ['town-1', 'town-2'])
  expect(withTownFarm(save, farms['town-1']!)).toEqual(save)
  const other = withTownFarm(save, farms['town-2']!)
  expect(other.calendar.day).toBe(19)
  expect(other.gold).toBe(3210)
  expect(other.farm.points).toBe(0)
  expect(other.items.carrot).toBeUndefined()
  const moved = transferTownStock(farms, 'town-1', 'town-2', 'carrot@4', 2)
  expect(moved['town-1']?.items.carrot?.[3]).toBe(1)
  expect(moved['town-2']?.items.carrot?.[3]).toBe(2)
  expect(() => transferTownStock(moved, 'town-1', 'town-2', 'carrot@4', 2)).toThrow()
  expect(farms['town-1']?.items.carrot?.[3]).toBe(3)
})
