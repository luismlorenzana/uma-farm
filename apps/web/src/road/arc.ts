// A city's arc, read from the pack (docs/night.md, "The road"): which cities there are, when a line runs, and which chapter is next.
// Nothing here is written: every city, chapter and team is the pack's.
import { hasPlayed, isDone, partyPiece, type Chapter, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'

/** A city's arc, in its order (uma-canon `games/farm/homes.md`, "A city's arc"). */
export const ARC = ['arrive', 'street-1', 'street-2', 'op', 'base'] as const
export type ArcChapter = (typeof ARC)[number]
export interface Step { id: string; chapter: ArcChapter | 'evening' | 'node'; data: Chapter; done: boolean; open: boolean; next?: string; party?: number }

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
/** A team's Act I (`games/farm/index.md`, "Three parts"): its own chapters of act 1, in the order their `after` puts them. The
 * golden campaign's are its first job, somebody lost brought home, and its first named foe (docs/night.md, "When a line runs"). */
export async function actOneOf(library: Library, party: Pick<Party, 'number'>): Promise<{ id: string; data: Chapter }[]> {
  const rows = (await library.list(`party/${party.number}`).catch(() => [])).filter((row) => row.kind === 'chapter' && row.id.startsWith(`party/${party.number}/`))
  const found = (await Promise.all(rows.map(async (row) => ({ id: row.id, data: (await library.find(row.id, 'chapter').catch(() => undefined))?.data }))))
    .filter((one): one is { id: string; data: Chapter } => one.data?.act === 1)
  const ordered: typeof found = [], left = [...found].sort((a, b) => a.id.localeCompare(b.id))
  while (left.length) {
    const at = left.findIndex((one) => !one.data.after.some((need) => left.some((other) => other !== one && (other.id === need || need.endsWith(`:${other.id.split('/').pop()}`) || other.id.endsWith(`/${need}`)))))
    ordered.push(...left.splice(at < 0 ? 0 : at, 1))
  }
  return ordered
}

/** Whether a team has played its Act I: every one of its act-1 chapters done. A pack that carries none of them opens it on the
 * party chat, as a pack without Act I always has. */
export async function actOneDone(library: Library, story: StoryState, party: Pick<Party, 'number'>): Promise<boolean> {
  const act = await actOneOf(library, party)
  if (!act.length) return isDone(library, story, `party/${party.number}/chat`)
  return (await Promise.all(act.map((one) => isDone(library, story, one.id)))).every(Boolean)
}
/** The city's teams who have played their Act I (`games/farm/index.md`: a city's arc opens after its teams' Act I). A line runs
 * once there's one. */
export async function teamsHome(library: Library, story: StoryState | undefined, city: string): Promise<Party[]> {
  if (!story?.played.length) return []
  const mine = (await partiesOf(library)).filter((party) => homeOf(party) === city)
  const ready = await Promise.all(mine.map(async (party) => (await actOneDone(library, story, party) ? party : undefined)))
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
  // Act IV's node, the two who rule the dark here (docs/night.md, "A city's arc"): open once everything in its `after` is done, the
  // city's pair's homecoming in the golden campaign.
  const nodeId = `home/${city}/node`, node = (await library.find(nodeId, 'chapter').catch(() => undefined))?.data
  if (node && base?.done) {
    const next = nextOf(node, story), open = (await Promise.all(node.after.map((id) => isDone(library, story, id)))).every(Boolean)
    steps.push({ id: nodeId, chapter: 'node', data: node, done: await isDone(library, story, nodeId), open, ...(next && { next }) })
  }
  return steps
}
/** Who leads a chapter's scenes: its first, or one of the city's teams. */
export const leadOf = (step: Step, team: Party | undefined) => step.data.cast[0] ?? team?.members[0]

/** After a scene of a chapter on the road: the next one of the same chapter, if there is one. */
export async function nextOnTheRoad(library: Library, story: StoryState): Promise<{ scene: string; heroine: string } | undefined> {
  const last = story.played.at(-1)
  const found = last && /^(home\/[^/]+\/[^/]+|party\/\d+\/evening|pair\/\d+\/[^/]+|story\/(?!first-day\/)[^/]+)\//.exec(last.scene)
  if (!found) return undefined
  const data = (await library.find(found[1]!, 'chapter').catch(() => undefined))?.data, scene = data && nextOf(data, story), heroine = data?.cast[0] ?? last.heroine
  return scene && heroine ? { scene, heroine } : undefined
}

/** The story's own chapters and a pair's (docs/story.md, "After a city's base" and "The finale, and the ending"): the game's reveal,
 * each pair's crossing, its stronghold freed and its homecoming, then the game's finale and its ending. Each opens once everything in
 * its `after` is done, and plays from the book a chapter at a time. */
export const STORY_ACTS = [2, 3, 4, 5] as const
/** The true ending is the shared shell's to offer, once the game's ending is played and every side of the record is lit. */
const SHELLS = ['story/true-ending']
export interface Opened { id: string; data: Chapter; next: string; lead: string }
export async function storyChapters(library: Library, story: StoryState | undefined): Promise<Opened[]> {
  if (!story?.played.length) return []
  const rows = [...await library.list('story').catch(() => []), ...await library.list('pair').catch(() => [])].filter((row) => row.kind === 'chapter')
  const found = await Promise.all(rows.map(async (row): Promise<Opened | undefined> => {
    const data = (await library.find(row.id, 'chapter').catch(() => undefined))?.data
    if (!data || !(STORY_ACTS as readonly number[]).includes(data.act) || SHELLS.includes(row.id)) return undefined
    const next = nextOf(data, story), lead = data.cast[0]
    if (!next || !lead || !(await Promise.all(data.after.map((id) => isDone(library, story, id)))).every(Boolean)) return undefined
    return { id: row.id, data, next, lead }
  }))
  return found.filter((one): one is Opened => !!one).sort((a, b) => a.data.act - b.data.act || a.id.localeCompare(b.id))
}

/** A pair's stronghold (docs/story.md, "After a city's base"): freed on two fronts, the pair's first team on the first and its
 * sister team on the second, in their city's mirror. */
export const PAIR_FREE = /^pair\/(\d+)\/free\/objective$/
export async function pairFront(library: Library, first: readonly string[]): Promise<{ teams: { name?: string; members: string[] }[]; city?: string }> {
  const number = first[0] ? (await library.person(first[0]).catch(() => undefined))?.party : undefined
  const team = number === undefined ? undefined : (await library.find(`party/${number}`, 'party').catch(() => undefined))?.data
  const sister = (team as { sister?: number } | undefined)?.sister, other = sister === undefined ? undefined : (await library.find(`party/${sister}`, 'party').catch(() => undefined))?.data
  const city = team?.home?.replace(/^place\//, '')
  return { teams: other ? [{ ...(other.name && { name: other.name }), members: other.members.filter((id) => !first.includes(id)).slice(0, 5) }] : [], ...(city && { city }) }
}

/** The finale (docs/story.md, "The finale, and the ending"): the last fight, with everybody, in the deep. Its own five on the first
 * front; on the second, every team that has played its Act I, in the pack's order, up to three in waves as an op's are. */
export const FINALE = /^story\/finale\/[^/]+$/
export async function finaleFronts(library: Library, story: StoryState | undefined, first: readonly string[]): Promise<{ name?: string; members: string[] }[]> {
  if (!story) return []
  const teams = await Promise.all((await partiesOf(library)).map(async (party) => (await actOneDone(library, story, party) ? party : undefined)))
  return teams.filter((party): party is Party => !!party).map((party) => ({ ...(party.name && { name: party.name }), members: party.members.filter((id) => !first.includes(id)).slice(0, 5) })).filter((team) => team.members.length)
}

/** A city's op: its `objective` is fought on two fronts (docs/op.md). */
export const OP = /^home\/([^/]+)\/op\/objective$/
/** Who could hold the op's second front: the city's teams you've sat down with, each without whoever's on the first front, the
 * most free first and the pack's order on a tie (docs/op.md, "The second front, held by three teams"). */
export async function secondFronts(library: Library, story: StoryState | undefined, city: string, first: readonly string[]): Promise<{ name?: string; members: string[] }[]> {
  return frontsFrom(await teamsHome(library, story, city), first)
}
/** The teams that could hold the second front, from the city's: each without anybody on the first front, five at most, nobody left
 * out, the most free first and the pack's order on a tie. */
export function frontsFrom(teams: readonly { name?: string; members: readonly string[] }[], first: readonly string[]): { name?: string; members: string[] }[] {
  const free = teams.map((team) => ({ ...(team.name && { name: team.name }), members: team.members.filter((id) => !first.includes(id)).slice(0, 5) }))
  return free.filter((team) => team.members.length).map((team, i) => ({ team, i })).sort((a, b) => b.team.members.length - a.team.members.length || a.i - b.i).map(({ team }) => team)
}
/** The second front of a fight, if it has one (docs/city.md, "Upkeep": the readiness before every two-front fight): a city's op,
 * a pair's stronghold and the finale. The fight reads it to set its fronts, and the road and the book to show the city's readiness
 * beside the chapter, so the three can't disagree. Nothing for any other fight, a city's node included (one front, night.md). */
export async function frontsFor(library: Library, story: StoryState | undefined, encounter: string, first: readonly string[]): Promise<{ name?: string; members: string[] }[]> {
  const city = OP.exec(encounter)?.[1]
  if (city) return secondFronts(library, story, city, first)
  if (PAIR_FREE.test(encounter)) return (await pairFront(library, first)).teams
  if (FINALE.test(encounter)) return finaleFronts(library, story, first)
  return []
}
/** The fight of a chapter that might be on two fronts: an op's and a stronghold's `objective`, and the finale's own. */
export const twoFrontFightOf = (chapter: string): string | undefined =>
  /^home\/[^/]+\/op$/.test(chapter) || /^pair\/\d+\/free$/.test(chapter) ? `${chapter}/objective` : chapter === 'story/finale' ? 'story/finale/fight' : undefined
/** Whether a chapter's fight will be on two fronts as things stand, so the city's readiness belongs beside it. */
export async function readsReadiness(library: Library, story: StoryState | undefined, chapter: string, cast: readonly string[]): Promise<boolean> {
  const fight = twoFrontFightOf(chapter)
  return !!fight && (await frontsFor(library, story, fight, cast.slice(0, 5))).length > 0
}

