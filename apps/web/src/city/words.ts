// The city's words. Names are the pack's: `places` is only what somewhere is, for when a pack hasn't named it.
export const WORDS = {
  you: 'You', new: 'Somebody new', day: 'Today', map: 'Map', close: 'Close',
  parts: { first: 'Morning', second: 'Afternoon', evening: 'Evening' },
  sky: { fair: 'fair', rain: 'rain', wind: 'windy', heat: 'hot', snow: 'snow' },
  places: { house: 'Home', cafe: 'The café', upstairs: 'Upstairs', yard: 'The yard', station: 'The station', radio: 'The radio' } as Readonly<Record<string, string>>,
  line: (n: number) => `Platform ${n}`,
  /** What a door that opens a page says. */
  doors: { map: 'The tram', radio: 'The radio', desk: 'Your desk', pantry: 'The pantry', well: 'The well', bench: 'Your workbench', glass: 'Your glass', rooms: 'The rooms' },
  /** The lantern's glass at home (docs/rpg/definition.md, HR18): what you'll carry down, and two melted into a third. */
  glass: { title: 'Your glass', none: 'No glass yet. You’ll find some in the streets, and win some.', carry: (n: number) => `Carry up to ${n}`, chosen: (names: string) => `Carrying ${names}`, itself: 'Until you choose, the lantern fills itself with whatever answers whoever’s waiting tonight.', keep: 'Carry these', mine: 'Hers to you: it can’t be melted',
    melt: 'Melt two into a third', meltNote: 'It keeps the first one’s colour, cut the way you choose. Both are used up.', first: 'First', second: 'Second', cut: { wide: 'Wide', ward: 'Ward', deep: 'Deep' }, go: 'Melt them', melted: (name: string) => `Melted: ${name}`, done: 'Close' },
  bench: { title: 'Your workbench', make: 'Make it', made: 'Made. It’s ready for somebody’s charm.', wait: (days: number) => `The next one in ${days} ${days === 1 ? 'day' : 'days'}.`, all: 'You’ve made or found all twelve.', next: 'Next on the bench', done: 'Back to the house' },
  whole: 'The whole city', later: 'Another time of day', nobody: 'Nobody you know, just now', more: (n: number) => `and ${n} more`,
  brings: (good: string, farm: string) => `${good}, from ${farm}`,
  here: (names: readonly string[]) => `${names.join(', ')} ${names.length === 1 ? 'is' : 'are'} here`,
  radio: {
    forecast: { fair: 'Fair all day. Hang your washing out, everybody, and somebody else’s if they’re slow.', rain: 'Rain by the hour. Every café is full, and no, that isn’t your umbrella.', wind: 'Wind off the water. Hold on to your hat, and anybody else’s that comes past.', heat: 'Hot again. Ices are sold out by noon, and nobody is fooling anybody after three.', snow: 'Snow, and more to come. If you’ve been waiting for a reason to stay in, this is it.' },
    quiet: 'And that’s the news, because nobody’s done anything yet.', off: 'Back to the music',
    /** The radio's interview (docs/city.md, "The radio's interview"): the game's own words; the host's lines are the story's. */
    room: 'The interview room', line: (what: string) => `Tomorrow the council votes on ${what}, and it has the fewest friends.`, behind: (quarter: string) => `${quarter} feels furthest behind this week.`,
    answers: ['Make the case for it', 'Talk about the whole city'] as const, given: 'You’ve given this week’s interview.',
    heard: (said: 0 | 1, quarter: string) => (said === 0 ? `Yesterday the mayor made the case for ${quarter}.` : 'Yesterday the mayor talked about the whole city.'),
  },
  pantry: { title: 'In this morning', note: 'Somebody else grew it and somebody else drove it here. You have the shelf.' },
  farm: { came: 'On the cart today', sends: 'It also sends', note: 'Some of it’s for the cafés, and some of it’s for your own pantry.' },
  trains: { title: (city: string) => `The line to ${city}`, not: 'The board says not yet, and so does your diary. When there’s a reason to go, there’ll be a train.', done: 'Back to the hall', runs: 'There’s a train on the board, and the team’s already on the platform. Home won’t miss you: you’ll be back before anybody notices.', take: 'Take the train',
    trade: 'Send a trade run', away: (days: number) => `The trade run’s away: back in ${days} ${days === 1 ? 'day' : 'days'}.`, back: 'The trade run’s back: gather it at your desk.' },
  stores: { power: 'power', fuel: 'lamp fuel', budget: 'the budget' },
  shift: (quarter: string) => `Work a shift together in ${quarter}`, shiftNote: (budget: number) => `supper after, +${budget} the budget, and the quarter’s standing`, shiftWith: 'Who you work it with',
  desk: { title: 'Your desk', clear: 'Nothing on it. Enjoy it, Mayor. It won’t last.' },
  ribbon: (what: string) => `Cut the ribbon · ${what}`,
  /** Somebody the Hollow took is home (docs/night.md, "Lost things, and the Lost"): the game's words until the story's. */
  home: 'Somebody who was lost is home, and the whole street knows',
  /** A city's day once its node is freed (docs/night.md, "A city's arc"). */
  cityFree: (city: string) => `${city} is free, and its people are here to say so`,
  /** Whoever's home with her city on its day, freed (docs/foes.md, "Freed"): the game's words until the pack names her, and only what
   * the city knows. Who she was after dark is the night's (docs/world.md, "Names"). */
  freedHome: (city: string, n: number) => (n === 1 ? `Home with ${city} for its day, a visitor who’s glad to be back` : `Home with ${city} for its day, ${n} visitors who are glad to be back`),
  colour: 'Bunting’s up, and music from somewhere',
  cityDay: (city: string) => `${city}’s day: its base has a stall here`,
  rooms: { title: 'The rooms', none: 'Empty rooms, for now. Each woman who moves in will choose one.', choose: 'Which room is hers?', early: 'Early light', quiet: 'Quiet afternoons', in: 'She’s in', out: 'Out', plans: 'Make plans', visit: 'Knock', done: 'Close' },
  goods: {
    fruit: 'Orchard fruit', herbs: 'Herbs', beans: 'Beans', greens: 'Glasshouse greens', tea: 'Tea', dye: 'Flower dye', milk: 'Milk', cheese: 'Soft cheese', cress: 'Watercress', flax: 'Flax', oil: 'Lamp oil', thread: 'Good thread', honey: 'Honey', wool: 'Washed wool', asters: 'Sea asters',
  },
} as const
