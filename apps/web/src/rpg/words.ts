// Every word the Hollow shows. Short, in the Farm's teasing voice, and stand-ins until the stories bring her own.
export const WORDS = {
  walk: { goal: 'Find her', move: 'Move', raise: 'Raise', lower: 'Lower', trail: 'Petals. She came this way.' },
  cornered: { line: 'Mayor! Whatever that lantern does, do more of it!', button: 'Raise the lantern' },
  bloom: { skip: 'Skip' },
  failed: 'This phone couldn\'t open the street.',
  fight: {
    strike: 'Strike', next: 'Next', chooseFoe: 'Who?', dazzled: 'Dazzled', again: 'Go again', goingFor: 'Going for your lantern', stopped: 'Stopped it',
    light: 'Light', breath: 'Breath',
  },
  /** One line each, the first time it happens. */
  says: {
    first: 'Two of them, one of me. I like it.', swing: 'The big one\'s going for your lantern!', again: 'Again? Oh, go on then.',
    wary: 'It\'s braced. Give it a second.', low: 'That\'s nearly out. Do something clever.', blow: 'Right. That one hits things.',
  },
  /** What a thing is, while you hold a finger on it. */
  about: {
    strike: 'A plain hit. She gets 2 Breath back.', colour: (name: string, cost: number) => `${name}, her colour. It costs ${cost} Breath. Its opposite can't stand it.`,
    light: 'Your lantern. If it goes out, you both go home.', her: 'Her health, and the Breath her colour uses.',
    foe: (name: string) => `Its colour is ${name}. Hit it with the opposite and it falls over.`, shut: 'It\'s only just up, and it\'s braced. It opens again once it has moved.', line: 'Who moves next, from the left.',
  },
  won: { title: 'They\'re going home', pane: (name: string) => `Your first pane of glass: ${name}`, button: 'Carry on' },
  lost: {
    button: 'Try again', out: 'The lantern went out',
    hint: {
      'no-colour': 'They don\'t mind being hit. They mind *my colour*.', 'let-it-swing': 'It winds up first. Get it *then*.',
      'hit-the-same-one': 'One\'s enough to knock it down. Then the other one!', nearly: 'So close. Same again, only better.',
    },
  },
  thing: { umbrella: 'Lost umbrella', suitcase: 'Lost suitcase' },
} as const
