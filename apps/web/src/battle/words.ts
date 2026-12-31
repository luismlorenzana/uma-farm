// The Hollow's own words: its buttons, what's stamped on a hit, and one sentence about anything you hold a finger on. What people
// say comes from the pack (lines.ts). `says`, `ask`, `deal` and `lost.hint` stand here until it has theirs.
import type * as rpg from '@farm/rules/battle'

export const WORDS = {
  failed: 'The street won’t open yet',
  /** Her page's Battle tab. */
  page: {
    style: { blade: 'Blade', shot: 'Shot', spell: 'Spell' }, part: { striker: 'Striker', guard: 'Guard', blaster: 'Blaster', support: 'Support', trickster: 'Trickster' },
    unseen: 'You haven’t seen her fight yet.', fills: 'Her Colour fills by',
    habit: {
      held: 'being passed the light', pass: 'passing it on', weak: 'knocking a foe down', finish: 'sending one home', open: 'finding an opening', trouble: 'leaving something on a foe',
      lift: 'giving a lift', heal: 'healing', cover: 'covering somebody', hurt: 'being hurt', last: 'going last', alone: 'being the only one standing',
    } satisfies Record<rpg.Habit, string>,
    petals: 'Her petals', opensAt: ['After a night down with you', 'After four nights', 'After nine nights', 'In her own story', 'In her own story'],
    on: { colour: 'Her colour', part: 'What she’s for', strike: 'Her Strike', stand: 'Her Guard', full: 'In full colour' },
    down: 'You can turn a petal over at home, between nights.',
    charm: 'Her charm', holds: (has: number, most: number) => `${has} of ${most}`, noKeepsakes: 'Nothing for her charm yet. A keepsake can be found down there, or made at your workbench.',
  },

  /** One rule each: its name, and what it does. The name is stamped on it when it happens. */
  flourish: {
    finisher: ['And another', 'Sending one home gives her another go.'], encore: ['Encore', 'From the second pass on, her hit lands twice.'], avenger: ['For her', 'She hits harder for each friend who’s out.'], opener: ['First in', 'Her first hit of a fight is much harder.'],
    duel: ['You and me', 'She hits harder when there’s one foe left.'], breathes: ['Easy now', 'Hitting whoever’s down gives her 2 Breath.'], reckless: ['All or nothing', 'Below half her health, her heavy hit is free.'], 'cut-in': ['Not so fast', 'She hits harder on a foe that’s winding up.'],
    feeds: ['Breathe', 'Whoever she covers gets 6 Breath.'], anchored: ['Still here', 'She can’t go out while your lantern burns bright.'], paned: ['Take your pick', 'Covering the lantern makes its next glass free.'], ready: ['Already there', 'She starts every fight in front of the lantern.'],
    exposes: ['Left yourself open', 'The first foe she hits back takes more for a while.'], shelters: ['Tuck in', 'Whoever she covers mends a little.'], 'steps-in': ['Mine', 'Once a fight she takes the blow that would put a friend out.'], rampart: ['Wall', 'While she’s covering anybody, blows hurt the lantern less.'],
    sticks: ['It stays', 'What she leaves on a foe outlasts her mask.'], strips: ['No hiding', 'A foe she’s opened up can’t shrug off its own colour.'], steals: ['Thank you', 'She takes a foe’s lift for herself.'], scatters: ['Plenty for all', 'The more of them there are, the harder she hits them all.'],
    stings: ['It stings', 'A foe with something of hers on it hurts every time it moves.'], spots: ['There', 'The next friend to hit her mark hits harder.'], overheats: ['Two for one', 'In full colour she leaves a second one.'], longshot: ['Look at me', 'She hits harder on a foe that’s watching the lantern.'],
    lowlight: ['By candlelight', 'The darker your lantern, the more she heals.'], overflows: ['And some over', 'Whatever’s over when she heals stays on top.'], revives: ['Up you get', 'Once a fight, her healing brings a friend back.'], lends: ['Take it away', 'Whoever she passes the light to hits harder.'],
    pairs: ['You too', 'Her lift reaches a second friend.'], lingers: ['A while yet', 'Her lifts last a turn longer.'], hums: ['Humming', 'Each time she heals, the lantern gets 2 Light.'], steadies: ['Slow down', 'Each time she heals, her friend gets 3 Breath.'],
    jumps: ['It’s catching', 'When a foe with her trouble goes home, it hops to the next.'], keeps: ['Still good', 'She uses an opening without spending it.'], lullaby: ['Sleep on', 'Dozing foes she hits stay asleep.'], unseen: ['Who, me?', 'Foes don’t look at her while a friend’s standing.'],
    pickpocket: ['Finders keepers', 'Every opening she finds gives the lantern 2 Light.'], echoes: ['You’re welcome', 'Her Colour fills when a friend uses her trouble.'], confuses: ['Mixed up', 'A foe with her trouble hits softer.'], outlasts: ['It lingers', 'Her troubles last a move longer.'],
  } satisfies Record<rpg.Flourish, readonly [string, string]>,

  petal: {
    thrift: ['Easy does it', 'It costs 1 Breath less.'], through: ['Right through', 'It cuts through to a second foe.'], split: ['One each', 'Her second arrow goes to somebody it would knock down.'], focus: ['All for you', 'It’s harder on a foe who’s alone.'], warm: ['Warm the room', 'Everybody mends a little.'],
    long: ['Build to it', 'Each pass of the light adds more.'], steady: ['Cold open', 'It’s the same hit, however long the chain.'], thorns: ['Try me', 'She hits back harder.'], hushed: ['Quietly', 'It costs half, and she doesn’t hit back.'],
    stains: ['Deep dye', 'What she leaves lasts a turn longer.'], presses: ['Press on', 'It’s harder on whoever already has something on them.'], lift: ['Good as new', 'Whoever she heals hits harder for a turn.'], all: ['Come here, all of you', 'She heals everybody, a little.'],
    spread: ['Pass it round', 'Her trouble lands on two of them.'], deep: ['It sinks in', 'Her trouble lasts a move longer.'], catch: ['Catch your breath', 'It gives back 3 Breath, not 2.'], pry: ['Prise it open', 'It opens any trouble.'],
    share: ['Take some of mine', 'Whoever’s behind her gets 2 Breath.'], answer: ['And stay down', 'She hits back, softly.'], glow: ['Glow', 'Everybody mends a little.'], keep: ['Never quite out', 'She keeps a third of the ring.'],
  } satisfies Record<rpg.Petal, readonly [string, string]>,

  /** Stamped when it works. */
  keepsake: {
    quick: 'A head start', gift: 'On the house', footing: 'Still standing', clings: 'Not tonight', kindled: 'Already warm', breather: 'Breathe', tinted: 'In her colour', lamplight: 'A little light', patience: 'Worth the wait', farewell: 'For all of you', borrow: 'Borrowed', whisper: 'Listen',
  } satisfies Record<rpg.Keepsake, string>,
  /** What each keepsake does, until the pack has its name (docs/rpg/definition.md, HR26). */
  keepsakeAbout: {
    quick: 'She starts each fight Swift', gift: 'Her first skill on a passed light is free, once a fight', footing: 'The first time she’d be knocked down, she isn’t',
    clings: 'Once a fight, a blow that would put her out leaves her standing', kindled: 'She starts each fight a third in colour', breather: 'Whoever she guards gets 4 Breath',
    tinted: 'Her first Strike of a fight carries her colour', lamplight: 'Knocking a foe down gives the lantern 1 Light', patience: 'Last to move in a round, she hits harder',
    farewell: 'If she’s out, everybody else is Bright for two turns', borrow: 'Glass costs 2 Light less on her turn', whisper: 'She can tell which answer a lost thing would like',
  } satisfies Record<rpg.Keepsake, string>,

  fight: {
    strike: 'Strike', guard: 'Guard', duo: 'Duo Bloom', next: 'Who moves next', who: 'Who?', dazzled: 'Dazzled', again: 'Go again', kindle: 'Kindle', stopped: 'Stopped it', covered: 'Got it', opened: 'Opened', floored: 'Knocked down', saved: 'I’ve got you', dark: 'The dark closes in',
    going: 'Going for your lantern', light: 'Light', health: 'Health', breath: 'Breath', colour: 'Her Colour', pass: 'Pass', chain: 'Chain', lantern: 'Your lantern', free: 'Free', all: 'All', twice: '×2', back: 'Bring her back', hurry: 'Tap to hurry',
    draw: 'Draw it in', buy: 'Buy hers back', aimed: 'Looking at', unseen: 'You can’t see who', which: 'One of these is her', locked: 'Bought', frozen: 'Frozen', heat: 'Hot',
    fullBloom: 'Full Bloom', fullBloomNote: 'Everyone strikes', ask: 'Talk to one', askNote: 'It might go home', whom: 'Which one?', nevermind: 'Never mind', notYet: 'Not yet', notYetNote: 'Carry on', inColour: 'In full colour', mask: 'Her mask cracks',
    moods: { proud: 'Proud', shy: 'Shy', cross: 'Cross', wistful: 'Wistful' }, herLight: 'What it was glowing with', nods: 'nods',
  },
  /** Her skills, by what they do. Her colour's name goes in front of the first and the last. */
  skill: {
    colour: { blade: 'blade', shot: 'shots', spell: 'spell' }, other: { blade: 'sweep', shot: 'volley', spell: 'lance' },
    part: { striker: 'All in', guard: 'Behind me', blaster: 'Mark it', support: 'Patch her up', trickster: 'Trouble' },
    second: { striker: 'Finish it', guard: 'All of you', blaster: 'Mark them all', support: 'Lift her', trickster: 'Decoy' },
  },
  cut: { clear: '', wide: 'Wide', ward: 'Ward', deep: 'Deep', hers: 'Her' } satisfies Record<rpg.Cut, string>,
  state: {
    bright: ['Bright', 'hits harder'], dim: ['Dim', 'hits softer'], veiled: ['Veiled', 'takes less'], bare: ['Bare', 'takes more'], swift: ['Swift', 'moves sooner'], slow: ['Slow', 'moves later'],
  } satisfies Record<rpg.State, readonly [string, string]>,
  trouble: {
    cracked: ['Cracked', 'It loses a little health each time it moves.'], blinded: ['Blinded', 'It hits somebody at random.'], drenched: ['Drenched', 'Its trouble runs off onto the one beside it.'], snared: ['Snared', 'It moves last.'], dozing: ['Dozing', 'It sleeps through its move.'],
  } satisfies Record<rpg.Trouble, readonly [string, string]>,
  opens: { blade: 'A Blade opens it.', shot: 'A Shot opens it.', spell: 'A Spell opens it.', any: 'Any hit opens it.' },
  /** What's stamped when a coven's rule or a twist does something. */
  coven: {
    ebb: 'The tide goes out', flow: 'The tide comes in', locked: 'Bought', unlocked: 'Hers again', popped: 'That wasn’t her', faces: 'Which one?', heat: 'Hotter', burnt: 'Burnt out', spotlight: 'In the light', frozen: 'Frozen', slow: 'The same again?', thaw: 'Thawed', gust: 'A step up',
    root: 'It takes root', footing: 'She keeps her feet', spite: 'Spite', sly: 'Past you all', sapped: 'Out of breath', shelter: 'In the way', ward: 'Turned away', nobody: 'Nobody there', decoy: 'Over here', bolt: 'Lightning next',
  },

  /** The first time it matters, in one line, by whoever it helps. */
  says: {
    first: 'My colour hits their weakness. Watch them fall!', five: 'Five of us. That seems unfair. On them.', masks: 'That’s a very good coat for down here.',
    swing: 'The big one’s going for your lantern!', again: 'One down! That gives me another turn.', wary: 'It’s braced. Give it a second.', low: 'That’s nearly out. Do something clever.', blow: 'Right. That one hits things.',
    pass: 'Tap me! I can take your extra turn.', bloom: 'They’re all down. Together?', glass: 'None of us is that colour. Mayor?', guard: 'Two at once? I can only stop one. I could stand in the way.', floored: 'It’s my opposite! Somebody stand in front of me.', guttered: 'She’s out! The lantern can bring her back.',
    ring: 'Oh, I’m going to enjoy this one.', trouble: 'It’s got something stuck to it. The mark says who can use that.', ask: 'Excuse me? Down here?', duo: 'Lend me your light, Mayor. All of it.',
    storm: 'It finds whoever held the light last! End on somebody who’s guarding.', steel: 'She’s bought my best move. Knock her down, or buy it back.', tide: 'The line runs backwards when the tide’s out. Watch the mark.', dream: 'Only one of them is her. The lantern can tell.', flame: 'She’s heating up. Wait till she’s white hot.',
    radiance: 'Whoever’s in that light gets hit. She hits harder, too.', shade: 'I can’t see who she’s after. Use the lantern.', frost: 'Don’t do the same thing twice. She freezes you for it.', gale: 'She moves up every time we pass.', thorn: 'Those roots are healing her. Weed them first.',
  },

  /** What a thing is, while you hold a finger on it. */
  about: {
    strike: 'A plain hit, with no colour. She gets 2 Breath back.', guard: 'She stands in front of a friend, or the lantern, and takes half. She gets 4 Breath back.',
    colour: { blade: 'One of them, hard.', shot: 'One of them, twice.', spell: 'All of them, softer.' }, other: { blade: 'All of them at once.', shot: 'All of them at once.', spell: 'All of it, on one of them.' }, opposite: 'Its opposite can’t stand it.',
    part: { striker: 'One heavy hit in her colour. The longer the chain, the harder it lands.', guard: 'She covers a friend or the lantern, and hits back.', blaster: 'A hit in her colour that leaves something on it.', support: 'Heals a friend, and gets her back on her feet.', trickster: 'Leaves her trouble on one of them, for a friend to open.' },
    second: { striker: 'A plain hit, nearly twice as hard on whoever’s down.', guard: 'She covers everybody at once.', blaster: 'All of them, softer, and it leaves something on each.', support: 'Gives a friend a lift for three turns.', trickster: 'They all look at her, and she takes half.' },
    duo: 'Everything she has, with your lantern behind it. Once a fight.', light: 'Your lantern. If it goes out, you all go home. It does one thing a round.', line: 'Who moves next, from the left.', shut: 'It’s only just up, and it’s braced. It opens again once it has moved.', foe: 'Hit it with its opposite and it falls over.',
    ring: 'The ring round her is her Colour. Full, her next skill is free, and half as strong again.', perks: 'Your bond with her, and what’s lit tonight.', bolt: 'Lightning comes next, for whoever last held the light.', draw: 'The lantern takes half until the next round. It costs nothing.',
    pane: { clear: 'Her next hit is this colour, whatever she is.', wide: 'Everybody’s hits are this colour until the round ends, a little softer.', ward: 'It turns away the next attack of this colour.', deep: 'Her next hit is this colour, and leaves its trouble.', hers: 'Her next hit is this colour, and that coven’s rule works for you.' },
  },

  won: { title: 'They’re going home', button: 'Carry on', first: 'Your first pane of glass', pane: 'Something for the lantern', five: 'And all five of you are still standing', some: 'Somebody owes the lantern a thank you', boss: 'She’s going home', freed: 'Her pact is broken, and her glass is yours', next: 'And the other one' },
  /** What a lost thing says once it's on the floor, by what it's like; three ways to answer; and how it takes it. */
  ask: {
    proud: { umbrella: 'I’ve been to the opera, you know. Twice.', suitcase: 'Eleven cities. How many have you seen?', clock: 'Nine hundred trains have left on my word.', kind: 'It must have been lovely.', cheeky: 'And you waited till now to mention it?', plain: 'Where shall we take you?', well: 'Ha! Nobody’s teased me in years.', badly: 'Don’t you humour me!' },
    shy: { umbrella: 'Please don’t open me in front of everybody.', suitcase: 'It’s only socks. Don’t look.', clock: 'Am I late? I’m always late. Sorry.', kind: 'Take your time. Nobody’s in a hurry.', cheeky: 'You’re very pretty when you fold.', plain: 'I just need you to move over.', well: 'Oh. Well. All right, then.', badly: 'Everybody’s looking at me!' },
    cross: { umbrella: 'Left on a bench. In the rain. Me!', suitcase: 'Do you know what they do to bags? Do you?', clock: 'Somebody stopped me at ten past two and walked off.', kind: 'You poor thing.', cheeky: 'You’re gorgeous when you’re angry.', plain: 'Right. Who was it? I’ll write it down.', well: 'Finally! Somebody with a pen.', badly: 'Don’t you pat me!' },
    wistful: { umbrella: 'She used to spin me when the rain stopped.', suitcase: 'I still smell of the seaside. Go on, smell.', clock: 'They used to meet under me. Every Friday.', kind: 'I think she’d want you home.', cheeky: 'I’d meet somebody under you.', plain: 'Which street was it?', well: 'Do you think so? Really?', badly: 'You weren’t even listening.' },
  },
  /** Her offers, when a mask cracks. The first is for your glass, and after that for their breath. */
  deal: [
    { says: 'You’re very good at this, Mayor. Let me rest that lantern for you. I’d only want the glass.', take: 'Rest it', note: '30 Light, and your glass is gone', refuse: 'It isn’t for sale' },
    { says: 'Look at them. They can hardly stand. I’ll mend them, if they lend me their breath.', take: 'Mend them', note: 'On their feet, almost no Breath', refuse: 'They’ll manage' },
  ],
  know: { say: 'I know what you lost', note: 'You noticed, by day' },
  answers: { take: 'A pleasure, Mayor.', refuse: 'They all say that, to begin with.', know: 'Who told you about that?' },
  lost: {
    again: 'Try again', start: 'Start over', mask: 'From the mask you reached', later: 'Come back to it later', lamp: 'Back to the lamp', carry: 'Carry the lantern back', opLost: 'The op’s lost: both fronts fall back. Try it again from the start, or come back to it later.', out: 'The lantern went out', guttered: 'All of them are out', alone: 'She’s out',
    hint: {
      'no-colour': 'They don’t mind being hit. They mind *our colours*.', 'let-it-swing': 'It winds up first. Get it *then*.', 'hit-the-same-one': 'One’s enough to knock it down. Then the other one!', nearly: 'So close. Same again, only better.',
      'no-pass': 'When one of us knocks something down, *pass it on*. We were right there.', lightning: 'Lightning finds whoever held the light last. *End on whoever’s guarding.*', 'no-glass': 'None of us could touch that one. That’s what *your glass* is for.',
    },
  },
  thing: { umbrella: 'Lost umbrella', suitcase: 'Lost suitcase', clock: 'Lost clock', herald: 'Coven woman' },
  /** What each kind of lost thing does, when you hold a finger on it (docs/foes.md, "The kinds"). Its name is the pack's. */
  habits: {
    blocker: 'It stands in front of whichever of them is weakest.', relay: 'It hands its turn on: the next of them moves sooner.', tempo: 'It hits harder every move it keeps its feet. Knock it down to break its time.',
    flanker: 'It looks past whoever’s in front, at somebody nobody’s covering.', sapper: 'It hits softly, and takes Breath.', drainer: 'Every move it takes a little of the lantern’s Light.',
    mender: 'It mends whichever of them is most hurt.', slower: 'Whoever it hits moves later.', swinger: 'It winds up at the lantern, then lands it.', pair: 'They come in twos. Knock one down and the other gets brighter.',
    marker: 'It picks one of you and keeps on at her. Stand in front of her.', breaker: 'Whoever stands in front of its blow takes more after.', sweeper: 'Its hit catches two of you, softer.',
    dimmer: 'Whoever it hits hits softer.', stalker: 'It goes for whoever last held the light.', leech: 'It takes Breath, and a little of the lantern’s Light.',
  } satisfies Record<rpg.KindId, string>,
  kinds: { called: 'Called' },
  /** A city's op on two fronts (docs/op.md). */
  op: { title: 'Two fronts', leaders: 'The Leaders', team: 'Your team', here: 'The lantern', held: 'Held', fallen: 'Fallen back', cut: 'The way between is cut', carry: 'Carry the lantern', choose: 'Who holds the second front?', chooseNote: 'Up to three teams, in the order you tap them. Each holds it in turn.', begin: 'Begin', wave: (n: number, of: number) => `${n} of ${of}` },
  root: 'Root',
} as const
/** An idea somebody explains, once and for good. */
export type Idea = keyof typeof WORDS.says
