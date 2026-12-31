# The Hollow · Uma Farm's RPG

> **Status: 26 December 2026. The battle spec of the new Uma Farm,** accepted by the owner on 25 December. Its rules are
> numbered HR1–HR34. [What's built](#whats-built) says which of them already run: the rules are in `packages/rules/battle`,
> the fight's screens in `apps/web/src/battle`, and the night's in `apps/web/src/night` ([the night's page](../night.md)). The odds
> come from simple players in code, playing the real rules, and a test holds this page to them
> (`pnpm --filter @farm/rules simulate`). No person has tuned them yet.
> **The game ships silent:** sound is parked ([uma-platform #253](https://github.com/luismlorenzana/uma-platform/issues/253)).

> **This page is the fight's rules.** What the Hollow is, who the covens are and what they want, and the Bloom are the
> Farm's own canon in the private uma-canon workspace: `games/farm/battle.md`, `games/farm/foes.md` and
> `games/farm/power.md`. Where the two meet, the canon wins.

## The short answer

- **By night you explore the city's grey mirror with five Heroines, and fight in turns.** Hit what hurts a foe and go
  again, pass that extra turn to a friend, dazzle them all and strike together.
- **You're the wild card.** You never fight. You carry a lantern with coloured **glass** in it, and once a round you
  shine a colour on a Heroine so she can hit a weakness outside her own element.
- **One bar says when to go home: the lantern's Light.** Foes attack it, shining glass spends it, and lamps you mended by
  day restore it.
- **The city and its mirror change each other.** What you mend by day stands by night. What you free by night comes back
  by day.
- **All 200 Heroines stay different** through four choices from shared lists and a flourish: ten elements, three ways of
  fighting, five parts, twelve habits and forty flourishes. Nobody writes 200 kits, and
  nobody levels 200 women: they all fight at your lantern's rank.
- **A boss wears masks.** Each one is a phase with its own colour, and it cracks with a Full Bloom.
- **The first fight can be lost,** and it teaches the whole trick with two buttons, before minute five.
- **The menus are stained glass.** The Hollow is grey, and your side brings the colour.

<!-- figure: battle -->

## Why it changed

The old game's Hollow had the right ideas and no game in them yet. A simple player ran all 120 of its fights by its own
rules. It hit a weakness when it could, took every extra turn, and otherwise hit whoever was weakest. It never guarded,
passed the light or used a technique.

| The old Hollow | One Heroine (50 fights) | Five Heroines (70 fights) |
|---|---|---|
| **Won** | 50 | 70 |
| **Won within two rounds** | 27 | 64 |
| **Won without losing any health or light** | 27 | 68 |

There was no reason to guard, pass or spend anything, because hitting the weakness once was the whole fight.

**The second problem is colour.** Each Heroine has one element and a five has five different ones, but there are ten. A
random five can hit one given foe's weakness about half the time, and every foe in a group of three 13% of the time.

## How the Hollow fight works

| Combat rule | What it does for the fight | How the Hollow uses it |
|---|---|---|
| **Earn another turn.** Dazzle a foe through her weakness | A right answer pays at once, and pays in turns, which are worth more than damage | Dazzle and Kindle, for every foe you knock down |
| **Pass the light.** Hand the extra turn to a friend and increase the chain bonus | The team feels like a team, and order becomes the puzzle | Pass the light, to anyone standing, brighter each time |
| **Full Bloom.** When every foe is Dazzled, the whole party strikes | The fight ends on a picture, not on the last health bar | Full Bloom, free, whenever they're all Dazzled |
| **The lantern’s glass.** The Mayor lends a colour to cover a weakness | You always have an answer if you prepared | The lantern's glass |
| **Asking.** Talk to a cornered foe and choose an answer suited to her temper | A fight can end in a conversation, and it's funny | Asking |
| **Technical hits.** An ailment opens a foe to other attacks | A second way in, when you lack the element | Openings |
| **Her Colour.** Her signature move charges through actions that suit her role, such as healing, strengthening allies, or landing critical hits | Character becomes a rule | Her Colour |
| **Running low.** Skill points run out before the dungeon does | "One more room?" is a real question | The lantern's Light |
| **Friends power it.** Bonds unlock battle moves | The day and the night are one game | Four perks, lit by Spark |
| **The menus perform.** One strong colour, big shapes, no dead frames | You spend the game in menus, so they're part of the show | Stained glass |

**What we don't take:** the hero's death ending the run, foes that kill you before you act, misses that waste a good turn,
long corridors, grinding, and a day spent on every dungeon trip.

**Pacing and readability**

- Let very weak encounters end on the map. Keep their rewards small so regular turn-based fights stay worthwhile.
- Give each Heroine one distinct rule and keep the Hollow free of separate currencies.
- Show who acts next so the player can read the battle at a glance.

## The night, as a loop

<!-- figure: loop -->

A night down takes **about 8 minutes** on paper, the heart's fight in it, as measured
([#459](https://github.com/luismlorenzana/uma-farm/issues/459)): the phone playthrough's night timed for a person at the kit's own
reading pace (`checks.PACE`: 200 words a minute, a second a press, three for a move in a fight), every word read once. That night
took 8.1 minutes: 3.4 and 3 for the two streets fought through, 0.3 for the one skipped by its side door, and 1.4 for the heart's
fight. Walking the streets on foot adds the walk itself, which the paper night doesn't time. You can put the
phone away at any moment, even in the middle of a fight, and come back to the same spot. It never costs a day, and the
Hollow has no clock.

### Why go down

| Reason | What it is | What you bring back |
|---|---|---|
| **The story** | Her opening, a party's chapters, a coven woman at the end of a region | The next chapter |
| **The lost list** | People in the city have lost something. Each evening the list names three things and where they might be: the well's page says which street each is on | The thing, and a person who's glad: a small scene by day |
| **Glass** | Colours for your lantern | An answer to the next fight |
| **Keepsakes** | Small things for her charm, each with one rule | A new way to play her |

The list is the everyday reason. It's always three things, so "one more" is easy to say and easy to finish.

### Exploring

**HR1. The streets are made by hand, and what's in them changes.** The Hollow mirrors real places in the city, so you
have to recognise them. A region is three **streets** and a **heart**. A street fought through takes about three minutes on paper, its two fights in it (measured, above); round by its side door, a fraction of one.
Where the foes, the lost things and the side doors are changes each night, from a seed.

**HR2. One control decides everything on the map: the lantern, raised or lowered.**

<!-- figure: explore -->

| | Lowered | Raised |
|---|---|---|
| **You see** | About three tiles, in grey: no colour at all | About seven, in colour |
| **You find** | The main way: the rules refuse a find while it's lowered | Lost things, hidden doors, glass in the walls |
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

**HR4. Seven regions, and the deep below them all.** They're the canon's (`games/farm/battle.md`, "The regions"): the home
crossing's, under the well, the gentlest; a mirror for each of the five road cities, each held by that city's two covens; and
the deep, under them all. Each has its own streets and its own rank ([the night's page](../night.md#the-regions)). Each city
has two covens, so its region has two halves, one with each coven's rule. That rule also changes the streets: lightning
strikes whoever holds a raised lantern too long in Storm's half, and in Shade's half your lantern only reaches half as far.
All ten covens' street rules are on [the night's page](../night.md#the-covens-halves).

### When to turn back

**HR5. The lantern's Light is what tells you to go home.** It starts at 100 and carries from fight to fight.

| Spends Light | Restores Light |
|---|---|
| A foe hits the lantern: about 11 | A lamp you reach: 12, once a night each |
| Shining a pane of glass: 4 to 8 | A packed supper: 15, up to three carried |
| Bringing back a guttered Heroine: 12 | Going home: all of it |
| Flashing a foe on the map: 2 | |

**HR6. You can always go home, for free,** from anywhere outside a fight. What you give up is the **run**: each lamp you
pass without going home makes what you find better: a thing on the list brings 5 more rank points for each lamp lit before
it's found (the night's page, "The well's square, and the run"). So staying is greed, never a trap.

**HR7. Lamps are where you rest.** At a lamp you change your five, eat, save and hear two of them talk. Some lamps stand
there from the start. The rest are ones you mended by day.

## A fight, moment by moment

<!-- figure: round -->

### Turn order

**HR8. A visible turn line, by pace.** Heroines and foes act in one mixed order, and the next eight show along the top.
A mixed line makes order matter: you can knock a foe down *before* she
moves. It also keeps the Farm apart from Quest, where each side takes its turn (the canon's combat page asks for that).

### On her turn

| She can | What it costs | What it does |
|---|---|---|
| **Strike** | Nothing. Gives back 2 Breath | A plain hit with no colour. It can use an opening |
| **A skill** (three, then four) | 4 to 10 Breath | Her colour, or one of [her part's two](#her-part). The fourth is her colour the other way |
| **Guard** | Nothing. Gives back 4 Breath | Takes half damage, can't be Dazzled, and covers the lantern or one friend |

| Her skill | Breath | What it does |
|---|---|---|
| **Her colour** | 4 | Her way of fighting, in her element |
| **Her part's first** | 6 | What she's for |
| **Her part's second** | 8 | The bigger version |
| **Her colour, the other way** | 10 | A Blade or a Shot reaches every foe. A Spell all lands on one. It comes with your lantern's tenth rank |

Her opening has only the first, so there's one thing to learn.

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
her. Without it, one good hit a round means she never moves.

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
| **Drenched** | Storm, Tide | Her troubles spread to the foe beside her: a trouble left on her lands on that foe too, once a move (`stick`) | Spell |
| **Snared** | Gale, Thorn | Acts last | Shot |
| **Dozing** | Steel, Dream | Skips her move; any hit wakes her | Anything |

**Lifts and drops** last three turns, and there are three of each: **Bright** or **Dim** (hits 30% harder or softer),
**Veiled** or **Bare** (takes 30% less or more), **Swift** or **Slow** (moves up or down the line). They don't stack. Using
one again starts its three turns over, and one that meets its opposite clears it. Which lift a Support gives, and which drop a
Blaster leaves, follows from how she fights: **Blade** is Bright and Bare, **Shot** is Swift and Slow, **Spell** is Veiled and
Dim. They're gone when a mask cracks.

### Passing the light

**HR16. She can pass a Kindle to anyone standing,** not only to a friend who has already acted. The friend acts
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
| **Shine a pane** | 4 to 8 | Her next hit is that colour, whatever her own is. A Strike has no colour for it, so a pane shone before a Strike waits for her next skill, that turn or her next |
| **Rekindle** | 12 | A guttered Heroine stands up at half health |
| **Draw in** | 0 | The lantern takes half damage until the next round |

**HR18. Glass is what you collect.** Your lantern holds three panes at first, and one more at its tenth, twentieth and
thirtieth rank. You choose which before you go down. Until you have, it packs itself: what answers whoever you're going to meet,
then colours none of the five has. Each of the ten elements has four, and a fifth kind is somebody's own:

| Pane | Light | What it does |
|---|---|---|
| **Clear** | 4 | Her next hit is that colour |
| **Wide** | 8 | Everybody's hits are, until the round ends, at 70% |
| **Ward** | 6 | Turns away the next attack of that colour, on anybody or the lantern |
| **Deep** | 6 | Her next hit is that colour, and leaves its trouble |
| **A freed woman's** | 6 | Her next hit is that colour, and her coven's rule works for you |

What you find and win is clear. At the Lantern House you melt two panes into a third: it keeps the first one's colour, you
choose its cut, and both are used up. **Every coven woman you free gives you a pane of her own:** her coven's rule turned round
for your side, with her twist in it ([the foes' page](../foes.md#the-pane-she-gives-you)). It can't be melted.

It costs Light, so the answer to every fight is also a step towards home. **What it does for good play:** a Full Bloom needs
every foe knocked down at once, so a fight with a colour none of the five has needs its pane. Played by somebody careful, 100
tries each, with the sim's five ([#451](https://github.com/luismlorenzana/uma-farm/issues/451)):

<!-- sim: glass -->
| The fight | Reaches a Full Bloom, with its glass | Without |
|---|---|---|
| **The five's first fight** | Always | Never |
| **A street the five can't answer by themselves** | Always | Never |
| **A street the five can answer** | Always | Always |

**Choosing and melting, in play** ([#451](https://github.com/luismlorenzana/uma-farm/issues/451)):

- **The glass page** is beside the workbench at the Lantern House, your own house's rooms (`LANTERN_HOUSE`: the house, the café,
  upstairs and the yard). It shows your panes. You choose the ones you'll carry, up to what the lantern holds (`rpg/hold`), and you
  melt two into a third (`rpg/melt`). The rules refuse a melt anywhere else.
- **The well's page** says what's packed tonight, and links to the glass page.
- **Until you choose,** the lantern packs for whoever holds the heart tonight: the well square's woman (`squareTonight`), a mirror's
  (`holderOf`) or the deep's Queen.

### Full Bloom

**HR19. Every standing foe Dazzled: the light floods in.** You get three choices, and all are free.

| Choice | What happens |
|---|---|
| **Full Bloom** | All standing Heroines strike every foe at once. Whoever Dazzled the last one finishes it, with her own picture. Foes still standing get up, Wary |
| **Ask** | Talk to one of them (below) |
| **Not yet** | Keep the Kindle and carry on |

It needs two Heroines on their feet. The best moment in the game should never be a rare one.

### Asking

**HR20. Asking is this game's negotiation.** The Hollow's ordinary foes are made of things people lost, so what you're
talking to is an umbrella that nobody came back for. Each has a mood: **proud**, **shy**, **cross** or **wistful**. You get
three answers, in the Mayor's warm, teasing way: a kind one, a cheeky one and a practical one. Each mood likes one of them.

| You answer | Then |
|---|---|
| **Well** | She goes home happy. You choose her glass for the night, or 10 Light, and she leaves [one more thing by her mood](../foes.md#what-asking-gets-you). The others get up, Wary |
| **Badly** | She's startled, and all of them stand up and act |
| **With a friend beside you** | If the Heroine who Dazzled her is a Friend or closer, she whispers which answer she'd try |

**A coven woman asks you.** When one of her masks cracks, she makes the Mayor an offer. That part is in
[the bosses](#the-ten-covens).

### When someone falls

**HR21. A Heroine at zero is guttered.** Her colour goes out and she kneels. A rekindle brings her back, and after the
fight she stands up anyway at a quarter health. **You lose when all of them gutter or the lantern goes out.** The
eight-round limit goes.

## The first fight

Every new game is held to [its first ten minutes](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md#the-first-ten-minutes):
by minute five you've won a fight you could have lost, against a foe you can see, using the game's own trick.

**HR31. The first fight is her opening, and she's alone with you.** It works for any Heroine you start with, because the
foes take the opposite of whatever colour she has.

<!-- figure: first -->

| Minute | What happens |
|---|---|
| **2:00** | Mid-scene, the grey comes up. The Hollow has broken in where she is, and two lost things have somebody cornered: a small quick one and a big slow one |
| **2:30** | Still in the scene, you light the lantern, and she blooms. Her window of coloured glass opens, with her own words on it |
| **2:50** | The fight, about a minute. She has **two** buttons, Strike and her colour |
| **4:00** | They go home. The street gets its colour back, and you keep your first pane of glass |
| **4:20** | Back in the scene. If you lost once on the way, you're still inside five minutes |

**The trap and the trick.** The small one nips. The big one spends a turn swinging back, in plain sight, then hits the
lantern for most of its Light. She can't kill it in time. But her colour is the opposite of both, so one hit knocks it down
before the blow lands and gives her another turn, for the other one. That's the whole game in one move: *knock it down, go
again.*

2,000 tries for each way of playing it, by the game's own rules on Normal:

<!-- sim: first -->
| What you do | You win | Lantern left, of 40 |
|---|---|---|
| **Only Strike** | Never | |
| **Tap anything** | 23% | 22 |
| **Use her colour, always on the nearest one** | 50% | 8 |
| **Use her colour on either** | 82% | 29 |
| **Knock both down** | Always | 36 |

Nothing is marked for you in this one fight, or the game would be playing it. If the lantern goes out, she tells you what
she saw ("It winds up first. Get it *then*"), and the fight starts again in two seconds.

**The scene does the finding and the lighting.** This page used to have you walk the grey street for twenty seconds first. Her
opening as it's written already has you light the lantern for her, so walking up to do it again would tell it twice. The first
ten minutes kept it that way ([#284](https://github.com/luismlorenzana/uma-farm/issues/284)), so the walk is gone.

**HR32. One new idea a fight, and never a lesson.** No pop-ups, no locked screens, no arrows.

- **You see it, then you do it, then you need it.** The third time, you can lose without it.
- **A button appears the first time it's useful,** and then it stays. Guard is there once something winds up or somebody's hurt.
  What each of them is for comes a fight after passing the light, and its bigger version a fight after that. The save
  remembers, so nothing's taught twice.
- **The word comes after the deed.** You knock something down, and *then* DAZZLED is stamped on it.
- **Opposites are drawn as two halves of one piece of glass.** Her button and the foe's pane pulse together and fit. You
  learn the first pair by looking, and the other four the same way.
- **She does the talking,** in one short line of her own, once.
- **Hold a finger on anything** and it says what it is. There's no handbook: every game's rule is
  [no manuals](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ux.md).

| When | The new idea | How you meet it | The word it leaves |
|---|---|---|---|
| **Her opening** | Opposites, and going again | The big one winds up at your lantern, and she can stop it. Going again is stamped *Kindle* | Dazzled, Kindle |
| **Her five gather** (a team's `strike`, its road) | Passing | She knocks one down and can't hurt the other. A friend who can holds out her hand | Pass the light |
| **The end of that fight** | Striking together | They're all down, the music stops, and there's one big button | Full Bloom |
| **That chapter's fight** (its objective) | Glass | A foe's pane doesn't fit hers. The one you won last time does | Shine |
| **The team's next chapter** (its `lost` objective) | Guarding | Two wind up at once, and she can only stop one | Guard |
| **Your first night out** | Raise and lower, catching, lamps, going home | The first street's first lost thing walks away from where you come in, its back to you | Caught, lamp |
| **The first time a foe does it to you** | Your own weaknesses | One of the five goes down, and a friend says why: the first of them still on her feet | |
| **The first time a ring fills** | Her Colour | Her next button is lit from behind | In full colour |
| **The third night** | Troubles and openings | The first street's first foe is asleep when you meet her, and any hit at all wakes her. The save counts nights out (`nightsOut`) | The trouble's name |
| **After your third Full Bloom** | Talking | One of them speaks first | Ask |
| **The first Lieutenant** | Masks, and her coven's rule | Her first mask does the rule gently | Her coven's name, stamped on her as her first mask cracks |

The order is the one `meetingsOf` plays, as the next table says ([#454](https://github.com/luismlorenzana/uma-farm/issues/454)):
passing on a team's road, glass in that chapter's fight, guarding in the team's next. The sims and the first ten minutes are
tuned on it.

**You need it, the third time:** each idea in the fight that teaches it, played without it and with it, 200 tries each, by
somebody who otherwise uses her colours. Opposites and glass are needed: without them her opening is never won, and their fight
is lost two times in five. Passing and guarding aren't yet: their fights are won without them. That's measured, not decided.

<!-- sim: need -->
| The idea | Won without it | Won with it |
|---|---|---|
| **Opposites: her opening, only striking** | Never | Always |
| **Passing: her five on the road, never passing** | Always | Always |
| **Glass: their fight, never shining** | 57% | Always |
| **Guarding: two at the lantern at once, never guarding** | Always | Always |

### Which fight a chapter has

A scene names its fight by whose it is, and `meetingsOf` (`packages/rules/battle/meetings.ts`) says what's there.

| The story says | What's there |
|---|---|
| **`opening`** | The first fight, for one |
| **A team's `strike`:** the road, then its fight | All five can answer it, so it's about passing the light. Then a colour nobody has, so it's about the glass |
| **A team's `lost`:** the road, then its fight | Two quick ones. Then two that go for the lantern at once, so it's about guarding |
| **Any other road,** or a chapter whose foes have no name | One of the streets' four, always the same one for that chapter |
| **A chapter with a named foe** | Her. Whoever's of a lower rank comes back beside her with only her own face left. Two of the same rank are met one after the other, so a city's two Queens are two fights, and the save remembers the first |

On its own, a street's fight starts with 40 Light, not the 100 that has to last a night. Only striking then loses it nearly always,
and anybody who uses their colours wins.

**HR33. No fight has a lone foe, unless she's a boss.** With one foe there's nobody to go again on. **And a fight is the same
puzzle for any five of the 200:** a street's foes take their colours from who's meant to answer them, such as your Striker, or
a pane nobody's own colour covers. And every foe is drawn, always: a stand-in picture until hers is ready, never a card with a name.

## What each Heroine brings

**HR22. Four choices from shared lists, and a flourish.** Her page is a row of data, checked by a script, so any of the 200
works the day her row is filled in.

<!-- figure: kit -->

| Choice | How many | What it decides |
|---|---|---|
| **Element** | 10 | Her colour, her weakness, the trouble she leaves |
| **How she fights** | 3 | **Blade:** one foe, hard. **Shot:** any foe, twice. **Spell:** all of them, softer. And which troubles she opens |
| **Her part** | 5 | What she does for the team |
| **Her habit** | 12 | What fills her Colour |
| **Her flourish** | 40 | One rule that's hers |

The first three alone make 150 kinds of fighter. Each part has eight flourishes, and each goes to about five women. The check
(`castProblems`) refuses two Heroines with the same row, and two who share an element, a way of fighting and a flourish. It
also checks each of the 40 teams: five elements, and all five parts.

**Where a sheet lives:** in the pack, as a `sheet` piece at `sheet/<id>`. No Heroine is written in code. Until hers is written she's
dealt one from her id: her own element, which the pack already knows, a part nobody else in her team has, and the rest by chance.
It's the same one every time.

### Her part

The parts are the canon's five (`games/farm/power.md`, "Her part in a fight"). A part comes from who she is, never from a
class, and no two in a team share one.

| Part | Her first skill | Her second | On a passed turn |
|---|---|---|---|
| **Striker** | A heavy hit in her colour, stronger the longer the chain | A plain hit that lands almost twice as hard on whoever's down | Her first hits 10% harder still |
| **Guard** | Covers a friend or the lantern, and answers the hit | Covers every friend at once, and doesn't answer | Her first covers both a friend and the lantern |
| **Blaster** | A hit in her colour that leaves her drop | A volley at every foe, softer, that leaves it on all of them | Her drop lasts a turn longer |
| **Support** | Heals one Heroine and gets her back on her feet | Gives a friend her lift | Her heal clears drops, and her lift reaches both of them |
| **Trickster** | Leaves her trouble on a foe | A decoy: every foe that isn't winding up looks at her, and she takes half | Her trouble lands on two |

### The flourishes

| Part | What's hers |
|---|---|
| **Striker** | Sending a foe home gives her a Kindle · From the second pass on, her hit lands twice · She hits 15% harder for each friend who's guttered · Her first hit of a fight is 40% harder · She hits 10% harder when one foe is left · Hitting a Dazzled foe gives back 2 Breath · Below half health, her heavy hit is free · She hits 30% harder on a foe that's winding up |
| **Guard** | Whoever she covers gets 6 Breath · She can't gutter while the lantern is above 70% · Covering the lantern makes the next pane free · She starts each fight in front of the lantern · The first foe she answers is Bare for a move · Whoever she covers mends 4 health · Once a fight she takes a blow that would put a friend out, whole · While she covers anybody, blows on the lantern do 15% less |
| **Blaster** | Her drops stay when a mask cracks · Bare foes lose their own-colour resistance · She takes a foe's lift for herself · Hitting them all, she's 6% harder for each foe standing · A foe with her drop loses 3 health each move · The next friend to hit her target hits 20% harder · In full colour she leaves a second drop · She hits 20% harder on a foe that's looking at the lantern |
| **Support** | She heals more, the lower the lantern · What's over when she heals becomes a small shield · Once a fight, her heal brings someone back · Whoever she passes to is Bright for that turn · Her lift reaches a second friend for a turn · Her lifts last a turn longer · Each heal gives the lantern 2 Light · Each heal gives back 3 Breath |
| **Trickster** | A trouble she leaves jumps when its foe falls · She uses an opening without spending it · Dozing foes she hits stay asleep · Foes don't look at her while a friend stands · Every opening she finds gives 2 Light · Her Colour fills when a friend uses her trouble · A foe with her trouble hits 15% softer · Her troubles last a move longer |

**HR23. Her Colour fills when she's being herself.** Every Heroine has a ring around her picture. Her habit fills it by a third
each time: **being passed to, passing, dazzling a foe, sending one home, using an opening, leaving a trouble or a drop, giving a
lift, healing, covering, being hurt,** or **going last** in the round. Being the **only one standing** fills it at once. When
it's full, her next skill comes out **in full colour**: free, and half as strong again. Her role determines how the move charges,
so you feel who she is before you read a word about her.

### Growing

**HR24. The lantern has the rank, not the women.** Fights raise your lantern's rank, from 1 to 50, and every Heroine
fights at it. With 200 of them, levels one by one would punish you for liking someone new.

- **What raises it:** a fight you win gives 10, a boss 60, and a lost thing brought home 5, and 5 more for each lamp you'd lit
  that night before you found it (HR6, the run). The next rank costs 20, and 4 more for each rank you have. A loss gives nothing
  and takes nothing.
- **The numbers on the screen never grow.** What counts is the gap between your lantern and the place you're in: 4% a rank, on
  the foes' health and their blows. Level with it, a fight is as this page says.
- **What it opens:** a pane more at ranks 10, 20 and 30, everybody's fourth skill at 10, and the third keepsake at 15.
- **Eight ranks below you,** a flash frees a lost thing on the spot (HR3), and a fight rushes itself, whether or not you've
  turned rush on.

**A whole campaign of growing** ([#351](https://github.com/luismlorenzana/uma-farm/issues/351)). Each region of the Hollow has
a rank ([the night's page](../night.md#the-regions)), set where one save's lantern stands as it first goes down there. The
simulator carries that save night after night, by somebody who plays carefully: a week at the well, then each city's mirror in
the story's order until all four of its coven women are freed (its op won once its two Lieutenants are), then the deep. Every
night it finds what's on the list and the pane in the wall, and meets every fight head on. One night a day, every day. Six
campaigns, each about 34 nights:

<!-- sim: campaign -->
| Region | Its rank | The night you first go down there | Your lantern's rank then |
|---|---|---|---|
| **The home crossing’s** | 1 | 1 | 1 |
| **Storm and Steel’s city** | 18 | 8 | 18 |
| **Tide and Dream’s city** | 24 | 13 | 25 |
| **Flame and Radiance’s city** | 29 | 17 | 30 |
| **Shade and Frost’s city** | 33 | 22 | 34 |
| **Gale and Thorn’s city** | 37 | 26 | 38 |
| **The deep** | 41 | 30 | 41 |

How many nights each rank takes, in the same campaigns:

<!-- sim: growing -->
| What the rank opens | Rank | Nights down |
|---|---|---|
| **A fourth pane, and everybody’s fourth skill** | 10 | 3 |
| **The third keepsake** | 15 | 6 |
| **A fifth pane** | 20 | 8 |
| **A sixth pane** | 30 | 17 |
| **The top of the lantern** | 50 | |

- **The top of the lantern** is past the campaign's end, which is near rank 44: the story's own fights, the Heralds of later
  acts and the nights after them carry it the rest of the way.
- **A save that dawdles** arrives above a region's rank, so its fights are softer; one that hurries arrives below, so they're
  harder, 4% a rank either way. A test fails when this page and the rules disagree, and `sim/campaign.test.ts` holds a save to
  arriving within two ranks of each region's.

**HR25. What's hers is five petals.** Each petal is a choice between two changes to one of the five things she does, so there
are 32 ways to build her. The first three open after 1, 4 and 9 nights down with you, and the other two in her own story, when
she becomes your Friend and when she trusts you. A petal opens on its first side. You can change your mind for free at the
Lantern House.

| Petal | The first side | The second side |
|---|---|---|
| **Her colour: Blade, Shot** | Costs 1 Breath less | Blade cuts through to a second foe. Shot sends its second arrow at somebody it would knock down |
| **Her colour: Spell** | Harder on a foe who's alone | Warms everybody a little |
| **Her part: Striker** | More for each link of the chain | The same hit whatever the chain |
| **Her part: Guard** | Answers harder | Costs half, and doesn't answer |
| **Her part: Blaster** | Her drop lasts a turn longer | Harder on whoever already has a lift or a drop |
| **Her part: Support** | Whoever she heals is Bright for a turn | Heals everybody, a little |
| **Her part: Trickster** | Her trouble lands on two | Her trouble lasts a move longer |
| **Her Strike** | Gives back 3 Breath, not 2 | Opens any trouble |
| **Her Guard** | Gives 2 Breath to whoever's behind her | Answers, softly |
| **Her full Colour** | Mends everybody a little | Keeps a third of the ring |

**HR26. No weapons, no gear ladder.** Her charm holds two **keepsakes**, then three. A keepsake is a rule, never a bigger
number. You find them in the Hollow, make them in the city, and some come from her. They're shared, so a new Heroine is never
undressed, and one that moves to a new charm leaves the old one.

| Keepsake | Its rule |
|---|---|
| **The quick one** | She starts each fight Swift |
| **The gift** | Her first skill on a passed light is free, once a fight |
| **The footing** | The first time she'd be Dazzled, she isn't |
| **The one that clings** | Once a fight, a blow that would put her out leaves her standing |
| **The warm one** | She starts each fight with a third of her Colour |
| **The breather** | Whoever she guards gets 4 Breath |
| **The tinted one** | Her first Strike of a fight carries her colour |
| **The lamplight** | Knocking a foe down gives the lantern 1 Light |
| **The patient one** | Last to move in a round, she hits 20% harder |
| **The farewell** | If she gutters, everybody else is Bright for two turns |
| **The borrowed one** | Glass costs 2 Light less on her turn |
| **The whisper** | She can tell which answer a lost thing would like |

Those are what each one is, not its name. Names come from the pack: the world piece `keepsake/<id>/name` for each, a scene with one narrate step, read for the
workbench and her charm (the night's page, "The night's extras"). Until the pack has one, the game's own word stands beside what it does.

## Bonds in a fight

The Life track owns what a bond is. This is what it does here. The four perks are hers for good once earned, and
her Spark lights them. An empty Spark leaves her at her base and never below it.

| Tier | Its perk in the Hollow |
|---|---|
| **Friend** | **She's got you.** Once a round, a Striker, Blaster or Trickster adds a hit when a friend Dazzles someone. Once a fight, a Guard or Support takes the blow for a friend about to gutter. She also whispers when you ask |
| **Trusted** | **Two steps.** A pass to her or from her counts twice in the chain |
| **Dating** | **Radiant.** She has 15% more health and hits 15% harder |
| **True Love** | **Duo Bloom.** When her Colour is full, she can spend it with your lantern: one enormous strike, once a fight, in a picture of her lit by your lantern. You're never drawn |

**HR27. Anyone can pass the light from the first night.** Trusted makes it better instead
of unlocking it, because the best part of the fight shouldn't wait for the middle of a romance.

**HR28. What a night costs her:** 2 Spark a fight, 10 for a boss, 20 for a Duo Bloom. A full night with a boss is about 22,
so a talk and a meal (30) cover it, and one evening together covers four or five nights. It never costs more than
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

Who each coven is, its public face and what it wants are in the canon (`games/farm/foes.md`). Here are their rules in a
fight.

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

**Each coven has one rule, and all nine of its women use it.** Learn it on a Lieutenant, face it whole on the Queen. How each
rule grows with her masks, her twist, and the odds against every one of them are on [the foes' page](../foes.md).

| Coven | Its rule | How you beat it |
|---|---|---|
| **Storm** | Lightning falls on whoever last held the light | End your chains on a Guard, or on someone guarding |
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
not a list. Beaten, she's freed, never killed, and gives you her glass.

## Difficulty, and losing

| | |
|---|---|
| **Three settings** | **Stroll** for the story, **Normal**, and **Hard**. Change it at any lamp |
| **When you lose** | **Try again** from the start of the fight or from the mask you'd reached, exactly as you were. Or go back to the last lamp. Everything you found stays yours; only the run starts over |
| **What it never costs** | A day, a bond, a thing you found, or a Heroine |
| **Easy fights** | **Rush:** double speed, and they strike on their own until something needs you |
| **How hard a new boss is** | On Normal, a player who plays well beats her about three times in four, with an instant retry |
| **After two losses to the same boss** | One of your five says what she's noticed, by name: the first of them still standing. A real hint, in words. The save counts each loss to a coven woman, by her slot, or by her coven and rank while she's unnamed (`losses`, `bossKey`). Any other fight's loss says only to try again ([#452](https://github.com/luismlorenzana/uma-farm/issues/452)) |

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

"Plain" hits the weaknesses it holds and nothing else: the player who beat everything in the old game.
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
- **Sizes:** nothing to tap under 44 points, nothing to read under 12. The words grow with your text size until the screen's full,
  which is 43 letters across and 22 down. The smaller phone (667×375) has the same buttons.

| Where | What's there |
|---|---|
| **Top left** | Who moves next, from the left. Hers are lit panes, and theirs are dark ones with the thing's own shape. The tide going out puts a line of water under it |
| **Over each foe** | Half a pane in her colour, with its shape, waiting for the other half. Her health, a mark for who she's looking at, the shape that opens a trouble, her lifts and drops, and a coven woman's name and masks |
| **Bottom left** | The lantern, with its Light in figures. Open, it shows its panes and what each costs |
| **Along the bottom** | The five: her picture in the ring of her Colour, her element's mark, her name, her health and Breath, her lit perks, and what's on her |
| **Bottom right** | Her skills, one over the other, with Strike and Guard side by side under them |

**A warning never needs a sound:** the word over the lantern and a red arrow when something's winding up at it, a red edge when it's
low, a bolt over whoever lightning is looking for, and a word stamped on every hit.

**With less movement on,** nothing drifts, tilts, shakes or goes on for ever. Whatever would pulse has a line drawn round it.

**A phone that can't draw the street in 3D** gets the same fight on paper, so a story never stops at one.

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
- **Everything works with the sound off.** Plenty of phones are muted, and the game ships silent. Sound is parked behind the
  shell's one switch (`hasSound`), and there's no mute button until it's on.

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

### What people say

Everything said in a fight comes from the pack. Until it has a kind of line, plain words in `apps/web/src/battle/words.ts` stand in.

| When | The piece |
|---|---|
| **Her first Bloom, going again, and after losing to the big one** | `heroine/<id>/battle/first-bloom`, `first-again`, `first-hint` |
| **She hits hard, passes on, falls, gets up, or finishes a chain** | `heroine/<id>/battle/strike`, `pass`, `fall`, `rise`, `together`, once a fight each |
| **An idea matters for the first time** | `heroine/<id>/battle/teach/<idea>`, by whoever it helps. Asked for in [#298](https://github.com/luismlorenzana/uma-farm/issues/298) |
| **Talking to a lost thing** | `thing/<mood>/ask`, and your `kind`, `cheeky` and `practical` answers. How it takes them, `well` and `badly`, is asked for |
| **A coven woman** | `foe/<slot>/talk` as she arrives, `offer`, `lost` when you say what she lost, and `home`. How she takes your answer is asked for |
| **After a loss** | What went wrong, `hint/<what>`, is asked for; with none for that loss, a plain `hint/<n>`, the Farm's own ask; then the game's words |

**The ideas:** two against one (`first`), five together (`five`), a woman with a mask (`masks`), something winding up (`swing`), going
again (`again`), a foe who's braced (`wary`), the lantern running low (`low`) and hit (`blow`), passing the light (`pass`), striking
together (`bloom`), a colour nobody has (`glass`), standing in front (`guard`), being knocked down by her opposite (`floored`), bringing
somebody back (`guttered`), a full Colour (`ring`), using a trouble (`trouble`), talking to one (`ask`), blooming with you (`duo`), and
each coven's rule by its element.

## Kept, changed and dropped

| | The old Hollow | Here | Why |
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
| **New** | Nothing like them | Glass, openings, Wary, asking, Colour, exploring, lamps, the mirror | They turn one trick into a game |

## What comes from elsewhere

Life holds the perk lights for all three games (Friend above 0, Trusted above 25, Dating above 50, True Love above 75), and
gives the Mayor's work by day a home. A night in progress lives in the Hollow's own part of the save.

| What | Where from |
|---|---|
| **Each Heroine's bond,** its bar and its lit perks | The shared contract ([uma-platform #283](https://github.com/luismlorenzana/uma-platform/issues/283)) |
| **Each Heroine's row:** element, way of fighting, part, habit and flourish, for all 200 | The pack ([uma-platform #276](https://github.com/luismlorenzana/uma-platform/issues/276)) |
| **The words:** the first fight's few lines, asks (four moods, three answers), offers, lamp talk, hints after a loss | The golden texts ([uma-platform #294](https://github.com/luismlorenzana/uma-platform/issues/294)), then the book ([#285](https://github.com/luismlorenzana/uma-farm/issues/285)) |
| **The pictures:** battle figures with five poses (ready, strike, cast, hurt, kneel), her day clothes and her Bloom, a finishing picture, ten element shapes, and lost things small and big, each able to wind up, fall and go home | The art library ([uma-platform #280](https://github.com/luismlorenzana/uma-platform/issues/280)). No foe is ever a card with a name |
| **[The sounds](#the-sound)** | Parked ([uma-platform #253](https://github.com/luismlorenzana/uma-platform/issues/253)) |

## Where it stands

The rules are pure and seeded, `(state, command) → state`, and every fight can be replayed from its commands in a test.

### What's built

**The fight on the phone,** in `apps/web/src/battle`, inside a scene of the story: her opening from the street going grey to the
win, a team's fights, and any coven woman's, at both phone sizes and every text size. Closing the game half-way through loses
nothing.

**All five,** against an umbrella, a suitcase and a clock: one mixed turn line, passing the light, the lantern's glass, Full
Bloom, guarding and the five parts, troubles and openings, and foes who hit weaknesses back. Each new idea is spoken up for
once, by whoever it helps, the first time it's useful. There are two good ways through:

<!-- sim: five -->
| What you do, on Normal | You win | Rounds |
|---|---|---|
| **Only Strike** | Never | 3 |
| **Use everyone's colours, and nothing else** | 57% | 6 |
| **Pass, shine the missing colour, strike together** | Always | 3 |
| **Keep the lantern covered** | Always | 6 |

That's 400 tries each, by a simple player in code.

**The coven women,** all ten rules, with what Shade and Dream hide kept hidden on the screen until the lantern shows it.

**The Herald,** a boss from Storm with three masks. Her lightning falls on whoever last held the light, and a mark shows who
that is. She acts twice a round. A cracked mask brings all five in at once, then she leans in with an offer: rest the lantern
for its glass, or mend everyone for their Breath. Lose, and you can go back to the mask you'd reached.

**Your bonds, at night.** The fight reads what the day brought: each one's bond, and whether you noticed by day what a coven
woman lost. Life sends the bonds, and a street's bout by day the noticing (the night's page, "What you noticed by day"). Here
is what three different evenings do:

<!-- sim: evenings -->
| Your evening | What it does in the fight | You win on Normal | Rounds |
|---|---|---|---|
| **None of it** (for comparison) | Nothing | 66% | 7 |
| **You worked late** | You noticed what the Herald lost. Say so when she makes her offer, and she's dazzled, with only a third of that mask left | Always | 6 |
| **Supper for six** | Every one of them is a **Friend** and **Trusted**: the Striker, the Blaster and the Trickster follow up a friend's hit, the Guard and the Support step in front of a blow that would put somebody out, and every pass counts double | Always | 6 |
| **An evening in with one of them** | She has all four: **Dating** makes her 15% tougher and stronger, and **True Love** gives her a **Duo Bloom** with you, once a fight. The others are Friends | Always | 6 |

That's 250 tries each, by the same kind of player. Only striking never wins, whatever your evening was. Her **Colour** is
built too: a ring round her picture that her own habit fills, and a full one makes her next move free and half as strong again.

**A Full Bloom shows everybody who's striking,** with whoever finished the chain in front.

**Every moment reads without sound.** The warnings are marks, a red edge when the lantern's low, words on the hit, and what
she answers when you turn her down.

**Asking** (HR20). When they're all down, **Talk to one** sits beside Full Bloom, once a fight. It steps out in front, says one
thing, and you have three answers: kind, cheeky or practical. What it says is the clue to its mood, and the mood's name is
stamped on it afterwards, right or wrong. Out on the streets each kind of lost thing has its own mood
([the foes' page](../foes.md#the-kinds)), so a kind you've met before is one you can read. If whoever holds the light is your friend, she nods at the answer she'd try. It comes
up after your third Full Bloom, when one of them speaks first.

It's a real choice against a Full Bloom, on 150 nights each with no bonds:

<!-- sim: talking -->
| When they're all down, playing carefully | Reach the square | Light on arrival | Free her in the square, once there |
|---|---|---|---|
| **Always strike together** | Always | 83 | 55% |
| **Always talk, and guess** | 99% | 73 | 43% |
| **Always talk, and read them right** | Always | 99 | 67% |

**How she fights, on her page.** Its Battle tab has her element, her way of fighting and her part, her flourish, what fills her
Colour, and her petals, which you can turn over at home. It's empty until you've been down there with her.

**A night out,** from the evening before to home. Its rules run, and so do its screens, from the well in your yard
([the night's page](../night.md), [#280](https://github.com/luismlorenzana/uma-farm/issues/280)). It's in any of the seven regions (HR4,
[#348](https://github.com/luismlorenzana/uma-farm/issues/348)): the well's, or a city's mirror from that city's trip. In the
well's you walk three streets with all five behind you: the market row, the tram
bend and the café mile. Each has two lost things out on their beats, of the region's own kinds
([#349](https://github.com/luismlorenzana/uma-farm/issues/349)), something from tonight's list lying about, and a lamp at
the end, which you can't walk past. A coven woman waits in the square after them, of a different coven each night: a Lieutenant
until the lantern's tenth rank, a Herald after. In a city's mirror it's one of that city's
own two covens' women, a Lieutenant and then a Herald, each freed for good ([the foes' page](../foes.md#who-meets-whom), [#350](https://github.com/luismlorenzana/uma-farm/issues/350)).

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

<!-- sim: night -->
| On Normal, 150 nights each, by a simple player in code | Reach the square | Light on arrival | Free her in the square, once there |
|---|---|---|---|
| **Only striking** | Never | | |
| **Your five's own colours, no passing or glass** | 79% | 32 of 100 | Never |
| **Caught from behind four times in ten**, playing carefully | Always | 55 | 27% |
| **Meeting them head on**, playing carefully | Always | 83 | 55% |
| **The same, after working late** | Always | 83 | 79% |
| **Flashing half of them**, playing carefully | Always | 92 | 55% |
| **Meeting them head on, after supper for six** | Always | 98 | 81% |

**Every kind of Heroine.** Forty made-up teams of five, 200 women with every choice drawn at random, stand in for the cast until
the pack brings their sheets. Each team has five elements and all five parts, like the real ones. How they do, played by
somebody who thinks and uses everything:

<!-- sim: teams -->
| Forty different fives, 40 tries each | The 4th worst | On average | The 4th best |
|---|---|---|---|
| **All five against three** | Always | Always | Always |
| **The Herald** | 48% | 80% | Always |
| **Reaching the square** | Always | Always | Always |

**What's hers alone** moves a fight a little and never decides it. The same forty teams, 20 tries each:

<!-- sim: hers -->
| What they have | All five against three, own colours and nothing else | The Herald, using everything |
|---|---|---|
| **Nothing of her own yet** | 52% | 72% |
| **Her flourish** | 55% | 81% |
| **Every petal's first side** | 54% | 80% |
| **Every petal's second side** | 43% | 69% |

No single flourish moves the Herald's odds by more than about eight points. Some never come up against her, because she's alone:
a foe going home, a crowd, a jumping trouble. The second sides ask for more thought than these players have.

**What's left,** and who takes it:

| What | Packet |
|---|---|
| HR29's last link, built on the golden stand-ins ([#422](https://github.com/luismlorenzana/uma-farm/issues/422)): a freed coven woman's own change (Life hears it; the city's glad) and her visit home on her city's day, by her coven and rank until the pack names her ([running the city](../city.md)). A gate or a footbridge (the city's *ways*) and a cleared street coloured by day are built ([#369](https://github.com/luismlorenzana/uma-farm/issues/369), [#373](https://github.com/luismlorenzana/uma-farm/issues/373)) | Built; her name is the story's ([#429](https://github.com/luismlorenzana/uma-farm/issues/429)) |
| The 200 sheets | The story lane, [#293](https://github.com/luismlorenzana/uma-farm/issues/293), for the pack ([uma-platform #276](https://github.com/luismlorenzana/uma-platform/issues/276)) |
| The foes' own pictures: the game shows a published one where the pack has it ([the foes' page](../foes.md#their-pictures)); the art itself is the art lane's, and the pack's to carry | The art lane, and uma-platform's packs |

| To change | Where |
|---|---|
| **How hard it is** | `packages/rules/battle/numbers.ts`: every number, and what Stroll, Normal and Hard do. The tests say what has to stay true |
| **What a flourish, a petal or a keepsake does** | Its number in `numbers.ts`, and its name in `elements.ts`. `hers.test.ts` tries every one |
| **The odds on this page** | Run `pnpm --filter @farm/rules simulate`, and write what it prints. A test fails when the page and the rules disagree |
| **The streets** | `packages/rules/battle/regions.ts`: every region's streets, what stands where, and each beat, and its rank. The tests check you can walk everywhere in every region. How a lost thing walks is `streets.ts` |
| **A night's Light** | `NIGHT` and `STREET_FIGHTS` in `numbers.ts`, and how lost things notice you in `NUMBERS.streets` |
| **How the lantern grows** | What raises it in `NUMBERS.rank`, each region's rank in `regions.ts`, and how the campaign goes in `sim/campaign.ts`. Then run `simulate` and write the campaign's tables here |
| **The bonds** | `bonds` and `ring` in `numbers.ts`. Who has which light comes from Life |
| **The glass** | `packages/rules/battle/glass.ts`, and `shine` in `battle.ts`. Give a fight no panes and it plays without |
| **The look** | `apps/web/src/battle/theme.ts`: element colours and shapes, the interface's colours, how long a hit holds. `hollow.css` is the layout, in letters |
| **The words** | `apps/web/src/battle/words.ts`: the buttons, the stamps, and what each thing is when you hold a finger on it |
| **When a button appears, and what's explained** | `apps/web/src/battle/teach.ts` |
| **What a moment looks like** | `apps/web/src/battle/stage/arena.ts`, one case for each thing the rules say. `reflect.test.ts` fails if the picture and the rules end a step apart |

## Canon references

The Hollow follows the Farm's own canon (`games/farm/battle.md`, `foes.md`, `power.md` and `hub.md`) and the shared
combat, duality, voice, antagonists and world pages (`pages/combat.md` and the rest) in the private uma-canon workspace.
