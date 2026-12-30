import { seasonalLook, seasonalSprite } from '@luismlorenzana/uma-life'
import type { ArtSlot } from '@luismlorenzana/uma-engine'
import type { RunningGame } from '@luismlorenzana/uma-engine/react'
import { cardFigure, sheetFigure, type PlaceFigure } from '@luismlorenzana/uma-stage/place'

async function load(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

type StreetImage = Pick<ReturnType<RunningGame['art']['resolve']>, 'url' | 'signed' | 'sheet'>
type StreetArt = {
  resolve(slot: ArtSlot): StreetImage
}

/** The street prefix belongs to the walker, never to the pack subject. */
export async function streetFigure(id: string, day: number, art: StreetArt, files: Pick<RunningGame['files'], 'picture'>, decode = load): Promise<PlaceFigure> {
  const subject = id.startsWith('passing/') ? id.slice('passing/'.length) : id
  const sprite = art.resolve(seasonalSprite({ day }, subject, 'walk'))
  const picture = async (found: typeof sprite) => decode(found.signed ? await files.picture(found.url) : found.url)
  if (sprite.sheet) return sheetFigure(await picture(sprite), sprite.sheet)
  const look = seasonalLook({ day }, subject)
  return cardFigure(await picture(art.resolve({ kind: 'expression', subject, ...(look && { look }) })))
}
