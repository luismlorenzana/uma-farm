// Every word the Hollow shows. Short, in the Farm's teasing voice, and stand-ins until the stories bring her own.
export const WORDS = {
  pick: { title: 'The Hollow', first: 'Her opening', firstNote: 'One of them, two lost things, and you', five: 'All five', fiveNote: 'Pass the light, and bring your glass' },
  walk: { goal: 'Find her', move: 'Move', raise: 'Raise', lower: 'Lower', trail: 'Petals. She came this way.' },
  cornered: { line: 'Mayor! Whatever that lantern does, do more of it!', button: 'Raise the lantern' },
  bloom: { skip: 'Skip' },
  failed: 'This phone couldn\'t open the street.',
  fight: {
    strike: 'Strike', guard: 'Guard', next: 'Next', chooseFoe: 'Who?', dazzled: 'Dazzled', again: 'Go again', goingFor: 'Going for your lantern', stopped: 'Stopped it', covered: 'Got it',
    light: 'Light', breath: 'Breath', pass: 'Pass', chain: 'Chain', opened: 'Opened', floored: 'Knocked down', lantern: 'Your lantern', draw: 'Draw it in', back: (name: string) => `Bring ${name} back`, free: 'Free',
    all: 'All', twice: '×2', fullBloom: 'Full Bloom', fullBloomNote: 'Everyone strikes', notYet: 'Not yet', notYetNote: 'Carry on', dark: 'The dark closes in',
  },
  /** One line each, the first time it happens. */
  says: {
    first: 'Two of them, one of me. I like it.', five: 'Five of us. That seems unfair. On them.', swing: 'The big one\'s going for your lantern!', again: 'Again? Oh, go on then.',
    wary: 'It\'s braced. Give it a second.', low: 'That\'s nearly out. Do something clever.', blow: 'Right. That one hits things.',
    pass: 'Here! Give it to me!', glass: 'None of us is that colour. Mayor?', floored: 'It\'s my opposite! Somebody stand in front of me.', guttered: 'She\'s out! The lantern can bring her back.',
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
    pane: (name: string, cost: number) => `Her next hit is ${name}, whatever she is. ${cost} Light.`, draw: 'The lantern takes half until the next round. It costs nothing.',
  },
  won: {
    title: 'They\'re going home', button: 'Carry on',
    first: (name: string) => `Your first pane of glass: ${name}`, five: 'And all five of you are still standing', some: 'Somebody owes the lantern a thank you',
  },
  lost: {
    button: 'Try again', out: 'The lantern went out', guttered: 'All five are out',
    hint: {
      'no-colour': 'They don\'t mind being hit. They mind *our colours*.', 'let-it-swing': 'It winds up first. Get it *then*.',
      'hit-the-same-one': 'One\'s enough to knock it down. Then the other one!', nearly: 'So close. Same again, only better.',
      'no-pass': 'When one of us knocks something down, *pass it on*. We were right there.', 'no-glass': 'None of us could touch the suitcase. That\'s what *your glass* is for.',
    },
  },
  thing: { umbrella: 'Lost umbrella', suitcase: 'Lost suitcase', clock: 'Lost clock' },
} as const
