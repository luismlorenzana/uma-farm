import { SaveRuleError } from '../save/rules'
import type { FarmSave } from '../save/v4'

export const ESTATE_WINGS = ['wing-1', 'wing-2', 'wing-3', 'wing-4', 'wing-5'] as const
export type EstateWing = typeof ESTATE_WINGS[number]
export interface EstateRoom { wing: EstateWing; room: number }
export interface Estate {
  capacity: Record<EstateWing, number>
  residents: Record<string, EstateRoom>
}

/** Residence has its own address. Moving changes neither a town placement nor a farmhand assignment. */
export function moveEstateResident(save: Pick<FarmSave, 'roster' | 'love'>, estate: Estate, id: string, room: EstateRoom): Estate {
  if (!save.roster[id] || save.love[id]?.stage !== 'spouse') throw new SaveRuleError('locked', 'Only a spouse can move into the estate.')
  if (!ESTATE_WINGS.includes(room.wing) || !Number.isSafeInteger(room.room) || room.room < 1 || room.room > estate.capacity[room.wing]) {
    throw new SaveRuleError('locked', 'That room isn’t available.')
  }
  if (Object.entries(estate.residents).some(([actor, address]) => actor !== id && address.wing === room.wing && address.room === room.room)) {
    throw new SaveRuleError('locked', 'That room is already occupied.')
  }
  if (estate.residents[id]?.wing === room.wing && estate.residents[id]?.room === room.room) return estate
  return { ...estate, residents: { ...estate.residents, [id]: { ...room } } }
}
