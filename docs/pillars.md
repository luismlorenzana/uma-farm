# The four pillars, reviewed

> **Status: 30 December 2026.** The review of [#365](https://github.com/luismlorenzana/uma-farm/issues/365), the first packet of
> M4 ([the roadmap's pillars](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md#the-pillars-m4)).
> Each of the canon's four pillars for the Farm (`games/farm/index.md` in uma-canon, "Four pillars", and the shared
> `pages/index.md`) is set against this repo's docs and its code. What's built was checked in the code, never taken from a doc's
> word. The missing mechanics are written into the pages they change, and each gap worth building is a packet in M4, in order
> ([below](#the-packets-in-order)). Where this page and the canon differ, the canon wins.

## The short answer

| Pillar | The canon's direction | Its docs | What plays | The biggest gap |
|---|---|---|---|---|
| **The fight** | Elemental turn-based battles in the Hollow | **Deep:** the battle spec's HR1 to HR34, [the foes](foes.md) and [the night](night.md), with numbers and the simulator's odds | Nearly all of it, with tests, in seven regions | Two pieces that never reach play (the op's bonds, and what you noticed by day), the same coven woman at the well every night, and HR6's run |
| **The bigger mode** | A city's op on two fronts with its five Leaders, **and the festival contests** | **Precise but half:** [the op](op.md); nothing for the contests | The op, with tests | The festival contests aren't built; the op's second front is one team where the canon has three; its fronts fight with no bonds |
| **Bonds** | City days, dates and their nights, festivals, marriage | **Thin, by design:** Life's definition is uma-platform's, and [the day](life.md) says what's the Farm's | Life's whole road, with the Farm's walk, desk, work dates, hoop toss and wedding at home | Spark fills by the same table as the other two games; her project, the Farm's own way to meet everyone, isn't there |
| **The place you run** | The mayor's desk, the council, the city's projects, the house | **Thin:** a paragraph in [the day](life.md#the-desk) and the places in [the city](world.md) | A desk with five fixed public works, a sign each, and the house's rooms as doors | No council, no projects of hers, nothing a project changes, and the night and the road never come home |

**Ranked across the four,** the place you run is the thinnest and the most the Farm's own, so it comes first after one quick fix.
Then the half of the bigger mode that isn't there, then the fight's links, then the house and the bonds' own pace. Upkeep and
gathering for the city are uma-platform [#461](https://github.com/luismlorenzana/uma-platform/issues/461)'s research, filed as
[#366](https://github.com/luismlorenzana/uma-farm/issues/366) and [#367](https://github.com/luismlorenzana/uma-farm/issues/367).

## How it was checked

- **Built and reachable:** a player gets to it in the game, from a new save, with no shortcut.
- **Built but unreachable:** the rules or a screen have it, and nothing in play ever gets there.
- **Not built:** neither the rules nor a screen.
- **Docs depth:** **deep** has rules and numbers, and a test holds the page to the code; **precise** has rules and numbers for a
  small part; **thin** says what it is in a paragraph.

## The fight

The canon: `games/farm/index.md` ("Four pillars": elemental turn-based battles in the Hollow), `games/farm/power.md`,
`games/farm/battle.md`, `games/farm/foes.md` and `pages/combat.md`. Its docs are [the battle spec](rpg/definition.md),
[the foes' page](foes.md) and [the night's page](night.md): the deepest in the game.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **A fight:** one turn line, Dazzle and Kindle, passing the light, glass, Full Bloom, openings, Asking, guttering | HR8 to HR21 | `packages/rules/battle/battle.ts`, `apps/web/src/battle` | Built and reachable |
| **Her sheet:** element, way of fighting, part, habit, flourish; petals; keepsakes | HR22 to HR26 | `sheets.ts`, `module.ts` (`petalsOpen`, `rpg/make`), `HerBattle.tsx` | Built and reachable |
| **Bonds in a fight:** four perks, Spark spent | HR27, HR28 | `numbers.ts` (`bonds`, `spark`), `module.ts` (`known`) | Built and reachable, **except in an op**: `known` fills a lone fight's and a night's bonds from Life, never an op's, so both fronts fight with none |
| **The coven women:** ten rules, masks, twists, offers | HR30, [the foes](foes.md) | `covens.ts`, `battle.ts` | Built and reachable |
| **Her offer's third answer:** *I know what you lost*, when you noticed by day | HR29, HR30 | `battle.ts` (`know`), `fight.ts` (`noticed`) | **Built but unreachable:** nothing ever sets `noticed`, so the answer never shows |
| **A night out:** streets, the lantern raised or lowered, fights you see coming, lamps, finds, stops, the square | HR1 to HR7 | `night.ts`, `regions.ts`, `streets.ts`, `apps/web/src/night` | Built and reachable |
| **Seven regions,** each with its rank; the covens' halves | HR4, HR24 | `regions.ts`, `halves.ts` | Built and reachable, but **the deep**, which the story opens in slice 3 |
| **The well's square** | HR4, "A night out" | `encounters.ts` (`masks`) | Built, and **the same every night**: a Storm Herald with three masks, from the first night to the last |
| **The run:** each lamp passed makes what you find better | HR6 | | **Not built:** a find brings the same whenever it's found |
| **Growing:** the lantern's rank, a campaign across the regions | HR24, `sim/campaign.ts` | `numbers.ts` (`rank`), `campaign.ts` | Built and reachable |
| **HR29, the mirror both ways** | HR29 | Lamps mended, riding to one and supper: `night.ts`, `Well.tsx` | Half built: a gate or footbridge reopened by day, a cleared street coloured by day, and what a freed coven woman changes are **not built** |

**Where the canon has direction the docs haven't made mechanics:** HR29's other half (the city's side of the mirror) is a table
in the battle spec with nothing under it; the canon's "the Hollow → home" (`games/farm/index.md`, "What feeds what") stops at
lost things given back.

**The gaps, ranked:**

1. **The op's fronts fight with no bonds.** The bigger mode is where the perks should matter most, and none is lit there. A fix.
2. **The well is the same boss every night.** The well is where most nights are spent, and its square never changes: nothing
   to bring a different five for.
3. **What you noticed by day never reaches a fight.** The rule that makes the mayor and the lantern one person (HR29) is in the
   rules and out of play.
4. **No run.** Going home is free and staying gives nothing more, so HR6's greed isn't there to choose.
5. **The city's side of HR29** belongs to the place you run, and is ranked there.

## The bigger mode

The canon: `games/farm/index.md` ("Four pillars": a city's op, on two fronts, with its five Leaders; **and the festival
contests**), `games/farm/power.md` ("Five a side, and fronts": "three more teams holding the second") and `pages/combat.md`. Its
docs: [the op's page](op.md), precise and tested; nothing for the contests.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **The op:** two fronts, one lantern, one Light, the links between them, the route | [The op](op.md) | `packages/rules/battle/op.ts`, `StoryBattle.tsx` (`Fronts`) | Built and reachable, once a city's two streets are won |
| **Who holds the second front** | [The op](op.md), "Which team" | `StoryBattle.tsx` | Built for **one team**; the canon has three |
| **Bonds on either front** | The battle spec, "Bonds in a fight" | `module.ts` (`known`) | **Built but unreachable** for an op (above) |
| **The festival contests** | | `Throw` in `apps/web/src/days/Town.tsx`: a hoop toss where any score takes the same stop | **Not built.** The festival's own stalls and dusk are Life's, and play |

**Where the canon has direction the docs haven't made mechanics:** the festival contests have no page at all, and the second
front's three teams were set aside in M3 until there'd be more than one to choose from.

**The gaps, ranked:**

1. **The festival contests.** Half of the canon's bigger mode, and the half that comes round every season, where the op comes
   once a city. Written in [the contests](contests.md).
2. **The second front, held by three teams.** Written in [the op's page](op.md#the-second-front-held-by-three-teams).
3. **The op's bonds:** the fight's first gap.

## Bonds

The canon: `games/farm/index.md` ("Four pillars": city days, dates and their nights, festivals, marriage; "What feeds what":
bonds → light), `pages/bonds.md`, `pages/duality.md` and `games/farm/power.md` ("Spark"). Its docs: Life's definition in
uma-platform, and [the day](life.md) and [chapters](story.md) for what's the Farm's own. Thin on purpose: the road is shared.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **Her road:** met to True Love, her scenes, her page, moods, visits, gifts | Life's definition | uma-life, `ChapterPages.tsx` | Built and reachable |
| **Finding her:** you walk the city and go to her | [The city](world.md) | `apps/web/src/city` | Built and reachable: the Farm's own way |
| **Dates and their nights:** seven kinds, a work date on her shift | [The day](life.md#dates) | uma-life, `LongDate` in `Town.tsx` | Built and reachable |
| **Festivals:** stalls, the hoop toss, dusk | [The day](life.md#days-out) | uma-life, `Throw` | Built and reachable |
| **The wedding at home, married life, her ending** | [The day](life.md#a-home-together) | `House.tsx`, `projects.ts` (`life/book`) | Built and reachable |
| **Spark:** spent by the night, filled by time together | HR28; Life's table | `numbers.ts` (`spark`); uma-life's `TUNINGS` | Built and reachable, and **filled by the same table in all three games** |
| **Moments:** what the night gives back for breakfast | HR28 | `night.ts`, uma-life (`toTalkAbout`) | Built and reachable |
| **Her project:** what she wants to make or own, and the mayor's doors | | | **Not built:** the desk's five works are the city's, never hers |
| **Married life at the house:** her room, upstairs | | `world/house.ts`: upstairs has nothing to do | **Not built** |
| **Each city's day:** its people visit | | | **Not built** |

**Where the canon has direction the docs haven't made mechanics:** her project (`games/farm/player.md`, "The city's projects":
"being mayor is how you meet everyone"), the house as where married life lives (`games/farm/player.md`, "The house"), and each
city's day (`games/farm/hub.md`, "The year").

**The gaps, ranked:**

1. **Spark fills as it does in Quest and Cyberpunk.** The Farm's own table, once uma-platform
   [#460](https://github.com/luismlorenzana/uma-platform/issues/460) lets a game pass one ([the day](life.md#the-farms-own-spark-pace)).
2. **Her project,** which joins bonds to the city. It never pays bond points: the canon's "never a trade". Built with the city's
   projects ([running the city](city.md#projects)).
3. **Married life at home:** a room for each who moves in ([running the city](city.md#your-house)).
4. **Each city's day,** built with what the road brings home ([running the city](city.md#the-night-and-the-road-come-home)).

## The place you run

The canon: `games/farm/index.md` ("Four pillars": the mayor's desk, the council, the city's projects, the house),
`games/farm/player.md` (the chair, the council, the city's projects, the house, the double life), `games/farm/hub.md` and
`games/farm/homes.md` (the bases, and what comes home). Its docs: a paragraph in [the day](life.md#the-desk), and the places in
[the city](world.md). The thinnest pillar, and the one only the Farm has.

| Piece | Its docs | In the code | State |
|---|---|---|---|
| **The desk:** one matter a day, two good answers | [The day](life.md#the-desk) | `days/projects.ts`, `Desk` in `Town.tsx` | Built and reachable: five fixed public works, one per quarter, in turn by the day. Each answer puts up a sign, and changes nothing else |
| **The council** | | | **Not built** |
| **The city's projects:** what the city builds, and what that changes | | | **Not built** beyond the desk's signs |
| **The house:** home, office, table; the desk, the radio, the pantry, the workbench, the well | [The city](world.md) | `world/house.ts`, `city/Pages.tsx` | Built and reachable; upstairs is empty |
| **Errands for the night:** a lamp mended, supper packed, a keepsake made | [The night](night.md#the-nights-extras) | `night.ts`, `Well.tsx`, `Pages.tsx` | Built and reachable |
| **The base:** three jobs, its business open | [The night](night.md#the-base) | `apps/web/src/road` | Built and reachable; **what its business brings home isn't** |
| **The city's side of HR29:** shortcuts, a cleared street coloured by day, a freed woman's city | HR29 | | **Not built** |
| **Upkeep and gathering** | | | Not built: [#366](https://github.com/luismlorenzana/uma-farm/issues/366) and [#367](https://github.com/luismlorenzana/uma-farm/issues/367), from uma-platform's research |

**Where the canon has direction the docs haven't made mechanics:** nearly all of it. The council's seats and their moods, a
project's doors (a building, a permit, a budget line, a ribbon), her project, and what comes home from the road are in the canon
and nowhere in the docs. [Running the city](city.md) makes them rules with numbers.

**The gaps, ranked:**

1. **The city's projects,** with her project: a door at the desk, a budget line, the work and a ribbon, and six effects that
   reach the night and the contests. Nothing the office does changes anything today.
2. **The council,** which votes the budget lines by each quarter's standing.
3. **The night and the road come home:** HR29's city side, the bases' businesses, and each city's day.
4. **The house:** a room upstairs for each woman who moves in.

## Does any pillar play like another game's?

| | Like Quest or Cyberpunk? | Why not, once M4's packets land |
|---|---|---|
| **The fight** | No: one turn line, Dazzle and Kindle, passing the light | Already its own; the packets deepen its links to the day |
| **The bigger mode** | No, but half of it is missing | The contests are a day out with five events and a hand-off: no siege, no stations |
| **Bonds** | **Yes, in one place:** Spark fills by the same table as Vow and Morale | The Farm's own table, a festival worth more, and her project that never pays bonds |
| **The place you run** | Not like either: too thin to be like anything | A mayor's office: a desk, a council of the quarters, projects that change the night |

## The packets, in order

In M4, labelled `slice:pillars`. Each one writes its numbers into the page it changes, in the same pull request as its code, with
its tests. One after another, since most touch the same day screens.

| Order | Packet | Pillar | Size | Needs |
|---|---|---|---|---|
| 1 | [#368](https://github.com/luismlorenzana/uma-farm/issues/368): both of an op's fronts fight with their bonds lit | The bigger mode | S | |
| 2 | [#369](https://github.com/luismlorenzana/uma-farm/issues/369): the city's projects, hers among them | The place you run | L | |
| 3 | [#370](https://github.com/luismlorenzana/uma-farm/issues/370): the council | The place you run | M | #369 |
| 4 | [#371](https://github.com/luismlorenzana/uma-farm/issues/371): the festival contests | The bigger mode | L | |
| 5 | [#372](https://github.com/luismlorenzana/uma-farm/issues/372): the op's second front, held by three teams | The bigger mode | M | #368 |
| 6 | [#373](https://github.com/luismlorenzana/uma-farm/issues/373): the night and the road come home | The place you run | M | #369 |
| 7 | [#374](https://github.com/luismlorenzana/uma-farm/issues/374): what you noticed by day answers her offer | The fight | M | |
| 8 | [#375](https://github.com/luismlorenzana/uma-farm/issues/375): the well's square and the run | The fight | M | |
| 9 | [#376](https://github.com/luismlorenzana/uma-farm/issues/376): your house, a room for each who moves in | Bonds, the place you run | M | |
| 10 | [#377](https://github.com/luismlorenzana/uma-farm/issues/377): the Farm's own Spark pace | Bonds | M | uma-platform [#460](https://github.com/luismlorenzana/uma-platform/issues/460) |
| From #461 | [#366](https://github.com/luismlorenzana/uma-farm/issues/366): the city's upkeep · [#367](https://github.com/luismlorenzana/uma-farm/issues/367): gathering | The place you run | L, L | uma-platform [#463](https://github.com/luismlorenzana/uma-platform/issues/463) |

## What this review leaves elsewhere

| What | Where |
|---|---|
| **Upkeep and gathering:** power, lantern fuel and the budget; the city farm, the market, shifts and trade | [#366](https://github.com/luismlorenzana/uma-farm/issues/366), [#367](https://github.com/luismlorenzana/uma-farm/issues/367), on uma-platform's shared stores ([#463](https://github.com/luismlorenzana/uma-platform/issues/463)) |
| **The deep, Act I's chapters and who holds each region by name** | The story, M5 ([#282](https://github.com/luismlorenzana/uma-farm/issues/282)) |
| **The foes' pictures** | The art lane ([uma-art-authoring#69](https://github.com/luismlorenzana/uma-art-authoring/issues/69)) |
| **Words only the story can write:** a project's name, a councillor's, the clubs', a contest's crowd, a freed woman's visit | `lane:story` issues each packet opens, naming the kind of piece |
