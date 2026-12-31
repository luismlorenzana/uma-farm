// docs/story.md. A party in register order, played in a different order.
import { buildPack, createRules, memoryFiles, openLayer, openLibrary, story, type Piece, type StoryState } from '@luismlorenzana/uma-engine'
import type { LifeState } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { continueOpening, firstStop, FIRST_DAY, nextPart, partyOf, together } from './chapters'
import { farmLife } from './days/projects'
import { openingPieces } from './opening'
import { storyChapters } from './road/arc'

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

// docs/story.md, "Playing on" and "The finale, and the ending": the rules no other test held.
describe('a chapter in the day (docs/story.md)', () => {
  it('takes no calendar action: the day, its part and its visits are as they were once a chapter\'s scene is played', () => {
    const rules = createRules('farm', [story, farmLife])
    let save = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0469', seed: 2, at: 0 })
    const life = () => save.state['life'] as LifeState, before = life()
    for (const command of [{ type: 'story/start', scene: chat, heroine: 'one', source: 'stand-in', pack: { release: 'r1', sha256: 'a'.repeat(64) }, piece: 'test' }, { type: 'story/go', at: 1 }, { type: 'story/finish', earned: [], asked: {} }]) save = rules.send(save, command as never, 1)
    expect((save.state['story'] as StoryState).played.map((one) => one.scene)).toContain(chat)
    expect({ day: life().day, part: life().part, visits: life().visitsLeft }).toEqual({ day: before.day, part: before.part, visits: before.visitsLeft })
  })
  it('plays the gathering and the party chat as conversation only: no fight in either', () => {
    const pieces = openingPieces(), steps = (data: unknown) => (data as { steps?: { kind?: string; battle?: string }[] }).steps ?? []
    const talk = pieces.filter((one) => /^heroine\/[^/]+\/gathering$/.test(one.id) || /^party\/\d+\/chat(\/|$)/.test(one.id))
    expect(talk.length).toBeGreaterThanOrEqual(3)
    for (const one of talk) expect(steps(one.data).filter((step) => step.kind === 'fight' || step.battle), one.id).toEqual([])
  })
  it('never lists the true ending in the book, even when a pack carries it', async () => {
    const chapter = (id: string, act: number) => piece(id, 'chapter', { title: 'Test', act, steps: [{ kind: 'scene', scene: `${id}/scene` }], after: [], cast: five, foes: [], journal: '', thread: '' })
    const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'invented', pieces: [
      ...five.map((id) => piece(`person/${id}`, 'person', { name: id, party: 3 })), piece('party/3', 'party', party),
      chapter('story/ending', 5), scene('story/ending/scene'), chapter('story/true-ending', 5), scene('story/true-ending/scene'),
    ] })
    const library = openLibrary(await openLayer(ref, memoryFiles(files), 'farm'), undefined), story = save()
    finish(story, FIRST_DAY, 'one')
    expect((await storyChapters(library, story)).map((one) => one.id)).toEqual(['story/ending'])
  })
})
