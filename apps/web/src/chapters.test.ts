// docs/story.md. A party in register order, played in a different order.
import { buildPack, memoryFiles, openLayer, openLibrary, type Piece, type StoryState } from '@luismlorenzana/uma-engine'
import { expect, it } from 'vitest'
import { continueOpening, firstStop, FIRST_DAY, nextPart, partyOf, together } from './chapters'

const five = ['one', 'two', 'three', 'four', 'five']
const party = { number: 3, members: five }
const piece = (id: string, kind: string, data: object) => ({ id, kind, data, source: 'stand-in' }) as Piece
const scene = (id: string) => piece(id, 'scene', { title: 'Test', place: 'here', cast: five, steps: [{ narrate: 'Test.' }] })
const chat = 'party/3/chat/scene'
async function pack() {
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'invented', pieces: [
    ...five.map((id) => piece(`person/${id}`, 'person', { name: id, party: 3 })),
    piece('party/3', 'party', party),
    piece('party/3/chat', 'chapter', { title: 'Test', act: 0, steps: [{ kind: 'scene', scene: chat }], after: [], cast: five, foes: [], journal: '', thread: '' }),
    scene('heroine/one/gathering'), scene(chat),
  ] })
  return openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined)
}
const save = (): StoryState => ({ played: [], facts: {} })
function finish(story: StoryState, scene: string, heroine: string) {
  story.played.push({ scene, heroine, source: 'stand-in', piece: 'test', pack: { release: 'test', sha256: 'test' }, answers: {}, earned: [], asked: {}, when: 1 })
}

it('keeps the choice through all three scenes and recovers either seam', async () => {
  const library = await pack()
  for (const id of five) {
    const story = save()
    finish(story, FIRST_DAY, id)
    for (const n of [1, 2]) {
      const scene = `heroine/${id}/opening-${n}`
      expect(await continueOpening(library, story)).toEqual({ scene, heroine: id })
      finish(story, scene, id)
    }
    expect(nextPart(story, id)).toBeUndefined()
    expect(await continueOpening(library, story)).toBeUndefined()
  }
})

it('counts distinct chapters, then gathers once with the leader and finishes the chat', async () => {
  const library = await pack(), story = save()
  expect(await partyOf(library, 'three')).toEqual(party)
  for (const id of ['three', 'two', 'one', 'four', 'three', 'five']) {
    finish(story, `heroine/${id}/opening-1`, id)
    expect(await together(library, story, party)).toBeUndefined()
    finish(story, `heroine/${id}/opening-2`, id)
  }
  for (const scene of ['heroine/one/gathering', chat]) {
    expect(await continueOpening(library, story)).toEqual({ scene, heroine: 'one' })
    finish(story, scene, 'one')
  }
  expect(await continueOpening(library, story)).toBeUndefined()
  expect(await together(library, story, party)).toBeUndefined()
})

it('opens her page on an early meeting, waits for the chapter and shows the week just once', () => {
  const story = save()
  finish(story, 'heroine/one/opening-1', 'one')
  expect(firstStop(story, [])).toBeUndefined()
  story.played[0]!.earned.push('tier/met')
  expect(firstStop(story, [])).toEqual({ word: 'opening-page', path: 'life/her/one' })
  expect(firstStop(story, ['opening-page'])).toBeUndefined()
  finish(story, 'heroine/one/opening-2', 'one')
  expect(firstStop(story, [])).toBeUndefined() // Life opens the page first on a late meeting.
  expect(firstStop(story, ['opening-page'])).toEqual({ word: 'first-week', path: 'life/calendar' })
  expect(firstStop(story, ['opening-page', 'first-week'])).toBeUndefined()
  finish(story, 'heroine/two/opening-2', 'two')
  expect(firstStop(story, ['opening-page', 'first-week'])).toBeUndefined()
})

it('offers the team\'s Act I from the book after its chat, a chapter at a time, and never runs one chapter on into the next', async () => {
  const { buildPack: build, memoryFiles: files, openLayer: layer, openLibrary: open } = await import('@luismlorenzana/uma-engine')
  const { openingPieces } = await import('./opening')
  const { ref, files: made } = await build({ game: 'farm', source: 'stand-in', release: 'act-one-test', pieces: openingPieces() })
  const library = open(await layer(ref, files(made), 'farm'), undefined)
  const team = (await library.find('party/1', 'party'))!.data, story = save()
  for (const id of team.members) for (const part of ['opening-1', 'opening-2']) finish(story, `heroine/${id}/${part}`, id)
  for (const scene of [`heroine/${team.members[0]}/gathering`, 'party/1/chat/scene']) finish(story, scene, team.members[0]!)
  expect(await continueOpening(library, story)).toBeUndefined()
  for (const [id, title] of [['strike', 'The first job'], ['lost', 'Brought home'], ['lieutenant', 'Driven off']] as const) {
    expect(await together(library, story, team)).toEqual({ scene: `party/1/${id}/fight`, heroine: team.members[0], title })
    finish(story, `party/1/${id}/fight`, team.members[0]!)
    expect(await continueOpening(library, story)).toBeUndefined()
  }
  expect(await together(library, story, team)).toBeUndefined()
})
