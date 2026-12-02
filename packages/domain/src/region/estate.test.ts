import { expect, it } from 'vitest'
import { newLove, newRosterUma, type Love } from '../save/v4'
import { moveEstateResident, type Estate } from './estate'

it('moves a spouse between wings without changing a work assignment, and refuses an occupied room', () => {
  const spouse: Love = { ...newLove(), stage: 'spouse', wed: 2 }
  const save = {
    roster: { '99001': { ...newRosterUma(1), farmhand: 2 }, '99002': newRosterUma(1), '99003': newRosterUma(1) },
    love: { '99001': spouse, '99002': spouse, '99003': newLove() },
  }
  const estate: Estate = {
    capacity: { 'wing-1': 2, 'wing-2': 2, 'wing-3': 0, 'wing-4': 0, 'wing-5': 2 },
    residents: { '99001': { wing: 'wing-1', room: 1 }, '99002': { wing: 'wing-2', room: 1 } },
  }
  const moved = moveEstateResident(save, estate, '99001', { wing: 'wing-5', room: 2 })
  expect(moved.residents['99001']).toEqual({ wing: 'wing-5', room: 2 })
  expect(save.roster['99001'].farmhand).toBe(2)
  expect(moveEstateResident(save, moved, '99002', { wing: 'wing-1', room: 1 }).residents['99002']?.wing).toBe('wing-1')
  expect(() => moveEstateResident(save, moved, '99001', { wing: 'wing-2', room: 1 })).toThrow('occupied')
  expect(() => moveEstateResident(save, moved, '99003', { wing: 'wing-5', room: 1 })).toThrow('spouse')
})
