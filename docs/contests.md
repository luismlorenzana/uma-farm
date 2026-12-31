# The festival contests

> **Status: 31 December 2026. Built** in [#371](https://github.com/luismlorenzana/uma-farm/issues/371), from
> [the pillars, reviewed](pillars.md): the rules in `packages/rules/contest`, the save in `apps/web/src/days/projects.ts`
> (`life/contest`) and the rpg module (`prized`, hearing `farm/prize`), and the screen in `apps/web/src/days/Contest.tsx`. **The
> screen and the save agree** since [#463](https://github.com/luismlorenzana/uma-farm/issues/463): one cheer for both, the board
> the save kept, and the prize made with the win. The Farm's bigger mode has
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
| **Which festivals** | Every festival day but the winter one, which only asks that people remember a loss (`games/farm/hub.md`, on the winter festival). So three big ones and the smaller ones the pack's calendar has, the smaller days the save keeps in winter included. The winter one is lantern night: the year's own winter festival, by its id (`isLanternNight`), never the season |
| **When in the day** | The morning: it's the festival's first stop, before any stall. It counts as Life's contest stall (`life/stop`, `CONTEST_STALL`), so of Life's four stops among its seven stalls three are left, and dusk follows as it does now. Nothing in the canon fixes the hour, and the phone playthrough plays it so |
| **Your team** | One team whose party chat you've had, chosen as you go: going "with her five" (`pages/duality.md`). With none, the hoop toss stays as it is |
| **The other side** | Two of the quarters' clubs, dealt from the festival's day and the save's seed. They're townsfolk, not Heroines: the pack's `club/<quarter>` names them, and until it does, the quarter's name does |

## An event

| | |
|---|---|
| **Its lean** | One of the five parts (`games/farm/power.md`, "Her part in a fight"), said by day as a knack: **strength** (Striker), **holding on** (Guard), **aim** (Blaster), **keeping going** (Support), **misdirection** (Trickster). Every team has all five, so the dealt order has **one knack twice and one not at all**: where your matches go is the choice. It's dealt from the festival, its day and the save |
| **Your score** | 2, and 2 more if her knack is the event's, and her day, and the hand-off, and the cheer |
| **Her day** | Life's mood for her today: fired-up or sunny, 1 more; worn out, 1 less (`pages/duality.md`, her mood). It's read from how she's behaving, as on her page, plainer the better you know her: to a Friend or closer, her mood in its own word (sunny, fired up, worn out, miles away, restless, soft); to anybody you know less, only *seems bright* (fired up) or *seems tired* (worn out), and nothing on a milder day (`dayRead`) |
| **The hand-off** | 1 more for each event your team has won in a row just before this one, up to 3. Passing the light is the Farm's signature (`pages/combat.md`), and the hand-off is its daylight rhyme: no colour, no Bloom, just the five handing on a good run |
| **The cheer** | Once a contest, your own: 2 more on one event, chosen before it starts. The city's projects make it louder: 3 and 4 at their first two levels, and at the third you have a second, quieter cheer of 1 ([running the city](city.md#what-a-finished-project-changes)). You open the festival and judge nothing; the cheer is from the crowd and you |
| **The other side's score** | Each club's score for the event, dealt from 2 to 6. You see the better of the two before you choose, as a forecast: nothing's hidden and nothing's rolled after you choose |
| **Who wins it** | Your score beats the better club's. A tie wins nothing, and breaks the run |

**You seat the five before the first event,** everybody once: the screen starts with each event's knack matched where it can be,
and you tap one of the five, then an event, to swap. Then **Start** plays it out, with each woman's score and theirs, a tick for
each event won, and the hand-off as it builds. A city's cheer, a mood and the forecast are all on the screen before you start:
each **Cheer** button says what it would add, 2 to 4 for the loud one and 1 for the city's second.

- **One contest, the save's.** The screen asks the rules for the cheer the city may give today (`cityCheer`: its level, or none
  while the budget's short), the same question the save asks. So it never offers a second cheer the save would refuse, and what
  Start shows is the board the save kept (`contests[day]`: the leans, the clubs and every event as played).
- **Coming back to it** (a reload, say) shows that same board, until you go on to the stalls.
- **Her part is her own.** The screen reads each woman's part from the pack's sheet, as a fight reads her heroes'. The engine gives
  the rules no pack to read, and a team can share a part (the stand-in pack's teams do), so the rules hold only that each seat's
  part is one of the five.
The phone playthrough plays one: the team to the next festival, the five seated as the screen suggests, a cheer, and on to the
stalls (`contest` in `apps/web/scripts/check-play.mjs`, [#382](https://github.com/luismlorenzana/uma-farm/issues/382)).

## Winning and losing

| | What happens |
|---|---|
| **Three events or more** | The contest's yours. The prize is a keepsake: the next one you haven't got, made at once, as the workbench makes it, with no week's wait (the battle spec, HR26). It's made with the win, in the same command: the save hears `farm/prize` and the rpg module makes it (`prized`), so there's nothing to take and nothing a reload can lose. With all twelve, the prize is the ribbon and the glory. Every quarter's standing goes up 1 ([standing](city.md#standing)) |
| **Fewer** | Everyone gets a ribbon: the words say so, and there's no ribbon to keep. Nothing's lost, and the day goes on to dusk (`pages/combat.md`: losing never takes anything) |
| **Either way** | Each of the five has a moment of it (`contest-won` or `contest`, by her), for Life to talk about over breakfast. The contest is the festival's contest stall, its first stop, so three stalls are left before dusk |

- **It costs no Spark.** It isn't a fight, so no bar drains (`pages/duality.md`, the romance bar).
- **It fills no bond beyond the festival's own.** Life gives the day what a festival gives, win or lose.
- **Once a festival.** One contest a festival day, with one team.

## How hard it is

600 contests for each kind of player, every one a different festival day with its five in mixed moods
(`packages/rules/contest/contest.test.ts`, which holds every row within 4 points and fails if one drifts further):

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

The game's own labels: the parts' names as knacks, *Hand-off*, *Cheer*, *Forecast*, and *Everyone gets a ribbon*. What the clubs
and the crowd say is the story's: the screen reads `fair/<id>/contest/<n>`, a `line` for each event by its number from 1, and shows
it under the event once it's played. Until it's written (a `lane:story` piece), the scores say it.

## Cheap to change

| To change | Where |
|---|---|
| How many events, and how many win it | `CONTEST.events`, `CONTEST.wins` in `packages/rules/contest/index.ts` |
| An event's base, the knack's bonus and the mood's | `CONTEST.score` |
| The hand-off's step and its most | `CONTEST.handoff` |
| Your cheer, and the second one | `CONTEST.cheer`, `CONTEST.second`, and how the city's levels add up in `cheersOf` |
| The clubs' range and yearly step | `CONTEST.clubs` |
| Which festivals have one, and the stall it stands in for | `contestToday`, `isLanternNight` and `CONTEST_STALL` in `apps/web/src/days/projects.ts` |
| The city's cheer today | `cityCheer` in `packages/rules/contest/index.ts` |
| How plainly her day reads, by bond | `dayRead` in `apps/web/src/days/Contest.tsx` |
