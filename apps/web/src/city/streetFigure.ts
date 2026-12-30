import type { RunningGame } from '@luismlorenzana/uma-engine/react'
import { cardFigure, sheetFigure, type PlaceFigure } from '@luismlorenzana/uma-stage/place'

async function load(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

type StreetArt = {
  resolve(slot: { subject: string; kind: 'sprite' | 'expression' }): Pick<ReturnType<RunningGame['art']['resolve']>, 'url' | 'signed' | 'sheet'>
}

/** The street prefix belongs to the walker, never to the pack subject. */
export async function streetFigure(id: string, art: StreetArt, files: Pick<RunningGame['files'], 'picture'>, decode = load): Promise<PlaceFigure> {
  const subject = id.startsWith('passing/') ? id.slice('passing/'.length) : id
  const sprite = art.resolve({ kind: 'sprite', subject })
  const picture = async (found: typeof sprite) => decode(found.signed ? await files.picture(found.url) : found.url)
  if (sprite.sheet) return sheetFigure(await picture(sprite), sprite.sheet)
  return cardFigure(await picture(art.resolve({ kind: 'expression', subject })))
}
