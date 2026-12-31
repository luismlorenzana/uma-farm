// docs/story.md. The journal is the save for chapters, including a scene finished just before closing the app.
import { hasPlayed, heroinePiece, partyPiece, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'
import { actOneOf, nextOnTheRoad } from './road/arc'

export const FIRST_DAY = 'story/first-day/scene'

/** A pack may introduce her before the fight or after it. Finish the first chapter before showing the week. */
export function firstStop(story: StoryState, taught: readonly string[]) {
  const last = story.played.at(-1), id = last?.heroine
  if (story.run || !last || !id || taught.includes('first-week')) return
  if (last.scene === heroinePiece(id, 'opening-1') && last.earned.includes('tier/met') && !taught.includes('opening-page')) {
    return { word: 'opening-page', path: 'life/her/' + id }
  }
  if (last.scene === heroinePiece(id, 'opening-2') && taught.includes('opening-page')) {
    return { word: 'first-week', path: 'life/calendar' }
  }
}

export function nextPart(story: StoryState, id: string) {
  return ['opening-1', 'opening-2'].map((part) => heroinePiece(id, part)).find((scene) => !hasPlayed(story, scene))
}

export async function partyOf(library: Library, id: string) {
  const number = (await library.person(id))?.party
  if (number === undefined) return
  return (await library.find(partyPiece(number), 'party'))?.data
}

/** What the team plays together next from the book: the gathering, the party chat, then its Act I, a chapter at a time. With
 * `within`, only the rest of that chapter: one chapter never runs on into the next by itself. */
export async function together(library: Library, story: StoryState, party: Party, within?: string): Promise<{ scene: string; heroine: string; title?: string } | undefined> {
  const leader = party.members[0]
  if (!leader || party.members.length !== 5 || party.members.some((id) => nextPart(story, id))) return
  const gathering = heroinePiece(leader, 'gathering')
  if (!hasPlayed(story, gathering)) return within ? undefined : { scene: gathering, heroine: leader }
  const chapters = [{ id: `party/${party.number}/chat`, data: (await library.find(`party/${party.number}/chat`, 'chapter'))?.data }, ...await actOneOf(library, party)]
  for (const { id, data } of chapters) {
    const step = data?.steps.find(({ scene }) => !hasPlayed(story, scene))
    if (!step) continue
    if (within && within !== id) return
    return { scene: step.scene, heroine: leader, ...(data!.act === 1 && { title: data!.title }) }
  }
}

/** The engine joins the two halves. Also recover the seam if the app closed on a chapter boundary. */
export async function continueOpening(library: Library, story: StoryState) {
  const last = story.played.at(-1)
  if (!last || story.run) return
  const { scene, heroine } = last
  if (heroine && (scene === FIRST_DAY || scene === heroinePiece(heroine, 'opening-1'))) {
    const next = nextPart(story, heroine)
    if (next) return { scene: next, heroine }
  }
  if (heroine && (scene === heroinePiece(heroine, 'opening-2') || scene === heroinePiece(heroine, 'gathering'))) {
    // On to the gathering and the chat; Act I waits for the book.
    const party = await partyOf(library, heroine), step = party && await together(library, story, party)
    if (step) return step.title ? undefined : step
  }
  // The rest of the party chat, or of an Act I chapter, and never on into the next chapter.
  const chapter = /^(party\/(\d+)\/[^/]+)\//.exec(scene)
  if (chapter) {
    const party = (await library.find(partyPiece(Number(chapter[2])), 'party'))?.data
    const step = party && await together(library, story, party, chapter[1])
    if (step) return step
    if (chapter[1]!.endsWith('/chat')) return
  }
  // A chapter on the road plays its scenes one after another (docs/night.md, "A city's arc").
  return nextOnTheRoad(library, story)
}
