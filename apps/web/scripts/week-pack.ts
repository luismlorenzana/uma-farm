// Only the offline phone walk imports this pack. A week in an established relationship is possible from day one here.
import { buildPack, memoryFiles, type Piece, type Step } from '@luismlorenzana/uma-engine'
import { openingPieces } from '../src/opening.ts'

const her = 'sample-heroine', path = `heroine/${her}`
function scene(id: string, title: string, steps: Step[]): Piece {
  return { id, kind: 'scene', source: 'stand-in', heroine: her, data: { title, place: 'here', cast: [her], steps } }
}

export async function openingPack() {
  const pieces = openingPieces().filter((p) => !p.id.startsWith(path) && p.kind !== 'release' && p.id !== 'story/first-day/scene')
  pieces.push(
    scene('story/first-day/scene', 'Start', [{ narrate: 'Monday.' }]),
    scene(`${path}/opening-1`, 'A call', [{ narrate: 'First call.' }]),
    scene(`${path}/opening-2`, 'Already together', [{ narrate: 'A new week.' }, { earn: 'tier/dating' }]),
    scene(`${path}/met`, 'Earlier', [{ narrate: 'Hello.' }, { earn: 'tier/met' }]),
    scene(`heroine/${her}/friend-1`, 'A friend', [{ narrate: 'Good company.' }, { earn: 'tier/friend' }]),
    scene(`heroine/${her}/trusted`, 'Trust', [{ narrate: 'A secret.' }, { earn: 'tier/trusted' }]),
    scene(`${path}/courtship`, 'Together', [{ narrate: 'Together.' }, { earn: 'tier/dating' }]),
    { id: `${path}/date/1`, kind: 'date', heroine: her, source: 'stand-in', data: { kind: 'table', place: 'here', title: 'A table', anyDay: true } },
    scene(`${path}/date/1/together`, 'A table', [{ narrate: 'Two cups.' }]),
    scene(`${path}/date/1/invite`, 'An invitation', [{ say: 'her', line: 'I’d like to stay. Would you?' },
      { choice: 'answer', options: [{ id: 'stay', label: 'Yes' }, { id: 'not-tonight', label: 'Another day' }] }]),
    scene(`${path}/date/1/night`, 'After dark', [{ narrate: 'The curtains close.' }]),
    scene(`${path}/date/1/morning`, 'Good morning', [{ narrate: 'Breakfast for two.' }]),
  )
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'sample-week', pieces })
  return { ref, files, read: memoryFiles(files) }
}
