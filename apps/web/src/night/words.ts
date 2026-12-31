// The night's own words: the well, the streets, camp and giving things back (docs/night.md). Plain labels and plain lines the game
// says itself. What people say comes from the pack: the lamps' talk, `street/<n>` and `back/<thing>/<n>`, which these stand in for.
import type * as rpg from '@farm/rules/battle'
import type { Good, Quarter } from '@farm/rules/world'

export const WORDS = {
  well: {
    /** Where you go down, once the deep is open (docs/night.md, "The deep"). */
    where: 'Down to', crossing: 'The crossing', deep: 'The deep', queen: (colour: string) => `In the deep’s heart tonight: ${colour}, a Queen`,
    title: 'The well', day: 'It’s only a well by daylight. Come back after dark.', shut: 'Only a well, for now.',
    /** What the lantern carries down tonight (docs/rpg/definition.md, HR18), and the way to the glass beside the workbench. */
    packed: (names: string) => `In the lantern tonight: ${names}`, chosen: 'as you chose it', itself: 'packed for whoever’s waiting', noGlass: 'No glass in the lantern yet', glass: 'Your glass',
    /** One of tonight's three things, and its street (HR6). */
    onStreet: (thing: string, street: number) => `${thing}, somewhere in the ${['first', 'second', 'third'][street]} street`,
    tomorrow: 'You’ve been down tonight. The list is new tomorrow evening.', team: 'Who comes down', how: 'How hard', down: 'Go down', back: 'Back',
    rush: 'Easy fights rush', on: 'On', off: 'Off', reading: 'Waking the street', failed: 'The well won’t open yet',
    square: (colour: string, herald: boolean) => `In the square tonight: ${colour}, ${herald ? 'a Herald' : 'a Lieutenant'}`,
  },
  difficulty: { stroll: 'Stroll', normal: 'Normal', hard: 'Hard' } satisfies Record<rpg.Difficulty, string>,
  /** A region's three streets and its heart, until the pack names them (`place/hollow-<region>/<part>`). */
  places: ['The first street', 'The second street', 'The third street', 'The square'],
  list: 'Tonight’s list', found: 'found', lost: { key: 'A house key', watch: 'A pocket watch', letter: 'A letter, never sent' } satisfies Record<rpg.Lost, string>,
  got: { key: 'A house key. Somebody can go home.', watch: 'A pocket watch. Still ticking.', letter: 'A letter, never sent. No peeking.' } satisfies Record<rpg.Lost, string>,
  glass: (name: string) => `A pane of ${name}. It was in the wall all along.`, pane: (name: string) => `A pane of ${name}`, hers: (name: string) => `Her pane of ${name}, with thanks`,
  shy: { bright: 'Put it down, Mayor. You’re blinding it.', moving: 'Shh. Stand still a minute.' },
  shyOut: (light: number) => `It only wanted somebody to wait. +${light} Light`,
  ring: 'Ring the bell', bell: 'Ding ding. Everybody looks round.',
  sit: 'Sit down', table: 'Somebody’s laid it for six', notNow: 'Not now', up: 'Back to it', full: 'Rested, and in full colour', sat: (name: string) => `Ten minutes with ${name}`,
  sitting: 'Ten minutes. If anybody asks, we were scouting.',
  flash: 'Flash', gotThem: 'Got them!', gotYou: 'Behind you!', met: 'Here they come', her: 'Coven woman',
  lamp: 'The lamp, mended', stillLit: 'Still lit', atLamp: 'The lamp', mended: 'and everybody gets her breath back', onward: 'Carry on', toHeart: 'To the square', look: 'Look around', home: 'Go home',
  homeAsk: 'Call it a night?', homeNote: 'You keep everything you’ve found.', stay: 'Not yet',
  homeTitle: 'Home', freed: 'Colour, everywhere', nothing: 'Nothing but sore feet', done: 'Goodnight',
  sum: (sent: number, blooms: number, saves: number) => [`${sent} ${sent === 1 ? 'fight' : 'fights'} won`, blooms && `${blooms} Full ${blooms === 1 ? 'Bloom' : 'Blooms'}`, saves && `${saves} ${saves === 1 ? 'rescue' : 'rescues'}`].filter(Boolean).join(', '),
  carried: (name: string, thing: string) => `${name} carries ${thing.toLowerCase()} home`,
  walk: { move: 'Move', raise: 'Raise', lower: 'Lower' },
  /** The night's extras (docs/night.md). */
  supper: 'Supper', ate: (light: number) => `Still warm. +${light} Light`,
  door: { look: 'Look for a way round', found: 'A door in the wall, and light through it.', go: 'Through the side door' },
  five: { change: 'Change your five', title: 'Who’s with you', pick: (n: number) => `${n} of 5`, these: 'These ones', reading: 'Calling them over' },
  keepsake: (about: string) => `Something for a charm: ${about.toLowerCase()}`,
  /** Lantern night at the courtyard well (docs/city.md, "Lantern night"). The game's words only: a light lowered needs no story. */
  lantern: { title: 'Lantern night', lower: 'Lower a light', note: 'The city lowers its lights for the lost tonight.', lowered: 'Your light’s lowered. Every lamp below is lit.', beside: (names: string) => `Lowered beside yours: ${names}.` },
  day: {
    title: 'Before tonight', lamps: 'The street lamps', lamp: (n: number) => `Mend the ${['first', 'second', 'third'][n]} street’s`, mended: 'Mended', oneADay: 'One a day',
    supper: 'Ask the café to make up supper', packed: 'Supper’s ready: three to carry tonight', ride: 'Where to start', well: 'At the well', at: (n: number) => `At the ${['first', 'second', 'third'][n]} street’s lamp`,
  },
  /** Each coven's half of its city's mirror (docs/night.md, "The covens' halves"): its mark, and what's said the first time its
   * rule does something to you. */
  half: (coven: string) => `${coven}’s half`,
  tide: { high: 'High tide', low: 'Low tide' },
  halves: {
    storm: 'Lightning! Don’t hold the lantern up so long here.', shade: 'The lantern doesn’t reach far down here.', steel: 'Everything here has a price. That cost us some Light.',
    tide: 'The tide’s turned. They’re all walking the other way.', dream: 'Only a reflection. That flash was wasted.', flame: 'It’s getting hotter. They’ll notice us from further off.',
    radiance: 'The spotlight! Everybody in sight saw us.', frost: 'Stood still too long. We’re frozen for a moment. Keep moving.', gale: 'A gust! It pushes us on.',
    thorn: 'The lantern withers the root. There’s a way through.',
  } satisfies Record<rpg.Element, string>,
  /** The street as a list, for a phone that can't draw it. */
  paper: { meet: 'Walk up to it', creep: 'Creep up and flash it', look: 'Look about, lantern up', square: 'Walk up to her', gone: 'Sent home', out: (n: number) => `${n} on this street`, clear: 'Nobody holds it now. Not yet, anyway.' },
  camp: {
    make: 'Make camp', title: 'Camp', who: 'Whose charm', what: 'This morning’s carts', work: 'Work it in', made: (good: string, name: string) => `${good}, in ${name}’s charm`,
    has: 'She has that already', tonight: 'Until you’re home', done: 'Camp’s made for tonight',
  },
  back: {
    title: 'Given back', button: (name: string, thing: string) => `${name} has ${thing.toLowerCase()}`, give: 'Give it back', later: 'Later',
    /** What she says until the pack has her words: the thing, and that somebody's glad. */
    says: { key: 'Somebody can get in their own front door again. They made me stay for tea.', watch: 'It’s ticking on the right wrist again. They keep checking it, just to see.', letter: 'They read it on the doorstep. I didn’t look. I did hear the laugh.' } satisfies Record<rpg.Lost, string>,
  },
  /** A farm good's name. The farm's own name is the pack's. */
  goods: {
    fruit: 'Orchard fruit', herbs: 'Herbs', beans: 'Beans', greens: 'Glasshouse greens', tea: 'Tea', dye: 'Flower dye', milk: 'Milk', cheese: 'Soft cheese', cress: 'Watercress', flax: 'Flax', oil: 'Lamp oil', thread: 'Good thread', honey: 'Honey', wool: 'Washed wool', asters: 'Sea asters',
  } satisfies Record<Good, string>,
  /** What each farm's good does in a charm, by the quarter it's grown beyond. */
  charm: { market: 'Her first Strike carries her colour', hill: 'She starts each fight a third in colour', river: 'Whoever she guards gets 4 Breath', works: 'The first time she’d be knocked down, she isn’t', shore: 'Once a fight, a blow that would put her out doesn’t' } satisfies Record<Quarter, string>,
} as const
