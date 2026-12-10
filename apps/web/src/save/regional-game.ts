import {
  encodeRegionalSave, openRegionalSave, playRegionalFarmAction, playRegionalNightAction, regionalActionView, regionalPhaseKey, townInPlay,
  type FarmSave, type SaveV9,
} from '@farm/domain'

export { activateRegionalTier, canOpenRegion } from '@farm/domain'

export function viewRegionalSave(save: SaveV9, forTown?: Parameters<typeof regionalActionView>[1]): FarmSave {
  return regionalActionView(openRegionalSave(save), forTown)
}

export function applyRegionalView(before: SaveV9, save: FarmSave, view: FarmSave | null): SaveV9 {
  const world = openRegionalSave(before), town = townInPlay(world.turn)
  if (save.calendar.day !== before.calendar.day || save.today.regionalPass !== view?.today.regionalPass || save.farmScope !== view?.farmScope) {
    throw new Error('This field or town pass has already changed.')
  }
  return encodeRegionalSave(town
    ? playRegionalFarmAction(world, regionalPhaseKey(world.turn), town, () => save)
    : playRegionalNightAction(world, save))
}
