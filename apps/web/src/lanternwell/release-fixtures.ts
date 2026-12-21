import { createHash } from 'node:crypto'
import { canonicalLanternwell, createRehearsal, parseLanternwellEdition,
  type LanternwellEdition, type LanternwellManifest } from '@farm/domain'
import { verifyBook } from './book'

export function foundation(source: LanternwellEdition['source'], added = false): LanternwellEdition {
  return {
    source, version: 1,
    areas: [
      ...Array.from({ length: 5 }, (_, i) => ({ id: 'plot-' + i, kind: 'quarter' as const, name: 'Plot ' + i })),
      { id: 'lantern-house', kind: 'house', name: 'House' },
      { id: 'under-well', kind: 'hollow', name: 'Under the well' },
      { id: 'marsh', kind: 'city', name: 'Marsh' },
    ],
    places: [{ id: 'well', kind: 'well', area: 'lantern-house', name: 'Well' },
      { id: 'breach', kind: 'front', area: 'under-well', name: 'Breach' },
      { id: 'station', kind: 'station', area: 'marsh', name: 'Station' }],
    people: [{ id: 'reed', name: 'Reed', quarter: 'plot-0', team: 1, romance: true }],
    teams: [{ number: 1, city: 'marsh', leader: 'reed' }],
    chapters: [{ id: 'first-light', order: 1, act: 1, kind: 'bloom', battles: 1, area: 'under-well',
      leads: ['reed'], cast: ['reed'], needs: [] },
    ...(added ? [{ id: 'second-light', order: 2, act: 1, kind: 'ending' as const, battles: 0,
      leads: ['reed'], cast: ['reed'], needs: ['first-light'] }] : [])],
  }
}

export function edition(added = false) {
  const catalog = foundation('accepted', added)
  return parseLanternwellEdition({ ...catalog, campaign: { version: 1, scripts: [...createRehearsal(catalog).values()] } })
}

export async function fixture(book = edition(), profile = 'accepted', commands = 1) {
  const text = canonicalLanternwell(book)
  const manifest: LanternwellManifest = { version: 1, commands, kind: book.source, profile,
    release: createHash('sha256').update(text).digest('hex'), bytes: Buffer.byteLength(text) }
  return { text, manifest, choice: { kind: book.source, profile, book: await verifyBook(manifest, text, book.source) } }
}

export function homeRoadEdition() {
  const catalog = foundation('accepted', true)
  catalog.areas.push({ id: 'marsh-mirror', kind: 'hollow', city: 'marsh', name: 'Marsh Mirror' })
  catalog.places.push({ id: 'marsh-front', kind: 'front', area: 'marsh-mirror', name: 'Marsh Front' })
  catalog.people.push({ id: 'ivy', name: 'Ivy', quarter: 'plot-0', team: 1, romance: true },
    { id: 'fern', name: 'Fern', quarter: 'plot-1', team: 1 })
  Object.assign(catalog.chapters[0]!, { kind: 'free', battles: 0 })
  Object.assign(catalog.chapters[1]!, { kind: 'op', area: 'marsh-mirror', battles: 1, cast: ['reed', 'ivy', 'fern'] })
  return parseLanternwellEdition({ ...catalog, campaign: {
    version: 1,
    dates: [
      { actor: 'reed', place: 'well', minRomance: 1, invitation: 'Stay and watch the lamps with me?',
        accept: 'The last lamp went out as you talked.', decline: 'She waves goodbye at the well.' },
      { actor: 'ivy', place: 'well', minRomance: 1, invitation: 'Shall we take another walk?',
        accept: 'You walked as far as the final gate.', decline: 'She wishes you a good evening.' },
    ],
    perks: [{ actor: 'reed', lines: { early: 'Follow my light.', middle: 'We will hold here.',
      romance: 'I know the way back to you.', top: 'Together, then.' } }],
    scripts: [
      { chapter: 'first-light', entry: 'well', start: 'ending',
        nodes: [{ id: 'ending', kind: 'ending', text: 'The Road is open.' }] },
      { chapter: 'second-light', entry: 'station', start: 'choice', nodes: [
        { id: 'choice', kind: 'choice', prompt: 'Which way should we go?', options: [
          { id: 'guard', label: 'Hold the gate', stance: 'guard', next: 'camp' },
          { id: 'focus', label: 'Follow the lights', stance: 'focus', next: 'camp' },
        ] },
        { id: 'camp', kind: 'camp', next: 'front' },
        { id: 'front', kind: 'encounter', place: 'marsh-front', next: 'ending', seats: 1, rationGrade: 1,
          fighters: [{ id: 'reed', style: 'blade', element: 'flame' }, { id: 'ivy', style: 'shot', element: 'tide' }],
          enemies: [{ id: 'test-foe', name: 'Mist Guard', weak: 'shot', element: 'frost', hp: 14, shield: 2, power: 8 }] },
        { id: 'ending', kind: 'ending', text: 'A brass seed returns to the farm.' },
      ] },
    ],
  } })
}

export function homeStoryEdition(withStories = true) {
  const book = homeRoadEdition()
  book.places.push({ id: 'cafe', kind: 'cafe', area: 'lantern-house', name: 'Candle Cafe' })
  Object.assign(book.chapters[0]!, { kind: 'bloom', battles: 1 })
  const scene = (id: string, ...lines: string[]) => ({ id, place: 'cafe', lines })
  return parseLanternwellEdition({ ...book, campaign: { ...book.campaign, version: 1,
    dates: [{ ...book.campaign!.dates![0], place: 'cafe' }],
    scripts: [{ chapter: 'first-light', entry: 'well', start: 'camp', nodes: [
      { id: 'camp', kind: 'camp', next: 'front' },
      { id: 'front', kind: 'encounter', place: 'breach', next: 'ending', seats: 1, rationGrade: 1,
        fighters: [{ id: 'reed', style: 'blade', element: 'flame' }],
        enemies: [{ id: 'shard', name: 'Window Shard', weak: 'shot', element: 'frost', hp: 9, shield: 1, power: 3 }] },
      { id: 'ending', kind: 'ending', text: 'The keeper carries a lamp back to the Well.' },
    ] }],
    ...(withStories && { homeStories: [{
      actor: 'reed', first: scene('reed-intro', 'Do you know whose lamp this was?', 'Let me show you the mark.'),
      visits: [scene('reed-repeat-1', 'The glass is ready.'), scene('reed-repeat-2', 'Bring it here when the street is quiet.')],
      courtship: scene('reed-courtship', 'Would you walk back here with me?'),
      participation: { invite: scene('reed-house-invite', 'I will bring the lamp by.'), gathering: scene('reed-house-visit', 'Leave it on the table.', 'The lamp has a home.') },
      date: { invitation: scene('reed-date-invitation', 'I saved the corner table.', 'Stay awhile?'),
        stay: scene('reed-date-stay', 'We stayed until the lamp went out.', 'See you tomorrow.'),
        decline: scene('reed-date-decline', 'Of course. Goodnight.', 'The table will be here.'),
        nextDay: { stay: scene('reed-next-stay', 'Last night was lovely.'), decline: scene('reed-next-decline', 'Good morning. The lamp is ready.') } },
    }, {
      actor: 'fern', first: scene('fern-intro', 'The basket is mine.'), visits: [scene('fern-repeat', 'I finished the basket.')],
      participation: { invite: scene('fern-house-invite', 'I will come to the House.'), gathering: scene('fern-house-visit', 'Here is my basket.') },
    }] }),
  } })
}

/** Invented accepted addendum used by the installed chapter and calendar tests. */
export function twoPartyEdition() {
  const book = homeStoryEdition()
  const campaign = book.campaign!
  const scene = (id: string, place: string, line: string) => ({ id, place, lines: [line] })
  const newChapter = 'market-awakening'
  book.chapters.push({ id: newChapter, order: 3, act: 1, kind: 'bloom', team: 1, battles: 0,
    leads: ['reed'], cast: ['reed'], needs: [] })
  book.places.push({ id: 'market', area: 'plot-0', kind: 'venue', name: 'East Market' })
  campaign.scripts.push({ chapter: newChapter, entry: 'well', sceneEntry: 'market', start: 'gate-attack',
    heroineOpening: { actor: 'reed', attack: 'gate-attack', awakening: 'reed-awakens' },
    nodes: [
      { id: 'gate-attack', kind: 'scene', place: 'market', lines: [{ text: 'The awning shakes.' }], next: 'hold-gate' },
      { id: 'hold-gate', kind: 'choice', prompt: 'Where will you take cover?', options: [
        { id: 'left', label: 'Under the arch', stance: 'guard', next: 'reed-awakens' },
        { id: 'right', label: 'By the gate', stance: 'focus', next: 'reed-awakens' },
      ] },
      { id: 'reed-awakens', kind: 'scene', place: 'market', lines: [{ text: 'The glass lights up.', speaker: 'reed' }], next: 'market-clear' },
      { id: 'market-clear', kind: 'ending', text: 'The market is safe for now.' },
    ] })
  campaign.opening = [scene('first-morning', 'cafe', 'The Mayor opens the door.')]
  campaign.homeSchedules = [{ actor: 'reed', home: 'cafe', job: { at: 'market', days: [1, 2, 3, 4, 5],
    seasons: ['spring', 'summer', 'autumn', 'winter'] }, routine: [] },
  { actor: 'fern', home: 'cafe', job: { at: 'cafe', days: [1], seasons: ['spring'] }, routine: [] }]
  const original = campaign.dates![0]!
  const story = (key: string, place: string) => ({
    invitation: { ...scene(key + '-invite', place, 'There is space for two.'), lines: ['There is space for two.', 'Will you stay?'] },
    stay: scene(key + '-stay', place, 'We watched the lamps.'),
    decline: scene(key + '-goodnight', place, 'Goodnight for now.'),
    nextDay: { stay: scene(key + '-after-stay', 'cafe', 'I enjoyed last night.'),
      decline: scene(key + '-after-goodnight', 'cafe', 'See you around.') },
  })
  campaign.dates!.push({ ...original, id: 'market-tea', label: 'Market tea', place: 'market', daily: 'local', story: story('tea', 'market') },
    { ...original, id: 'cafe-supper', label: 'Café supper', daily: 'evening', story: story('supper', 'cafe') })
  return parseLanternwellEdition(book)
}
