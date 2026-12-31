// The road's own words: the trip, a city's arc, a bout by day and the base (docs/night.md, "The road"). Plain labels; every city's,
// chapter's and base's name is the pack's, and what the other side says in a bout is the story lane's (`bout/<kind>/<mood>/<n>`).
import type { Job, Kind } from '@farm/rules/road'

export const WORDS = {
  trip: { back: 'Back to the station', wait: 'The board says not yet. When one of its teams is home with you, there’ll be a train.', city: 'This city' },
  line: { take: 'Take the train', runs: 'The next train is on the board.' },
  chapters: { arrive: 'Arriving', 'street-1': 'The first street', 'street-2': 'The second street', op: 'The op', base: 'The base', evening: 'An evening at the base', node: 'The two who rule here' },
  play: 'Play', again: 'Again', done: 'Done', later: 'Not yet',
  base: { name: 'The base', jobs: 'Fixing it up', open: 'Open for business', done: 'Done' },
  jobs: { weather: 'Keep the weather out', home: 'Make it somewhere to live', business: 'Open its business' } satisfies Record<Job, string>,
  jobDone: { weather: 'Dry inside, whatever it does out there.', home: 'Somewhere to sleep, and somewhere to sit.', business: 'The door’s open, and somebody’s already come in.' } satisfies Record<Job, string>,
  evening: (team: string) => `An evening with ${team}`,
  /** The city's mirror, by night (docs/night.md, "The regions"). Its place's name is the pack's. */
  night: { title: 'By night', way: 'The way down', with: (team: string) => `Down with ${team}`, tomorrow: 'You’ve been down tonight. Again tomorrow.', carryOn: 'Carry on, where you were', reading: 'Waking the street', failed: 'The way down won’t open yet', above: 'What walks down there is a good deal stronger than your lantern yet. The well’s nights are kinder.' },
  kinds: { deal: 'A deal', contest: 'A contest', race: 'A race', heist: 'A heist', exposure: 'An exposure', flirt: 'A flirt' } satisfies Record<Kind, string>,
  onTheWay: 'On the way', who: 'Who answers', how: 'How',
  moods: { proud: 'Proud', shy: 'Shy', cross: 'Cross', wistful: 'Wistful' },
  answers: { kind: 'Kind', cheeky: 'Cheeky', plain: 'Practical' },
  leans: (a: string, b: string) => `This kind of thing runs ${a.toLowerCase()} and ${b.toLowerCase()}.`,
  nods: (name: string) => `${name} nods`,
  right: (name: string) => `${name} read that right.`, wrong: (name: string) => `${name} misjudged that one.`,
  score: (won: number, need: number) => `${won} of ${need} won`,
  ready: (rows: string) => `The city’s readiness: ${rows}`,
  stores: { power: 'Power', fuel: 'Lamp fuel', budget: 'Budget' },
  won: 'The street’s yours.', lost: 'Not this time. Nothing’s lost: go again.', onward: 'Carry on', noticed: 'Every answer right. You noticed what she’s missing.',
} as const
