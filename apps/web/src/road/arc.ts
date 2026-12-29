// A city's arc, read from the pack (docs/night.md, "The road"): which cities there are, when a line runs, and which chapter is next.
// Nothing here is written: every city, chapter and team is the pack's.
import { hasPlayed, isDone, partyPiece, type Chapter, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'

/** A city's arc, in its order (uma-canon `games/farm/homes.md`, "A city's arc"). */
export const ARC = ['arrive', 'street-1', 'street-2', 'op', 'base'] as const
export type ArcChapter = (typeof ARC)[number]
export interface Step { id: string; chapter: ArcChapter | 'evening'; data: Chapter; done: boolean; open: boolean; next?: string; party?: number }

/** The cities the story goes to, from its own chapters (`home/<city>/…`), in the order the station's platforms take them. */
export async function citiesOf(library: Library): Promise<string[]> {
  const rows = await library.list('home').catch(() => [])
  return [...new Set(rows.map((row) => row.id.split('/')[1]!).filter(Boolean))].sort()
}
const homeOf = (party: Party) => party.home?.replace(/^place\//, '')
async function partiesOf(library: Library): Promise<Party[]> {
  const numbers = [...new Set(await Promise.all(library.heroines().map(async (id) => (await library.person(id).catch(() => undefined))?.party)))]
  const found = await Promise.all(numbers.map(async (n) => (n === undefined ? undefined : (await library.find(partyPiece(n), 'party').catch(() => undefined))?.data)))
  return found.filter((party): party is Party => !!party).sort((a, b) => a.number - b.number)
}
/** The city's teams whose party chat you've had. A line runs once there's one: until slice 3, that stands in for their Act I. */
export async function teamsHome(library: Library, story: StoryState | undefined, city: string): Promise<Party[]> {
  if (!story?.played.length) return []
  const mine = (await partiesOf(library)).filter((party) => homeOf(party) === city)
  const ready = await Promise.all(mine.map(async (party) => (await isDone(library, story, `party/${party.number}/chat`) ? party : undefined)))
  return ready.filter((party): party is Party => !!party)
}
export const lineRuns = async (library: Library, story: StoryState | undefined, city: string) => (await teamsHome(library, story, city)).length > 0

/** The first of a chapter's scenes not played yet. */
const nextOf = (data: Chapter, story: StoryState | undefined) => data.steps.find((step) => !hasPlayed(story, step.scene))?.scene
/** The city's arc as it stands: each chapter, done or not, and open once the one before it is done. Then each team's evening at the
 * base, once the base is theirs. */
export async function arcOf(library: Library, story: StoryState | undefined, city: string): Promise<Step[]> {
  const steps: Step[] = []
  let before = await lineRuns(library, story, city)
  for (const chapter of ARC) {
    const id = `home/${city}/${chapter}`, data = (await library.find(id, 'chapter').catch(() => undefined))?.data
    if (!data) break
    const done = await isDone(library, story, id), next = nextOf(data, story)
    steps.push({ id, chapter, data, done, open: before, ...(next && { next }) })
    before = done
  }
  const base = steps.find((step) => step.chapter === 'base')
  if (base?.done) for (const party of await teamsHome(library, story, city)) {
    const id = `party/${party.number}/evening`, data = (await library.find(id, 'chapter').catch(() => undefined))?.data
    if (!data) continue
    const next = nextOf(data, story)
    steps.push({ id, chapter: 'evening', data, done: await isDone(library, story, id), open: true, party: party.number, ...(next && { next }) })
  }
  return steps
}
/** Who leads a chapter's scenes: its first, or one of the city's teams. */
export const leadOf = (step: Step, team: Party | undefined) => step.data.cast[0] ?? team?.members[0]

/** After a scene of a chapter on the road: the next one of the same chapter, if there is one. */
export async function nextOnTheRoad(library: Library, story: StoryState): Promise<{ scene: string; heroine: string } | undefined> {
  const last = story.played.at(-1)
  const found = last && /^(home\/[^/]+\/[^/]+|party\/\d+\/evening)\//.exec(last.scene)
  if (!found) return undefined
  const data = (await library.find(found[1]!, 'chapter').catch(() => undefined))?.data, scene = data && nextOf(data, story), heroine = data?.cast[0] ?? last.heroine
  return scene && heroine ? { scene, heroine } : undefined
}
