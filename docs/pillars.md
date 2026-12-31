# The four pillars, reviewed

> **Status: 30 December 2026. Round 3** of this game's review ([#418](https://github.com/luismlorenzana/uma-farm/issues/418)),
> in M4 ([the roadmap's pillars](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md#the-pillars-m4)).
> Round 2 ([#401](https://github.com/luismlorenzana/uma-farm/issues/401)) found the place you run never played by a thumb, three
> of the canon's directions for it not yet in play, and bonds spread over three pages. Its packets are all merged:
> [#406](https://github.com/luismlorenzana/uma-farm/issues/406) to [#410](https://github.com/luismlorenzana/uma-farm/issues/410)
> and [#392](https://github.com/luismlorenzana/uma-farm/issues/392). This round sets each of the canon's four pillars for the Farm
> (`games/farm/index.md` in uma-canon, "Four pillars") against **main as built today**. It checks the code, the playthrough CI runs
> and the design export, never a doc's word. **The stop is every pillar deep, built and the Farm's own**, and nothing is left to a
> later slice for want of words or a chapter: it's built in M4 on the golden stand-ins. Where this page and the canon differ, the
> canon wins.

## The short answer

| Pillar | Its docs | What plays | The biggest gaps |
|---|---|---|---|
| **The fight** | **Deep:** the battle spec's HR1 to HR34, [the foes](foes.md) and [the night](night.md), with numbers, tests and the simulator's odds | The fight, her sheet, the coven women and their offers, the night with its run and camp, the well's square, six regions and growing | **Not yet built:** the deep is built and nothing opens it ([#423](https://github.com/luismlorenzana/uma-farm/issues/423)); a freed coven woman is nobody and never comes home ([#422](https://github.com/luismlorenzana/uma-farm/issues/422)); a chapter's lost thing and the Lost wait on slice 3 ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)) |
| **The bigger mode** | **Deep:** [the op](op.md) and [the contests](contests.md), each with its rules, numbers and odds held by tests | A city's op on two fronts with three teams, started on the city's readiness; the festival contests | A city's line runs after its party chat, where the canon has it after its team's Act I ([#420](https://github.com/luismlorenzana/uma-farm/issues/420)) |
| **Bonds** | **Deep:** [bonds in the Farm](life.md#bonds-in-the-farm), one table of every way the Farm touches a bond, its numbers held to the code by `bonds.test.ts` | Life's whole road on the Farm's own Spark table, her project, the wedding and her room, a married woman at home and the guest room, the shift together, the garden menu, lantern night's evening | The Lost, a person brought home, built with a chapter's lost thing ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)) |
| **The place you run** | **Deep:** [running the city](city.md): standing, projects, the council, the house, upkeep, gathering, lantern night, the green belt and the radio, with numbers and year-long simulations | All of it, from a new save, and CI's playthrough runs the desk, the council, the dial, gathering, the market, a trade run and a shift by thumb | None of its own for M4; a freed woman's visit home on her city's day lands with [#422](https://github.com/luismlorenzana/uma-farm/issues/422) |

**Ranked across the four,** the fight is the one not yet built through: the canon's Hollow → home and the deep are still waiting on
words the golden stand-ins can carry. The bigger mode's gate comes first, since Act I's chapters bring the Lost home and a city's
arc follows them; then a chapter's lost thing and the Lost, a freed woman coming home, and the deep last, under everything.
Bonds and the place read deep, built and the Farm's own.

## How it was checked

- **Built and reachable:** a player gets to it in the game, from a new save, with no shortcut.
- **Built but unreachable:** the rules or a screen have it, and nothing in play ever gets there.
- **Not built:** neither the rules nor a screen.
- **Docs depth:** **deep** has rules and numbers, and a test holds the page to the code; **precise** has rules and numbers for a
  part of it; **thin** says what it is in a paragraph.
- **What was run:** the whole test suite, CI's phone playthrough (`apps/web/scripts/check-play.mjs`: the first fight, her page,
  the well's night, a mirror night, the road and a city's op, a festival contest, and the city run from the desk), the married week
  (`check-week.mjs`), and the design export (`pnpm design:export`), whose charts are below each pillar.
- **What the specs still leave to "slice 3":** read in `docs/night.md`, `docs/foes.md` and the battle spec's "What's left". Each is
  a packet below, built on the golden stand-ins.

## The fight

The canon: `games/farm/index.md` ("Four pillars": elemental turn-based battles in the Hollow; "What feeds what": the Hollow →
home), `games/farm/power.md`, `games/farm/battle.md`, `games/farm/foes.md` and `pages/combat.md`.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **A fight, her sheet, bonds in a fight, the coven women and their offers** | HR8 to HR30, [the foes](foes.md) | `packages/rules/battle`, `apps/web/src/battle` | Built and reachable |
| **A night out:** streets, the lantern, fights you see coming, lamps, finds, camp with the farms' goods (two from a farm whose crew was given what it asked) | HR1 to HR7 | `night.ts`, `streets.ts`, `apps/web/src/night` | Built and reachable |
| **The run and the well's square** | HR4, HR6 | `night.ts`, `encounters.ts` | Built and reachable |
| **Six regions and growing:** the well's and the five cities' mirrors | HR4, HR24 | `regions.ts`, `sim/campaign.ts` | Built and reachable |
| **The deep,** under them all | HR4, [the night](night.md#the-regions) | `regions.ts` (`DEEP`) | **Built but unreachable:** "the story opens it, in slice 3" ([#423](https://github.com/luismlorenzana/uma-farm/issues/423)) |
| **A freed coven woman:** her name, Life hearing of her, her own change, her visit home | HR29's last link, [the foes](foes.md) | | **Not built:** "she's unnamed until the pack names her, and Life hears of nobody freed" ([#422](https://github.com/luismlorenzana/uma-farm/issues/422)) |
| **A chapter's lost thing, and the Lost** | [The night](night.md#lost-things-and-the-lost) | | **Not built:** left to slice 3's chapters ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)) |
| **HR29's city side:** a lamp mended, a gate reopened, a cleared street coloured, lantern night's lights | HR29, [running the city](city.md) | `night.ts`, `world/city.ts` | Built and reachable |

**The charts:** her part's body and costs, how often a five wins at the well by how it plays (a careful player wins every
fight, only striking never does), the lantern's rank across a campaign, and what a rank gap does.

**The gaps, ranked:**

1. **The deep opens.** The last region, under all the mirrors, is built and tested and no night ever reaches it
   ([#423](https://github.com/luismlorenzana/uma-farm/issues/423)).
2. **A freed coven woman comes home.** Freeing one is the Farm's whole promise, and today she's a coven and a rank, Life hears of
   nobody, and her city never sees her ([#422](https://github.com/luismlorenzana/uma-farm/issues/422)).
3. **A chapter's lost thing, and the Lost.** The canon's Hollow → home stops at a night's finds
   ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)).

## The bigger mode

The canon: `games/farm/index.md` ("Four pillars": a city's op, on two fronts, with its five Leaders; and the festival
contests; "Three parts": a city's arc opens after its teams' Act I), `games/farm/power.md` and `pages/combat.md`.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **The op,** two fronts, three teams on the second, both fronts' bonds lit | [The op](op.md) | `op.ts`, `StoryBattle.tsx` | Built and reachable, played by CI's playthrough |
| **The city's readiness before an op** | [Running the city](city.md#upkeep-power-lantern-fuel-and-the-budget) | `world/upkeep.ts` (`readiness`) | Built and reachable |
| **The festival contests** | [The contests](contests.md) | `packages/rules/contest`, `Contest.tsx` | Built and reachable, played by CI's playthrough |
| **When a city's arc opens** | [The night](night.md#the-road) | `road/arc.ts` (`lineRuns`) | **Not as the canon has it:** after the party chat, with Act I's gate skipped "until slice 3" ([#420](https://github.com/luismlorenzana/uma-farm/issues/420)) |

**The charts:** how often a contest is won by how you seat it (by part alone 38%, planning 65%, planning with the city cheering
once 70% and twice 90%); how often a careful player frees an op by the city's readiness (70% with no store kept up, 75% with
one or two, 83% with all three).

**The gaps, ranked:**

1. **A city's line runs after its team's Act I,** as the canon has it, on the golden campaign's Act I
   ([#420](https://github.com/luismlorenzana/uma-farm/issues/420)).

## Bonds

The canon: `games/farm/index.md` ("Four pillars": city days, dates and their nights, festivals, marriage), `pages/bonds.md`,
`pages/duality.md` and `games/farm/power.md` ("Spark"). Life's road is uma-platform's; [bonds in the Farm](life.md#bonds-in-the-farm)
is everything the Farm adds, on one page.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **Her road:** met to True Love, her scenes, moods, visits, gifts, dates and their nights | Life's definition | uma-life, `ChapterPages.tsx` | Built and reachable |
| **The Farm's own Spark pace, a night's spend, perks in a fight** | [Bonds in the Farm](life.md#bonds-in-the-farm) | `world/spark.ts`, `numbers.ts` | Built and reachable; `bonds.test.ts` holds the page to the code |
| **Her project, the wedding, her room, at home on her side of the day, the guest room** | [Running the city](city.md#your-house) | `world/city.ts`, `days/projects.ts`, `Pages.tsx`, `Town.tsx` | Built and reachable ([#369](https://github.com/luismlorenzana/uma-farm/issues/369), [#376](https://github.com/luismlorenzana/uma-farm/issues/376), [#392](https://github.com/luismlorenzana/uma-farm/issues/392)) |
| **The shift together, the garden menu, lantern night's evening** | [Running the city](city.md#gathering) | `days/projects.ts` | Built and reachable ([#367](https://github.com/luismlorenzana/uma-farm/issues/367), [#407](https://github.com/luismlorenzana/uma-farm/issues/407)) |
| **The Lost:** a person the Hollow took, brought home | [The night](night.md#lost-things-and-the-lost) | | **Not built** ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)) |

**The charts:** what a night spends of her Spark, and what time together fills it by on the Farm's own table beside Life's
shared one, which the export hands uma-platform for Life's charts.

**The gaps, ranked:**

1. **The Lost,** built with a chapter's lost thing in the fight's third gap
   ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)).

## The place you run

The canon: `games/farm/index.md` ("Four pillars": the mayor's desk, the council, the city's projects, the Lantern House),
`games/farm/player.md`, `games/farm/hub.md` and `games/farm/homes.md`, and uma-platform's place research
(`docs/ecosystem/place.md`).

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **The desk, standing, the city's projects and the council** | [Running the city](city.md#projects) | `world/city.ts`, `days/projects.ts`, `Town.tsx`, `City.tsx` | Built and reachable |
| **The night and the road come home** | [Running the city](city.md#the-night-and-the-road-come-home) | `world/city.ts`, `Pages.tsx` | Built and reachable |
| **The Lantern House** | [The city](world.md), [running the city](city.md#your-house) | `world/house.ts`, `city/Pages.tsx` | Built and reachable |
| **Upkeep and gathering** | [Running the city](city.md#upkeep-power-lantern-fuel-and-the-budget) | `world/upkeep.ts`, `days/upkeep.ts` | Built and reachable |
| **Lantern night, the green belt's agreements, the radio's interview** | [Running the city](city.md#lantern-night) | `world/city.ts`, `days/projects.ts`, `Well.tsx`, `Town.tsx`, `Pages.tsx` | Built and reachable ([#407](https://github.com/luismlorenzana/uma-farm/issues/407), [#408](https://github.com/luismlorenzana/uma-farm/issues/408), [#409](https://github.com/luismlorenzana/uma-farm/issues/409)) |
| **Played as a person plays it** | [Running the city](city.md#how-the-place-is-checked) | CI's playthrough | Built ([#406](https://github.com/luismlorenzana/uma-farm/issues/406)) |

**The charts:** the city's three stores over a year as somebody plays it (never short, every crew of the green belt given what it
asks); the projects a season at the desk opens with the council voting (about eight by day 30, all fifteen public works by day
60); and what the budget pays for and what brings it in. The export's `stores` carries each store, the dials and that season.

**The gaps, ranked:**

1. **None of its own for M4.** A freed woman's visit home on her city's day reaches the city with
   [#422](https://github.com/luismlorenzana/uma-farm/issues/422).

## Does any pillar play like another game's?

| | Like Quest or Cyberpunk? | Why not |
|---|---|---|
| **The fight** | No | One turn line, Dazzle and Kindle, passing the light, and a lantern bearer who never fights |
| **The bigger mode** | No | Two fronts on one Light, and festival contests with a hand-off and a cheer: no siege, no stations |
| **Bonds** | No | Food from the farms fills more, her project never pays a bond, and the shift, the garden menu and lantern night are time together |
| **The place you run** | No | A mayor's office: a desk, a council of the quarters, projects that change the night, a city on power, lamp fuel and a budget, and its own customs |

## The packets, in order

Round 3, in M4, labelled `slice:pillars`, each with its own `**Pillar:**` line. Each writes its rules and numbers into its page in
the same pull request as its code, with its tests, on the golden stand-ins.

| Order | Packet | Pillar | Size | Needs |
|---|---|---|---|---|
| 1 | [#420](https://github.com/luismlorenzana/uma-farm/issues/420): a city's line runs after its team's Act I | The bigger mode | M | |
| 2 | [#421](https://github.com/luismlorenzana/uma-farm/issues/421): a chapter's lost thing, and the Lost | The fight, bonds | M | |
| 3 | [#422](https://github.com/luismlorenzana/uma-farm/issues/422): a freed coven woman comes home | The fight, the place you run | M | |
| 4 | [#423](https://github.com/luismlorenzana/uma-farm/issues/423): the deep opens | The fight | L | |

Rounds 1 and 2, all merged:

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
| [#406](https://github.com/luismlorenzana/uma-farm/issues/406): the playthrough runs the city | The place you run |
| [#407](https://github.com/luismlorenzana/uma-farm/issues/407): lantern night at the Lantern House | The place you run, bonds |
| [#408](https://github.com/luismlorenzana/uma-farm/issues/408): the green belt's agreements | The place you run, the fight |
| [#409](https://github.com/luismlorenzana/uma-farm/issues/409): the radio's weekly interview | The place you run |
| [#410](https://github.com/luismlorenzana/uma-farm/issues/410): bonds in the Farm, on one page | Bonds |
| [#392](https://github.com/luismlorenzana/uma-farm/issues/392): a married woman at home, and a supper guest | Bonds |

## What this round leaves elsewhere

| What | Where |
|---|---|
| **The words of the story:** Act I's chapters, a coven woman's name, a freed woman's visit, the deep's holder, the game's last chapter | The story lane; each packet plays the golden stand-ins and opens a `lane:story` issue naming the kind of piece |
| **The foes' pictures** | The art lane ([uma-art-authoring#69](https://github.com/luismlorenzana/uma-art-authoring/issues/69)) |
| **Words only the story can write in the city:** a project's name ([#380](https://github.com/luismlorenzana/uma-farm/issues/380)), the radio host's lines ([#413](https://github.com/luismlorenzana/uma-farm/issues/413)) | `lane:story` issues, naming the kind of piece |
