# The Farm's foes

> **Status: 26 December 2026. Built:** the rules in `packages/rules/battle`, and the screens in `apps/web/src/battle`. Who the covens are, what they want and how each woman goes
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
| **Flame** | Her hits this turn are 40% harder, and she's Bare for a turn |
| **Radiance** | Her hits this turn are half as hard again, and every foe that isn't winding up looks at her |
| **Shade** | Nobody can find the lantern until the round ends |
| **Frost** | Whoever she hits is Slow and Dim |
| **Gale** | Everybody of yours who's still to move this round goes first |
| **Thorn** | Everybody standing mends 6 health |

**And her twist is in it,** so no two are the same:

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

Which of the canon's kinds of lost thing has which plan is the pack's to say.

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
| | A pair against its Herald, with both Lieutenants back beside her | Up to three lead foes. A Lieutenant who's back has only her own face left, about a third of her strength, and one move a round. A coven's rule works once, however many of its women are there |
| **IV** | A city's two Queens | Two fights, one after the other. `meetingsOf` splits them, and the save remembers the first |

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

## Where it is

| To change | Where |
|---|---|
| **What a coven's rule does** | `packages/rules/battle/covens.ts` |
| **How strong a coven or a rank is** | `LEADS` in `numbers.ts`. Then run `pnpm --filter @farm/rules simulate` and write what it prints here |
| **What a lost thing does** | `packages/rules/battle/foes.ts`, by its plan |
| **Which lost things are in a street fight** | `packages/rules/battle/encounters.ts` |
| **Who anybody is** | The pack, never the code |
