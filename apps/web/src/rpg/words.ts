// Every word the Hollow shows. Short, in the Farm's teasing voice, and stand-ins until the stories bring her own.
import type { rpg } from '@farm/domain'

export const WORDS = {
  pick: { title: 'The Hollow', first: 'Her opening', firstNote: 'One of them, two lost things, and you', five: 'All five', fiveNote: 'Pass the light, and bring your glass', masks: 'The Herald', masksNote: 'Three masks, and an offer you can refuse' },
  /** Her page: what makes her who she is in a fight, and the two petals you can turn over. */
  page: {
    title: 'Your five', back: 'Back', note: 'Turn a petal over whenever you like, before you go down.', flourish: 'Only she does this', on: (skill: string) => `When she uses ${skill}`,
    style: { blade: 'Blade', shot: 'Shot', spell: 'Spell' }, part: { star: 'Star', trickster: 'Trickster', shield: 'Shield', healer: 'Healer', muse: 'Muse' },
  },
  /** One rule each. The pop is what's stamped on it when it happens. */
  flourish: {
    finisher: { name: 'And another', does: 'Sending one home gives her another go.', pop: 'And another!' },
    jumps: { name: 'Catching', does: 'When a foe with a trouble goes home, it hops to the next one.', pop: 'It\'s catching' },
    lends: { name: 'Take it away', does: 'Whoever she passes the light to hits a third harder.', pop: 'Take it away!' },
    feeds: { name: 'Breathe', does: 'Whoever she covers gets 6 Breath.', pop: 'Breathe!' },
    lowlight: { name: 'By candlelight', does: 'The darker your lantern, the more she heals.', pop: 'By candlelight' },
  },
  petal: {
    through: ['Right through', 'It hits a second foe too, half as hard.'], thrift: ['Easy does it', 'It costs 2 Breath less.'], split: ['One each', 'Her two arrows find two foes.'],
    focus: ['All for you', 'With one foe left, it gets the lot.'], warm: ['Warm the room', 'Everybody standing gets 3 health back.'],
    long: ['Build to it', 'Each pass of the light adds more.'], steady: ['Cold open', 'It\'s harder from the start. Passes add nothing.'], spread: ['Pass it round', 'Her trouble lands on two of them.'], deep: ['It lingers', 'Her trouble lasts twice as long.'],
    wall: ['All of you', 'She covers everybody, and doesn\'t hit back.'], thorns: ['Try me', 'She hits back twice as hard.'], all: ['Come here, all of you', 'She heals everybody, a little less each.'], lift: ['Good as new', 'Whoever she heals hits harder for two turns.'],
    two: ['You and me', 'She lifts herself as well.'], swift: ['Go, go, go', 'Whoever she lifts moves next, if she hasn\'t yet.'],
  } as Record<rpg.Petal, readonly [string, string]>,
  /** What you did today, before going down. */
  evening: {
    title: 'How was your evening?', work: 'You worked late', workNote: 'A reception at the assembly. One guest kept looking at her own bare hand.',
    supper: 'Supper for six', supperNote: 'All five of them, and far too much bread.', alone: 'An evening in', aloneNote: 'Just you and…', perks: { friend: 'Friend', trusted: 'Trusted', dating: 'Dating', trueLove: 'True Love' },
  },
  /** A night out in the streets. The lamps' talk is a stand-in for the stories'. */
  night: {
    title: 'A night out', note: 'Three streets, five of them, and whoever\'s waiting at the end',
    places: { row: 'The market row', bend: 'The tram bend', steps: 'The café mile', square: 'The square' },
    list: 'Tonight\'s list', found: 'found', lost: { key: 'A house key', watch: 'A pocket watch', letter: 'A letter, never sent' },
    got: { key: 'A house key. Somebody can go home.', watch: 'A pocket watch. Still ticking.', letter: 'A letter, never sent. No peeking.' },
    glass: (name: string) => `A pane of ${name}. It was in the wall all along.`, pane: (name: string) => `A pane of ${name}`, hers: (name: string) => `Her pane of ${name}, with thanks`,
    shy: { bright: ['Marlow', 'Put it down, Mayor. You\'re blinding it.'], moving: ['Marlow', 'Shh. Stand still a minute.'] },
    shyOut: (light: number) => `It only wanted somebody to wait. +${light} Light`,
    ring: 'Ring the bell', bell: 'Ding ding. Everybody looks round.',
    sit: 'Sit down', table: 'Somebody\'s laid it for six', notNow: 'Not now', up: 'Back to it', full: 'Rested, and in full colour', sat: (name: string) => `Ten minutes with ${name}`,
    sitting: ['Ten minutes. If anybody asks, we were scouting.', 'Nobody\'s looking. I said nobody\'s looking, Mayor.', 'Candles, down here? Somebody\'s got nerve. I like somebody.', 'Sit. You\'ve been on your feet as long as we have.', 'Your hand\'s warm. No, leave it there.'],
    flash: 'Flash', gotThem: 'Got them!', gotYou: 'Behind you!', met: 'Here they come',
    lamp: 'A lamp, lit', stillLit: 'Still lit', atLamp: 'The lamp', mended: 'and everybody gets her breath back', onward: 'Carry on', toHeart: 'To the square', look: 'Look around', home: 'Go home',
    homeAsk: 'Call it a night?', homeNote: 'You keep everything you\'ve found.', stay: 'Not yet',
    homeTitle: 'Home', freed: 'Colour, everywhere', nothing: 'Nothing but sore feet', done: 'Goodnight',
    sum: (sent: number, blooms: number, saves: number) => [`${sent} ${sent === 1 ? 'fight' : 'fights'} won`, blooms && `${blooms} Full ${blooms === 1 ? 'Bloom' : 'Blooms'}`, saves && `${saves} ${saves === 1 ? 'rescue' : 'rescues'}`].filter(Boolean).join(', '),
    talk: [
      [['Bryony', 'That umbrella said sorry to me.'], ['Sorrel', 'It was flirting. You always miss it.']],
      [['Marlow', 'Give me your hands, Mayor. They\'re freezing.'], ['Linnet', 'Mine are worse. Nobody\'s asked.']],
      [['Tansy', 'If she offers you anything, say no.'], ['Linnet', 'If it\'s the dress, say yes. For me.']],
    ] as [string, string][][],
  },
  walk: { goal: 'Find her', move: 'Move', raise: 'Raise', lower: 'Lower', trail: 'Petals. She came this way.' },
  cornered: { line: 'Mayor! Whatever that lantern does, do more of it!', button: 'Raise the lantern' },
  bloom: { skip: 'Skip' },
  failed: 'This phone couldn\'t open the street.',
  fight: {
    strike: 'Strike', guard: 'Guard', next: 'Next', chooseFoe: 'Who?', dazzled: 'Dazzled', again: 'Go again', goingFor: 'Going for your lantern', stopped: 'Stopped it', covered: 'Got it', caught: 'Caught out',
    light: 'Light', breath: 'Breath', pass: 'Pass', chain: 'Chain', opened: 'Opened', floored: 'Knocked down', lantern: 'Your lantern', draw: 'Draw it in', back: (name: string) => `Bring ${name} back`, free: 'Free',
    all: 'All', twice: '×2', fullBloom: 'Full Bloom', fullBloomNote: 'Everyone strikes', ask: 'Talk to one', askNote: 'It might go home', whom: 'Which one?', nevermind: 'Never mind',
    moods: { proud: 'Proud', shy: 'Shy', cross: 'Cross', wistful: 'Wistful' }, herGlass: (name: string) => `Its pane of ${name}`, herLight: 'What it was glowing with', nod: (name: string) => `${name} nods`, notYet: 'Not yet', notYetNote: 'Carry on', dark: 'The dark closes in', duo: 'Duo Bloom', inColour: 'In full colour', saved: 'I\'ve got you', bolt: 'Lightning next', mask: 'Her mask cracks',
  },
  /** One line each, the first time it happens. */
  says: {
    first: 'Two of them, one of me. I like it.', five: 'Five of us. That seems unfair. On them.', swing: 'The big one\'s going for your lantern!', again: 'Again? Oh, go on then.',
    wary: 'It\'s braced. Give it a second.', low: 'That\'s nearly out. Do something clever.', blow: 'Right. That one hits things.',
    pass: 'Here! Give it to me!', glass: 'None of us is that colour. Mayor?', floored: 'It\'s my opposite! Somebody stand in front of me.', guttered: 'She\'s out! The lantern can bring her back.',
    herald: 'That\'s a very good coat for down here.', bolt: 'It finds whoever held the light last! End on somebody who\'s guarding.', ring: 'Oh, I\'m going to enjoy this one.',
  },
  /** What a thing is, while you hold a finger on it. */
  about: {
    strike: 'A plain hit. She gets 2 Breath back.', guard: 'She stands in front of somebody, or the lantern, and takes half. She gets 4 Breath back.',
    colour: (name: string, cost: number, style: 'blade' | 'shot' | 'spell') => `${name}, her colour, on ${{ blade: 'one of them', shot: 'one of them, twice', spell: 'all of them' }[style]}. It costs ${cost} Breath. Its opposite can't stand it.`,
    part: {
      star: 'One heavy hit in her colour. The longer the chain, the harder it lands.', trickster: 'Leaves her trouble on two of them. A staff opens it, and down they go.',
      shield: 'Stands in front of a friend and the lantern, and hits back.', healer: 'Heals somebody, and gets her back on her feet.', muse: 'Somebody hits a third harder for three turns.',
    },
    light: 'Your lantern. If it goes out, you all go home. Once a round, tap it to use it.', her: 'Her health, and the Breath her colour uses.',
    foe: (name: string) => `Its colour is ${name}. Hit it with the opposite and it falls over.`, shut: 'It\'s only just up, and it\'s braced. It opens again once it has moved.', line: 'Who moves next, from the left.',
    duo: 'Everything she has, with your lantern behind it. Once a fight.', perks: 'Her bond with you, and what it does tonight.', bolt: 'Her lightning comes next, for whoever last held the light.',
    pane: (name: string, cost: number) => `Her next hit is ${name}, whatever she is. ${cost} Light.`, draw: 'The lantern takes half until the next round. It costs nothing.',
  },
  won: {
    title: 'They\'re going home', button: 'Carry on',
    first: (name: string) => `Your first pane of glass: ${name}`, five: 'And all five of you are still standing', some: 'Somebody owes the lantern a thank you',
    herald: 'She\'s going home', freed: 'Her pact is broken, and she\'s laughing',
  },
  /** What a lost thing says once it's on the floor, by what it's like; three ways to answer; and how it takes it. */
  ask: {
    proud: {
      umbrella: 'I\'ve been to the opera, you know. Twice.', suitcase: 'Eleven cities. How many have you seen?', clock: 'Nine hundred trains have left on my word.',
      kind: 'It must have been lovely.', cheeky: 'And you waited till now to mention it?', plain: 'Where shall we take you?', well: 'Ha! Nobody\'s teased me in years.', badly: 'Don\'t you humour me!',
    },
    shy: {
      umbrella: 'Please don\'t open me in front of everybody.', suitcase: 'It\'s only socks. Don\'t look.', clock: 'Am I late? I\'m always late. Sorry.',
      kind: 'Take your time. Nobody\'s in a hurry.', cheeky: 'You\'re very pretty when you fold.', plain: 'I just need you to move over.', well: 'Oh. Well. All right, then.', badly: 'Everybody\'s looking at me!',
    },
    cross: {
      umbrella: 'Left on a bench. In the rain. Me!', suitcase: 'Do you know what they do to bags? Do you?', clock: 'Somebody stopped me at ten past two and walked off.',
      kind: 'You poor thing.', cheeky: 'You\'re gorgeous when you\'re angry.', plain: 'Right. Who was it? I\'ll write it down.', well: 'Finally! Somebody with a pen.', badly: 'Don\'t you pat me!',
    },
    wistful: {
      umbrella: 'She used to spin me when the rain stopped.', suitcase: 'I still smell of the seaside. Go on, smell.', clock: 'They used to meet under me. Every Friday.',
      kind: 'I think she\'d want you home.', cheeky: 'I\'d meet somebody under you.', plain: 'Which street was it?', well: 'Do you think so? Really?', badly: 'You weren\'t even listening.',
    },
  },
  /** Her offers, when a mask cracks: what she says, and what you can say back. */
  deal: [
    { says: 'You\'re very good at this, Mayor. Let me rest that lantern for you. I\'d only want the glass.', take: 'Rest it', takeNote: '30 Light, and your glass is gone', refuse: 'It isn\'t for sale' },
    { says: 'Look at them. They can hardly stand. I\'ll mend them, if they lend me their breath.', take: 'Mend them', takeNote: 'On their feet, almost no Breath', refuse: 'They\'ll manage' },
  ],
  answers: { take: 'A pleasure, Mayor.', refuse: 'They all say that, to begin with.', know: 'Who told you about that?' },
  dealKnow: 'You lost a glove', dealKnowNote: 'You went back for it twice',
  lost: {
    button: 'Try again', start: 'Start over', lamp: 'Back to the lamp', fromMask: ['', 'From her second mask', 'From her last mask'], out: 'The lantern went out', guttered: 'All five are out',
    hint: {
      'no-colour': 'They don\'t mind being hit. They mind *our colours*.', 'let-it-swing': 'It winds up first. Get it *then*.',
      'hit-the-same-one': 'One\'s enough to knock it down. Then the other one!', nearly: 'So close. Same again, only better.',
      'no-pass': 'When one of us knocks something down, *pass it on*. We were right there.', 'lightning': 'Lightning finds whoever held the light last. *End on Linnet.*', 'no-glass': 'None of us could touch the suitcase. That\'s what *your glass* is for.',
    },
  },
  thing: { umbrella: 'Lost umbrella', suitcase: 'Lost suitcase', clock: 'Lost clock', herald: 'The Herald' },
} as const
