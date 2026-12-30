// Where a fight's pictures come from (docs/foes.md, "Their pictures"): the game's art, and the engine's picture of it. The page
// check builds the game with its own in place of this (scripts/fight-pictures.tsx), so a published foe can be looked at offline.
import { Picture, useGame } from '@luismlorenzana/uma-engine/react'
import { useMemo } from 'react'
import type { Table } from './host'

export function usePictures(): Required<Pick<Table, 'art' | 'picture'>> {
  const { art } = useGame()
  return useMemo(() => ({ art: (slot) => art.resolve(slot), picture: (slot) => <Picture slot={slot} /> }), [art])
}
