import { seasonalLook, seasonalSprite } from '@luismlorenzana/uma-life'
import { expect, it, vi } from 'vitest'
import { cardFigure, sheetFigure } from '@luismlorenzana/uma-stage/place'
import { streetFigure } from './streetFigure'

vi.mock('@luismlorenzana/uma-stage/place', () => ({ cardFigure: vi.fn(), sheetFigure: vi.fn() }))

it('loads only the signed expression when a passer-by has no walk sheet', async () => {
  const resolve = vi.fn(({ kind }) => ({ url: kind, signed: true }))
  const picture = vi.fn(async (key: string) => 'blob:' + key)
  const image = new Image()
  const decode = vi.fn(async () => image)
  await streetFigure('passing/demo-1', 36, { resolve }, { picture }, decode)
  expect(resolve.mock.calls).toEqual([
    [seasonalSprite({ day: 36 }, 'demo-1', 'walk')],
    [{ kind: 'expression', subject: 'demo-1', look: seasonalLook({ day: 36 }, 'demo-1') }],
  ])
  expect(picture.mock.calls).toEqual([['expression']])
  expect(decode.mock.calls).toEqual([['blob:expression']])
  expect(cardFigure).toHaveBeenCalledWith(image)
})

it('uses a resolved walk sheet without loading a second picture', async () => {
  const sheet = { columns: 2, rows: ['stand'], frames: 2, fps: 4 }
  const resolve = vi.fn(() => ({ sheet, url: 'blob:sheet' }))
  const image = new Image()
  const decode = vi.fn(async () => image)
  await streetFigure('demo-2', 1, { resolve }, { picture: vi.fn() }, decode)
  expect(resolve.mock.calls).toEqual([[seasonalSprite({ day: 1 }, 'demo-2', 'walk')]])
  expect(decode.mock.calls).toEqual([['blob:sheet']])
  expect(sheetFigure).toHaveBeenCalledWith(image, sheet)
})
