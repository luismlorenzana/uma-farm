// A city's arc, read from a pack (docs/night.md, "The road"): the invented town at the end of the sample's line.
import { buildPack, memoryFiles, openLayer, openLibrary, type Library, type Piece, type StoryState } from '@luismlorenzana/uma-engine'
import { beforeAll, describe, expect, it } from 'vitest'
import { openingPieces } from '../opening'
import { arcOf, citiesOf, lineRuns, nextOnTheRoad } from './arc'
import { mirrorOf } from './mirror'

let library: Library
beforeAll(async () => {
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'arc-test', pieces: openingPieces() })
  library = openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined)
})
/** A story where these scenes have been played, in this order. */
const played = (...scenes: string[]): StoryState => ({ played: scenes.map((scene) => ({ scene, heroine: 'sample-heroine', source: 'stand-in', earned: [], asked: {}, when: 0 })) } as unknown as StoryState)
const TOWN = 'sample-town', ARC = `home/${TOWN}`
const all = (chapter: string, parts: string[]) => parts.map((part) => `${ARC}/${chapter}/${part}`)
const FOUGHT = ['hook', 'road', 'fight', 'end']

describe('the road', () => {
  it('knows its cities from the pack\'s own chapters, and runs a line once one of its teams has had its party chat', async () => {
    expect(await citiesOf(library)).toEqual([TOWN])
    expect(await lineRuns(library, played('story/first-day/scene'), TOWN)).toBe(false)
    expect(await lineRuns(library, played('party/1/chat/scene'), TOWN)).toBe(true)
    expect(await lineRuns(library, played('party/1/chat/scene'), 'elsewhere')).toBe(false)
  })
  it('opens each chapter of the arc when the one before it is done, and the team\'s evening once the base is theirs', async () => {
    const before = await arcOf(library, played('party/1/chat/scene'), TOWN)
    expect(before.map((step) => [step.chapter, step.open, step.done])).toEqual([['arrive', true, false], ['street-1', false, false], ['street-2', false, false], ['op', false, false], ['base', false, false]])
    expect(before[0]!.next).toBe(`${ARC}/arrive/scene`)
    const through = played('party/1/chat/scene', `${ARC}/arrive/scene`, ...all('street-1', FOUGHT), ...all('street-2', ['hook']))
    const half = await arcOf(library, through, TOWN)
    expect(half.map((step) => step.done)).toEqual([true, true, false, false, false]); expect(half[2]).toMatchObject({ open: true, next: `${ARC}/street-2/road` })
    const based = await arcOf(library, played('party/1/chat/scene', `${ARC}/arrive/scene`, ...all('street-1', FOUGHT), ...all('street-2', FOUGHT), ...all('op', FOUGHT), `${ARC}/base/scene`), TOWN)
    expect(based.at(-1)).toMatchObject({ chapter: 'evening', id: 'party/1/evening', open: true, done: false, party: 1 })
  })
  it('finds the city\'s mirror from the coven women its chapters name, or else from its place in the pack\'s order', async () => {
    // The invented town names nobody: it takes the first mirror.
    expect(await mirrorOf(library, TOWN)).toBe('storm-steel')
    const pieces = openingPieces().map((one) => (one.id === `${ARC}/op` ? { ...one, data: { ...(one.data as object), foes: ['someone.inner.herald-1'] } } as Piece : one))
    const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'arc-test-covens', pieces: [...pieces, { id: 'foe/someone.inner.herald-1/sheet', kind: 'lead', source: 'stand-in', data: { coven: 'frost', rank: 'herald' } } as never] })
    expect(await mirrorOf(openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined), TOWN)).toBe('shade-frost')
  })
  it('plays a chapter\'s scenes one after another, and nothing after its last', async () => {
    expect(await nextOnTheRoad(library, played(`${ARC}/street-1/hook`))).toEqual({ scene: `${ARC}/street-1/road`, heroine: 'sample-heroine' })
    expect(await nextOnTheRoad(library, played(...all('street-1', FOUGHT)))).toBeUndefined()
    expect(await nextOnTheRoad(library, played('party/1/chat/scene'))).toBeUndefined()
  })
})
