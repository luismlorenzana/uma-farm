# The four pillars, reviewed

> **Status: 30 December 2026. Round 4** of this game's review ([#425](https://github.com/luismlorenzana/uma-farm/issues/425)),
> in M4 ([the roadmap's pillars](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md#the-pillars-m4)).
> Round 3 ([#418](https://github.com/luismlorenzana/uma-farm/issues/418)) found what the specs still left to "slice 3", and its
> packets are all merged: a city's line after its team's Act I ([#420](https://github.com/luismlorenzana/uma-farm/issues/420)), a
> chapter's lost thing and the Lost ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)), a freed coven woman coming home
> ([#422](https://github.com/luismlorenzana/uma-farm/issues/422)) and the deep opening ([#423](https://github.com/luismlorenzana/uma-farm/issues/423)).
> This round sets each of the canon's four pillars for the Farm (`games/farm/index.md` in uma-canon, "Four pillars") against
> **main as built today**, and this time against the golden campaign's whole road (uma-platform's
> `packages/stand-in-story/src/campaign.ts`), chapter by chapter. **The stop is every pillar deep, built and the Farm's own**, and
> nothing is left to a later slice for want of words or a chapter. Where this page and the canon differ, the canon wins.

## The short answer

| Pillar | Its docs | What plays | The biggest gaps |
|---|---|---|---|
| **The fight** | **Deep:** the battle spec's HR1 to HR34, [the foes](foes.md) and [the night](night.md), with numbers, tests and the simulator's odds | The fight, her sheet, the coven women and their offers, the night with its run and camp, the well's square, seven regions with the deep, a freed woman coming home, a chapter's lost thing, growing | **Not built through the golden road:** a pair's Act III, with its stronghold and its Herald, can't be played ([#432](https://github.com/luismlorenzana/uma-farm/issues/432)); nor can a city's two Queens ([#433](https://github.com/luismlorenzana/uma-farm/issues/433)) or the finale ([#434](https://github.com/luismlorenzana/uma-farm/issues/434)) |
| **The bigger mode** | **Deep:** [the op](op.md) and [the contests](contests.md), each with its rules, numbers and odds held by tests | A city's op on two fronts with three teams, started on the city's readiness once its team has played Act I; the festival contests | A city's node, its two Queens, is in the rules and unreachable ([#433](https://github.com/luismlorenzana/uma-farm/issues/433)); the finale, the last fight with everybody ([#434](https://github.com/luismlorenzana/uma-farm/issues/434)) |
| **Bonds** | **Deep:** [bonds in the Farm](life.md#bonds-in-the-farm), one table of every way the Farm touches a bond, its numbers held to the code by `bonds.test.ts` | Life's whole road on the Farm's own Spark table, her project, the wedding, her room and the guest room, the shift, the garden menu, lantern night, the Lost come home | The game's ending and its true ending, everybody who mattered, can't be reached ([#434](https://github.com/luismlorenzana/uma-farm/issues/434)) |
| **The place you run** | **Deep:** [running the city](city.md), with numbers and year-long simulations | All of it, from a new save, and played by thumb on CI | None for M4 |

**Ranked across the four,** the golden campaign's road stops at a city's base: Act II's reveal, Act III, Act IV and the ending
are written on the stand-ins and nothing plays them. Each is a fight the fight and the bigger mode promise, and the ending is
bonds' last word. They come in the road's own order. The place reads deep, built and the Farm's own.

## How it was checked

- **Built and reachable:** a player gets to it in the game, from a new save, with no shortcut.
- **Built but unreachable:** the rules or a screen have it, and nothing in play ever gets there.
- **Not built:** neither the rules nor a screen.
- **Docs depth:** **deep** has rules and numbers, and a test holds the page to the code; **precise** has rules and numbers for a
  part of it; **thin** says what it is in a paragraph.
- **What was run:** the whole test suite, CI's phone playthrough (`apps/web/scripts/check-play.mjs`: the first fight, her page,
  the well's night, a mirror night, the road and a city's op, a festival contest, and the city run from the desk), the married week
  (`check-week.mjs`), and the design export (`pnpm design:export`), whose charts are below each pillar.
- **The golden road, chapter by chapter:** every chapter of the Farm's golden campaign (Acts 0 to 5), and whether a new save can
  play it: the opening, the party chat, Act I and a city's arc can; `story/reveal`, a pair's `crossing`, `free` and `homecoming`, a
  city's `node`, `story/finale`, `story/ending` and `story/true-ending` can't. Nothing in the code plays a `story/` chapter after
  the first day, or any `pair/` chapter.

## The fight

The canon: `games/farm/index.md` ("Four pillars": elemental turn-based battles in the Hollow; "What feeds what": the Hollow →
home), `games/farm/power.md`, `games/farm/battle.md`, `games/farm/foes.md` and `pages/combat.md`.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **A fight, her sheet, bonds in a fight, the coven women and their offers** | HR8 to HR30, [the foes](foes.md) | `packages/rules/battle`, `apps/web/src/battle` | Built and reachable |
| **A night out:** streets, the lantern, fights you see coming, lamps, finds, camp with the farms' goods (two from a farm whose crew was given what it asked) | HR1 to HR7 | `night.ts`, `streets.ts`, `apps/web/src/night` | Built and reachable |
| **The run and the well's square** | HR4, HR6 | `night.ts`, `encounters.ts` | Built and reachable |
| **Seven regions and growing:** the well's, the five cities' mirrors, and the deep | HR4, HR24 | `regions.ts`, `sim/campaign.ts` | Built and reachable |
| **The deep,** under them all, once every city's mirror is clear, a Queen in its heart | [The night](night.md#the-deep) | `regions.ts` (`deepOpen`) | Built and reachable ([#423](https://github.com/luismlorenzana/uma-farm/issues/423)) |
| **A freed coven woman:** Life hears of her, the city's glad, she visits home on her city's day | HR29's last link, [the foes](foes.md) | `night.ts` (`holderFreed`), `days/projects.ts` | Built and reachable ([#422](https://github.com/luismlorenzana/uma-farm/issues/422)); her name is the story's |
| **A chapter's lost thing, and the Lost** | [The night](night.md#lost-things-and-the-lost) | `module.ts` (`brought`), `days/projects.ts` | Built and reachable ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)) |
| **HR29's city side:** a lamp mended, a gate reopened, a cleared street coloured, lantern night's lights | HR29, [running the city](city.md) | `night.ts`, `world/city.ts` | Built and reachable |
| **The golden road's later fights:** a pair's crossing and its stronghold freed (Act III), a city's two Queens (Act IV), the finale | The battle spec's III and IV | `meetingsOf` splits them | **Unreachable:** nothing plays a `pair/` chapter, a city's `node` or the `story/finale` ([#432](https://github.com/luismlorenzana/uma-farm/issues/432), [#433](https://github.com/luismlorenzana/uma-farm/issues/433), [#434](https://github.com/luismlorenzana/uma-farm/issues/434)) |

**The charts:** her part's body and costs, how often a five wins at the well by how it plays (a careful player wins every
fight, only striking never does), the lantern's rank across a campaign, and what a rank gap does.

**The gaps, ranked:**

1. **A pair's Act III.** Two teams who don't get on, a stronghold freed with its Lieutenants and its Herald, and ten of them
   home: written on the stand-ins, and nothing plays it ([#432](https://github.com/luismlorenzana/uma-farm/issues/432)).
2. **A city's two Queens,** in the rules and out of reach ([#433](https://github.com/luismlorenzana/uma-farm/issues/433)).
3. **The finale,** the last fight with everybody, in the deep ([#434](https://github.com/luismlorenzana/uma-farm/issues/434)).

## The bigger mode

The canon: `games/farm/index.md` ("Four pillars": a city's op, on two fronts, with its five Leaders; and the festival
contests; "Three parts": a city's arc opens after its teams' Act I), `games/farm/power.md` and `pages/combat.md`.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **The op,** two fronts, three teams on the second, both fronts' bonds lit | [The op](op.md) | `op.ts`, `StoryBattle.tsx` | Built and reachable, played by CI's playthrough |
| **The city's readiness before an op** | [Running the city](city.md#upkeep-power-lantern-fuel-and-the-budget) | `world/upkeep.ts` (`readiness`) | Built and reachable |
| **The festival contests** | [The contests](contests.md) | `packages/rules/contest`, `Contest.tsx` | Built and reachable, played by CI's playthrough |
| **A city's node and the finale:** its two Queens, then the last fight with everybody | The battle spec's IV | `meetingsOf` | **Unreachable** ([#433](https://github.com/luismlorenzana/uma-farm/issues/433), [#434](https://github.com/luismlorenzana/uma-farm/issues/434)) |
| **When a city's arc opens:** after its team's Act I, played from the book | [The night](night.md#the-road) | `road/arc.ts` (`actOneDone`) | Built and reachable ([#420](https://github.com/luismlorenzana/uma-farm/issues/420)), played by CI's playthrough |

**The charts:** how often a contest is won by how you seat it (by part alone 38%, planning 65%, planning with the city cheering
once 70% and twice 90%); how often a careful player frees an op by the city's readiness (70% with no store kept up, 75% with
one or two, 83% with all three).

**The gaps, ranked:**

1. **A city's node,** its two Queens, after the pair's homecoming ([#433](https://github.com/luismlorenzana/uma-farm/issues/433)).
2. **The finale,** with everybody ([#434](https://github.com/luismlorenzana/uma-farm/issues/434)).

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
| **The Lost:** a person the Hollow took, brought home | [Bonds in the Farm](life.md#bonds-in-the-farm) | `days/projects.ts` (`lostHome`) | Built and reachable ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)) |
| **The game's ending and its true ending** | | | **Unreachable:** nothing plays `story/ending` or `story/true-ending` ([#434](https://github.com/luismlorenzana/uma-farm/issues/434)) |

**The charts:** what a night spends of her Spark, and what time together fills it by on the Farm's own table beside Life's
shared one, which the export hands uma-platform for Life's charts.

**The gaps, ranked:**

1. **The ending and the true ending,** everybody who mattered, with the finale ([#434](https://github.com/luismlorenzana/uma-farm/issues/434)).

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

1. **None for M4.** A freed woman's visit home on her city's day and the Lost's week on the market's sign are built
   ([#421](https://github.com/luismlorenzana/uma-farm/issues/421), [#422](https://github.com/luismlorenzana/uma-farm/issues/422)).

## Does any pillar play like another game's?

| | Like Quest or Cyberpunk? | Why not |
|---|---|---|
| **The fight** | No | One turn line, Dazzle and Kindle, passing the light, and a lantern bearer who never fights |
| **The bigger mode** | No | Two fronts on one Light, and festival contests with a hand-off and a cheer: no siege, no stations |
| **Bonds** | No | Food from the farms fills more, her project never pays a bond, and the shift, the garden menu and lantern night are time together |
| **The place you run** | No | A mayor's office: a desk, a council of the quarters, projects that change the night, a city on power, lamp fuel and a budget, and its own customs |

## The packets, in order

Round 4, in M4, labelled `slice:pillars`, each with its own `**Pillar:**` line, in the golden road's own order. Each writes its
rules into its page in the same pull request as its code, with its tests, on the golden stand-ins.

| Order | Packet | Pillar | Size | Needs |
|---|---|---|---|---|
| 1 | [#432](https://github.com/luismlorenzana/uma-farm/issues/432): the reveal, and a pair's Act III | The fight | L | |
| 2 | [#433](https://github.com/luismlorenzana/uma-farm/issues/433): a city's node, its two Queens | The bigger mode, the fight | M | #432 |
| 3 | [#434](https://github.com/luismlorenzana/uma-farm/issues/434): the finale, and the ending | The fight, bonds | M | #433 |

Round 3, all merged:

| Packet | Pillar |
|---|---|
| [#420](https://github.com/luismlorenzana/uma-farm/issues/420): a city's line runs after its team's Act I | The bigger mode |
| [#421](https://github.com/luismlorenzana/uma-farm/issues/421): a chapter's lost thing, and the Lost | The fight, bonds |
| [#422](https://github.com/luismlorenzana/uma-farm/issues/422): a freed coven woman comes home | The fight, the place you run |
| [#423](https://github.com/luismlorenzana/uma-farm/issues/423): the deep opens | The fight |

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
| **The words of the story:** every chapter's words, a coven woman's name ([#429](https://github.com/luismlorenzana/uma-farm/issues/429)), the Lost ([#427](https://github.com/luismlorenzana/uma-farm/issues/427)) | The story lane; each packet plays the golden stand-ins and opens a `lane:story` issue (no milestone) naming the kind of piece |
| **The foes' pictures** | The art lane ([uma-art-authoring#69](https://github.com/luismlorenzana/uma-art-authoring/issues/69)) |
| **Words only the story can write in the city:** a project's name ([#380](https://github.com/luismlorenzana/uma-farm/issues/380)), the radio host's lines ([#413](https://github.com/luismlorenzana/uma-farm/issues/413)) | `lane:story` issues, naming the kind of piece |
