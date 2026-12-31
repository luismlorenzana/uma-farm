// What the game plays until a story is released to it, and what a visitor with no account ever sees: uma-engine's invented mechanic and
// her stuck tram, with her first fight in the middle of it. Nobody and nowhere here is from the story. It's part of the build, so it
// plays with no API and no signal.
import { buildPack, memoryFiles, type Piece, type Scene } from '@luismlorenzana/uma-engine'
import { samplePieces } from '@luismlorenzana/uma-engine/sample'
import { calendarOf, MAPS } from '@luismlorenzana/uma-life'

const HER = 'sample-heroine', FRIEND = 'sample-friend', MET = `heroine/${HER}/met`
type Steps = Scene['steps']
/** The lights go out, and there's one way to get them back. */
const FIGHT: Steps = [
  { say: FRIEND, line: 'I’ll fetch you both a tea. Shout if it moves.', mood: 'happy' },
  { move: FRIEND, to: 'away' },
  { narrate: 'Nobody gets to shout. The lights go out from the back of the tram, one window at a time, and all the colour on the bridge goes with them.' },
  { say: 'her', line: 'That isn’t the left side.', mood: 'surprised' },
  { narrate: 'Something drops off the roof, and something bigger lands after it. They haven’t a colour between them, and they both want your lantern.' },
  { say: 'her', line: 'Keep it lit, {name}. I’ve got a spanner and a very bad temper.', mood: 'determined' },
  { battle: 'opening' },
  { narrate: 'The colour comes back the way it left, one window at a time.' },
  { say: 'her', line: 'Was I glowing? I was *glowing*. Don’t tell the depot.', mood: 'laughing' },
]
/** Life reads its places' ids out when nobody has named them, and those are the story's own. These are only words. */
const QUARTERS = ['The Market', 'The Hill', 'The Waterside', 'The Yards', 'The Front'], FARMS = ['Penny Farm', 'Top Field Farm', 'Long Ditch Farm', 'Chimney Farm', 'Last Gate Farm'], CAFE = 'The corner café'

const piece = (id: string, kind: string, data: unknown, heroine?: string) => ({ id, kind, source: 'stand-in', data, ...(heroine && { heroine }) }) as unknown as Piece
const line = (id: string, words: string) => piece(`heroine/${HER}/battle/${id}`, 'line', { say: 'her', line: words }, HER)
// Invented neighbours for the offline walk. They have no place in a released pack.
const neighbours = ['Blue', 'Green', 'Pink', 'Gold']
const others = neighbours.map((_, i) => `sample-neighbour-${i + 1}`)
const members = [HER, ...others]
function neighboursOf(met: Scene) {
  const quiet = (title: string, line: string) => ({ title, place: met.place, cast: members, steps: [{ narrate: line }] })
  const actOne = (id: string, title: string, after: string): Piece[] => [
    piece(id, 'chapter', { title, act: 1, cast: members, after: [after], steps: [{ kind: 'fight', scene: `${id}/fight` }], foes: [], journal: `${title}.`, thread: title }),
    piece(`${id}/fight`, 'scene', { title, place: met.place, cast: members, steps: [{ narrate: 'Something on the line has its eye on the lantern.' }, { battle: `${id}/objective` }, { narrate: 'The tram runs on time, for once.' }] }),
  ]
  return [
    piece('party/1', 'party', { number: 1, members, name: 'The depot', home: TOWN }),
    piece('release/parties', 'release', { parties: [1] }),
    ...others.flatMap((id, i) => [
      piece(`person/${id}`, 'person', { name: neighbours[i], work: 'the depot', party: 1, element: 'radiance' }),
      piece(`heroine/${id}/met`, 'scene', { ...quiet('Hello', 'You trade names and compare tickets.'), steps: [{ say: 'her', line: 'Have we missed the last one?' }, { earn: 'tier/met' }] }, id),
      piece(`heroine/${id}/opening-1`, 'scene', quiet('The ticket', 'There’s a ticket on the seat, still warm.'), id),
      piece(`heroine/${id}/opening-2`, 'scene', { ...quiet('The fare', 'The lights come back.'), steps: [{ narrate: 'The ticket turns grey.' }, { battle: 'opening' }, { narrate: 'The lights come back.' }] }, id),
      piece(`sheet/${id}`, 'sheet', { element: 'radiance', style: 'blade', part: 'striker', habit: 'held', flourish: 'finisher' }),
    ]),
    piece(`heroine/${HER}/gathering`, 'scene', quiet('All aboard', 'Five tickets land on the counter.'), HER),
    piece('party/1/chat', 'chapter', { title: 'Last stop', act: 0, cast: members, after: [`heroine/${HER}/gathering`], steps: [{ kind: 'scene', scene: 'party/1/chat/scene' }], foes: [], journal: 'Five tickets.', thread: 'Last stop' }),
    piece('party/1/chat/scene', 'scene', quiet('Last stop', 'All five agree to take the early tram.')),
    // The team's Act I (docs/night.md, "When a line runs"): three chapters from the book, a fight in each, before its line runs.
    ...actOne('party/1/strike', 'The first job', 'party/1/chat'),
    ...actOne('party/1/lost', 'Brought home', 'party/1/strike'),
    ...actOne('party/1/lieutenant', 'Driven off', 'party/1/lost'),
    ...townOf(met),
  ]
}
/** The town at the end of the line, for the road (docs/night.md, "The road"): an arc of five chapters and the team's evening at
 * its base, with nobody and nothing from the story in them. Its streets are bouts by day, and its op is fought. */
const TOWN = 'sample-town', TOWN_ARC = `home/${TOWN}`, LEADERS = ['Rust', 'Slate', 'Moss', 'Plum']
function townOf(met: Scene): Piece[] {
  type Part = 'scene' | 'hook' | 'road' | 'fight' | 'end'
  const chapter = (id: string, title: string, parts: readonly [Part, Steps][], after: string[], cast: readonly string[] = members, act = 2) => [
    piece(id, 'chapter', { title, act, cast, after, steps: parts.map(([kind]) => ({ kind, scene: `${id}/${kind}` })), foes: [], journal: `${title}.`, thread: title }),
    ...parts.map(([kind, steps]) => piece(`${id}/${kind}`, 'scene', { title, place: met.place, cast, steps })),
  ]
  const fought = (id: string, title: string, after: string, cast?: readonly string[], act = 2, more: string[] = []): Piece[] => chapter(id, title, [
    ['hook', [{ narrate: 'Somebody has to go and ask.' }]],
    ['road', [{ narrate: 'Somebody’s in the way.' }, { battle: `${id}/road` }]],
    ['fight', [{ narrate: 'Here’s the one who decides.' }, { battle: `${id}/objective` }]],
    ['end', [{ say: 'her', line: 'That went better than the tram.' }]],
  ], [after, ...more], cast, act)
  // The town's five Leaders, for its op's first front (docs/op.md): her, and four from other depots who have no roads of their own.
  const leaders = [HER, ...LEADERS.map((_, i) => `sample-leader-${i + 1}`)]
  return [
    ...LEADERS.flatMap((name, i) => [
      piece(`person/sample-leader-${i + 1}`, 'person', { name, work: 'another depot', element: (['storm', 'tide', 'gale', 'frost'] as const)[i]! }),
      piece(`sheet/sample-leader-${i + 1}`, 'sheet', { element: (['storm', 'tide', 'gale', 'frost'] as const)[i]!, style: (['shot', 'spell', 'blade', 'spell'] as const)[i]!, part: (['trickster', 'blaster', 'guard', 'support'] as const)[i]!, habit: (['weak', 'trouble', 'cover', 'heal'] as const)[i]!, flourish: (['jumps', 'spots', 'feeds', 'lowlight'] as const)[i]! }),
    ]),
    piece(`place/${TOWN}`, 'place', { name: 'Down the line' }),
    ...chapter(`${TOWN_ARC}/arrive`, 'The end of the line', [['scene', [{ narrate: 'The train lets you off where the rails stop.' }]]], []),
    ...fought(`${TOWN_ARC}/street-1`, 'Top of the hill', `${TOWN_ARC}/arrive`),
    ...fought(`${TOWN_ARC}/street-2`, 'Bottom of the hill', `${TOWN_ARC}/street-1`),
    ...fought(`${TOWN_ARC}/op`, 'All of it at once', `${TOWN_ARC}/street-2`, leaders),
    ...chapter(`${TOWN_ARC}/base`, 'A room over the depot', [['scene', [{ narrate: 'Somebody hands you a key and a broom.' }]]], [`${TOWN_ARC}/op`]),
    ...chapter('party/1/evening', 'A night in', [['scene', [{ say: 'her', line: 'Nobody’s on shift. Sit down.' }]]], [`${TOWN_ARC}/base`]),
    // After the base (docs/story.md, "After a city's base"): the story's reveal, then the pair's Act III from the book. The invented
    // team has no sister team, so its stronghold is fought on one front.
    ...chapter('story/reveal', 'Who was behind it', [['scene', [{ narrate: 'Somebody finally explains the timetable.' }]]], [`${TOWN_ARC}/base`], members, 2),
    ...fought('pair/1/crossing', 'The other depot', 'story/reveal', members, 3, ['party/1/evening']),
    ...fought('pair/1/free', 'The sheds, all at once', 'pair/1/crossing', members, 3),
    ...chapter('pair/1/homecoming', 'Everybody home', [['scene', [{ narrate: 'Ten of them, and a few guests, and not enough chairs.' }]]], ['pair/1/free'], members, 3),
    // Act IV: the town's node, the two who rule the dark there, on its trip once the pair's home (docs/night.md, "A city's arc").
    ...chapter(`${TOWN_ARC}/node`, 'The two at the end of the line', [['fight', [{ narrate: 'Two of them, and they’ve been expecting you.' }, { battle: `${TOWN_ARC}/node/fight` }]], ['end', [{ say: 'her', line: 'Last stop. Everybody off.' }]]], ['pair/1/homecoming'], members, 4),
    // The game's finale, in the deep with everybody, and its ending (docs/story.md, "The finale, and the ending"). The true ending is
    // the shared shell's to offer.
    ...chapter('story/finale', 'The last stop', [['fight', [{ narrate: 'Everybody, and the lantern, and one more door.' }, { battle: 'story/finale/fight' }]], ['end', [{ narrate: 'The lights come up all the way down the line.' }]]], [`${TOWN_ARC}/node`], members, 4),
    ...chapter('story/ending', 'The early tram', [['scene', [{ narrate: 'Everybody who mattered, and then only a few, on the early tram.' }]]], ['story/finale'], members, 5),
  ]
}
export function openingPieces(): Piece[] {
  const { areas } = MAPS.farm
  const sample = samplePieces('farm'), met = sample.find((one) => one.id === MET)!.data as Scene
  const at = met.steps.findIndex((step) => 'sound' in step)
  if (at < 0) throw new Error('The invented scene has changed: there’s no bell to fight before')
  return [
    ...sample.filter((one) => one.id !== MET).map((one) => one.id === `person/${HER}`
      ? piece(one.id, 'person', { ...(one.data as object), element: 'radiance', party: 1 }) : one),
    ...neighboursOf(met),
    piece('calendar/year', 'calendar', { ...calendarOf('farm'), festivals: [{ id: 'sample-fair', name: 'Ticket fair', season: 0, day: 6 }, { id: 'sample-cup', name: 'Ribbon cup', season: 0, day: 14 }] }),
    piece('story/first-day/scene', 'scene', { ...met, title: 'First day', steps: met.steps.slice(0, 1) }),
    piece(`heroine/${HER}/opening-1`, 'scene', { ...met, steps: met.steps.slice(1, at) }, HER),
    piece(`heroine/${HER}/opening-2`, 'scene', { ...met, title: 'The bell', steps: [...FIGHT, ...met.steps.slice(at)] }, HER),
    piece(MET, 'scene', { ...met, steps: met.steps.slice(-2) }, HER),
    piece(`sheet/${HER}`, 'sheet', { element: 'radiance', style: 'blade', part: 'striker', habit: 'held', flourish: 'finisher' }),
    line('first-bloom', 'Why am I lit up? Never mind. I like it.'), line('first-again', 'I knocked it down! That gives me another turn.'), line('first-hint', 'The big one winds up first. Get it *then*.'),
    line('strike/1', 'Off my tram!'), line('strike/2', 'Mind the paintwork!'), line('strike/3', 'That’s for the window!'),
    ...areas.flatMap((area, i) => [piece(`place/${area.id}`, 'place', { name: QUARTERS[i]! }), piece(`place/${area.id}-farm`, 'place', { name: FARMS[i]! })]),
    piece(`place/${areas[0]!.spots[0]!.id}`, 'place', { name: CAFE }),
  ]
}
export async function openingPack() {
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'opening-2', pieces: openingPieces() })
  return { ref, files, read: memoryFiles(files) }
}
