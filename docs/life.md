# Life in town

## The shared calendar

The household saves the original choice together with the agreement and day. Changing the day moves that one reservation. Another booking, a festival or a promised outing keeps its day. The ceremony grants the final tier once. Shared Life checks the actual invitation separately from the activity. See `apps/web/src/relationship.test.ts` and the shared contracts in Platform.

## The short answer

The date at the top opens today's page. Tap a lead, walk to the marked spot and speak to her. The map shows her current quarter. Another part of the day can put her somewhere else.

The first week can open before there is anyone to pin. Find her today returns to the street, with the first meeting in reach. The morning list folds on touch. The people and doors keep their positions while it closes so the same person is under your thumb when you lift it.

## A visit

Life sets the time and the cast. The walk uses the same area and spot as her page. Tap her name to see what she's doing and a tell from the pack. Life checks the visit again when you spend it. If the visit takes you to a place, the result stays open until you tap to continue. Two visits fit before lunch and two after. Supper seats four. An invitation for the evening belongs to the two people involved.

## The desk

One matter per ordinary day. The same file stays on the desk until the day ends. Its two answers are both good: each opens a door for one of the city's projects, or pleases a quarter. Nothing on it pays bond points. A finished project's sign stands in its quarter, and what it changes is on [running the city](city.md).

## Days out

The calendar header uses the count and label from `calendar/year` (`games/farm/hub.md`). Each named day can supply seven stalls and a dusk activity in `fair/<id>`. Take the day for a festival and Life keeps it through dusk. A friendly contest counts as a stop even when a throw goes wide. Finish the shared act and return to the evening. A missing authored scene uses the same piece from the stand-in layer.

## Dates

The five shared looks group eligible activities. The visit and evening panels use Life's ordering and reviewed labels. Choose an activity within its group. Pressing the same group again keeps that choice. Keep the selected activity number through confirmation, save and reload. The activity's optional `dateLook` selects its picture independently of its kind. Never infer it from a number, a job or a position in the list. Start early opens the same picker as the evening. Back leaves the visit open. If confirmation fails, keep the visit open and show the reason. Only an explicit answer counts the date. Either answer counts once. Only a mutual stay carries the same participant and activity into the morning. Life checks the chosen number again before spending the rest of the day. A missing exact splash uses the shared portrait fallback. Other people in the scene keep their seasonal look. The street requests the seasonal walk sheet before loading an expression. The shared controls play table, walk, contest, dance, quiet, hands and night out. Start on her shift to spend the second part together too. Life owns the invitation, her decision, the night and the next morning.

## A home together

After five dates, visit her or open Home in the menu. Read her question from `heroine/<id>/true-love`. A later answer leaves the day open. When both agree, choose a free day together. The date belongs to the pair. A missed day can be moved. The streets and other plans keep their own hours.

The question and ceremony form one scene in the pack. Keep the day and choice in the save between them so the journal gets one complete entry. Only the scene's award grants marriage. From then on the house has a key for her, her work continues, and `ending` opens immediately. Play it from home and read it again in the journal. Her later visits use `after/<n>`. No other relationship changes. The evening invitation and morning still belong to Life.

See `pages/bonds.md` and `pages/index.md`.

## Bonds in the Farm

> **Built** in [#410](https://github.com/luismlorenzana/uma-farm/issues/410), from the second round of [the pillars](pillars.md).
> Life's shared road (her tiers, her scenes, dates and their nights, the wedding's grant) is uma-platform's: its definition is
> `docs/life/definition.md` there, never copied here. This is every way the Farm itself touches a bond, its number, and the test
> that holds it. From the canon's `pages/bonds.md`, `pages/duality.md`, `games/farm/power.md` ("Spark") and
> `games/farm/player.md` ("Never a trade").

| Way | What it does | Its number | Held by |
|---|---|---|---|
| **Time together fills her Spark** | The Farm's own table over Life's: food from the farms carries real colour | A talk 10, a meal **25**, supper **30**, a festival **30**, an evening out 25; her Ember night to full ([below](#the-farms-own-spark-pace)) | `spark.test.ts` |
| **A night spends it** | Each fight she's in draws on her Spark, never below her base | A fight 2, a boss 10, a Duo Bloom 20 (the battle spec's HR28) | `module.test.ts`, `op.test.ts` |
| **Her bond in a fight** | Four perks, lit by her tier, on a night, alone and on both of an op's fronts | Friend, Trusted, Dating, True Love (HR27) | `module.test.ts`, `op.test.ts` |
| **Her project** | What she wants to make or own comes to the mayor's desk: a door, a vote, the work, a ribbon; once open she works it, and rests from it one day a week ([she works her own project](city.md#she-works-her-own-project)). It never pays a bond | Friend or closer, one at a time, never twice ([running the city](city.md#projects)) | `city.test.ts` ("her project") |
| **The wedding at home, and her room** | She chooses the day; once married she moves in, chooses a room's side, and is in it on her side of the day | One room each, east or west ([running the city](city.md#your-house)) | `relationship.test.ts`, `week.test.ts` |
| **An evening's shift together** | You work it with her and eat after: Life's supper evening with her, and the budget's pay | Supper's 30, +6 the budget, +1 the quarter's standing ([gathering](city.md#gathering)) | `upkeep.test.ts` (web) |
| **The café's garden menu** | A meal with her (a meal visit or a supper evening) when the gardens have grown enough: Life's meal, and a supper more down with you that night | 2 of the gardens' crop; +1 supper ([gathering](city.md#gathering)) | `upkeep.test.ts` (web), `module.test.ts` ("the garden menu") |
| **Lantern night's evening** | An evening with her on the winter festival's night (out, a date or supper) | Her Spark to full, as her Ember night does ([lantern night](city.md#lantern-night)) | `lantern.test.ts` |
| **The festival contests** | Five of one team take an event each; each has a moment of it for Life to talk about. No Spark spent | One moment each ([the contests](contests.md)) | `contest.test.ts` (web) |
| **The Lost come home** | A team's `lost` chapter brings home somebody the Hollow took: Life hears it as a moment by whoever fought ([the night](night.md#lost-things-and-the-lost)) | One moment, once a team; the market's sign for 7 days | `lost.test.ts` |
| **Moments of the night** | What happened down there, for breakfast: Life turns each into talk | One a fight she was in (HR28) | `module.test.ts` |
| **Never a trade** | No favour of the office fills a bond or buys a yes: the desk, the council, the ribbons and the stores never touch one | Nothing, by rule | `city.test.ts` |

`bonds.test.ts` holds this table's numbers to the code.

**At home:** a married woman is in her room on her side of the day, found there for an ordinary visit, and after supper one of
the table can take the guest room ([#392](https://github.com/luismlorenzana/uma-farm/issues/392), on uma-life 5.9's placement;
[your house](city.md#your-house)). Held by `home.test.ts`.

## The Farm's own

From [the pillars review](pillars.md). Each packet sets its numbers here, in the same pull request as its code. Gathering them
all on this page, with the test that holds each, is [#410](https://github.com/luismlorenzana/uma-farm/issues/410).

### The Farm's own Spark pace

> **Built** in [#377](https://github.com/luismlorenzana/uma-farm/issues/377), with uma-life's `tuneLife` (5.5.0 and later; uma-platform
> [#460](https://github.com/luismlorenzana/uma-platform/issues/460)): `FARM_TUNING` in `packages/rules/world/spark.ts`, passed to `tuneLife` in `apps/web/src/days/projects.ts`, held by
> `apps/web/src/days/spark.test.ts`. From the canon's `games/farm/power.md` ("Spark"), `games/farm/hub.md` (what's grown at home
> carries real colour), `pages/duality.md` ("The romance bar") and the battle spec's HR28.

Spark used to fill by Life's one table, the same in all three games. The night spends it: 2 a fight, 10 a boss, 20 a Duo Bloom, so
22 a night with a boss (HR28). The Farm's own table says what a day with her gives back. Food from the farms carries real colour,
so a meal and a supper are worth more, and a festival is all colour:

| | Life's shared table | The Farm |
|---|---|---|
| **Her Ember night** | To full | To full |
| **A talk** | 10 | 10 |
| **A meal** | 20 | **25** |
| **Supper at the long table** | 25 | **30** |
| **A festival** | 25 | **30** |
| **An evening out** | 25 | 25 |

- **The pace it makes,** two weeks of nights with the same five (`spark.test.ts`): somebody who goes down every night, spends the
  day's four visits on meals with them in turn and has supper with four of them, never sees any of them fall to 50, so Dating's
  lift stays lit. Somebody who goes down every night and never sees them by day finds their Spark under 25 by the fourth night;
  it never goes below her base (`pages/duality.md`). An evening together sets her back to full, whatever the nights took.
- **What's left to others:** a meal from the café's garden menu sends a supper more down with you that night, and a shift is
  worked together ([gathering](city.md#gathering), [#367](https://github.com/luismlorenzana/uma-farm/issues/367)). The festival contests cost no Spark ([the contests](contests.md)), and the office never fills it
  ([running the city](city.md)).

## Sources

- Canon in `pages/duality.md`, `games/farm/player.md` and `games/farm/hub.md`.
- [The walk](world.md) and [the opening](story.md). Shared day rules in `docs/life/definition.md` and content contracts in `packages/stand-in-story/docs/pieces.md` in uma-platform.
