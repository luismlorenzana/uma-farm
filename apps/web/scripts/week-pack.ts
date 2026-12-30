// Only the offline phone walk imports this pack. A week in an established relationship is possible from day one here.
import { DATE_LOOKS, buildPack, memoryFiles, type ArtLayer, type Piece, type Step } from '@luismlorenzana/uma-engine'
import { farmLife } from '../src/days/projects.ts'
import { STRANGER } from '@luismlorenzana/uma-life'
import { openingPieces } from '../src/opening.ts'

// A separate profile starts on the last day of courtship, with a second courtship five dates in.
export const household = {
  ...farmLife,
  start(world: Parameters<typeof farmLife.start>[0]) {
    const initial = farmLife.start(world)
    return { ...initial, bonds: {
      [her]: { ...STRANGER, tier: 'dating', steps: 6 },
      'sample-neighbour-1': { ...STRANGER, tier: 'dating', steps: 6, dates: 5 },
    } }
  },
}

const her = 'sample-heroine', path = `heroine/${her}`
// A transparent test pixel with a different URL fragment for each synthetic choice.
export const dateLayer: ArtLayer = {
  source: 'authored',
  find: (_, slot) => slot.kind === 'splash' && slot.subject === her && DATE_LOOKS.some(group => group === slot.look)
    ? { width: 1, height: 1, url: 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=#' + slot.look } : undefined,
}
function scene(id: string, title: string, steps: Step[]): Piece {
  return { id, kind: 'scene', source: 'stand-in', heroine: her, data: { title, place: 'here', cast: [her], steps } }
}

export async function openingPack() {
  const pieces = openingPieces().filter((p) => !p.id.startsWith(path) && p.kind !== 'release' && p.id !== 'story/first-day/scene')
  const calendar = pieces.find((p) => p.id === 'calendar/year')
  if (!calendar || calendar.kind !== 'calendar') throw new Error('Missing calendar fixture')
  calendar.data = { ...calendar.data, years: { before: '◇', after: '', offset: 319, format: 'prefix' } }
  pieces.push(
    scene('story/first-day/scene', 'Start', [{ narrate: 'Monday.' }]),
    scene(`${path}/opening-1`, 'A call', [{ narrate: 'First call.' }]),
    scene(`${path}/opening-2`, 'Already together', [{ narrate: 'A new week.' }, { earn: 'tier/dating' }]),
    scene(`${path}/met`, 'Earlier', [{ narrate: 'Hello.' }, { earn: 'tier/met' }]),
    scene(`heroine/${her}/friend-1`, 'A friend', [{ narrate: 'Good company.' }, { earn: 'tier/friend' }]),
    // One road to Trusted (uma-canon pages/bonds.md): her third friendship scene gives no tier, and only her trust scene does.
    scene(`heroine/${her}/friend-3`, 'Good company', [{ narrate: 'We remember.' }]),
    scene(`${path}/trusted`, 'Trust', [{ narrate: 'A secret.' }, { earn: 'tier/trusted' }]),
    scene(`${path}/courtship`, 'Together', [{ narrate: 'Together.' }, { earn: 'tier/dating' }]),
    { id: `${path}/date/1`, kind: 'date', heroine: her, source: 'stand-in', data: { kind: 'table', place: 'here', title: 'A table', anyDay: true } },
    scene(`${path}/date/1/together`, 'A table', [{ narrate: 'Two cups.' }]),
    scene(`${path}/date/1/invite`, 'An invitation', [{ say: 'her', line: 'I’d like to stay. Would you?' },
      { choice: 'answer', options: [{ id: 'stay', label: 'Yes' }, { id: 'not-tonight', label: 'Another day' }] }]),
    scene(`${path}/date/1/night`, 'After dark', [{ narrate: 'The curtains close.' }]),
    scene(`${path}/date/1/morning`, 'Good morning', [{ narrate: 'Breakfast for two.' }]),
  )
  for (const id of [her, 'sample-neighbour-1']) {
    const prefix = 'heroine/' + id
    for (const [part, tier] of [['met','met'],['friend-1','friend'],['friend-3',null],['trusted','trusted'],['courtship','dating']] as const) {
      if (!pieces.some(p => p.id === prefix + '/' + part)) {
        pieces.push({ ...scene(prefix + '/' + part, part, tier ? [{ earn: `tier/${tier}` }] : [{ narrate: 'We remember.' }]), heroine: id })
      }
    }
    pieces.push(
      { ...scene(prefix + '/true-love', 'A question', [
        { say: 'her', line: 'Will you marry me?' },
        { choice: 'marry', options: [
          { id: 'yes', label: 'Yes', then: [{ narrate: 'The music starts.' }, { earn: 'tier/true-love' }] },
          { id: 'not-yet', label: 'Later', then: [{ narrate: 'We can wait.' }] },
        ] },
      ]), heroine: id },
      { ...scene(prefix + '/ending', 'One more key', [{ narrate: 'We share a drawer.' }, { earn: 'ending' }]), heroine: id },
    )
  }
  // Numeric selectors run backwards here. Every look has the same activity kind.
  const firstDate = path + '/date/1'
  const sample = pieces.filter(p => p.id === firstDate || p.id.startsWith(firstDate + '/'))
  // Keep an unbound copy, as in the current pack. A number alone never chooses a look.
  for (const piece of sample) pieces.push({ ...piece, id: piece.id.replace(firstDate, path + '/date/' + (DATE_LOOKS.length + 1)) })
  for (const [i, dateLook] of DATE_LOOKS.entries()) {
    const n = DATE_LOOKS.length - i
    for (const piece of sample) {
      const id = piece.id.replace(firstDate, path + '/date/' + n)
      if (n === 1) {
        if (piece.kind === 'date') piece.data = { ...piece.data, dateLook }
      } else if (piece.kind === 'date') pieces.push({ ...piece, id, data: { ...piece.data, dateLook } })
      else pieces.push({ ...piece, id })
    }
  }
  const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'sample-week', pieces })
  return { ref, files, read: memoryFiles(files) }
}
