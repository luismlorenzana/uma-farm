# The four pillars, reviewed

> **Status: 30 December 2026. Round 2** of this game's review ([#401](https://github.com/luismlorenzana/uma-farm/issues/401)),
> in M4 ([the roadmap's pillars](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md#the-pillars-m4)).
> The first round ([#365](https://github.com/luismlorenzana/uma-farm/issues/365)) found the place you run thin and the bigger mode
> half built, and its packets are all merged: [#368](https://github.com/luismlorenzana/uma-farm/issues/368) to
> [#377](https://github.com/luismlorenzana/uma-farm/issues/377), and the city's upkeep and gathering,
> [#366](https://github.com/luismlorenzana/uma-farm/issues/366) and [#367](https://github.com/luismlorenzana/uma-farm/issues/367).
> This round sets each of the canon's four pillars for the Farm (`games/farm/index.md` in uma-canon, "Four pillars") against
> **main as built today**. It checks the code, the playthrough CI runs and the design export, never a doc's word. Reviews come in
> rounds until one finds every pillar deep, built and the Farm's own. Where this page and the canon differ, the canon wins.

## The short answer

| Pillar | Its docs | What plays | The biggest gaps |
|---|---|---|---|
| **The fight** | **Deep:** the battle spec's HR1 to HR34, [the foes](foes.md) and [the night](night.md), with numbers, tests and the simulator's odds | All of it, from a new save, in seven regions: the fight, her sheet, the coven women and their offers, the night with its run and camp, the well's square, growing | None for M4. The deep is the story's (M5) |
| **The bigger mode** | **Deep:** [the op](op.md) and [the contests](contests.md), each with its rules, numbers and odds held by tests | A city's op on two fronts with three teams and both fronts' bonds lit, started on the city's readiness; the festival contests, five events against two clubs | None for M4: a careful player frees 70% of ops on a bare city and 83% on one kept up; a contest is a coin toss by part alone and nine in ten planned with the city cheering |
| **Bonds** | **Precise:** the Farm's Spark table in [the day](life.md), with her project, the house, the shift and the garden menu on [running the city](city.md) | Life's whole road on the Farm's own Spark table, her project, the wedding at home and the rooms upstairs, an evening's shift together, the café's garden menu | Its rules are spread over three pages ([#410](https://github.com/luismlorenzana/uma-farm/issues/410)); married women at home and a supper guest wait on Life ([#392](https://github.com/luismlorenzana/uma-farm/issues/392)); lantern night's evening ([#407](https://github.com/luismlorenzana/uma-farm/issues/407)) |
| **The place you run** | **Deep:** [running the city](city.md): standing, projects, the council, the house, upkeep and gathering, with numbers and year-long simulations | The desk, the council, fifteen public works and her projects, what they change by night, the house's rooms, three stores on a dial, the gardens, the shops, the market, trade runs and shifts | The browser playthrough never runs it ([#406](https://github.com/luismlorenzana/uma-farm/issues/406)); lantern night ([#407](https://github.com/luismlorenzana/uma-farm/issues/407)), the green belt's agreements ([#408](https://github.com/luismlorenzana/uma-farm/issues/408)) and the radio's interview ([#409](https://github.com/luismlorenzana/uma-farm/issues/409)) are in the canon and not yet in play |

**Ranked across the four,** the place you run first gets checked as a person plays it, then the canon's three directions not yet
in play. Bonds' page goes alongside, since it builds nothing new. The fight and the bigger mode read deep, built and the Farm's
own, so this round files nothing for them.

## How it was checked

- **Built and reachable:** a player gets to it in the game, from a new save, with no shortcut.
- **Built but unreachable:** the rules or a screen have it, and nothing in play ever gets there.
- **Not built:** neither the rules nor a screen.
- **Docs depth:** **deep** has rules and numbers, and a test holds the page to the code; **precise** has rules and numbers for a
  part of it; **thin** says what it is in a paragraph.
- **What was run:** the whole test suite, CI's phone playthrough (`apps/web/scripts/check-play.mjs`: the first fight, her page,
  the well's night with camp and a lost thing given back, a mirror night, the road and a city's op, a festival contest), the
  married week (`check-week.mjs`), and the design export (`pnpm design:export`), whose charts are below each pillar.

## The fight

The canon: `games/farm/index.md` ("Four pillars": elemental turn-based battles in the Hollow), `games/farm/power.md`,
`games/farm/battle.md`, `games/farm/foes.md` and `pages/combat.md`.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **A fight:** one turn line, Dazzle and Kindle, passing the light, glass, Full Bloom, openings, Asking, guttering | HR8 to HR21 | `packages/rules/battle/battle.ts`, `apps/web/src/battle` | Built and reachable |
| **Her sheet:** element, way of fighting, part, habit, flourish; petals; keepsakes | HR22 to HR26 | `sheets.ts`, `module.ts`, `HerBattle.tsx` | Built and reachable |
| **Bonds in a fight,** on a night, alone and on both of an op's fronts | HR27, HR28 | `module.ts` (`known`) | Built and reachable ([#368](https://github.com/luismlorenzana/uma-farm/issues/368)) |
| **The coven women,** their masks and offers, and the third answer when you noticed by day | HR29, HR30, [the foes](foes.md) | `covens.ts`, `battle.ts`, `road/bout.ts` (`noticedIn`) | Built and reachable ([#374](https://github.com/luismlorenzana/uma-farm/issues/374)) |
| **A night out:** streets, the lantern raised or lowered, fights you see coming, lamps, finds, stops, camp with the farms' goods | HR1 to HR7 | `night.ts`, `streets.ts`, `apps/web/src/night` | Built and reachable |
| **The run and the well's square:** each lamp lit makes a find worth more; the square changes night to night | HR4, HR6 | `night.ts`, `encounters.ts` | Built and reachable ([#375](https://github.com/luismlorenzana/uma-farm/issues/375)) |
| **Seven regions and growing** | HR4, HR24 | `regions.ts`, `numbers.ts`, `sim/campaign.ts` | Built and reachable; **the deep** opens with the story's slice 3 |
| **HR29 both ways:** a lamp mended, a gate reopened and a cleared street coloured by day | HR29, [running the city](city.md#the-night-and-the-road-come-home) | `night.ts`, `world/city.ts` (`cleared`, `colourBack`) | Built and reachable ([#373](https://github.com/luismlorenzana/uma-farm/issues/373)); a freed coven woman's visit home waits on her name, a `lane:story` piece |

**The charts:** her part's body and costs, how often a five wins at the well by how it plays (a careful player wins every
fight, only striking never does), the lantern's rank across a campaign, and what a rank gap does.

**The gaps, ranked:**

1. **None worth a packet in M4.** The deep, Act I's chapters and who holds each region by name are the story's
   ([#282](https://github.com/luismlorenzana/uma-farm/issues/282), M5), and a freed woman's visit waits on her name.

## The bigger mode

The canon: `games/farm/index.md` ("Four pillars": a city's op, on two fronts, with its five Leaders; and the festival
contests), `games/farm/power.md` ("Five a side, and fronts") and `pages/combat.md`.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **The op:** two fronts, one lantern, one Light, the links between them | [The op](op.md) | `packages/rules/battle/op.ts`, `StoryBattle.tsx` | Built and reachable, played by CI's playthrough |
| **The second front, held by three teams** | [The op](op.md#the-second-front-held-by-three-teams) | `op.ts` (waves) | Built and reachable ([#372](https://github.com/luismlorenzana/uma-farm/issues/372)) |
| **The city's readiness before an op:** each store kept up adds 10 to the op's Light | [Running the city](city.md#upkeep-power-lantern-fuel-and-the-budget) | `world/upkeep.ts` (`readiness`), `Road.tsx` | Built and reachable ([#366](https://github.com/luismlorenzana/uma-farm/issues/366)) |
| **The festival contests:** five events, two of the quarters' clubs, the hand-off and the city's cheer | [The contests](contests.md) | `packages/rules/contest`, `Contest.tsx` | Built and reachable ([#371](https://github.com/luismlorenzana/uma-farm/issues/371)), played by CI's playthrough |

**The charts:** how often a contest is won by how you seat it (by part alone 38%, planning 65%, planning with the city cheering
once 70% and twice 90%); how often a careful player frees an op by the city's readiness (70% with no store kept up, 75% with
one or two, 83% with all three).

**The gaps, ranked:**

1. **None worth a packet in M4.** The contest crowd's and the clubs' words are `lane:story` pieces.

## Bonds

The canon: `games/farm/index.md` ("Four pillars": city days, dates and their nights, festivals, marriage), `pages/bonds.md`,
`pages/duality.md` and `games/farm/power.md` ("Spark"). Life's road is uma-platform's; this game's docs say what's the Farm's own.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **Her road:** met to True Love, her scenes, moods, visits, gifts, dates and their nights | Life's definition | uma-life, `ChapterPages.tsx` | Built and reachable |
| **The Farm's own Spark pace:** a meal 25, supper 30, a festival 30 | [The day](life.md#the-farms-own-spark-pace) | `world/spark.ts`, `spark.test.ts` | Built and reachable ([#377](https://github.com/luismlorenzana/uma-farm/issues/377)) |
| **Her project:** what she wants to make or own, the mayor's doors, never a trade | [Running the city](city.md#projects) | `world/city.ts`, `Town.tsx` | Built and reachable ([#369](https://github.com/luismlorenzana/uma-farm/issues/369)) |
| **The wedding at home, and a room upstairs for each who moves in** | [The day](life.md#a-home-together), [running the city](city.md#your-house) | `House.tsx`, `world/house.ts` | Built and reachable ([#376](https://github.com/luismlorenzana/uma-farm/issues/376)) |
| **An evening's shift together, and a meal from the café's garden menu** | [Running the city](city.md#gathering) | `days/projects.ts` (`life/shift`, the menu) | Built and reachable ([#367](https://github.com/luismlorenzana/uma-farm/issues/367)) |
| **Married women at home on her side of the day, and a supper guest** | | | **Not built:** waits on Life placing them ([#392](https://github.com/luismlorenzana/uma-farm/issues/392), uma-platform [#477](https://github.com/luismlorenzana/uma-platform/issues/477)) |

**The charts:** what a night spends of her Spark, and what time together fills it by on the Farm's own table beside Life's
shared one. The export now hands uma-platform the Farm's own table, so Life's charts for the Farm are drawn on it.

**The gaps, ranked:**

1. **Its rules are spread over three pages.** One table in [the day](life.md) with every number and the test that holds it
   ([#410](https://github.com/luismlorenzana/uma-farm/issues/410)) is what lets the next round read bonds as deep.
2. **Married women at home, and a supper guest** ([#392](https://github.com/luismlorenzana/uma-farm/issues/392)), once Life
   places them (uma-platform [#477](https://github.com/luismlorenzana/uma-platform/issues/477)).
3. **Lantern night's evening:** the canon's good night to ask someone out, built with lantern night
   ([#407](https://github.com/luismlorenzana/uma-farm/issues/407)).

## The place you run

The canon: `games/farm/index.md` ("Four pillars": the mayor's desk, the council, the city's projects, the Lantern House),
`games/farm/player.md`, `games/farm/hub.md` and `games/farm/homes.md`, and uma-platform's place research
(`docs/ecosystem/place.md`).

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **The desk, standing and the city's projects:** four steps and six effects that reach the night and the contests | [Running the city](city.md#projects) | `world/city.ts`, `days/projects.ts`, `Town.tsx`, `City.tsx` | Built and reachable ([#369](https://github.com/luismlorenzana/uma-farm/issues/369)) |
| **The council** | [Running the city](city.md#the-council) | `world/city.ts` (`council`, `votesOn`) | Built and reachable ([#370](https://github.com/luismlorenzana/uma-farm/issues/370)) |
| **The night and the road come home:** colour back, the bases' businesses, each city's day | [Running the city](city.md#the-night-and-the-road-come-home) | `world/city.ts`, `Pages.tsx` | Built and reachable ([#373](https://github.com/luismlorenzana/uma-farm/issues/373)) |
| **The Lantern House:** the desk, the radio, the pantry, the workbench, the well and the rooms | [The city](world.md), [running the city](city.md#your-house) | `world/house.ts`, `city/Pages.tsx` | Built and reachable |
| **Upkeep:** power, lamp fuel and the budget on a dial, a shortfall a step at a time, the op's ledger | [Running the city](city.md#upkeep-power-lantern-fuel-and-the-budget) | `world/upkeep.ts`, `days/upkeep.ts` | Built and reachable ([#366](https://github.com/luismlorenzana/uma-farm/issues/366)) |
| **Gathering:** the gardens and their menu, the shops and their rest days, the market, trade runs, shifts, the Hollow's fuel | [Running the city](city.md#gathering) | `world/upkeep.ts` (`farmStores`), `Town.tsx`, `Pages.tsx`, `City.tsx` | Built and reachable ([#367](https://github.com/luismlorenzana/uma-farm/issues/367)) |
| **Played as a person plays it** | | CI's playthrough | **Not yet:** the playthrough presses none of the city's buttons; domain tests hold the rules |
| **Lantern night** | [Running the city](city.md#lantern-night) | | **Not built:** the winter festival plays as any festival without a contest |
| **The green belt's agreements** | [Running the city](city.md#the-green-belts-agreements) | | **Not built:** the farms only send a cart |
| **The radio's interview** | [Running the city](city.md#the-radios-interview) | | **Not built:** the radio reads the weather and the city's stories |

**The charts:** the city's three stores over a year as somebody plays it (never short, the budget at its cap 23 days in 120); the
projects a season at the desk opens with the council voting (about eight by day 30, all fifteen public works by day 60); and what the
budget pays for and what brings it in. The export's `stores` carries each store, the dials and that season, so Uma Design draws
the place.

**The gaps, ranked:**

1. **The playthrough never runs the city.** Every rule is tested, but no thumb presses the desk, the council, the dial or
   gathering on CI, so a screen out of reach would ship ([#406](https://github.com/luismlorenzana/uma-farm/issues/406)).
2. **Lantern night,** the canon's biggest night for the city and the well, where the custom and the lantern's work are one
   ([#407](https://github.com/luismlorenzana/uma-farm/issues/407)).
3. **The green belt's agreements,** the mayor's oldest duty, which ties the farms' carts to the night's camp
   ([#408](https://github.com/luismlorenzana/uma-farm/issues/408)).
4. **The radio's interview,** the mayor's public voice, a week's say before the council
   ([#409](https://github.com/luismlorenzana/uma-farm/issues/409)).

## Does any pillar play like another game's?

| | Like Quest or Cyberpunk? | Why not |
|---|---|---|
| **The fight** | No | One turn line, Dazzle and Kindle, passing the light, and a lantern bearer who never fights |
| **The bigger mode** | No | Two fronts on one Light, and festival contests with a hand-off and a cheer: no siege, no stations |
| **Bonds** | No, since the Farm's own Spark table | Food from the farms fills more, her project never pays a bond, and the shift and the garden menu are time together |
| **The place you run** | No | A mayor's office: a desk, a council of the quarters, projects that change the night, and a city on power, lamp fuel and a budget, gathered the modern way |

## The packets, in order

Round 2, in M4, labelled `slice:pillars`, each with its own `**Pillar:**` line. Each one builds the numbers its page already
has, in the same pull request as its code, with its tests. One after another, since most touch the desk and the day's screens.

| Order | Packet | Pillar | Size | Needs |
|---|---|---|---|---|
| 1 | [#406](https://github.com/luismlorenzana/uma-farm/issues/406): the playthrough runs the city | The place you run | M | |
| 2 | [#407](https://github.com/luismlorenzana/uma-farm/issues/407): lantern night at the Lantern House | The place you run, bonds | M | |
| 3 | [#408](https://github.com/luismlorenzana/uma-farm/issues/408): the green belt's agreements | The place you run, the fight | M | |
| 4 | [#409](https://github.com/luismlorenzana/uma-farm/issues/409): the radio's weekly interview | The place you run | M | |
| 5 | [#410](https://github.com/luismlorenzana/uma-farm/issues/410): bonds in the Farm, on one page | Bonds | S | |
| Waiting | [#392](https://github.com/luismlorenzana/uma-farm/issues/392): married women at home and a supper guest | Bonds | S | uma-platform [#477](https://github.com/luismlorenzana/uma-platform/issues/477) |

Round 1, all merged:

| Packet | Pillar |
|---|---|
| [#368](https://github.com/luismlorenzana/uma-farm/issues/368): both of an op's fronts fight with their bonds lit | The bigger mode |
| [#369](https://github.com/luismlorenzana/uma-farm/issues/369): the city's projects, hers among them | The place you run |
| [#370](https://github.com/luismlorenzana/uma-farm/issues/370): the council | The place you run |
| [#371](https://github.com/luismlorenzana/uma-farm/issues/371): the festival contests | The bigger mode |
| [#372](https://github.com/luismlorenzana/uma-farm/issues/372): the op's second front, held by three teams | The bigger mode |
| [#373](https://github.com/luismlorenzana/uma-farm/issues/373): the night and the road come home | The place you run |
| [#374](https://github.com/luismlorenzana/uma-farm/issues/374): what you noticed by day answers her offer | The fight |
| [#375](https://github.com/luismlorenzana/uma-farm/issues/375): the well's square and the run | The fight |
| [#376](https://github.com/luismlorenzana/uma-farm/issues/376): your house, a room for each who moves in | Bonds |
| [#377](https://github.com/luismlorenzana/uma-farm/issues/377): the Farm's own Spark pace | Bonds |
| [#366](https://github.com/luismlorenzana/uma-farm/issues/366): the city's upkeep | The place you run |
| [#367](https://github.com/luismlorenzana/uma-farm/issues/367): gathering | The place you run |

## What this round leaves elsewhere

| What | Where |
|---|---|
| **The deep, Act I's chapters and who holds each region by name** | The story, M5 ([#282](https://github.com/luismlorenzana/uma-farm/issues/282)) |
| **The foes' pictures** | The art lane ([uma-art-authoring#69](https://github.com/luismlorenzana/uma-art-authoring/issues/69)) |
| **Words only the story can write:** a project's name, a councillor's, the clubs', a contest's crowd, a freed woman's visit, the radio host's lines | `lane:story` issues each packet opens, naming the kind of piece |
