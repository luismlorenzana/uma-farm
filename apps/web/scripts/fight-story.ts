// An invented story for the checks and the tests, never for a player: a team of five who aren't anybody, and a scene with one of
// each kind of fight in it.
import { buildPack, memoryFiles, type Piece, type Scene } from '@luismlorenzana/uma-engine'

const FIVE = [['ada', 'Adelaide', 'gale', 'blade', 'striker', 'held', 'finisher'], ['bel', 'Bel', 'storm', 'shot', 'trickster', 'weak', 'jumps'], ['cass', 'Rosalind', 'flame', 'spell', 'blaster', 'trouble', 'spots'], ['dot', 'Dot', 'radiance', 'blade', 'guard', 'cover', 'feeds'], ['eve', 'Eve', 'frost', 'spell', 'support', 'heal', 'lowlight']] as const
/** One Lieutenant to meet alone, then another city's Herald with both of hers back beside her. */
const FOES = [['made-up.outer.lieutenant-1', 'Marrable Quillfeather', 'tide', 'lieutenant'], ['made-up.outer.lieutenant-2', 'Tamsin Oake', 'flame', 'lieutenant'], ['made-up.inner.lieutenant-2', 'Hester Pym', 'radiance', 'lieutenant'], ['made-up.outer.herald-2', 'Philippa Vane', 'flame', 'herald']] as const
/** Her opening, then the fights a team meets, in the order they'd come. Each is a place to stop and look. */
export const FIGHTS = ['opening', 'party/1/strike/road', 'party/1/strike/objective', 'party/1/lieutenant/objective', 'pair/1/free/objective'] as const

const piece = (id: string, kind: string, data: unknown, heroine?: string) => ({ id, kind, source: 'stand-in', data, ...(heroine && { heroine }) }) as unknown as Piece
const line = (id: string, words: string) => piece(id, 'line', { say: 'her', line: words })
const scene = (title: string, steps: Scene['steps']): Scene => ({ title, place: 'made-up-lane', cast: [FIVE[0][0]], steps })
const chapter = (id: string, foes: readonly string[]) => piece(id, 'chapter', { title: 'A made-up night', act: 1, steps: [], after: [], cast: FIVE.map(([her]) => her), foes, journal: '', thread: '' })

/** Which fights her opening has, and whether the two of you have met by the end of it. If not, that waits for the day. */
interface Story { release: string; fights: readonly string[]; meets: boolean }
function pieces({ fights, meets }: Story): Piece[] {
  const first = FIVE[0][0]
  return [
    piece('place/made-up-lane', 'place', { name: 'Thimble Lane' }),
    ...FIVE.flatMap(([id, name, element, style, part, habit, flourish]) => [
      piece(`person/${id}`, 'person', { name: `${name} Thimble`, short: name, work: 'the bell shop', home: 'made-up-lane', party: 1, element }), piece(`sheet/${id}`, 'sheet', { element, style, part, habit, flourish }),
      // As long as the longest there is, so nothing longer can surprise a screen.
      line(`heroine/${id}/battle/strike/1`, 'That one was for the window, and this one is for the door!'), line(`heroine/${id}/battle/pass/1`, 'Catch!'), line(`heroine/${id}/battle/fall/1`, 'Oh, bother.'), line(`heroine/${id}/battle/rise/1`, 'Up again.'), line(`heroine/${id}/battle/together/1`, 'All of us, now, and mind the lamp post!'),
    ]),
    piece('party/1', 'party', { number: 1, members: FIVE.map(([id]) => id), pair: 1, name: 'The Five of Thimbles', wave: 1, foe: FOES[0][0], home: 'made-up-lane' }),
    piece('release/parties', 'release', { parties: [1] }),
    ...FOES.flatMap(([slot, name, coven, rank]) => [
      piece(`foe/${slot}`, 'foe', { slot, name }), piece(`foe/${slot}/sheet`, 'lead', { coven, rank }),
      line(`foe/${slot}/talk/1`, 'Every messenger in this city brings me something, except you. Did you forget it?'), line(`foe/${slot}/offer/1`, 'My voice could carry your wish to every window. You’d hear the answer before the bells did.'), line(`foe/${slot}/lost/1`, 'I forgot the sound my own front door makes.'), line(`foe/${slot}/home/1`, 'Tell them I’m coming on foot.'),
    ]),
    chapter('party/1/strike', []), chapter('party/1/lieutenant', [FOES[0][0]]), chapter('pair/1/free', FOES.slice(1).map(([slot]) => slot)),
    line(`heroine/${first}/battle/first-bloom`, 'What’s this? Is this *me*? Oh, I could get used to this!'), line(`heroine/${first}/battle/first-again`, 'She’s down, and I’m still *going*! Who’s next?'), line(`heroine/${first}/battle/first-hint`, 'The big one swings back first. Get it *then*.'),
    piece(`heroine/${first}/opening-1`, 'scene', scene('One lamp', [{ narrate: 'A lamp goes out in Thimble Lane.' }, { say: 'her', line: 'That one never goes out.', mood: 'surprised' }, { choice: 'look', options: [{ id: 'yes', label: 'Go and look.' }, { id: 'too', label: 'Go and look, together.' }] },
      // Long enough to put the game down in the middle of it.
      { narrate: 'The lane has eleven lamps. Nine of them are watching you.' }, { say: 'her', line: 'I count them every night. Don’t ask what happens if I get to twelve.', mood: 'thinking' }, { narrate: 'She doesn’t take your arm. She just walks close enough that it would be easy.' }, { say: 'her', line: 'There. Mind the step. It isn’t always there.', mood: 'happy' }]), first),
    piece(`heroine/${first}/opening-2`, 'scene', scene('And another', [...fights.flatMap((battle): Scene['steps'] => [{ narrate: 'It’s gone grey.' }, { battle }]), { say: 'her', line: 'Well. That’s the lane.', mood: 'happy' }, ...(meets ? [{ earn: 'tier/met' } as const] : [])]), first),
    piece(`heroine/${first}/met`, 'scene', scene('Hello', [{ say: 'her', line: 'Hello again.', mood: 'happy' }, { earn: 'tier/met' }]), first),
  ]
}
export async function story(told: Story) {
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: told.release, pieces: pieces(told) })
  return { ref, files, read: memoryFiles(files) }
}
/** Every kind of fight there is, one after the other. */
export const samplePack = () => story({ release: 'sample-fights', fights: FIGHTS, meets: true })
