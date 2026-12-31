# The four pillars, reviewed

> **Status: 30 December 2026. Round 6: the M4 stop** ([#444](https://github.com/luismlorenzana/uma-farm/issues/444)), in M4
> ([the roadmap's pillars](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md#the-pillars-m4)).
> Round 5 ([#437](https://github.com/luismlorenzana/uma-farm/issues/437)) left one canon direction: her project is hers, her work
> too. Its packet is merged ([#441](https://github.com/luismlorenzana/uma-farm/issues/441), on uma-life 5.11's placement from uma-platform
> [#500](https://github.com/luismlorenzana/uma-platform/issues/500)). This round sets each of the canon's four pillars for the Farm
> (`games/farm/index.md` in uma-canon, "Four pillars") against **main as built today**, the golden campaign's whole road, and every
> line the docs leave for later. **Every pillar reads deep, built and the Farm's own: this is the Farm's M4 stop.** What's left is
> the story's words, each a `lane:story` issue with no milestone, and the foes' pictures, the art lane's. Where this page and the
> canon differ, the canon wins.

## The short answer

| Pillar | Its docs | What plays | The biggest gaps |
|---|---|---|---|
| **The fight** | **Deep:** the battle spec's HR1 to HR34, [the foes](foes.md) and [the night](night.md), with numbers, tests and the simulator's odds | All of it, through the golden road: the fight, the coven women, the night with its run and camp, seven regions with the deep, a freed woman coming home, a chapter's lost thing, a pair's stronghold, a city's two Queens and the finale | None |
| **The bigger mode** | **Deep:** [the op](op.md) and [the contests](contests.md), each with its rules, numbers and odds held by tests | A city's op on two fronts with three teams once its team has played Act I, a pair's stronghold and the finale on two fronts, a city's node, and the festival contests | None |
| **Bonds** | **Deep:** [bonds in the Farm](life.md#bonds-in-the-farm), one table of every way the Farm touches a bond, its numbers held to the code by `bonds.test.ts` | Life's whole road on the Farm's own Spark table, her project (worked by her, with a rest day), the wedding, her room and the guest room, the shift, the garden menu, lantern night, the Lost come home, the game's ending, and the shell's true ending | None |
| **The place you run** | **Deep:** [running the city](city.md), with numbers and year-long simulations | All of it, from a new save, played by thumb on CI: the desk, the council, the city's projects and the women working their own, the house, upkeep, gathering, lantern night, the green belt and the radio | None |

**Across the four,** every pillar is deep, built and the Farm's own, and the golden road is played end to end. Nothing is left
to build in M4. The Farm's M4 stops here.

## How it was checked

- **Built and reachable:** a player gets to it in the game, from a new save, with no shortcut.
- **Built but unreachable:** the rules or a screen have it, and nothing in play ever gets there.
- **Not built:** neither the rules nor a screen.
- **Docs depth:** **deep** has rules and numbers, and a test holds the page to the code; **precise** has rules and numbers for a
  part of it; **thin** says what it is in a paragraph.
- **What was run:** the whole test suite, CI's phone playthrough (`apps/web/scripts/check-play.mjs`: the first fight, her page,
  the well's night, a mirror night, the road and a city's op, a festival contest, and the city run from the desk), the married week
  (`check-week.mjs`), and the design export (`pnpm design:export`), whose charts are below each pillar.
- **The golden road, chapter by chapter:** every chapter of the Farm's golden campaign (Acts 0 to 5) is played by a new save and by
  CI's playthrough on its fixture: the opening, the party chat, Act I from the book, a city's arc and its node on the trip, the
  reveal, a pair's Act III, the finale and the ending from the book; the true ending is the shared shell's.
- **Every line the docs leave for later:** each "not yet", "until the pack" and "the story's" in `docs/` was read. What's left is
  the story's words, each a `lane:story` issue with no milestone, and the foes' pictures, the art lane's. No mechanic waits.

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
| **The golden road's later fights:** a pair's crossing and its stronghold freed on two fronts (Act III), a city's two Queens (Act IV), the finale in the deep with everybody | The battle spec's III and IV, [after a city's base](story.md#after-a-citys-base), [the finale](story.md#the-finale-and-the-ending) | `road/arc.ts`, `StoryBattle.tsx` | Built and reachable ([#432](https://github.com/luismlorenzana/uma-farm/issues/432), [#433](https://github.com/luismlorenzana/uma-farm/issues/433), [#434](https://github.com/luismlorenzana/uma-farm/issues/434)), played by CI's playthrough |

**The charts:** her part's body and costs, how often a five wins at the well by how it plays (a careful player wins every
fight, only striking never does), the lantern's rank across a campaign, and what a rank gap does.

**The gaps, ranked:**

1. **None.** The Farm's M4 stop. The pack's names for the coven women and the deep's holder are the story's
   ([#429](https://github.com/luismlorenzana/uma-farm/issues/429)).

## The bigger mode

The canon: `games/farm/index.md` ("Four pillars": a city's op, on two fronts, with its five Leaders; and the festival
contests; "Three parts": a city's arc opens after its teams' Act I), `games/farm/power.md` and `pages/combat.md`.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **The op,** two fronts, three teams on the second, both fronts' bonds lit | [The op](op.md) | `op.ts`, `StoryBattle.tsx` | Built and reachable, played by CI's playthrough |
| **The city's readiness before an op** | [Running the city](city.md#upkeep-power-lantern-fuel-and-the-budget) | `world/upkeep.ts` (`readiness`) | Built and reachable |
| **The festival contests** | [The contests](contests.md) | `packages/rules/contest`, `Contest.tsx` | Built and reachable, played by CI's playthrough |
| **A city's node and the finale:** its two Queens, then the last fight with everybody on two fronts | [The op](op.md#after-the-op-the-citys-node), [the finale](story.md#the-finale-and-the-ending) | `road/arc.ts`, `StoryBattle.tsx` | Built and reachable ([#433](https://github.com/luismlorenzana/uma-farm/issues/433), [#434](https://github.com/luismlorenzana/uma-farm/issues/434)), played by CI's playthrough |
| **When a city's arc opens:** after its team's Act I, played from the book | [The night](night.md#the-road) | `road/arc.ts` (`actOneDone`) | Built and reachable ([#420](https://github.com/luismlorenzana/uma-farm/issues/420)), played by CI's playthrough |

**The charts:** how often a contest is won by how you seat it (by part alone 38%, planning 65%, planning with the city cheering
once 70% and twice 90%); how often a careful player frees an op by the city's readiness (70% with no store kept up, 75% with
one or two, 83% with all three).

**The gaps, ranked:**

1. **None.** The Farm's M4 stop.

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
| **The game's ending, and the true ending** | [The finale, and the ending](story.md#the-finale-and-the-ending) | `road/arc.ts`; the shell's Light page | Built and reachable ([#434](https://github.com/luismlorenzana/uma-farm/issues/434)); the true ending the shared shell offers once every side is lit |
| **Her work at her own project,** and her rest day | [She works her own project](city.md#she-works-her-own-project) | `days/projects.ts` (`placedAtWork`) | Built and reachable ([#441](https://github.com/luismlorenzana/uma-farm/issues/441)) |

**The charts:** what a night spends of her Spark, and what time together fills it by on the Farm's own table beside Life's
shared one, which the export hands uma-platform for Life's charts.

**The gaps, ranked:**

1. **None.** The Farm's M4 stop.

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
| **Her project is hers, her work too:** she works her own project on her work days, and rests on her rest day | [She works her own project](city.md#she-works-her-own-project) | `days/projects.ts`, `world/upkeep.ts` (`restDay`, `weekdayOf`) | Built and reachable ([#441](https://github.com/luismlorenzana/uma-farm/issues/441)) |

**The charts:** the city's three stores over a year as somebody plays it (never short, every crew of the green belt given what it
asks); the projects a season at the desk opens with the council voting (eight or nine by day 30, all fifteen public works by day
60, each of the chart's five seeds held by `design.test.ts`); and what the budget pays for and what brings it in. The export's `stores` carries each store, the dials and that season.

**The gaps, ranked:**

1. **None.** The Farm's M4 stop.

## Does any pillar play like another game's?

| | Like Quest or Cyberpunk? | Why not |
|---|---|---|
| **The fight** | No | One turn line, Dazzle and Kindle, passing the light, and a lantern bearer who never fights |
| **The bigger mode** | No | Two fronts on one Light, and festival contests with a hand-off and a cheer: no siege, no stations |
| **Bonds** | No | Food from the farms fills more, her project never pays a bond, and the shift, the garden menu and lantern night are time together |
| **The place you run** | No | A mayor's office: a desk, a council of the quarters, projects that change the night, a city on power, lamp fuel and a budget, and its own customs |

## Every screen in Uma Design

uma-platform's Uma Design shows a picture of every screen in its atlas (`docs/atlas/routes.json` in uma-platform): 26 routes,
one list for the three games ([U1](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/pillars.md#u1-every-screen-captured),
[#483](https://github.com/luismlorenzana/uma-farm/issues/483)). **The Farm has all 26, and its phone playthrough records every
one** (`apps/web/scripts/check-play.mjs`, `ATLAS`): with `--record <folder>`, as the design sync runs it on paper (`CI=1`), each
route's picture where the run first reaches it. On paper, CI's own run records into its cache too and fails when one is missing,
so a screen the run stops reaching is caught on the pull request, not on the design page.

| Route | Where the run first reaches it | Who records it |
|---|---|---|
| **The title, a new game, the menu, settings, the journal** | The shell's own screens, from a new save | uma-kit's run |
| **Her opening, her page, Everyone, the day, the calendar, an evening, a fight** | The first minutes, and the shell's late pass | uma-kit's run |
| **The light** | The menu's own page | uma-kit's run |
| **Messages, her road** | The morning after her evening; her page's Road tab | uma-kit's run, and the Farm's way to her page from Everyone |
| **A festival** | Whichever festival morning the run meets first | uma-kit's run, and the Farm's at its contest |
| **The party's chapters** | The Chapters book, from the menu | The Farm's run |
| **How she fights** | Her page's Battle tab, from Everyone | The Farm's run |
| **The run** | The well's night, its first street | The Farm's run |
| **Who fights** | The camp's seats on the night's first street, then the contest's five | The Farm's run |
| **The big one** | The city's op, its two fronts | The Farm's run |
| **Getting around** | The station's platform, with the train in | The Farm's run |
| **Her ending** | The game's ending, from the book after the finale | The Farm's run |
| **The hub** | Home, where the city you walk begins (`/city`), before its days at the desk | The Farm's run |
| **Places you go into** | A quarter's street at its ribbon, or the market at the evening's shift | The Farm's run |
| **A date** | The married week's date, at its splash (`check-week.mjs`) | The week's pass |

**In 3D**, where a person's phone draws it, the run also talks to whoever's new by the mark over her head (`meet`), so it gets
past the first days; the night's streets are walked on paper only, so a 3D run records what it reaches and names the rest.

## The packets, in order

No packets are left for M4: every pillar is deep, built and the Farm's own.

Round 5, merged:

| Packet | Pillar |
|---|---|
| [#441](https://github.com/luismlorenzana/uma-farm/issues/441): she works her own project, and rests from it | The place you run, bonds |

Round 4, all merged:

| Packet | Pillar |
|---|---|
| [#432](https://github.com/luismlorenzana/uma-farm/issues/432): the reveal, and a pair's Act III | The fight |
| [#433](https://github.com/luismlorenzana/uma-farm/issues/433): a city's node, its two Queens | The bigger mode, the fight |
| [#434](https://github.com/luismlorenzana/uma-farm/issues/434): the finale, and the ending | The fight, bonds |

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
