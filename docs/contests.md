# The festival contests

> **Status: 30 December 2026. Built** in [#371](https://github.com/luismlorenzana/uma-farm/issues/371), from
> [the pillars, reviewed](pillars.md): the rules in `packages/rules/contest`, the save in `apps/web/src/days/projects.ts`
> (`life/contest`) and the rpg module (`rpg/prize`), and the screen in `apps/web/src/days/Contest.tsx`. The Farm's bigger mode has
> two halves (the canon's `games/farm/index.md`, "Four pillars"): [a city's op](op.md), and the festival contests. From the canon's
> `pages/duality.md` ("Festivals": a whole day, with one woman, her five or alone, and dusk together), `games/farm/hub.md` (the
> year's festivals), `games/farm/power.md` (her part comes from who she is; no Bloom in daylight) and `pages/combat.md` ("Keep them
> apart"). Where this page and the canon differ, the canon wins. A festival day is otherwise Life's: seven stalls and a dusk. With
> one woman, or alone, or with a team before its party chat, the first stall is the friendly hoop toss it always was.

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
| **Its lean** | One of the five parts (`games/farm/power.md`, "Her part in a fight"), said by day as a knack: **strength** (Striker), **holding on** (Guard), **aim** (Blaster), **keeping going** (Support), **misdirection** (Trickster). Every team has all five, so the dealt order has **one knack twice and one not at all**: where your matches go is the choice. It's dealt from the festival, its day and the save |
| **Your score** | 2, and 2 more if her knack is the event's, and her day, and the hand-off, and the cheer |
| **Her day** | Life's mood for her today: fired-up or sunny, 1 more; worn out, 1 less (`pages/duality.md`, her mood). It's read from how she's behaving, as on her page, plainer the better you know her |
| **The hand-off** | 1 more for each event your team has won in a row just before this one, up to 3. Passing the light is the Farm's signature (`pages/combat.md`), and the hand-off is its daylight rhyme: no colour, no Bloom, just the five handing on a good run |
| **The cheer** | Once a contest, your own: 2 more on one event, chosen before it starts. The city's projects make it louder: 3 and 4 at their first two levels, and at the third you have a second, quieter cheer of 1 ([running the city](city.md#what-a-finished-project-changes)). You open the festival and judge nothing; the cheer is from the crowd and you |
| **The other side's score** | Each club's score for the event, dealt from 2 to 6. You see the better of the two before you choose, as a forecast: nothing's hidden and nothing's rolled after you choose |
| **Who wins it** | Your score beats the better club's. A tie wins nothing, and breaks the run |

**You seat the five before the first event,** everybody once: the screen starts with each event's knack matched where it can be,
and you tap one of the five, then an event, to swap. Then **Start** plays it out, with each woman's score and theirs, a tick for
each event won, and the hand-off as it builds. A city's cheer, a mood and the forecast are all on the screen before you start.
The result stays up until you take the prize or go on to the stalls, and coming back to it (a reload, say) shows what it came to.
The phone playthrough plays one: the team to the next festival, the five seated as the screen suggests, a cheer, and on to the
stalls (`contest` in `apps/web/scripts/check-play.mjs`, [#382](https://github.com/luismlorenzana/uma-farm/issues/382)).

## Winning and losing

| | What happens |
|---|---|
| **Three events or more** | The contest's yours. The prize is a keepsake: the next one you haven't got, made at once, as the workbench makes it, with no week's wait (the battle spec, HR26). With all twelve, the prize is the ribbon and the glory. Every quarter's standing goes up 1 ([standing](city.md#standing)) |
| **Fewer** | Everyone gets a ribbon. Nothing's lost, and the day goes on to dusk (`pages/combat.md`: losing never takes anything) |
| **Either way** | Each of the five has a moment of it (`contest-won` or `contest`, by her), for Life to talk about over breakfast. The contest is the festival's contest stall, so two stalls are left before dusk |

- **It costs no Spark.** It isn't a fight, so no bar drains (`pages/duality.md`, the romance bar).
- **It fills no bond beyond the festival's own.** Life gives the day what a festival gives, win or lose.
- **Once a festival.** One contest a festival day, with one team.

## How hard it is

600 contests for each kind of player, every one a different festival day with its five in mixed moods
(`packages/rules/contest/contest.test.ts`, which fails if these drift):

| Who | Wins the contest |
|---|---|
| **Seats each event's knack where it can, cheers the first, and reads nothing else** | 38% |
| **Plans: every seating and every cheer, with the forecast and the moods** | 65% |
| **The same, with the city's cheer at its first level** | 70% |
| **At its second level** | 73% |
| **At its third, with a second cheer** | 90% |

The clubs grow a point stronger each year after the first, so the city's cheer keeps mattering.

## Kept apart

The castle siege, shields and Breaks are Quest's, and stations and sorties Cyberpunk's (`pages/combat.md`, "Keep them apart").
The contest has none of them: a part for each event, a run handed on, and the crowd's cheer.

## The words

The game's own labels: the parts' names, *Hand-off*, *Cheer*, *Forecast*, *Ribbon*. What the clubs and the crowd say is the
story's (`fair/<id>/contest/<n>`, a `lane:story` piece), and until it's written, the scores say it.

## Cheap to change

| To change | Where |
|---|---|
| How many events, and how many win it | `CONTEST.events`, `CONTEST.wins` in `packages/rules/contest/index.ts` |
| An event's base, the knack's bonus and the mood's | `CONTEST.score` |
| The hand-off's step and its most | `CONTEST.handoff` |
| Your cheer, and the second one | `CONTEST.cheer`, `CONTEST.second`, and how the city's levels add up in `cheersOf` |
| The clubs' range and yearly step | `CONTEST.clubs` |
| Which festivals have one, and the stall it stands in for | `contestToday` and `CONTEST_STALL` in `apps/web/src/days/projects.ts` |
