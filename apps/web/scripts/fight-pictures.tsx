// The fights' pictures in the page check (check-feel.mjs): the game's own, and one published foe it can look at offline, where the
// game's published pictures come through the signed-in API (docs/foes.md, "Their pictures"). Its picture is a test shape drawn
// here, a plain outline in a frame, never anybody's enemy art.
import type { Art, ArtSlot } from '@luismlorenzana/uma-engine'
import { Picture, useGame } from '@luismlorenzana/uma-engine/react'
import { useMemo } from 'react'
import type { Table } from '../src/battle/host'

/** The plain umbrella of a team's first fight, as though its picture were published. */
export const PUBLISHED = 'hollowborn-umbrella'
const SHAPE = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 70 100'><rect x='4' y='4' width='62' height='92' rx='6' fill='none' stroke='#8f8aa3' stroke-width='3' stroke-dasharray='6 4'/><path d='M35 18 14 52h42z' fill='#c9c3d8'/><path d='M35 52v30' stroke='#c9c3d8' stroke-width='4'/></svg>")}`

export function usePictures(): Required<Pick<Table, 'art' | 'picture'>> {
  const { art } = useGame()
  return useMemo(() => {
    const ours = (slot: ArtSlot) => slot.kind === 'foe' && slot.subject === PUBLISHED
    return {
      art: (slot): Art => (ours(slot) ? { url: SHAPE, source: 'stand-in', width: 70, height: 100, key: `foe/${PUBLISHED}/-/-`, signed: true } : art.resolve(slot)),
      picture: (slot) => (ours(slot) ? <img src={SHAPE} alt="" /> : <Picture slot={slot} />),
    }
  }, [art])
}
