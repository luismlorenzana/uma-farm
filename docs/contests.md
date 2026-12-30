# The festival contests

> **Status: 30 December 2026. Planned for M4** ([the pillars, reviewed](pillars.md)), in
> [#371](https://github.com/luismlorenzana/uma-farm/issues/371), which sets its numbers here in the same pull request as its
> code. The Farm's bigger mode has two halves (the canon's `games/farm/index.md`, "Four pillars"): [a city's op](op.md), built,
> and the festival contests, which this page makes. From the canon's `pages/duality.md` ("Festivals": a whole day, with one
> woman, her five or alone, and dusk together), `games/farm/hub.md` (the year's festivals), `games/farm/power.md` (her part comes
> from who she is; no Bloom in daylight) and `pages/combat.md` ("Keep them apart"). Where this page and the canon differ, the
> canon wins. **Built today:** a festival day is Life's: seven stalls and a dusk, with a friendly hoop toss at the first stall where
> any score takes the same stop ([the day](life.md#days-out), `Throw` in `apps/web/src/days/Town.tsx`).

## The short answer

- **Go to a festival with one of your teams and they enter its contest,** against two of the quarters' clubs.
- **Five events, one after another.** Each leans on one of the five parts, and you choose who takes each: everybody once.
- **Win an event and the next one starts with a hand-off,** a point more for every win in a row. Order matters as much as who.
- **Win three of the five** and your team takes the festival's prize: a keepsake made at once, and the whole city glad of you.
- **Lose and nothing's lost.** Everyone gets a ribbon, and Life still gives the day what a festival gives.
- **Never a fight.** Nobody blooms in daylight and nobody's hurt. It's a day out with the five, in the street.

## When and who

| | The rule |
|---|---|
| **Which festivals** | Every festival day but the winter one, which only asks that people remember a loss (`games/farm/hub.md`, on the winter festival). So three big ones and the smaller ones the pack's calendar has |
| **When in the day** | The afternoon, the second part, as the festival's contest stop. It counts as Life's contest stall (`life/stop`, the contest), and dusk follows as it does now |
| **Your team** | One team whose party chat you've had, chosen as you go: going "with her five" (`pages/duality.md`). With none, the hoop toss stays as it is |
| **The other side** | Two of the quarters' clubs, dealt from the festival's day and the save's seed. They're townsfolk, not Heroines: the pack's `club/<quarter>` names them, and until it does, the quarter's name does |

## An event

| | |
|---|---|
| **Its lean** | One of the five parts (`games/farm/power.md`, "Her part in a fight"): **Striker** strength, **Guard** holding on, **Blaster** aim, **Support** keeping someone going, **Trickster** misdirection. Each festival puts the five in its own order, the pack's `fair/<id>/contest`, and until it has one, an order dealt from the festival's id |
| **Your score** | 2, and 2 more if her part is the event's lean, and the hand-off, and the cheer |
| **Her day** | Life's mood for her today: fired-up or sunny, 1 more; worn out, 1 less (`pages/duality.md`, her mood). It's read from how she's behaving, as on her page, plainer the better you know her |
| **The hand-off** | 1 more for each event your team has won in a row just before this one, up to 3. Passing the light is the Farm's signature (`pages/combat.md`), and the hand-off is its daylight rhyme: no colour, no Bloom, just the five handing on a good run |
| **The cheer** | The city's projects' cheer, 1 to 3 in every event ([running the city](city.md#what-a-finished-project-changes)), and once a contest your own: 2 more on one event, chosen before it starts. You open the festival and judge nothing; the cheer is from the crowd and you |
| **The other side's score** | Each club's score for the event, dealt from 2 to 6. You see the better of the two before you choose, as a forecast: nothing's hidden and nothing's rolled after you choose |
| **Who wins it** | Your score beats the better club's. A tie wins nothing, and breaks the run |

**You choose the five events' order of women before the first,** everybody once, and change your mind freely until the first
event starts. Then it plays out, an event a beat, with each woman's part, her score and theirs, and the hand-off as it builds.

## Winning and losing

| | What happens |
|---|---|
| **Three events or more** | The contest's yours. The prize is a keepsake: the next one you haven't got, made at once, as the workbench makes it, with no week's wait (the battle spec, HR26). With all twelve, the prize is the ribbon and the glory. Every quarter's standing goes up 1 ([standing](city.md#standing)) |
| **Fewer** | Everyone gets a ribbon. Nothing's lost, and the day goes on to dusk (`pages/combat.md`: losing never takes anything) |
| **Either way** | Each of the five hears it as a moment (`contest`, by her), with the festival's other moments, for Life to talk about over breakfast |

- **It costs no Spark.** It isn't a fight, so no bar drains (`pages/duality.md`, the romance bar).
- **It fills no bond beyond the festival's own.** Life gives the day what a festival gives, win or lose.
- **Once a festival.** One contest a festival day, with one team.

## How hard it is

The model's starting numbers, for the packet's simulator to check and set:

| A careful player, with… | Wins the contest |
|---|---|
| **A fresh team, choosing by part only** | About half |
| **Choosing by part, mood and the forecast, and saving the run for the hardest event** | About two in three |
| **The same, with the city's cheer at its third level** | About nine in ten |

The clubs grow a point stronger each year after the first, so the cheer keeps mattering.

## Kept apart

The castle siege, shields and Breaks are Quest's, and stations and sorties Cyberpunk's (`pages/combat.md`, "Keep them apart").
The contest has none of them: a part for each event, a run handed on, and the crowd's cheer.

## The words

The game's own labels: the parts' names, *Hand-off*, *Cheer*, *Forecast*, *Ribbon*. What the clubs and the crowd say is the
story's (`fair/<id>/contest/<n>`, a `lane:story` piece), and until it's written, the scores say it.

## Cheap to change

| To change | Where, once it's built |
|---|---|
| An event's base, the lean's bonus and the mood's | `CONTEST.score` in `packages/rules` |
| The hand-off's step and its most | `CONTEST.handoff` |
| Your cheer, and the clubs' range and yearly step | `CONTEST.cheer`, `CONTEST.clubs` |
| How many events win it | `CONTEST.wins` |
