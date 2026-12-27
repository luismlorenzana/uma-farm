// docs/story.md. The journal is the save for chapters, including a scene finished just before closing the app.
import { hasPlayed, heroinePiece, partyPiece, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'

export const FIRST_DAY = 'story/first-day/scene'

export function nextPart(story: StoryState, id: string) {
  return ['opening-1', 'opening-2'].map((part) => heroinePiece(id, part)).find((scene) => !hasPlayed(story, scene))
}

export async function partyOf(library: Library, id: string) {
  const number = (await library.person(id))?.party
  if (number === undefined) return
  return (await library.find(partyPiece(number), 'party'))?.data
}

export async function together(library: Library, story: StoryState, party: Party) {
  const leader = party.members[0]
  if (!leader || party.members.length !== 5 || party.members.some((id) => nextPart(story, id))) return
  const gathering = heroinePiece(leader, 'gathering')
  if (!hasPlayed(story, gathering)) return { scene: gathering, heroine: leader }
  const chat = await library.find(`party/${party.number}/chat`, 'chapter')
  const step = chat?.data.steps.find(({ scene }) => !hasPlayed(story, scene))
  if (step) return { scene: step.scene, heroine: leader }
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
    const party = await partyOf(library, heroine)
    if (party) return together(library, story, party)
  }
  const chat = /^party\/(\d+)\/chat\//.exec(scene)
  if (chat) {
    const party = (await library.find(partyPiece(Number(chat[1])), 'party'))?.data
    if (party) return together(library, story, party)
  }
}
