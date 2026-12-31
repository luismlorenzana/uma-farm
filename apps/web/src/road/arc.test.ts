// A city's arc, read from a pack (docs/night.md, "The road"): the invented town at the end of the sample's line.
import { buildPack, memoryFiles, openLayer, openLibrary, type Library, type Piece, type StoryState } from '@luismlorenzana/uma-engine'
import { beforeAll, describe, expect, it } from 'vitest'
import { openingPieces } from '../opening'
import { actOneOf, arcOf, citiesOf, FINALE, finaleFronts, frontsFor, lineRuns, nextOnTheRoad, pairFront, PAIR_FREE, readsReadiness, storyChapters, twoFrontFightOf } from './arc'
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
/** The team's party chat and its Act I, every chapter played (docs/night.md, "When a line runs"). */
const ACT_ONE = ['party/1/chat/scene', 'party/1/strike/fight', 'party/1/lost/fight', 'party/1/lieutenant/fight']

describe('the road', () => {
  it('knows its cities from the pack\'s own chapters, and runs a line once one of its teams has played its Act I', async () => {
    expect(await citiesOf(library)).toEqual([TOWN])
    expect(await lineRuns(library, played('story/first-day/scene'), TOWN)).toBe(false)
    expect(await lineRuns(library, played('party/1/chat/scene'), TOWN)).toBe(false)
    expect(await lineRuns(library, played(...ACT_ONE.slice(0, 3)), TOWN)).toBe(false)
    expect(await lineRuns(library, played(...ACT_ONE), TOWN)).toBe(true)
    expect(await lineRuns(library, played(...ACT_ONE), 'elsewhere')).toBe(false)
    expect((await actOneOf(library, { number: 1 })).map((one) => one.id)).toEqual(['party/1/strike', 'party/1/lost', 'party/1/lieutenant'])
  })
  it('opens on the party chat for a pack that carries no Act I', async () => {
    const pieces = openingPieces().filter((one) => !/^party\/1\/(strike|lost|lieutenant)/.test(one.id))
    const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'arc-test-no-act-one', pieces })
    const bare = openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined)
    expect(await lineRuns(bare, played('party/1/chat/scene'), TOWN)).toBe(true)
  })
  it('opens each chapter of the arc when the one before it is done, and the team\'s evening once the base is theirs', async () => {
    const before = await arcOf(library, played(...ACT_ONE), TOWN)
    expect(before.map((step) => [step.chapter, step.open, step.done])).toEqual([['arrive', true, false], ['street-1', false, false], ['street-2', false, false], ['op', false, false], ['base', false, false]])
    expect(before[0]!.next).toBe(`${ARC}/arrive/scene`)
    const through = played(...ACT_ONE, `${ARC}/arrive/scene`, ...all('street-1', FOUGHT), ...all('street-2', ['hook']))
    const half = await arcOf(library, through, TOWN)
    expect(half.map((step) => step.done)).toEqual([true, true, false, false, false]); expect(half[2]).toMatchObject({ open: true, next: `${ARC}/street-2/road` })
    const based = await arcOf(library, played(...ACT_ONE, `${ARC}/arrive/scene`, ...all('street-1', FOUGHT), ...all('street-2', FOUGHT), ...all('op', FOUGHT), `${ARC}/base/scene`), TOWN)
    expect(based.find((step) => step.chapter === 'evening')).toMatchObject({ chapter: 'evening', id: 'party/1/evening', open: true, done: false, party: 1 })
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

describe('after a city\'s base (docs/story.md, "After a city\'s base")', () => {
  const BASED = [...ACT_ONE, `${ARC}/arrive/scene`, ...all('street-1', FOUGHT), ...all('street-2', FOUGHT), ...all('op', FOUGHT), `${ARC}/base/scene`]
  const pair = (chapter: string, parts: string[]) => parts.map((part) => `pair/1/${chapter}/${part}`)
  it('opens the story\'s reveal after the base, then the pair\'s Act III a chapter at a time, each once its after is done', async () => {
    expect(await storyChapters(library, played(...ACT_ONE))).toEqual([])
    expect((await storyChapters(library, played(...BASED))).map((one) => one.id)).toEqual(['story/reveal'])
    const revealed = [...BASED, 'story/reveal/scene']
    expect(await storyChapters(library, played(...revealed))).toEqual([])
    const evening = [...revealed, 'party/1/evening/scene']
    expect((await storyChapters(library, played(...evening))).map((one) => [one.id, one.next])).toEqual([['pair/1/crossing', 'pair/1/crossing/hook']])
    const crossed = [...evening, ...pair('crossing', FOUGHT)]
    expect((await storyChapters(library, played(...crossed))).map((one) => one.id)).toEqual(['pair/1/free'])
    const home = [...crossed, ...pair('free', FOUGHT), 'pair/1/homecoming/scene']
    expect(await storyChapters(library, played(...home))).toEqual([])
    expect(await nextOnTheRoad(library, played(...evening, 'pair/1/crossing/hook'))).toEqual({ scene: 'pair/1/crossing/road', heroine: 'sample-heroine' })
  })
  it('fights a pair\'s stronghold on two fronts, with its sister team on the second, in their city', async () => {
    const pieces = [...openingPieces().map((one) => (one.id === 'party/1' ? { ...one, data: { ...(one.data as object), sister: 2 } } as Piece : one)),
      { id: 'party/2', kind: 'party', source: 'stand-in', data: { number: 2, members: ['s1', 's2', 's3', 's4', 's5'], home: `place/${TOWN}` } } as unknown as Piece]
    const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'arc-test-pair', pieces })
    const paired = openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined)
    expect(PAIR_FREE.test('pair/1/free/objective')).toBe(true); expect(PAIR_FREE.test('pair/1/crossing/objective')).toBe(false)
    expect(await pairFront(paired, ['sample-neighbour-1'])).toEqual({ teams: [{ members: ['s1', 's2', 's3', 's4', 's5'] }], city: TOWN })
    expect((await pairFront(library, ['sample-neighbour-1'])).teams).toEqual([])
  })
})

describe('a city\'s node (docs/night.md, "A city\'s arc")', () => {
  const BASED = [...ACT_ONE, `${ARC}/arrive/scene`, ...all('street-1', FOUGHT), ...all('street-2', FOUGHT), ...all('op', FOUGHT), `${ARC}/base/scene`]
  const pair = (chapter: string, parts: string[]) => parts.map((part) => `pair/1/${chapter}/${part}`)
  const HOME = [...BASED, 'story/reveal/scene', 'party/1/evening/scene', ...pair('crossing', FOUGHT), ...pair('free', FOUGHT), 'pair/1/homecoming/scene']
  it('waits on the trip after the base, and opens once the pair\'s home', async () => {
    const node = (steps: Awaited<ReturnType<typeof arcOf>>) => steps.find((step) => step.chapter === 'node')
    expect(node(await arcOf(library, played(...ACT_ONE), TOWN))).toBeUndefined()
    expect(node(await arcOf(library, played(...BASED), TOWN))).toMatchObject({ open: false, done: false })
    expect(node(await arcOf(library, played(...HOME), TOWN))).toMatchObject({ id: `${ARC}/node`, open: true, done: false, next: `${ARC}/node/fight` })
    expect(node(await arcOf(library, played(...HOME, `${ARC}/node/fight`, `${ARC}/node/end`), TOWN))).toMatchObject({ done: true })
    expect(await nextOnTheRoad(library, played(...HOME, `${ARC}/node/fight`))).toEqual({ scene: `${ARC}/node/end`, heroine: 'sample-heroine' })
  })
})

describe('the finale, and the ending (docs/story.md, "The finale, and the ending")', () => {
  const BASED = [...ACT_ONE, `${ARC}/arrive/scene`, ...all('street-1', FOUGHT), ...all('street-2', FOUGHT), ...all('op', FOUGHT), `${ARC}/base/scene`]
  const pair = (chapter: string, parts: string[]) => parts.map((part) => `pair/1/${chapter}/${part}`)
  const NODED = [...BASED, 'story/reveal/scene', 'party/1/evening/scene', ...pair('crossing', FOUGHT), ...pair('free', FOUGHT), 'pair/1/homecoming/scene', `${ARC}/node/fight`, `${ARC}/node/end`]
  it('opens the finale once every city\'s node is done, then the ending, and leaves the true ending to the shell', async () => {
    expect((await storyChapters(library, played(...NODED.slice(0, -2)))).map((one) => one.id)).toEqual([])
    expect((await storyChapters(library, played(...NODED))).map((one) => [one.id, one.next])).toEqual([['story/finale', 'story/finale/fight']])
    const ended = [...NODED, 'story/finale/fight', 'story/finale/end']
    expect((await storyChapters(library, played(...ended))).map((one) => [one.id, one.next])).toEqual([['story/ending', 'story/ending/scene']])
    expect(await storyChapters(library, played(...ended, 'story/ending/scene'))).toEqual([])
    expect(FINALE.test('story/finale/fight')).toBe(true); expect(FINALE.test('story/reveal/scene')).toBe(false)
  })
  it('fights the finale with every team that\'s played its Act I on the second front', async () => {
    expect(await finaleFronts(library, played(...ACT_ONE), ['sample-neighbour-1'])).toEqual([{ name: 'The depot', members: ['sample-heroine', 'sample-neighbour-2', 'sample-neighbour-3', 'sample-neighbour-4'] }])
    expect(await finaleFronts(library, played('party/1/chat/scene'), ['sample-neighbour-1'])).toEqual([])
  })
})

describe('the readiness before a two-front fight (docs/city.md, "Upkeep")', () => {
  const town = ['sample-leader-1', 'sample-leader-2', 'sample-leader-3', 'sample-leader-4', 'sample-heroine']
  it('knows which chapters might be on two fronts: the op, a stronghold and the finale, and never a node', () => {
    expect(twoFrontFightOf(`${ARC}/op`)).toBe(`${ARC}/op/objective`); expect(twoFrontFightOf('pair/1/free')).toBe('pair/1/free/objective'); expect(twoFrontFightOf('story/finale')).toBe('story/finale/fight')
    expect(twoFrontFightOf(`${ARC}/node`)).toBeUndefined(); expect(twoFrontFightOf(`${ARC}/street-1`)).toBeUndefined()
  })
  it('shows it beside the op and the finale once a team could hold the second front, as the fight reads it, and beside no node', async () => {
    const home = played(...ACT_ONE)
    expect(await readsReadiness(library, home, `${ARC}/op`, town)).toBe(true); expect((await frontsFor(library, home, `${ARC}/op/objective`, town)).length).toBeGreaterThan(0)
    expect(await readsReadiness(library, played('party/1/chat/scene'), `${ARC}/op`, town)).toBe(false)
    expect(await readsReadiness(library, home, 'story/finale', ['sample-leader-1'])).toBe(true)
    expect(await readsReadiness(library, home, `${ARC}/node`, town)).toBe(false); expect(await frontsFor(library, home, `${ARC}/node/fight`, town)).toEqual([])
  })
  it('shows nothing beside a stronghold a team holds alone, with no sister team, as the fight holds it on one front', async () => {
    const pair = (await library.find('pair/1/free', 'chapter'))!.data.cast
    expect(await readsReadiness(library, played(...ACT_ONE), 'pair/1/free', pair)).toBe(false)
  })
})

