// The streets' words, and the walk's, as they were when the fight moved out. The lamps' talk was a stand-in: the pack has the real one.
export const WORDS = {
  night: {
    places: { row: 'The market row', bend: 'The tram bend', steps: 'The café mile', square: 'The square' },
    list: 'Tonight\'s list', found: 'found', lost: { key: 'A house key', watch: 'A pocket watch', letter: 'A letter, never sent' },
    got: { key: 'A house key. Somebody can go home.', watch: 'A pocket watch. Still ticking.', letter: 'A letter, never sent. No peeking.' },
    glass: (name: string) => `A pane of ${name}. It was in the wall all along.`, pane: (name: string) => `A pane of ${name}`, hers: (name: string) => `Her pane of ${name}, with thanks`,
    shy: { bright: 'Put it down, Mayor. You\'re blinding it.', moving: 'Shh. Stand still a minute.' },
    shyOut: (light: number) => `It only wanted somebody to wait. +${light} Light`,
    ring: 'Ring the bell', bell: 'Ding ding. Everybody looks round.',
    sit: 'Sit down', table: 'Somebody\'s laid it for six', notNow: 'Not now', up: 'Back to it', full: 'Rested, and in full colour', sat: (name: string) => `Ten minutes with ${name}`,
    sitting: ['Ten minutes. If anybody asks, we were scouting.', 'Nobody\'s looking. I said nobody\'s looking, Mayor.', 'Candles, down here? Somebody\'s got nerve. I like somebody.', 'Sit. You\'ve been on your feet as long as we have.', 'Your hand\'s warm. No, leave it there.'],
    flash: 'Flash', gotThem: 'Got them!', gotYou: 'Behind you!', met: 'Here they come',
    lamp: 'A lamp, lit', stillLit: 'Still lit', atLamp: 'The lamp', mended: 'and everybody gets her breath back', onward: 'Carry on', toHeart: 'To the square', look: 'Look around', home: 'Go home',
    homeAsk: 'Call it a night?', homeNote: 'You keep everything you\'ve found.', stay: 'Not yet',
    homeTitle: 'Home', freed: 'Colour, everywhere', nothing: 'Nothing but sore feet', done: 'Goodnight',
    sum: (sent: number, blooms: number, saves: number) => [`${sent} ${sent === 1 ? 'fight' : 'fights'} won`, blooms && `${blooms} Full ${blooms === 1 ? 'Bloom' : 'Blooms'}`, saves && `${saves} ${saves === 1 ? 'rescue' : 'rescues'}`].filter(Boolean).join(', '),
  },
  walk: { goal: 'Find her', move: 'Move', raise: 'Raise', lower: 'Lower', trail: 'Petals. She came this way.' },
  cornered: { line: 'Mayor! Whatever that lantern does, do more of it!', button: 'Raise the lantern' },
} as const
