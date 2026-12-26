// What the game plays until a story is released to it, and what a visitor with no account ever sees: uma-engine's invented mechanic and
// her stuck tram, with her first fight in the middle of it. Nobody and nowhere here is from the story. It's part of the build, so it
// plays with no API and no signal.
import { buildPack, memoryFiles, type Piece, type Scene } from '@luismlorenzana/uma-engine'
import { samplePieces } from '@luismlorenzana/uma-engine/sample'
import { MAPS } from '@luismlorenzana/uma-life'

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
export function openingPieces(): Piece[] {
  const { areas } = MAPS.farm
  return [
    ...samplePieces('farm').map((one) => {
      if (one.id === `person/${HER}`) return { ...one, data: { ...(one.data as object), element: 'radiance' } } as Piece
      if (one.id !== MET) return one
      // Just before the bell rings by itself.
      const met = one.data as Scene, at = met.steps.findIndex((step) => 'sound' in step)
      if (at < 0) throw new Error('The invented scene has changed: there’s no bell to fight before')
      return { ...one, data: { ...met, steps: [...met.steps.slice(0, at), ...FIGHT, ...met.steps.slice(at)] } } as Piece
    }),
    piece(`sheet/${HER}`, 'sheet', { element: 'radiance', style: 'blade', part: 'striker', habit: 'held', flourish: 'finisher' }),
    line('first-bloom', 'Why am I lit up? Never mind. I like it.'), line('first-again', 'One down, and I’m not even tired!'), line('first-hint', 'The big one winds up first. Get it *then*.'),
    line('strike/1', 'Off my tram!'), line('strike/2', 'Mind the paintwork!'), line('strike/3', 'That’s for the window!'),
    ...areas.flatMap((area, i) => [piece(`place/${area.id}`, 'place', { name: QUARTERS[i]! }), piece(`place/${area.id}-farm`, 'place', { name: FARMS[i]! })]),
    piece(`place/${areas[0]!.spots[0]!.id}`, 'place', { name: CAFE }),
  ]
}
export async function openingPack() {
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'opening-1', pieces: openingPieces() })
  return { ref, files, read: memoryFiles(files) }
}
