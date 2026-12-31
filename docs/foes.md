# The Farm's foes

> **Status: 30 December 2026. Built:** the rules in `packages/rules/battle`, and the screens in `apps/web/src/battle`; the
> kinds of lost thing in each region since [#349](https://github.com/luismlorenzana/uma-farm/issues/349), and each city's
> mirror held by its own covens by night since [#350](https://github.com/luismlorenzana/uma-farm/issues/350). Who the covens are, what they want and how each woman goes
> home is the canon's: `games/farm/foes.md` and `games/farm/battle.md`, and the shared `pages/antagonists.md`. Where this page
> and the canon differ, the canon wins. How a fight works is [the battle spec](rpg/definition.md).

## The short answer

- **Two kinds of foe.** Lost things are the rank and file: nameless, one element each, and you can talk to them. A **coven
  woman** has a name, a life by day and a mask.
- **Each coven fights by one rule, and all nine of its women use it.** You learn it on a Lieutenant, meet it at full strength
  on a Herald, and face it whole on the Queen.
- **Her masks set how strong the rule is.** The public one is gentle, the pact one is the rule itself, and behind her own face
  it breaks down and gets worse.
- **Each woman has one twist of her own,** from a shared list, so ninety bosses are ninety fights and nobody writes ninety.
- **Nobody is killed.** A lost thing goes home. A coven woman is freed, and the save knows which one.
- **No foe is named in code.** The pack says who holds each slot, her coven, her rank and her twist.

## A coven woman

| What makes her | Where from | What it decides |
|---|---|---|
| **Her coven** | The pack | Her element, her weakness, and her rule |
| **Her rank** | The pack | How many masks: a Lieutenant two, a Herald three, a Queen four |
| **Her twist** | The pack | One small rule that's hers |
| **Her offer, what she lost, and how she goes home** | The pack, as lines at `foe/<slot>/…` | What's said. The rules of the offer are [the battle spec's](rpg/definition.md#the-ten-covens) |

She moves twice a round. Her sheet is a `lead` piece at `foe/<slot>/sheet`, and `leadProblem` says what's wrong with one.

### Her masks

| Mask | Who wears it | Her rule | Her colour |
|---|---|---|---|
| **The public one** | All three ranks | Gentle: it teaches | Her coven's |
| **The pact one** | Heralds and Queens | Full strength | One your Guard can answer |
| **The other coven's** | Queens | The rule of her city's other coven, at full strength | That coven's |
| **Her own face** | All three ranks | Wild: the most dangerous, and the most honest | One your Blaster can answer |

A mask's new colour comes from who's meant to answer it, as every foe's does, so she's the same puzzle for any five.

### The ten rules

| Coven | Gentle | Full | Wild | How you beat it |
|---|---|---|---|---|
| **Storm** | Every other move, lightning falls on whoever last held the light | The same, much harder | It finds somebody else too | End your chains on a Guard, or on someone guarding |
| **Steel** | Every other round she buys one Heroine's colour, and it's locked | One every round | Two every round | Dazzle her and every lock opens, or buy one back for 6 Light |
| **Tide** | Every third round the turn line runs backwards | Every other round | You can't tell which until the round starts | The tide mark shows it. Plan for the slow ones to go first |
| **Dream** | There are two of her, one real | Three, one real | Three, and they change places after every hit | A Spell hits them all. Any act of the lantern shows the real one until the round ends |
| **Flame** | She heats up a little each move: she hits harder and guards less | Twice as fast | She starts hot | Hold on, then strike while she's white-hot. When she can't get any hotter she burns out, and starts again |
| **Radiance** | Every other round there's a spotlight on one Heroine: every blow comes to her, and she hits half as hard again | Every round | It moves to somebody else after each blow | Cover her, and pass her the light |
| **Shade** | You can't see who she's looking at | Nor who moves next | Nor her health | Any act of the lantern brings it back until the round ends |
| **Frost** | Do the same thing twice running and you're Slow | You freeze, and lose your next turn | Doing what the last Heroine did counts too | Vary what you do |
| **Gale** | Every second pass you make moves her a place up the line | Every pass does | Every pass moves her two | Short chains, big hits |
| **Thorn** | Every other round a root grows, and each heals her as she moves | One every round | Two every round | Weed them first. A Spell reaches them all, and knocking one down gives you a Kindle |

Three roots at most, and they go when she does. So do the other two of her.

**What counts as the same thing twice,** for Frost: her Strike, each of her skills, her Guard. Passing the light and the
lantern's acts never count.

**What a screen may show:** `unsure(fight)` says what Shade is hiding and whether you know which Dream is real. The rules never
give it away: a button that glows for the real one glows for all three. Nor does the screen: all of her have the same marks, the
same bar and the same words to read aloud, and nobody's name, until the lantern has done something. Then the ones that aren't her
fade.

### The twists

| Twist | What it does |
|---|---|
| **Quick** | She puts on each mask Swift |
| **Veiled** | She puts on each mask Veiled, for a move |
| **Sure-footed** | The first thing that would knock her down doesn't |
| **Sly** | Once, behind her own face, she looks past whoever's in front, at somebody nobody's covering |
| **Hungry** | She goes for the lantern more often |
| **Heavy** | Every third move she winds up at the lantern. Knock her down to stop it |
| **Company** | She brings a lost thing with her, one your Trickster can answer |
| **Spite** | Whoever cracks her mask is Dim for two turns |

### The pane she gives you

Freed, she gives you a pane that nobody else can. It costs 6 Light, colours your Heroine's next hit like a clear one, and turns
her coven's rule round for your side:

| Coven | What it does besides |
|---|---|
| **Storm** | Lightning finds a second foe |
| **Steel** | Whichever foe is next to move this round loses that move |
| **Tide** | The rest of the round's line runs backwards |
| **Dream** | The next blow at her finds one of her that isn't her |
| **Flame** | Her hits this turn are 40% harder, every one of them, going again included, and she's Bare for a turn |
| **Radiance** | Her hits this turn are half as hard again, every one of them, going again included, and every foe that isn't winding up looks at her |
| **Shade** | Nobody can find the lantern until the round ends |
| **Frost** | Whoever she hits is Slow and Dim: every foe her hit lands on, a Spell's every one |
| **Gale** | Everybody of yours who's still to move this round goes first |
| **Thorn** | Everybody standing mends 6 health |

**And her twist is in it,** so no two are the same. **Every coven woman you free gives one,** named or not
([#450](https://github.com/luismlorenzana/uma-farm/issues/450)): the well's square's, each of a mirror's four and the deep's Queens,
in her coven's colour (`panesFreed` in `packages/rules/battle/covens.ts`). A woman the rules deal no twist of her own (a mirror's
before the pack names her, and the deep's Queen) has one dealt from the night's seed and her coven (`dealtTwist`), so the same
night always gives the same pane. Held by `night.test.ts`.

| Her twist | What it adds |
|---|---|
| **Quick, Veiled** | Your Heroine is Swift, or Veiled for a turn |
| **Sure-footed** | She gets a small shield |
| **Sly** | Any foe looking at the lantern looks at somebody else |
| **Hungry** | It costs 3 Light less |
| **Heavy** | She's Bright for this turn |
| **Company** | Whoever's most out of breath gets 3 |
| **Spite** | Every foe is Dim for a move |

## Lost things

A lost thing takes its element from who's meant to answer it. What it does with its turn is one of five plans:

| Plan | What it does |
|---|---|
| **Nips** | Hits the lantern or a Heroine, and goes again if it finds her weakness |
| **Swings** | Winds up at the lantern in plain sight, and lands it on its next move |
| **Saps** | Hits softly and takes 5 Breath |
| **Shelters** | Stands in front of the weakest of the others, and takes half of what lands on it |
| **Mends** | Gives the most hurt of the others some health back |

### The kinds

> Built in [#349](https://github.com/luismlorenzana/uma-farm/issues/349), from the canon's `games/farm/battle.md` ("The
> hollowborn"). The rules are in `packages/rules/battle/kinds.ts`.

The canon has sixteen kinds of lost thing, each a habit several teams would know. Here each is a plan for its turn, one habit
as a rule, the mood you talk it down by, and a stand-in picture until its own art comes
([#352](https://github.com/luismlorenzana/uma-farm/issues/352)). Their ids say what they do; what each is called is the pack's
(`thing/<kind>/name`), never the code's. They're in the order of the canon's table.

| Kind | Its plan | Its habit | Its mood | Where it walks |
|---|---|---|---|---|
| **`blocker`** | Shelters | Nothing more | Shy | The home crossing's, Storm and Steel's |
| **`relay`** | Nips | Hands its turn on: after it moves, the next of them is Swift | Proud | Storm and Steel's |
| **`tempo`** | Nips | Keeps time: each move in a row it isn't knocked down, it hits 10% harder, four times at most | Proud | Storm and Steel's, Gale and Thorn's |
| **`flanker`** | Nips | Waits for a gap: it always looks past whoever's in front, at somebody nobody's covering | Shy | The home crossing's, Shade and Frost's |
| **`sapper`** | Saps | Nothing more | Shy | The home crossing's |
| **`drainer`** | Nips | Takes 2 Light from the lantern each move, whoever it hits | Cross | Flame and Radiance's, the deep |
| **`mender`** | Mends | Nothing more | Wistful | Flame and Radiance's |
| **`slower`** | Nips | Whoever it hits is Slow for two turns | Shy | Flame and Radiance's |
| **`swinger`** | Swings | Nothing more | Cross | Gale and Thorn's |
| **`pair`** | Nips | Comes in twos: knock one down and the other is Bright | Wistful | Gale and Thorn's |
| **`marker`** | Nips | Calls one of them and keeps on at her: half as hard again on her, unless somebody's in front | Cross | Shade and Frost's, the deep |
| **`breaker`** | Swings | Whoever stands in front of its blow is Bare for two turns | Proud | Shade and Frost's |
| **`sweeper`** | Nips | Swings round a group: its hit lands on two of them, each at 60% | Wistful | Tide and Dream's |
| **`dimmer`** | Nips | Whoever it hits is Dim for two turns | Cross | Tide and Dream's |
| **`stalker`** | Nips | Goes for whoever's at the head: whoever last held the light | Proud | Tide and Dream's, the deep |
| **`leech`** | Saps | Takes 2 Light from the lantern each move too | Wistful | The deep |

- **Its element** is its own creature's, one each, as the canon has it, and a street takes it from whoever's meant to answer
  it (HR33). So a kind has no element of its own, and a street's fight stays the same puzzle for any five of the 200.
- **A street's fight** is one of the four shapes there are: the chain, the quick one, the glass one and the hunt. The region's
  kinds fill its seats, round its list from a place the fight's seed picks: a seat that has to go for the lantern swings
  whatever sits in it, a region with a swinger puts it there, and a pair's other half sits beside it. There's never one alone
  (HR33).
- **A story's own fights stay plain** (`meetingsOf`): a team's first chapters teach one thing at a time (HR32), and an
  umbrella, a clock and a suitcase with no habit of their own teach it best.
- **Its mood is its own,** so a kind you've met is one you can read. The mood's name is stamped on it once you've answered.
- **What it says when you ask** is the pack's: `thing/<kind>/ask`, your answers `thing/<kind>/kind`, `cheeky` and `practical`,
  and how it takes them, `thing/<kind>/well` and `badly`. Until the story writes a kind's, it's the mood's lines
  (`thing/<mood>/…`), and then the game's own words. The story lane's issue names them
  ([#354](https://github.com/luismlorenzana/uma-farm/issues/354)).
- **What it is when you hold a finger on it:** the pack's name for it, and its habit in the game's own words.

How each region's kinds play, a whole night through at the region's own rank, 100 nights each:

<!-- sim: regions -->
| Region, its kinds | Reach its heart, playing carefully | Light on arrival | Reach it on the five's own colours alone |
|---|---|---|---|
| **The home crossing’s**: `blocker`, `sapper`, `flanker` | Always | 82 | 80% |
| **Storm and Steel’s city**: `relay`, `tempo`, `blocker` | Always | 76 | 61% |
| **Tide and Dream’s city**: `sweeper`, `dimmer`, `stalker` | Always | 79 | 82% |
| **Flame and Radiance’s city**: `drainer`, `mender`, `slower` | Always | 69 | 22% |
| **Shade and Frost’s city**: `marker`, `breaker`, `flanker` | Always | 83 | 81% |
| **Gale and Thorn’s city**: `swinger`, `pair`, `tempo` | Always | 80 | 68% |
| **The deep**: `leech`, `marker`, `drainer`, `stalker` | Always | 66 | 26% |

A lantern at a region's rank carries more glass and her fourth skill as it climbs, so these aren't a ladder. How the ranks climb
over a whole campaign is on [the battle spec, "Growing"](rpg/definition.md#growing).

### What asking gets you

Answer it well and it goes home happy. You choose its glass for the night or 10 Light, as [asking](rpg/definition.md#asking)
says, and it leaves you one more thing, by its mood:

| Mood | What it leaves |
|---|---|
| **Proud** | Whoever asked is Bright |
| **Shy** | Everybody gets 3 Breath |
| **Cross** | The others get up Dim |
| **Wistful** | Everybody mends 5 health |

## Who meets whom

The ladder is the canon's, and the chapters and the pack bring it: a fight's order carries the slots of the coven women in it.

| Act | The fight | In the rules |
|---|---|---|
| **I** | A team against its Lieutenant | One lead foe |
| **II** | A city's op, against the Herald who holds its mirror | One lead foe. Its second front is [#281](https://github.com/luismlorenzana/uma-farm/issues/281)'s |
| **III** | A pair's two Lieutenants, back again | Two fights, one after the other |
| | A pair against its Herald, with both Lieutenants back beside her | Up to three lead foes. A Lieutenant who's back has only her own face left, about a third of her strength, and one move a round. A coven's rule works once, however many of its women are there: Flame's heat, Thorn's healing from the roots and wild Radiance's moving light run for one of them, the highest rank standing (`holdsRule`) |
| **IV** | A city's two Queens | Two fights, one after the other. `meetingsOf` splits them, and the save remembers the first |
| **By night** | Whoever holds a city's mirror: its outer coven's Lieutenant, then its inner coven's; once the city's op is won, its outer coven's Herald, then its inner's | One lead foe in the mirror's heart, at the region's rank ([#350](https://github.com/luismlorenzana/uma-farm/issues/350)) |

**By night, in a city's mirror.** Each of the ten covens holds its own city's mirror in turn, so all ten rules play by night
before the story names a woman (`holderOf` in `packages/rules/battle/regions.ts`).

- **Freed, she comes home** ([#422](https://github.com/luismlorenzana/uma-farm/issues/422); HR29: the city changes, and so does
  she). The night tells home who was freed and in which city's mirror (`holderFreed` in `nightReport`). Life hears it as a moment
  (`freed`) by whoever freed her, once a woman: the fight's own moment, and nothing heard again at home. The quarter with the
  lowest standing is glad of each of them (+1, `FREED` in `packages/rules/world/city.ts`). On her city's day, once its base's
  business is open, she visits home, and the market's sign says so (`signsHere` in `apps/web/src/city/signs.ts`).
- **Each one is kept once,** by where she was freed, her coven and her rank, and by her slot once the pack names her
  ([#450](https://github.com/luismlorenzana/uma-farm/issues/450)). Every woman freed by night has an empty slot until then, so all
  four of a mirror's women come home, and each of the deep's Queens. Her city is her coven's. The well's square's woman is the
  rules' own, of no city, and doesn't.
- **Her coven and rank are the night's and the rules' plain label,** never the market's. The day knows only that a visitor is home
  and glad to be back ([the city](city.md#the-night-and-the-road-come-home)). The pack names her in time
  ([#429](https://github.com/luismlorenzana/uma-farm/issues/429), a `lane:story` piece). Held by `night.test.ts`, `freed.test.ts`
  and `City.test.tsx`.
- **Freed stays freed.** The save counts each mirror's women you've freed (`mirrors`), and the next night the next one holds it.
  With all of them freed, the heart is clear: nobody's there until the op is won and the Heralds come, and once they're freed
  too, it stays clear.
- **The Queens are the story's,** at the city's node (Act IV), never by night.
- **The home crossing's heart** is the rules' own coven woman, of a different coven each night: a Lieutenant until the lantern's
  tenth rank, a Herald after (the night's page, "The well's square, and the run"). The deep's heart holds a Queen of another coven each time one is freed, once every city's mirror is clear ([the night](night.md#the-deep)).

**Freeing.** When the last mask cracks she's freed. `battle/done` carries her slot in `freed`, and a moment of kind `freed`, so
the story and Life know who's free. Losing costs only the run, and never her.

## How hard they are

A team that plays well beats each of them about three times in four, on Normal, with nothing from the evening before: an
accepted pick. These are forty made-up teams, 20 tries each, played by somebody in code who thinks and knows her coven's rule,
with the glass that answers her. No person has played them yet.

<!-- sim: covens -->
| Coven | Lieutenant | Herald | Queen |
|---|---|---|---|
| **Storm** | 81% | 80% | 77% |
| **Steel** | 78% | 77% | 78% |
| **Tide** | 76% | 74% | 74% |
| **Dream** | 76% | 76% | 79% |
| **Flame** | 74% | 78% | 77% |
| **Radiance** | 78% | 74% | 75% |
| **Shade** | 75% | 78% | 73% |
| **Frost** | 78% | 76% | 74% |
| **Gale** | 75% | 74% | 77% |
| **Thorn** | 77% | 77% | 77% |

And a Herald with both Lieutenants back beside her, ten tries each:

<!-- sim: beside -->
| The city's covens | One team wins |
|---|---|
| **Storm and Steel** | 66% |
| **Tide and Dream** | 81% |
| **Flame and Radiance** | 83% |
| **Shade and Frost** | 73% |
| **Gale and Thorn** | 72% |

That's without a twist. Against a Herald, most twists cost a few points or none. **Hungry** costs the most, about fourteen, then
**Veiled** and **Company**. Supper for six the evening before is worth about ten the other way.

A Queen's own numbers are lower than a Lieutenant's, because she has twice the masks. On top of these, a place's rank makes
everybody in it stronger ([the lantern's rank](rpg/definition.md#growing)).

## Their pictures

> Built in [#352](https://github.com/luismlorenzana/uma-farm/issues/352). Every foe is drawn, always: a stand-in until hers is
> published, never a card with a name (HR33).

A foe in a fight asks the game's art for her own picture, a `foe` picture by who she is. Where the pack has one published, it
stands where she does and the stage leaves out its paper drawing. Wherever none is, the stage's own paper drawing is her
stand-in, as before.

| Who | The picture asked for (`foe/<subject>`) |
|---|---|
| **A named coven woman** | Her slot, such as `<court>.inner.herald-2` |
| **A coven woman with no name yet** | `<coven>-coven-<rank>`, such as `tide-coven-lieutenant` |
| **A lost thing on a region's streets** | `hollowborn-<kind>`, such as `hollowborn-relay` ([the kinds](#the-kinds)) |
| **A lost thing in a story's own fight** | `hollowborn-<what it was>`: `umbrella`, `suitcase` or `clock` |
| **One of her that isn't her** | Hers, so nothing gives the real one away |
| **A root** | None: it's only ever paper |

- **Published** means it came from a pack's art. The pack's pictures come through the signed-in API, so the page draws a
  published one with the engine's own picture, over the stage, and the stage hides only that foe's paper card. Her shadow, her
  place, her marks and her hits stay the stage's.
- **What's published for the Farm today:** nothing. The art lane has no Enemy Art board for the Farm yet
  (uma-art-authoring's Farm workflow), and enemy art is drawn there, never here. Until the pack carries some, every foe is
  her stand-in.
- **The page check** (`check-feel.mjs`) looks at a team's first fight with one foe's picture published and the others stand-ins,
  at both phone sizes. The published one there is a plain test shape (`scripts/fight-pictures.tsx`), never anybody's art.
- **On her tag** (`data-art`): `published` or `stand-in`, for the checks.

## Where it is

| To change | Where |
|---|---|
| **What a coven's rule does** | `packages/rules/battle/covens.ts` |
| **How strong a coven or a rank is** | `LEADS` in `numbers.ts`. Then run `pnpm --filter @farm/rules simulate` and write what it prints here |
| **What a lost thing does** | `packages/rules/battle/foes.ts`, by its plan and its kind's habit. Each kind's plan, habit and mood are in `kinds.ts`, and a habit's numbers are `KIND_HABITS` in `numbers.ts`. `kinds.test.ts` tries every one |
| **Which lost things are in a street fight** | `packages/rules/battle/encounters.ts` (`kindsFor`), and each region's kinds in `regions.ts`. Then run `simulate` and write the regions' odds here |
| **Who anybody is** | The pack, never the code |
| **Which picture a foe asks for** | `apps/web/src/battle/art.ts` (`foeSubject`), and where pictures come from in `pictures.tsx` |
