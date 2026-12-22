# The Hollow · Uma Farm's RPG

> **Status: 21 December 2026. A whole night out is built** and playable ([how to open it](#whats-built)): three streets and
> a square, six fights and a boss, on one lantern, with your bonds in it. The rest is still a definition. It says what the night half of the new Uma Farm is, for `/next/rpg`. The live game's Hollow stays as it is. Calls are numbered
> HR1–HR34 so you can answer by number. The built fights' numbers come from their real rules. The others are starting points,
> checked with a small model (`node docs/rpg/model.mjs`), not with a player. **Sound is off for now,** as you asked.

## The short answer

- **By night you explore the city's grey mirror with five Heroines, and fight in turns.** Hit what hurts a foe and go
  again, pass that extra turn to a friend, dazzle them all and strike together.
- **You're the wild card.** You never fight. You carry a lantern with coloured **glass** in it, and once a round you
  shine a colour on a Heroine so she can hit any weakness. It's this game's answer to Persona's main character, who can
  switch Personas.
- **One bar says when to go home: the lantern's Light.** Foes attack it, shining glass spends it, and lamps you mended by
  day restore it.
- **The city and its mirror change each other.** What you mend by day stands by night. What you free by night comes back
  by day.
- **All 200 Heroines stay different** through four choices from shared lists and a flourish. Nobody writes 200 kits, and
  nobody levels 200 women: they all fight at your lantern's rank.
- **A boss wears masks.** Each one is a phase with its own colour, and it cracks with a Full Bloom.
- **The first fight can be lost,** and it teaches the whole trick with two buttons, before minute five.
- **The menus are stained glass.** The Hollow is grey, and your side brings the colour.

<!-- figure: battle -->

## Why change it

I ran a simple player through all 120 fights in the live book, using the live rules. It hits a weakness when it can, takes
every extra turn, and otherwise hits whoever is weakest. It never guards, passes the light or uses a technique.

| Today's Hollow | One Heroine (50 fights) | Five Heroines (70 fights) |
|---|---|---|
| **Won** | 50 | 70 |
| **Won within two rounds** | 27 | 64 |
| **Won without losing any health or light** | 27 | 68 |

So the ideas are right and the game isn't there yet. There's no reason to guard, pass or spend anything, because hitting
the weakness once is the whole fight.

**The second problem is colour.** Each Heroine has one element and a five has five different ones, but there are ten. A
random five can hit one given foe's weakness about half the time, and every foe in a group of three 13% of the time. In
the live book, five of the first ten parties can't hit at least one of their own city's two covens. One can't hit either.

## What makes Persona work

| What it does | Why it feels good | What we take |
|---|---|---|
| **One More.** Knock a foe down through her weakness and act again | A right answer pays at once, and pays in turns, which are worth more than damage | Dazzle and Kindle, for every foe you knock down |
| **Baton Pass and Shift.** Hand the extra turn to a friend. In Persona 5 it makes her stronger, and in Royal the chain builds up | The team feels like a team, and order becomes the puzzle | Pass the light, to anyone standing, brighter each time |
| **All-Out Attack.** Everyone down, everyone strikes | The fight ends on a picture, not on the last health bar | Full Bloom, free, whenever they're all Dazzled |
| **The wild card.** The hero swaps Personas to cover every weakness | You always have an answer if you prepared | The lantern's glass |
| **Hold Up.** Talk to a foe you've cornered: four tempers, and answers that suit each | A fight can end in a conversation, and it's funny | Asking |
| **Technical hits.** An ailment opens a foe to other attacks | A second way in, when you lack the element | Openings |
| **Theurgy** (Persona 3 Reload). Each friend's big move charges by doing what she's like: healing, buffing, landing criticals | Character becomes a rule | Her Colour |
| **Running low.** Skill points run out before the dungeon does | "One more room?" is a real question | The lantern's Light |
| **Friends power it.** Bonds unlock battle moves | The day and the night are one game | Four perks, lit by Spark |
| **The menus perform.** One strong colour, big shapes, no dead frames | You spend the game in menus, so they're part of the show | Stained glass |

**What we don't take:** the hero's death ending the run, foes that kill you before you act, misses that waste a good turn,
long corridors, grinding, and a day spent on every dungeon trip.

**From other games:**

| Game | What it teaches |
|---|---|
| **Metaphor: ReFantazio** | Foes far below you fall on the map, with no battle. Its makers nearly broke the turn-based game by letting players do too much of that, so ours pays little |
| **Persona 5: The Phantom X** | A big cast works on a phone if each woman brings one rule of her own. An early preview complained about its many currencies, so the Hollow has none |
| **Honkai: Star Rail** | Show who acts next, always. It makes a turn-based fight readable at a glance |

## The night, as a loop

<!-- figure: loop -->

A night down takes **10 to 15 minutes**, or about 20 with a boss: my estimate, until we can time one. You can put the
phone away at any moment, even in the middle of a fight, and come back to the same spot. It never costs a day, and the
Hollow has no clock (UC32).

### Why go down

| Reason | What it is | What you bring back |
|---|---|---|
| **The story** | Her opening, a party's chapters, a coven woman at the end of a region | The next chapter |
| **The lost list** | People in the city have lost something. Each evening the list names three things and where they might be | The thing, and a person who's glad: a small scene by day |
| **Glass** | Colours for your lantern | An answer to the next fight |
| **Keepsakes** | Small things for her charm, each with one rule | A new way to play her |

The list is the everyday reason. It's always three things, so "one more" is easy to say and easy to finish.

### Exploring

**HR1. The streets are made by hand, and what's in them changes.** The Hollow mirrors real places in the city, so you
have to recognise them. A region is three **streets** and a **heart**. Each street takes one to two minutes to cross.
Where the foes, the lost things and the side doors are changes each night, from a seed.

**HR2. One control decides everything on the map: the lantern, raised or lowered.**

<!-- figure: explore -->

| | Lowered | Raised |
|---|---|---|
| **You see** | About three tiles, in grey | About seven, in colour |
| **You find** | The main way | Lost things, hidden doors, glass in the walls |
| **Foes notice you from** | Two tiles | Six tiles |

It fits the story and it works with one thumb. Sneaking and searching are opposites, and you choose between them every few
seconds.

**HR3. Catching and getting caught.**

| What happens | How the fight starts |
|---|---|
| **You catch them:** flash the lantern at a foe that hasn't seen you (2 Light) | They're all startled. Your five act first, and the first hit on each counts as a weakness |
| **You meet head on** | The turn line decides |
| **They catch you:** one touches you from behind | They act first, and the lantern loses 10 Light |
| **You flash a foe far below your lantern's rank** | She's freed on the spot. No battle, and a small reward |

**HR4. Ten regions, then the Court below.** Five are mirrors of Lanternwell's quarters and five are mirrors of the road
cities. Each city has two covens, so its region has two halves, one with each coven's rule. That rule also changes the
streets: lightning strikes whoever holds a raised lantern too long in Storm's half, and in Shade's half your lantern only
reaches half as far.

### When to turn back

**HR5. The lantern's Light is what tells you to go home.** It starts at 100 and carries from fight to fight.

| Spends Light | Restores Light |
|---|---|
| A foe hits the lantern: about 11 | A lamp you reach: 12, once a night each |
| Shining a pane of glass: 4 to 8 | A packed supper: 15, up to three carried |
| Bringing back a guttered Heroine: 12 | Going home: all of it |
| Flashing a foe on the map: 2 | |

**HR6. You can always go home, for free,** from anywhere outside a fight. What you give up is the **run**: each lamp you
pass without going home makes what you find better. So staying is greed, never a trap.

**HR7. Lamps are where you rest.** At a lamp you change your five, eat, save and hear two of them talk. Some lamps stand
there from the start. The rest are ones you mended by day.

## A fight, moment by moment

<!-- figure: round -->

### Turn order

**HR8. A visible turn line, by pace.** Heroines and foes act in one mixed order, and the next eight show along the top.
Today your whole side acts and then theirs does. A mixed line makes order matter: you can knock a foe down *before* she
moves. It also keeps the Farm apart from Quest, where each side takes its turn (the canon's combat page asks for that).

### On her turn

| She can | What it costs | What it does |
|---|---|---|
| **Strike** | Nothing. Gives back 2 Breath | A plain hit with no colour. It can use an opening |
| **A skill** (three, then four) | 4 to 10 Breath | Her colour, her part, her flourish |
| **Guard** | Nothing. Gives back 4 Breath | Takes half damage, can't be Dazzled, and covers the lantern or one friend |

**HR9. Focus goes. Each Heroine has her own Breath.** A shared pool of three made every turn "is there a Focus?", and it's
Quest's mechanic too. Breath is hers, it carries through the night, and it's why you change your five at a lamp.

**HR10. Nothing misses.** Damage varies by 5%, and a critical only happens when a rule says so. On a phone, losing your
extra turn to bad luck is the worst moment there is.

### Weakness and one more

<!-- figure: elements -->

**HR11. Her colour is her weakness key, and you can always see it.** Every foe shows her element as a colour and a shape.
Its opposite is her weakness: half as much damage again, and it **Dazzles** her, so she loses her next move. Her own
element does half.

**HR12. Every foe you Dazzle gives a Kindle,** not one a round. The striker acts again, or passes the light. Hitting a foe
who's already Dazzled does a quarter more damage and gives no Kindle.

**HR13. A foe who's just been Dazzled is Wary.** Until she has acted once more, a weakness still hurts her but can't Dazzle
her. Without it, one good hit a round means she never moves, which is what happens today.

**HR14. Foes can do it too.** Hit a Heroine with her opposite and she's Dazzled, and the foe acts again, on somebody else. She still gets her
own turn, but until then she can't take the light or cover anyone. If all five are Dazzled, the dark closes in and the
lantern loses 20 Light. That's what guarding is for.

### Openings

**HR15. A second way in, by how she fights.** Each pair of elements leaves one trouble on a foe, and each trouble is opened
by one of the three ways of fighting. The matching hit Dazzles her like a weakness, then the trouble is gone. An open foe
shows the shape that opens her, so there's nothing to memorise.

| Trouble | From | What it does until then | Opened by |
|---|---|---|---|
| **Cracked** | Flame, Frost | Loses a little health each turn | Blade |
| **Blinded** | Radiance, Shade | Hits someone at random | Shot |
| **Drenched** | Storm, Tide | Her troubles spread to the foe beside her | Spell |
| **Snared** | Gale, Thorn | Acts last | Shot |
| **Dozing** | Steel, Dream | Skips her move; any hit wakes her | Anything |

**Lifts and drops** last three turns, and there are three of each: **Bright** or **Dim** (hits 30% harder or softer),
**Veiled** or **Bare** (takes 30% less or more), **Swift** or **Slow** (moves up or down the line). They don't stack. Using
one again starts its three turns over.

### Passing the light

**HR16. She can pass a Kindle to anyone standing.** Today it only goes to a friend who has already acted. The friend acts
at once and keeps her own turn too. Each Heroine holds the light once in a chain.

| In the chain | The first | After one pass | After two | After three | After four |
|---|---|---|---|---|---|
| **Her hit** | As normal | +20% | +40% | +60% | +80%, and her skill is free |
| **She gets back** | | 3 Breath | 3 Breath | 3 Breath | 3 Breath |

A perfect chain takes all five of them. Finding it is the puzzle of every fight.

### The lantern

**HR17. You get one lantern act a round,** at any moment on your side's turns.

| Act | Light | What it does |
|---|---|---|
| **Shine a pane** | 4 to 8 | Her next hit is that colour, whatever her own is |
| **Rekindle** | 12 | A guttered Heroine stands up at half health |
| **Draw in** | 0 | The lantern takes half damage until the next round |

**HR18. Glass is what you collect.** Your lantern holds three panes at first and six later. Each of the ten elements has
four: a **clear** one colours the next hit, a **wide** one colours the whole team's for a round at less strength, a **ward**
turns away one attack of that colour, and a **deep** one leaves its trouble. Every coven woman you free gives you one of
her own, with a rule nobody else has. At the Lantern House you melt two panes into a third.

It costs Light, so the answer to every fight is also a step towards home. In the model, glass triples how often good play
reaches a Full Bloom.

### Full Bloom

**HR19. Every standing foe Dazzled: the light floods in.** You get three choices, and all are free.

| Choice | What happens |
|---|---|
| **Full Bloom** | All standing Heroines strike every foe at once. Whoever Dazzled the last one finishes it, with her own picture. Foes still standing get up, Wary |
| **Ask** | Talk to one of them (below) |
| **Not yet** | Keep the Kindle and carry on |

It needs two Heroines on their feet. Today it costs two Focus and works once a fight, which makes the best moment in the
game a rare one.

### Asking

**HR20. Asking is this game's negotiation.** The Hollow's ordinary foes are made of things people lost, so what you're
talking to is an umbrella that nobody came back for. Each has a mood: **proud**, **shy**, **cross** or **wistful**. You get
three answers, in the Mayor's warm, teasing way: a kind one, a cheeky one and a practical one. Each mood likes one of them.

| You answer | Then |
|---|---|
| **Well** | She goes home happy. You choose her glass for the night, or 10 Light. The others get up, Wary |
| **Badly** | She's startled, and all of them stand up and act |
| **With a friend beside you** | If the Heroine who Dazzled her is a Friend or closer, she whispers which answer she'd try |

**A coven woman asks you.** When one of her masks cracks, she makes the Mayor an offer. That part is in
[the bosses](#the-ten-covens).

### When someone falls

**HR21. A Heroine at zero is guttered.** Her colour goes out and she kneels. A rekindle brings her back, and after the
fight she stands up anyway at a quarter health. **You lose when all of them gutter or the lantern goes out.** The
eight-round limit goes.

## The first fight

Every new game is held to [its first ten minutes](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/program.md#the-first-ten-minutes):
by minute five you've won a fight you could have lost, against a foe you can see, using the game's own trick. Today no
foe is drawn, the first fights win themselves, and nothing explains a word.

**HR31. The first fight is her opening, and she's alone with you.** It works for any Heroine you start with, because the
foes take the opposite of whatever colour she has.

<!-- figure: first -->

| Minute | What happens |
|---|---|
| **2:00** | Mid-scene, the radio cuts out and the colour drains from the street. The Hollow has broken in where she is |
| **2:10** | You walk, for twenty seconds. One thumb moves, the other raises the lantern, and its light finds her |
| **2:40** | Two lost things have her cornered: a small quick one and a big slow one. One button: **Raise the lantern**. She blooms |
| **2:50** | The fight, about a minute. She has **two** buttons, Strike and her colour |
| **4:00** | They go home. The street gets its colour back, and you keep your first pane of glass |
| **4:20** | Back in the scene. If you lost once on the way, you're still inside five minutes |

**The trap and the trick.** The small one nips. The big one spends a turn swinging back, in plain sight, then hits the
lantern for most of its Light. She can't kill it in time. But her colour is the opposite of both, so one hit knocks it down
before the blow lands and gives her another turn, for the other one. That's the whole game in one move: *knock it down, go
again.*

2,000 tries for each way of playing it, by the game's own rules on Normal:

| What you do | You win | Lantern left, of 40 |
|---|---|---|
| **Only Strike** | Never | |
| **Tap anything** | 18% | 21 |
| **Use her colour, always on the nearest one** | 50% | 8 |
| **Use her colour on either** | 82% | 29 |
| **Knock both down** | Always | 36 |

Nothing is marked for you in this one fight, or the game would be playing it. If the lantern goes out, she tells you what
she saw ("It winds up first. Get it *then*"), and the fight starts again in two seconds.

**HR32. One new idea a fight, and never a lesson.** No pop-ups, no locked screens, no arrows.

- **You see it, then you do it, then you need it.** The third time, you can lose without it.
- **A button appears the first time it's useful.** Nobody meets eight on the first night.
- **The word comes after the deed.** You knock something down, and *then* DAZZLED is stamped on it.
- **Opposites are drawn as two halves of one piece of glass.** Her button and the foe's pane pulse together and fit. You
  learn the first pair by looking, and the other four the same way.
- **She does the talking,** in one short line of her own, once.
- **Hold a finger on anything** and it says what it is. The menu's Handbook lists only what you've already met.

| When | The new idea | How you meet it | The word it leaves |
|---|---|---|---|
| **Her opening** | Opposites, and going again | The big one winds up at your lantern, and she can stop it | Dazzled, Kindle |
| **Her second chapter** | Glass | A foe's pane doesn't fit hers. The one you won last time does | Shine |
| **The same chapter** | Guarding | Two wind up at once, and she can only stop one | Guard |
| **Her five gather** | Passing | She knocks one down and can't hurt the other. A friend who can holds out her hand | Pass the light |
| **The end of that fight** | Striking together | They're all down, the music stops, and there's one big button | Full Bloom |
| **Your first night out** | Raise and lower, catching, lamps, going home | The first foe on the street has its back to you | Caught, lamp |
| **The first time a foe does it to you** | Your own weaknesses | One of the five goes down, and a friend says why | |
| **The first time a ring fills** | Her Colour | Her next button is lit from behind | In full colour |
| **The third night** | Troubles and openings | A dozing foe, and any hit at all | The trouble's name |
| **After your third Full Bloom** | Talking | One of them speaks first | Ask |
| **The first Lieutenant** | Masks, and her coven's rule | Her first mask does the rule gently | Her coven's name |

**HR33. No fight has a lone foe, unless she's a boss.** With one foe there's nobody to go again on. Today 63 of the 120
fights have one. And every foe is drawn, always: a stand-in picture until hers is ready, never a card with a name.

## What each Heroine brings

**HR22. Four choices from shared lists, and a flourish.** Her page is a row of data, checked by a script, so any of the 200
works the day her row is filled in.

<!-- figure: kit -->

| Choice | How many | What it decides |
|---|---|---|
| **Element** | 10 | Her colour, her weakness, the trouble she leaves |
| **How she fights** | 3 | **Blade:** one foe, hard. **Shot:** any foe, twice. **Spell:** all of them, softer. And which troubles she opens |
| **Her part** | 6 | What she does for the team |
| **Her habit** | 12 | What fills her Colour |
| **Her flourish** | 48 | One rule that's hers |

The first three alone make 180 kinds of fighter. Each part has eight flourishes, and each flourish goes to about
four women, who never share an element. The script refuses two Heroines with the same row. It also checks each of the 40
parties: five elements, at least four different parts, someone who protects and someone who hits hard.

| Part | Her part's skill | On a passed turn |
|---|---|---|
| **Star** | A heavy hit, stronger the longer the chain | Hits 10% harder still |
| **Trickster** | Leaves her trouble on a foe | Leaves it on two |
| **Shield** | Covers a friend or the lantern, and answers the hit | Covers both |
| **Healer** | Heals one Heroine, or all of them a little | Also lifts a trouble |
| **Muse** | Gives a lift | Gives it to two |
| **Spoiler** | Gives a drop | Lasts a turn longer |

**Some of the 48 flourishes,** to show the size of one:

| Part | Flourishes |
|---|---|
| **Star** | Her last hit in a chain hits twice · She hits harder for each friend who's guttered · Finishing a foe gives her a Kindle |
| **Trickster** | A trouble she leaves jumps when its foe falls · She may use an opening without spending it · Dozing foes she hits stay asleep |
| **Shield** | A hit she covers fills her friend's Breath · She can't gutter while the lantern is above half · Covering the lantern lights a free pane |
| **Healer** | Heals more, the lower the lantern · Healing a full Heroine becomes a small shield · Once a fight, her heal brings someone back |
| **Muse** | Her lift goes to whoever she passes to · Her Swift moves two friends · Her lifts last until the chain ends |
| **Spoiler** | Her drops stay when a mask cracks · Bare foes lose their own-colour resistance · She steals a foe's lift |

**HR23. Her Colour fills when she's being herself.** Every Heroine has a ring around her picture. Her habit fills it:
covering, healing, finishing foes, passing, being passed to, going last, being the only one standing. When it's full, her
next skill comes out **in full colour**, stronger and different. It's Theurgy's idea, and it means you feel who she is
before you read a word about her.

### Growing

**HR24. The lantern has the rank, not the women.** Fights raise your lantern's rank, from 1 to 50, and every Heroine
fights at it. With 200 of them, levels one by one would punish you for liking someone new.

**HR25. What's hers is five petals.** Each petal is a choice between two changes to one of her skills, so there are 32
ways to build her. She earns them by going down with you and in her own story. You can change your mind for free at the
Lantern House.

**HR26. No weapons, no gear ladder.** Her charm holds two **keepsakes**, then three. A keepsake is a rule, never a bigger
number: "starts the night Swift", "her first pass costs nothing". You find them in the Hollow, make them in the city, and
some come from her. They're shared, so a new Heroine is never undressed.

## Bonds in a fight

The Life track owns what a bond is. This is what it does here (UC34). The four perks are hers for good once earned, and
her Spark lights them. An empty Spark leaves her at her base and never below it.

| Tier | Its perk in the Hollow |
|---|---|
| **Friend** | **She's got you.** Once a round, a Star, Trickster or Spoiler adds a hit when a friend Dazzles someone. Once a fight, a Shield, Healer or Muse takes the blow for a friend about to gutter. She also whispers when you ask |
| **Trusted** | **Two steps.** A pass to her or from her counts twice in the chain |
| **Dating** | **Radiant.** She has 15% more health and hits 15% harder |
| **True Love** | **Duo Bloom.** When her Colour is full, she can spend it with your lantern: one enormous strike, once a fight, in a picture of her lit by your lantern. You're never drawn (UC35) |

**HR27. Anyone can pass the light from the first night.** Today's code already allows it. Trusted makes it better instead
of unlocking it, because the best part of the fight shouldn't wait for the middle of a romance.

**HR28. What a night costs her:** 2 Spark a fight, 10 for a boss, 20 for a Duo Bloom. A full night with a boss is about 22,
so a talk and a meal (30 today) cover it, and one evening together covers four or five nights. It never costs more than
she has.

**What the night gives back:** moments, not points. "She covered the lantern three times", "her first Full Bloom", "she
guttered and you brought her back". Life can turn those into something she says over breakfast.

## The day and the night

**HR29. The mirror works both ways.**

<!-- figure: mirror -->

| By day | By night |
|---|---|
| You mend a street lamp | A lamp stands there, and you can rest |
| You reopen a gate or a footbridge | A shortcut opens |
| You get the trams running | You ride from the well to any lamp you've lit |
| You cook, or the café packs supper | One boon for the whole night, and three suppers to carry |
| You meet a coven woman in public and notice what she misses | You can answer her offer |
| You spend time with a Heroine | Her Spark is full and her perks are lit |

| By night | By day |
|---|---|
| You free a lost thing | Someone gets it back, and says so |
| You clear a street | Its real street gets its colour back: a mural, a shop, music |
| You free a coven woman | The city changes, and so does she |

This is the reason to be both the Mayor and the one with the lantern. The budget meeting about lamp posts is boss
preparation.

## The ten covens

**HR30. A boss has masks, not a long health bar.** A Lieutenant wears two, a Herald three, a Queen four. Each mask is a
phase with its own health, its own colour and its own mood.

<!-- figure: masks -->

1. **The public one.** She's charming. She tries to win you over, and she teaches her coven's rule gently.
2. **The pact one.** Her dark Bloom, with the rule at full strength, and a new colour to answer.
3. **Her own face.** She's losing and it shows. The rule breaks down, and she's at her most dangerous and most honest.

A Lieutenant has the first and the last. A Queen wears a second pact mask, with the city's other coven's rule.

**When a mask cracks, all five strike together,** straight into the next one. Then she makes you an **offer**: rest the
lantern, for the glass in it; save one Heroine, for another. If you met her by day and noticed what she lost, there's one
more answer, and it takes the next mask down to a third. She acts twice a round, and Wary applies to her too.

**Each coven has one rule, and all nine of its women use it.** Learn it on a Lieutenant, face it whole on the Queen.

| Coven | Its rule | How you beat it |
|---|---|---|
| **Storm** | Lightning falls on whoever last held the light | End your chains on a Shield, or on someone guarding |
| **Steel** | She buys a Heroine's skill, and it's locked | Dazzle her, or pay its price in Light |
| **Tide** | The turn line runs forwards at high tide and backwards at low | Watch the tide mark, and plan for the slow ones to go first |
| **Dream** | Three of her, one real | Hit them all, or raise the lantern and see which one has colour |
| **Flame** | She heats up: she hits harder and guards less each turn | Hold on, then strike while she's white-hot |
| **Radiance** | A spotlight on one Heroine: everything hits her, and she hits double | Cover her, and pass her the light |
| **Shade** | She puts out the turn line and hides who she's looking at | Draw in, or shine any pane to bring it back |
| **Frost** | Whoever does the same thing twice running freezes | Vary what you do |
| **Gale** | Every pass you make gives her a step up the line too | Short chains, big hits |
| **Thorn** | Roots grow and heal her | Weed them first. A Spell reaches them all |

A coven woman is this rule, her rank's masks, one twist of her own and her offer. That's how 90 bosses stay fights and
not a list. Beaten, she's freed, never killed (UC11), and gives you her glass.

## Difficulty, and losing

| | |
|---|---|
| **Three settings** | **Stroll** for the story, **Normal**, and **Hard**. Change it at any lamp |
| **When you lose** | **Try again** from the start of the fight or from the mask you'd reached, exactly as you were. Or go back to the last lamp. Everything you found stays yours; only the run starts over |
| **What it never costs** | A day, a bond, a thing you found, or a Heroine |
| **Easy fights** | **Rush:** double speed, and they strike on their own until something needs you |
| **After two losses to the same boss** | One of your five says what she's noticed. A real hint, in words |

**The model's numbers.** 2,000 nights for each kind of player: three streets of two fights, then a boss with three masks.
It leaves out openings, lifts, keepsakes, suppers and bonds, so a real player has more help. It also leaves out foes who
Dazzle a Heroine and act again, so a real player has more trouble.

| | Plain play | Good play, no glass | Good play, with glass |
|---|---|---|---|
| **Rounds in an ordinary fight** | 3.4 | 3.3 | 2.2 |
| **Fights that reach a Full Bloom** | 12% | 12% | 36% |
| **Nights that reach the boss** | 63% | 68% | 94% |
| **Light left on arrival** | 50 | 51 | 64 |
| **Boss beaten, once there** | 33% | 56% | 84% |

"Plain" hits the weaknesses it holds and nothing else: the player who beats everything today. That's the change I want.
Playing well should matter, and preparing should matter more. Solo fights, like her opening, have one Heroine against one or two
foes: she Kindles herself, and your lantern is her partner.

## How it looks, sounds and feels

**The idea: colour is what you win.** The Hollow is grey, with ink lines and paper-pale light. Your side is stained glass:
panes with dark leading, lit from behind. When a Heroine acts, her colour floods the frame. When a fight ends, the street
keeps some of it.

| | The rule |
|---|---|
| **Colour** | The place is grey, ink and cream. Colour belongs to your five, your glass and one pane on each foe, which shows her element. Whoever acts floods the frame with hers |
| **Shape** | Panes cut on a slant. Never a rounded card, never a plain grid |
| **Type** | One heavy, narrow, slanted face for names, numbers and calls. A plain one for anything you read |
| **Motion** | Panes snap in within 120 ms and settle. No menu ever makes you wait, and a second tap skips anything |
| **Never** | Colour as the only sign: every element has a shape, and every state has a word |

### The screen

- **Your thumbs stay at the edges.** Her commands fan out under the right thumb, the lantern sits under the left, and the
  fight has the whole middle.
- **Two taps for most turns.** Tap a skill, and the best target is already marked: tap again to confirm, or tap another
  foe. A foe your skill would Dazzle glows before you choose.
- **What you always see:** the turn line, the lantern's Light, five pictures with health, Breath and the Colour ring, and
  each foe's colour and who she's looking at.
- **What you see by holding a finger on it:** everything else, in one sentence.
- **Sizes:** nothing to tap under 44 points, nothing to read under 12. The smaller phone (667×375) drops labels, never
  buttons.

### The camera

| Moment | The camera |
|---|---|
| **Choosing** | Low, behind and beside her, the lantern glowing at the edge. It drifts slightly, so nothing's ever still |
| **A strike** | Cuts to the side as she runs in. 0.8 seconds |
| **A Dazzle** | Snaps in and tilts, and holds for a sixth of a second |
| **A pass** | Whips from one Heroine to the next, following the light |
| **Full Bloom** | The world goes flat white, then her finishing picture as a window of coloured glass, which shatters |
| **A mask cracks** | Slow, close, silent. Then everything at once |

### The hit

| | Plain hit | Weakness | Dazzle | Full Bloom |
|---|---|---|---|---|
| **The frame holds for** | 50 ms | 90 ms | 160 ms | 350 ms |
| **The screen shakes** | No | 3 px | 6 px | 10 px |
| **The number** | White, small | Her colour, large | Her colour, with the word | One total for them all |
| **The sound** | A knock | A glass chime | The chime, a step higher with each pass | The music drops out, then lands |

An iPhone web app can't use the phone's vibration, so sound and the held frame have to carry the weight. With reduced
motion on, holds stay and shakes and tilts go.

### The sound

- **By day** the city has radio pop. **In the streets** it's a slow music box over a soft beat. **In a fight** the same tune
  comes back fast, with a voice.
- **Each pass in a chain adds a layer** and lifts the chime one note, so a perfect chain sounds like a phrase finishing.
- **Everything works with the sound off.** Plenty of phones are muted. It's how the game plays today: sound is parked until
  you want it, behind one switch (`SOUND` in `apps/web/src/rpg/sound.ts` on the dev page, the shell's `hasSound` in the
  game), and there's no mute button until it's on.

**HR34. These are the moments that need a sound.** The engine plays them and Stand-in Art makes them. "First" means the
playable piece needs it. Every chime is a note of D minor pentatonic, and the fight music stays in D minor, so they always
fit together. Nobody speaks: there are no recorded voices.

| Music | What it is | Length | First |
|---|---|---|---|
| `music.street` | The tune, slow, on a music box over a soft beat. A warm second layer joins while the lantern is raised | 60–90 s loop, 2 layers | Yes |
| `music.fight` | The same tune, fast. Drums and bass, then chords, then the melody, then a wordless voice: one layer joins with each link in a chain | 60–90 s loop, 4 layers | Yes |
| `music.boss` | One part a mask: a polite waltz, the full storm, then the music box alone | 3 loops of 60 s | Yes |
| `music.win` | The tune resolves, in daylight | 6 s, then a quiet loop | Yes |
| `music.lamp` | Somebody humming, and a guitar | 40 s loop | Yes |
| `music.bloom` | Her first Bloom: the tune's first four notes, enormous | 8 s | Yes |

| The lantern and the map | The moment | First |
|---|---|---|
| `city.fades`, `city.returns` | The radio and the street cut out, and come back | Yes |
| `lantern.raise`, `lantern.lower` | A shutter opening and closing, with a breath of flame | Yes |
| `lantern.flash` | A bright snap | Yes |
| `lantern.hit`, `lantern.low`, `lantern.out` | Cracked glass; a slow heartbeat under 25 Light; the flame going | Yes |
| `lantern.shine` | A pane clicks into place and rings | Yes |
| `lantern.rekindle`, `lantern.draw-in` | A flame catching; shutters half closed | Yes |
| `map.step` | Footsteps, two kinds of ground | Yes |
| `map.noticed`, `map.caught-them`, `map.caught-you` | A sharp "?!"; a gasp and a head start; a lurch | Yes |
| `map.find`, `map.glass`, `map.door` | A lost thing, a pane, a way through | Yes |
| `map.lamp`, `map.home` | A lamp lighting; the well taking you back up | Yes |

| In a fight | The moment | First |
|---|---|---|
| `turn.hers`, `turn.pick`, `turn.confirm`, `turn.no` | Her turn starts; a button; the go; not now | Yes |
| `hit.blade`, `hit.shot`, `hit.spell` | The three ways of fighting | Yes |
| `cast.flame` and nine more | One for each element, under a second | Yes, all ten |
| `hit.weak`, `hit.dull` | A glass chime; a thud on her own colour | Yes |
| `dazzle.1` to `dazzle.5` | The chime, one note higher with each link. The fifth resolves the tune | Yes |
| `kindle`, `pass` | A match struck; the light flying from hand to hand | Yes |
| `guard.up`, `guard.hit` | Boots planted; a hit taken well | Yes |
| `foe.windup`, `foe.blow` | A long creak that climbs, then the hit. You can hear it coming without looking | Yes |
| `foe.small`, `foe.big` | How the two sizes move | Yes |
| `foe.shut` | A pane clicking shut: she's Wary | Yes |
| `foe.proud`, `foe.shy`, `foe.cross`, `foe.wistful` | Four moods of a talking umbrella, with no words | Yes |
| `foe.home` | It goes back to someone | Yes |
| `hurt`, `hurt.dazzled`, `guttered` | She's hit; she's knocked down; her colour goes out | Yes |
| `heal`, `lift`, `drop` | Warm; up; down | Yes |
| `trouble`, `opening` | Something sticks; something gives | Yes |
| `colour.full`, `colour.go` | Her ring closes; her skill in full colour | Yes |

| The big moments | The moment | First |
|---|---|---|
| `bloom.ready` | They're all down. The music stops on one held note | Yes |
| `bloom.full` | A breath, then a window of glass going at once, and the music lands | Yes |
| `bloom.duo` | Her tune and your lantern's bell together | Yes |
| `mask.crack` | Silence, one crack, then everything | Yes |
| `offer`, `offer.taken`, `offer.refused` | She leans in; a deal; a laugh | Yes |
| `freed` | The pact breaks | Yes |
| `won`, `lost`, `again` | The end, either way, and the two-second restart | Yes |
| `keepsake`, `petal`, `rank`, `melt` | Something new for her or the lantern | Later |

**If only ten can be ready at first:** `music.street`, `music.fight`, `foe.windup`, `foe.blow`, `hit.blade`, `hit.weak`,
`dazzle.1` to `dazzle.5` as one sound at five pitches, `lantern.hit`, `bloom.full` and `won`. That's the first fight.

## Kept, changed and dropped

| | Today's Hollow and the canon | Here | Why |
|---|---|---|---|
| **Kept** | Ten elements in five opposed pairs; each foe's weakness is her opposite | The same | It's clear, and the covens are built on it |
| **Kept** | Dazzled, Kindle, pass the light, Full Bloom, Duo Bloom, guttered, rekindle | The same words | They're good words |
| **Kept** | The player carries the lantern and never fights; foes go for it | The same, and now you have something to do | You're the heart of the fight, never a spectator |
| **Kept** | Foes show who they're looking at | The same | Guarding needs it |
| **Kept** | Blade, spell and shot | Now decide openings | They had no job in the new fights |
| **Changed** | Kindle once a round | For every foe Dazzled | Chains need links |
| **Changed** | Pass only to someone who has acted | To anyone standing | It's the heart of the game |
| **Changed** | Your side, then theirs | One mixed turn line | Order matters, and it isn't Quest |
| **Changed** | Full Bloom: two Focus, once a fight | Free, whenever they're all Dazzled | The best moment should come often |
| **Changed** | Duo Bloom: two Focus | Her full Colour, once a fight | She charges it by being herself |
| **Changed** | A standing friend rekindles, for one Focus | You do, for 12 Light | Every Bloom is lit from the lantern |
| **Changed** | 25 Spark at the door | 2 a fight, 10 a boss, 20 a Duo Bloom | Long nights, small costs |
| **Dropped** | Focus | Breath and Light | It's Quest's mechanic, and it blocked the fun |
| **Dropped** | "Light the lantern" as a button | It's how the fight opens | A tap with only one answer isn't a choice |
| **Dropped** | Eight rounds and out | The lantern's Light | One reason to lose, and you can see it |
| **Dropped** | Shields to break | Masks, on bosses only | Shields are Quest's |
| **Dropped** | Blades and charms from farm iron | Keepsakes and suppers | No gear ladder for 200 women |
| **New** | Nothing like them today | Glass, openings, Wary, asking, Colour, exploring, lamps, the mirror | They turn one trick into a game |

## What I need from the other tracks

Life has settled the rest: it holds the perk lights for all three games (Friend above 0, Trusted above 25, Dating above 50,
True Love above 75), and gives the Mayor's work by day a home. A night in progress lives in the Hollow's own part of the save.

| Track | What | Why |
|---|---|---|
| **Engine** | Sounds by name, ready before the fight opens, with music in layers that can join and leave on the beat | A hit's sound has to land with its frame |
| **Engine** | A new game that goes straight into her opening | The first fight has to end before minute five |
| **Stand-in story** | The first fight's few lines, then asks (four moods, three answers), offers, lamp talk, hints after a loss | They're short, funny and many |
| **Stand-in art** | Battle figures with five poses (ready, strike, cast, hurt, kneel), her day clothes and her Bloom, a finishing picture, ten element shapes | The fight reads by pose |
| **Stand-in art** | Six lost things to fight, small and big, each able to wind up, fall and go home | No foe is ever a card with a name |
| **Stand-in art** | [The sounds](#the-sound), after the battle figures | |
| **The Farm's book** | Each Heroine's element, way of fighting and part, for all 200 | The live book has 50 |
| **The canon** | The combat page, once you've reacted | It describes today's Focus, once-a-round Kindle and eight rounds |

## The first playable piece

At `/next/rpg`, loaded on demand and not linked from the live game, with invented names and stand-in art:

- [the first fight](#the-first-fight), from a grey street to a win, inside three minutes of opening it;
- one region to explore: three short streets and a heart, with the lantern raised or lowered, catching and being caught;
- three different fights: one that teaches the chain, one your five can't answer without glass, one that goes for the
  lantern;
- a boss with three masks and Storm's rule, and an offer when a mask cracks;
- five Heroines with different parts, a flourish and two petals to choose for each;
- six panes of glass, asking, one lamp to mend, and a small "how was your evening?" that sets their bonds, so you can feel
  the difference;
- winning, losing, trying again, and closing the app in the middle.

The rules are pure and seeded, `(state, command) → state`, and every fight can be replayed from its commands in a test.

### What's built

**Her opening,** from the street going grey to the win: the walk with the lantern raised or lowered, the corner, her first
Bloom, the fight, both endings, trying again, and closing the game half-way through.

**All five,** against an umbrella, a suitcase and a clock: one mixed turn line, passing the light, the lantern's glass, Full
Bloom, guarding and the five parts, troubles and openings, and foes who hit weaknesses back. Each new idea is spoken up for
once, by whoever it helps, the first time it's useful. There are two good ways through:

| What you do, on Normal | You win | Rounds |
|---|---|---|
| **Only Strike** | Never | 3 |
| **Use everyone's colours, and nothing else** | 57% | 5 |
| **Pass, shine the missing colour, strike together** | Always | 3 |
| **Keep the lantern covered** | Always | 5 |

That's 400 tries each, by a simple player in code.

**The Herald,** a boss from Storm with three masks. Her lightning falls on whoever last held the light, and a mark shows who
that is. She acts twice a round. A cracked mask brings all five in at once, then she leans in with an offer: rest the lantern
for its glass, or mend everyone for their Breath. Lose, and you can go back to the mask you'd reached.

**Your bonds, at night.** Until Uma Life's real days are here, the fight starts by asking how your evening was. Its answer
is what you bring down with you:

| Your evening | What it does in the fight | You win on Normal | Rounds |
|---|---|---|---|
| **None of it** (for comparison) | Nothing | 72% | 9 |
| **You worked late** | You noticed what the Herald lost. Say so when she makes her offer, and she's dazzled, with only a third of that mask left | 96% | 7 |
| **Supper for six** | Every one of them is a **Friend** and **Trusted**: the two attackers follow up each other's hits, the other three step in front of a blow that would put somebody out, and every pass counts double | Always | 7 |
| **An evening in with one of them** | She has all four: **Dating** makes her 15% tougher and stronger, and **True Love** gives her a **Duo Bloom** with you, once a fight. The others are Friends | Always | 6 |

That's 250 tries each, by the same kind of player. Only striking never wins, whatever your evening was. Her **Colour** is
built too: a ring round her picture that her own habit fills, and a full one makes her next move free and half as strong again.

**A Full Bloom shows everybody who's striking,** with whoever finished the chain in front.

**Every moment reads without sound.** The warnings are marks, a red edge when the lantern's low, words on the hit, and what
she answers when you turn her down.

**Asking** (HR20). When they're all down, **Talk to one** sits beside Full Bloom, once a fight. It steps out in front, says one
thing, and you have three answers: kind, cheeky or practical. What it says is the clue to its mood, and the mood's name is
stamped on it afterwards, right or wrong. If whoever holds the light is your friend, she nods at the answer she'd try. There
are twelve openings and twelve answers so far, all stand-ins.

It's a real choice against a Full Bloom, on 150 nights each with no bonds:

| When they're all down, playing carefully | Reach the square | Light on arrival | Beat the Herald, once there |
|---|---|---|---|
| **Always strike together** | 99% | 58 | 50% |
| **Always talk, and guess** | 83% | 48 | 52% |
| **Always talk, and read them right** | Always | 96 | 73% |

**Flourishes and petals** (HR22, HR25). **Your five**, on the Hollow's first page, opens each Heroine's own: her element, how she
fights and her part, the one rule that's hers, and two petals. Tap a petal to turn it over, any time before you go down.

| | Her flourish | Her colour's petal | Her part's petal |
|---|---|---|---|
| **Tansy** | Sending one home gives her another go | Hits a second foe too, or costs 2 Breath less | Each pass adds more, or it's harder from the start and passes add nothing |
| **Bryony** | A trouble hops on when its foe goes home | Two arrows find two foes, or it costs less | Her trouble lands on two, or lasts twice as long |
| **Sorrel** | Whoever she passes to hits a third harder | One foe left gets the lot, or everybody gets 3 health | Lifts herself too, or her friend moves next |
| **Linnet** | Whoever she covers gets 6 Breath | As Tansy's | Hits back twice as hard, or covers everybody and doesn't |
| **Marlow** | The darker the lantern, the more she heals | As Sorrel's | Her patient hits harder, or she heals everybody a little less |

The first side is how she starts, and leaves her skill working the way you learned it. When a flourish does something, its name
is stamped on whoever it happened to. Neither side is the right answer: with no bonds and careful play, the Herald is
beaten 80% of the time with every first side up and 80% with every second, against 50% with no flourishes or petals. The
other tables here were measured without them.

**A night out,** from the evening before to home. You walk three streets with all five behind you: the market row, the tram
bend and the café mile. Each has two lost things out on their beats, something from tonight's list lying about, and a lamp at
the end, which you can't walk past. The Herald waits in the square after them.

- **The lantern, up or down.** Down, you see three steps and they notice you from two. Up, you see seven, and what's hidden:
  the list's three things, and a pane of glass in a wall. They notice you from six.
- **You can see what they see.** Each one's sight is a pale fan on the ground, and it grows when you raise the lantern. A red
  one and a **!** mean it's seen you. It runs a little slower than you, and gives up.
- **Each street has something to do that isn't a fight.**
  - **The market row** has a lost thing too shy to fight. It folds up in a bright light. Put the lantern down and stand still,
    and it comes out by itself, and leaves you 8 Light.
  - **The tram bend** has a tram across the road with nobody in it. Ring its bell and it rolls off. It uncovers what's behind
    it, and every lost thing in earshot turns to look, which is a good moment to come up behind one.
  - **The café mile** has a table somebody's laid for six, with its candles lit, the one spot in the grey with its colour. Sit
    down with one of them for ten minutes. She gets up rested and in full colour, and Uma Life hears about it.
- **How a fight starts** (HR3). Get close to one that hasn't seen you and **Flash** it: your five go first, and any first hit
  knocks each of them down. If it catches you running away, they go first and the lantern loses 10 Light.
- **What carries over.** Light, everybody's health, Breath and Colour. A lamp gives some back, once. Two of them talk there,
  and you carry on or go home.
- **Where you win keeps its colour,** and so does a lamp you've lit.
- **Beaten,** you try again, or wake at the last lamp with everything you've found.

| On Normal, 150 nights each, by a simple player in code | Reach the square | Light on arrival | Beat the Herald, once there |
|---|---|---|---|
| **Only striking** | Never | | |
| **Your five's own colours, no passing or glass** | 54% | 30 of 100 | Never |
| **Caught from behind four times in ten**, playing carefully | 78% | 33 | 29% |
| **Meeting them head on**, playing carefully | 99% | 58 | 50% |
| **The same, after working late** | 99% | 58 | 66% |
| **Flashing half of them**, playing carefully | Always | 84 | 79% |
| **Meeting them head on, after supper for six** | Always | 84 | 99% |

**Not built yet:** the other flourishes, five petals each, keepsakes, suppers, side doors, a lamp you mend by day, and freeing the
weakest ones with a flash. Going home and coming back starts a new night at the first street.

**To play it,** start the preview's `farm-web` (or `pnpm web`) and open `http://localhost:5194/src/rpg/dev.html`. On a phone
on the same Wi-Fi, use the Mac's address in place of `localhost`. It isn't in the built game: `/next/rpg` opens it once the
engine's shell lands here. Pick **A night out**, or
a fight by itself. Her opening brings the next of five invented Heroines each time you win it.

| To change | Where |
|---|---|
| **How hard it is** | `packages/domain/src/rpg/numbers.ts`: every number, and what Stroll, Normal and Hard do. The tests say what has to stay true |
| **The look** | `apps/web/src/rpg/theme.ts`: element colours and shapes, the interface's colours, how long a hit holds |
| **The words** | `apps/web/src/rpg/words.ts` |
| **Flourishes and petals** | `flourish` and `petal` in `numbers.ts`; which petals go together is `PETALS` in `elements.ts` |
| **The streets** | `packages/domain/src/rpg/streets.ts`: what stands where, and each beat. The tests check you can walk everywhere |
| **A night's Light** | `NIGHT` and `STREET_FIGHTS` in `numbers.ts`, and how lost things notice you in `NUMBERS.streets` |
| **The bonds** | `bonds` and `ring` in `numbers.ts`. Who has which light comes from Uma Life |
| **The sound** | `SOUND` in `apps/web/src/rpg/sound.ts`, on or off |
| **The glass** | `shine` in `packages/domain/src/rpg/battle.ts`, one rule. Give a fight no panes and it plays without |

**Stand-ins to replace:** the figures are paper drawings made in code (`art/paper.ts`); the lamps' and the table's lines
(`words.ts`), once the stories have their own; and the evening's three answers (`Evening.tsx`), once Uma Life sends real
bonds. A Heroine from the game's own content already keeps her own id and name (`name` on the host), in a stand-in's look.

## What needs your taste

1. **The glass (HR17, HR18).** You colour the fight without fighting. I'd build on it: it's what makes you the Persona hero
   while keeping your promise that the Mayor never throws a punch. The other way is simpler: your five's own colours, and
   some fights you can't answer.
2. **The look.** Stained glass on grey. Does the frame at the top feel like yours, or should it be louder?
3. **How hard.** On Normal, I'd have a careful player beat a new boss about three times in four, with an instant retry. Tell
   me if you'd rather win nearly always.

## Where this came from

Persona 3 to 5 from general knowledge, checked against what I could reach. The main series wiki refused my reads, so some
details come from guides' summaries.

- Passing turns and chains: [Shift in Persona 3 Reload](https://samurai-gamers.com/persona-3-reload/p3re-how-to-use-shift/), [Baton Pass in Persona 5](https://twinfinite.net/guides/persona-5-baton-pass-how-to/)
- Moods and answers: [Persona 5 Royal's hold-up guide](https://www.rpgsite.net/feature/13327-persona-5-royal-demon-negotiation-answers-hold-up-guide)
- Big moves charged by character: [Persona 3 Reload's Theurgy](https://www.rpgsite.net/guide/15334-persona-3-reload-theurgy-guide)
- Dungeon length and running low: [a Persona 5 retrospective](https://prismatictyrant.substack.com/p/persona-5-retrospective-part-4)
- Menus as part of the game, and making them readable: [an interview with Persona's director](https://www.gamesradar.com/games/jrpg/persona-director-and-jrpg-veteran-says-the-amazing-menus-in-metaphor-refantazio-were-really-annoying-to-make-just-as-persona-5s-were-impossible-to-read-at-first)
- Clearing weak foes on the map: [Metaphor's battle planner](https://www.pcgamer.com/games/rpg/metaphor-refantazio-tried-to-make-you-love-turn-based-combat-again-but-it-almost-broke-the-game-during-development)
- Persona on a phone: [a Phantom X preview](https://www.animenewsnetwork.com/feature/2025-05-29/persona-5-the-phantom-x-makes-smart-changes-to-the-traditional-persona-formula/.224773)
- The canon, private: UC11, UC31 to UC34, and the combat, flavor, voice, duality, player, antagonists, peoples and homes
  pages in uma-platform.
