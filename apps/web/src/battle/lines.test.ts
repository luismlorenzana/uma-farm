// What people say in a fight, read from a pack (docs/foes.md, "The kinds"): a kind of lost thing's name and lines come as scenes
// of one step told by nobody, as the world's lines do, and its kind's own come before its mood's.
import { buildPack, memoryFiles, openLayer, openLibrary, type Piece } from '@luismlorenzana/uma-engine'
import { expect, it } from 'vitest'
import { readLines } from './lines'
import { WORDS } from './words'

const piece = (id: string, kind: string, data: object) => ({ id, kind, data, source: 'stand-in' }) as Piece
const told = (id: string, line: string) => piece(id, 'scene', { title: 'Line', place: 'here', cast: [], steps: [{ narrate: line }] })

it('finds a kind\'s name and its own lines, told as scenes, and falls back to its mood\'s and then the game\'s', async () => {
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'lines-test', pieces: [
    told('thing/relay/name', 'Hand-on'), told('thing/relay/ask/1', 'Pass it along, pass it along.'), told('thing/relay/kind/1', 'Take a breath first.'),
    told('thing/proud/cheeky/1', 'Show-off.'),
  ] })
  const lines = await readLines(openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined), ['ada', 'bel'], [], (line) => line)
  expect(lines.named('relay')).toBe('Hand-on'); expect(lines.named('tempo')).toBeUndefined()
  expect(lines.asks('proud', 'umbrella', 'relay')).toBe('Pass it along, pass it along.')
  expect(lines.asks('proud', 'umbrella', 'tempo')).toBe(WORDS.ask.proud.umbrella)
  expect(lines.answers('proud', 'relay')).toEqual({ kind: 'Take a breath first.', cheeky: 'Show-off.', plain: WORDS.ask.proud.plain })
  expect(lines.takes('proud', true, 'relay')).toBe(WORDS.ask.proud.well)
})
