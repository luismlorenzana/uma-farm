# Running the city

> **Status: 30 December 2026. M4** ([the pillars, reviewed](pillars.md)): the place you run, made into a game. **Built:**
> standing, projects (public works and hers), the four steps and the six effects, in
> [#369](https://github.com/luismlorenzana/uma-farm/issues/369), and the council, in
> [#370](https://github.com/luismlorenzana/uma-farm/issues/370): the rules in `packages/rules/world/city.ts`, the save in
> `apps/web/src/days/projects.ts`, the desk in `apps/web/src/days/Town.tsx`, a ribbon in the street in `apps/web/src/city/City.tsx`,
> and the effects on the night in `packages/rules/battle/module.ts` and `night.ts`; what the night and the road bring home, in
> [#373](https://github.com/luismlorenzana/uma-farm/issues/373); and your house's rooms, in
> [#376](https://github.com/luismlorenzana/uma-farm/issues/376); the city's upkeep, in
> [#366](https://github.com/luismlorenzana/uma-farm/issues/366); and its gathering, in
> [#367](https://github.com/luismlorenzana/uma-farm/issues/367). From the canon's `games/farm/player.md` (the chair, the council, the
> city's projects and the house), `games/farm/hub.md` (the quarters and the year), `games/farm/homes.md` (the bases and what
> comes home) and `games/farm/index.md` (the four pillars, and what feeds what). Where this page and the canon differ, the
> canon wins. **Upkeep and gathering** (the city on power, lantern fuel and the budget, and a modern way of getting them) come
> from uma-platform [#461](https://github.com/luismlorenzana/uma-platform/issues/461)'s research, as the Farm's packets
> [#366](https://github.com/luismlorenzana/uma-farm/issues/366) and [#367](https://github.com/luismlorenzana/uma-farm/issues/367):
> the upkeep is [below](#upkeep-power-lantern-fuel-and-the-budget), and so is [the gathering](#gathering). From the review's second round,
> [lantern night](#lantern-night), [the green belt's agreements](#the-green-belts-agreements) and
> [the radio's interview](#the-radios-interview) are built ([#407](https://github.com/luismlorenzana/uma-farm/issues/407),
> [#408](https://github.com/luismlorenzana/uma-farm/issues/408), [#409](https://github.com/luismlorenzana/uma-farm/issues/409)).
> **M5** ([the four pillars, whole](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/pillars.md), the owner's
> word of 31 December): [the city's facilities](#facilities), from calls A1 and A2, in
> [#477](https://github.com/luismlorenzana/uma-farm/issues/477).

## The short answer

- **You're the mayor.** By day you run the city from your desk: one matter a day, with two good answers.
- **Every answer opens a door for a project** and pleases a quarter. A project is what the city builds: each quarter's public
  works, and **her project**, what one of the women wants to make or own.
- **A project takes four steps:** a door you open at the desk, a budget line the council votes, a few days of work, and a ribbon
  you cut.
- **Every finished project changes something you use:** more suppers to carry down, lamps that give more Light, shortcuts by
  night, keepsakes sooner, another camp, a cheer at the festival contests.
- **The council sits once a week.** Each quarter has a seat, and a seat votes by how its quarter feels about your work.
- **The night and the road come home:** a street cleared by night gets its colour back by day, each base's business sends
  something home, and each city has a day when its people come to visit.
- **Every open project is a facility.** Her own project she keeps herself; a public work waits until the mayor asks a woman to look
  after it, and from Friend on she says yes. Only an active facility gives its effect, and a public work draws power to run.
- **Your house fills as you marry:** a room upstairs for each woman who moves in.
- **The city runs on power, lamp fuel and the budget,** settled each day by a dial on your desk, and gathered the modern way:
  rooftop gardens for the café's menu, the women's shops, a market you can read a week ahead, trade runs by train, an evening's
  shift with her, and what the Hollow gives back.
- **Never a trade.** The office never fills a bond and never buys a yes. A project pays the city, never her heart
  (`games/farm/player.md`, "The city's projects").

## Standing

Each quarter has a **standing**, from 0 to 10: how it feels about the mayor's work. It starts at 3. The desk and the council show
it as five pips, half a pip a point. The street never shows a number.

| What | Standing |
|---|---|
| **Siding with a quarter at the desk:** a small matter, or her project's "where it's needed" or "where she wants it" | +1 to the quarter you chose |
| **Opening a public work's door** | Nothing yet: its quarter's glad when it's finished |
| **A project finished** | +1 to its quarter |
| **A street cleared by night** ([below](#the-night-and-the-road-come-home)) | +1 to the quarter it mirrors, once a week each. The quarter's glad and doesn't know why |
| **Leaning on a seat** at the council | −2 to that seat's quarter |

**It never falls by itself.** Being away costs nothing (`pages/duality.md`, "The shape of a day"), and no quarter sulks.

## Projects

| | Public works | Her project |
|---|---|---|
| **What** | What a quarter needs: three in each, one after another, so fifteen in all | What one of the women wants to make or own: a shop, a studio, a workshop, a show, a team (`games/farm/player.md`) |
| **Who brings it** | The quarters, in turn: the lowest standing first, then the order of `QUARTERS` | She does, once she's your Friend or closer. One waits at a time: whoever's closest to you and hasn't brought hers yet |
| **Its words** | The pack's name for it, `place/works/<quarter>/<n>`, or the game's plain labels (`WORKS` in `projects.ts`). Its two ways are always the game's words | The pack's name, `place/<her>-project`, or her kind in plain words. **Its kind is dealt from her id**, the same every time, until the pack carries hers ([why](#her-projects-kind)) |
| **How many at once** | Three at most that aren't open yet | Never turned away, and never counted in the three |
| **Its sign** | At its quarter's site, as the desk's sign is today | At a site in her own quarter, with her name on it. Her name on the door, her work, her say |

### The four steps

1. **A door, at the desk.** The day's matter is the oldest project waiting for its door. Its two answers are two good ways to
   open it, and either moves it on.
   - **Public works:** the two ways decide what it changes once it's finished: each way gives its own effect
     ([below](#what-a-finished-project-changes)). Both please its quarter.
   - **Her project:** where she wants it, which pleases her quarter, or where it's needed, which pleases the quarter with the
     lowest standing. It stands in her quarter either way.
   - **Nothing waiting:** a small matter. Two quarters want the same thing, and you side with one (+1). Its words are the game's:
     the two quarters' names.
2. **A budget line, at the council.** The next sitting votes it ([the council](#the-council)). It waits until it passes.
3. **The work.** Public works of the first, second and third rank take 2, 3 and 4 days after the vote; her project takes 3.
4. **The ribbon.** Its quarter then has a ribbon to cut, when you walk through it or from the desk. Cut it and the project's
   open: its sign stands for good, its effect starts, and its quarter's standing goes up 2. Her project's sign has her name on
   it. **The ribbon draws on the budget:** public works of the first, second and third rank 8, 16 and 24, her project 12
   ([gathering](#gathering)). Short of that, it waits until the budget can pay.

**Each project asks the council for a standing:** public works of the first rank 3, the second 5 and the third 7; her project 4.
Opening a door pays no standing, because a door comes nearly every day and its quarter would be glad of you before anything stood
there: with it, standing filled every quarter by the fourth week and the council never said no ([the council's pace](#the-councils-pace)).

**It never costs a visit or a part of the day,** like the desk before it. It never pays bond points, and no tier waits on it.

**The day's matter is settled when the day begins** (or, on a save's first day, when you first open the desk), so the same file
stays on the desk all day, and the one you answered stays there afterwards.

**The pace,** played by somebody who answers every day and cuts every ribbon the day it's ready, with every budget line passing
(`city.test.ts`, "a season at the desk"): the first three public works open on day 10, all five first ranks by day 17, the first
third rank on day 33, and all fifteen by day 47, about a season and a half. The council holds some back a week
([its pace](#the-councils-pace)). Her projects come on top, one at a time.

### She works her own project

> **Built** in [#441](https://github.com/luismlorenzana/uma-farm/issues/441), on uma-life 5.11's `life/workplace` (uma-platform
> [#500](https://github.com/luismlorenzana/uma-platform/issues/500)). From the canon's `games/farm/player.md` ("The city's projects":
> her name on the door, her work, her say) and uma-platform's place research (the women run the place, a tired one resting).
> `projectsSpot` and `placedAtWork` in `apps/web/src/days/projects.ts`; `restDay`, `weekdayOf` and `resting` in
> `packages/rules/world/upkeep.ts`. Held by `workplace.test.ts` and `upkeep.test.ts`.

- **Where:** each quarter has a workplace on Life's map for the women's own projects (`<quarter>-projects`, named by the pack's
  `place/<quarter>-projects`). It starts shut, so Life places nobody there; the first time a woman's own project opens in its
  quarter, it opens (`life/open`). Once her project's ribbon is cut, she works there in the part of the day she always works,
  doing her work, and a visit there is an ordinary one. Her page's job names it.
- **Always in reach:** the city's places draw only their own spots, so anybody Life places at a spot a place doesn't draw, such
  as a workplace of the game's own, stands at that place's next free spot (`standing` in `packages/rules/world/index.ts`).
- **Her rest day:** one day of her own in the week, by Life's weekday (day 1 is the week's first). She's off that day and works
  the other six, and the stores' shops take nothing on a day every keeper rests: the same day, by construction.
- **At home first:** a married woman's side of the day at home still wins ([your house](#your-house)); she works her project the
  other side.
- **Older saves:** a project opened before is passed on the next morning.

### Her project's kind

The game deals her project's kind from her id, so it's the same every time and nothing waits on the story. Its name can come from
the pack now (`place/<her>-project`). Her own kind needs the pack to carry it beside her sheet, which is uma-platform's packs'
work: until then a name the story writes and the kind the game dealt may not match, so the name is a `lane:story` piece written
to the kind ([#380](https://github.com/luismlorenzana/uma-farm/issues/380)).

### What a finished project changes

Six effects, each with three levels. Each public work's two ways give a level of two different effects, and her project's kind
gives a level of its own, **while it's active** ([facilities](#facilities)): a public work nobody looks after, one whose keeper rests
today, and one gone dark give nothing that day. A level past the third still puts up its sign and adds its standing, and changes
nothing more.

| Effect | Level 1 · 2 · 3 | With none | What it feeds |
|---|---|---|---|
| **Suppers** | Carry 4 · 5 · 6 down | 3 (`NIGHT.supper.carried`) | The night's Light (HR5) |
| **Lamps** | A lamp gives 16 · 20 · 24 Light | 12 (`NIGHT.lamp.light`) | The night's Light (HR5) |
| **Ways** | 1 · 2 · 3 of the home crossing's streets start each night with their side door found | None | HR29: a gate or a footbridge reopened by day, a shortcut by night |
| **Bench** | A keepsake every 6 · 5 · 4 days | 7 (`NUMBERS.make`) | Keepsakes (HR26) |
| **Camp** | Camp at 2 · 3 lamps a night, one camp a lamp · and each camp gives the lantern 10 Light | 1 | Camp ([the night](night.md#camp)) |
| **Cheer** | Your cheer at a festival contest is 3 · 4 · and you have a second one of 1 | A cheer of 2 | [The festival contests](contests.md) |

**Each quarter's public works,** by rank, give one of two effects, as you choose at the desk:

| Quarter | First rank | Second rank | Third rank |
|---|---|---|---|
| `market` | Suppers · Camp | Camp · Cheer | Suppers · Bench |
| `hill` | Lamps · Ways | Ways · Cheer | Lamps · Camp |
| `river` | Ways · Suppers | Suppers · Lamps | Ways · Cheer |
| `works` | Bench · Lamps | Bench · Camp | Lamps · Ways |
| `shore` | Cheer · Camp | Cheer · Suppers | Bench · Cheer |

**Her project's kind** gives one level: a kitchen, suppers; a clinic, lamps; a garden, ways; a workshop, the bench; a shop, camp;
a studio, a show or a team, the cheer.

## Facilities

> **Built** in [#477](https://github.com/luismlorenzana/uma-farm/issues/477), from calls A1 ("posts in every base") and A2 ("a staffed
> facility draws its store") of uma-platform's `docs/ecosystem/pillars.md`, and the canon's `games/farm/player.md` ("The city's
> projects": never your employee; her name on the door, her work, her say). The rules and their numbers are `FACILITY`, `lookAfter`,
> `thank`, `lightUp`, `activeOf`, `darkOf` and `levels` in `packages/rules/world/facilities.ts`; the save is `life/look-after`,
> `life/thank` and the day's end in `apps/web/src/days/projects.ts`; the desk's list is `Facilities` in `apps/web/src/days/Town.tsx`,
> and her page's City tab is `apps/web/src/city/HerCity.tsx`. Held by `facilities.test.ts` (the rules) and
> `apps/web/src/days/facilities.test.ts` (the real game's modules, from a new save).

Every open project is a **facility**: each public work once its ribbon's cut, and each woman's own project. The city has always given
their effects; now somebody has to keep them running.

| | The rule |
|---|---|
| **Her own project** | She keeps it herself: it's active on every day she works it, and idle on her rest day of the week ([she works her own project](#she-works-her-own-project)). Nobody else is asked to keep it: her name on the door, her work, her say. **It runs on her own takings and draws no power** ([why](#why-her-own-project-draws-no-power)) |
| **A public work** | Needs somebody to look after it, and the mayor **asks, never orders**. From her page (its City tab) or the desk |
| **Who says yes** | A woman at **Friend or closer**, near her project: a public work in her project's quarter, or with no project yet, in her own quarter (Life's area for her). Before Friend she says not yet, and nothing follows |
| **How many** | One woman to a public work, and one public work to a woman. **Her own project keeps running** beside it |
| **Her days** | She starts **the next morning**, works **three days**, rests **the fourth**, and starts again (`FACILITY.on`, `FACILITY.off`), counted from her first day. Her rest day is the public work's idle day |
| **Power** | At each day's end, every public work on duty the next day **draws 1 power** (`FACILITY.draw`), before the dial settles the stores ([upkeep](#upkeep-power-lantern-fuel-and-the-budget)). A quiet day's end is a day's end too |
| **Dark** | What the grid can't pay at the day's end goes **dark** the next day: no effect, and no tower in the city's defence. They're paid in the order they opened, so the latest go dark first. Paid at a later day's end, it lights again. The desk says which are dark |
| **Active** | Kept, on duty today, and its power paid at the day's end before. **Only an active facility gives its effect** ([what a finished project changes](#what-a-finished-project-changes)), and the active facilities decide the towers of the city's defence (the tower defence, [#478](https://github.com/luismlorenzana/uma-farm/issues/478)) |
| **Thanking her** | Any day, from her page: she stops at once, and the effect goes with her that day. Nothing more is drawn |
| **Never** | A post never fills a bond or costs one, and never takes a visit or a part of the day. Saying not yet costs nothing either |

**The desk lists every facility:** its name, who looks after it, and how it stands today (open and what it draws, resting, starting
tomorrow, dark, or nobody yet), with the power the facilities will draw tonight. A public work nobody keeps offers up to two women near
it who'd say yes, the closest to you first. **Her page's City tab** shows her own project, the public work she looks after with *Thank
her*, or the public works near her that nobody keeps, to ask her about.

**Her place on Life's map doesn't move.** Life holds one workplace for a woman, her own project's; looking after a public work is a
role, not a second place to stand, so she's found where she always is.

### Why her own project draws no power

A1 has every staffed facility draw its store. Her own project is the exception, the game's call: every woman at Friend brings one, so
a project that drew power would make every bond a drain the player couldn't refuse, against the place research's first rule (every
store has a bond use, and bonds never cost the city). Her shop already pays its own way into the budget (the shops, in
[gathering](#gathering)). The player's choice is which public works to keep, and how many the grid can carry.

### How many the grid carries

The year's simulation ([gathering's pace](#gathering)) asks one more woman to look after a public work every 12 days from the twelfth
while power is at least 12, and thanks the latest at the week's look when power is under 6 (`KEEPING` in
`packages/rules/sim/place.ts`): it keeps **three at once** by midsummer, never short and never one dark. Trade runs bring 6 power
(they brought 4 before facilities), and a line more runs every 30 days as the road opens them, up to four. Keeping more is the
player's call: the grid runs down, a district dims, and the latest public work goes dark first.

## The council

The council sits in the market (`games/farm/player.md`, "The mayor's chair"). Some councillors are glad of you, and one or two
would like the chair empty again.

| | The rule |
|---|---|
| **When** | Every first day of the week from the second week on: days 8, 15, 22 and so on |
| **The seats** | Five, one for each quarter. Its councillor's name is the pack's `council/<quarter>`; until it has one, the quarter's |
| **A seat's vote** | Yes when its quarter's standing is at least the project's ask, or the project is in its own quarter |
| **The contrary two** | Two seats, chosen from the save's seed for good, need two more than the ask. Their own quarter's still a yes |
| **Passing** | Three yeses of five. A line that fails waits for the next sitting |
| **Leaning on a seat** | Once a sitting, before the vote: turn one no into a yes. It costs that seat's quarter 2 standing, a favour owed |
| **What it votes** | Every budget line waiting, the oldest first |

- **It's on the desk on its day,** and the day's page says the council sits, with a button to the desk. Each line shows how many
  of its five seats are with it, and a line that's short offers each seat that's against it to lean on. **Hear the vote** sits
  the council. It never costs a visit or a part of the day.
- **If you never open it,** it sits without you at the day's end, and votes as the seats stand, with nobody leaned on.
- **Leaning costs only when it counts:** the 2 standing are paid only if the seat you leaned on carried the line.
- **Nothing is ever voted down for good.** A line waits, and a better week passes it.

> **Built** in [#370](https://github.com/luismlorenzana/uma-farm/issues/370): `council`, `votesOn` and `contrary` in
> `packages/rules/world/city.ts`, the sitting in `apps/web/src/days/projects.ts` (`life/council`, and the day's end), the desk's
> panel in `apps/web/src/days/Town.tsx`, and the day page's button in `apps/web/src/ChapterPages.tsx`.

### The council's pace

Eight saves, played by somebody who answers every day and cuts every ribbon the day it's ready, half of them siding with the
quarter that's furthest behind and half always taking the first answer (`city.test.ts`, "the council", holds the first two rows):

| | When |
|---|---|
| **Every first rank** | Passes at its first sitting, on day 8 or 15 |
| **A second rank** | Usually at its first sitting: one save in eight had one wait a week |
| **A third rank** | The first comes to a vote on day 22; two saves in eight had one wait a week |
| **All fifteen** | By day 36 or 43 |

So the council says no now and then, to the bigger works, and leaning wins back the week for 2 standing. A player who skips the
desk on some days, or never sides with a quarter that's behind, meets it more often.

## The night and the road come home

> **Built** in [#373](https://github.com/luismlorenzana/uma-farm/issues/373): `cleared`, `colourBack`, `baseEffects` and
> `cityDayOn` in `packages/rules/world/city.ts`; `clearedStreets` in the night's report (`packages/rules/battle/night.ts`), heard
> by the save in `apps/web/src/days/projects.ts`; the bases' effects in `module.ts` (`openBases`); and the signs in
> `apps/web/src/city/City.tsx`. **Every woman freed comes home** in [#450](https://github.com/luismlorenzana/uma-farm/issues/450): the
> signs moved to `signsHere` in `apps/web/src/city/signs.ts`, each held by `City.test.tsx`.

| | What comes home | The rule |
|---|---|---|
| **A street cleared by night** | In the home crossing's region, a street whose two lost things are sent home or freed, with its lamp lit, is cleared. Its real place has its colour back the next day, said on its sign: bunting, and music from somewhere. The first street mirrors the market, the second the river, and the third the café, whose quarter is the market's | HR29; +1 standing to that quarter, once a week a quarter (`CITY.glad`). The city doesn't know why |
| **A base's business** | Once its three jobs are done (the night's page, "The base"), its business sends something home for good: a level of one effect. The bases, in the order each was first worked on, give suppers, lamps, ways, the bench and camp (`BASE_EFFECTS`) | `games/farm/homes.md`, "On the road with the teams" |
| **Each city's day** | Once its base's business is open, its city has a day a year when its people come to visit (`games/farm/hub.md`, "The year"). The market's sign says so, and that the base has a stall there; and every one of its coven women you've freed by night visits with it ([the foes](foes.md), [#422](https://github.com/luismlorenzana/uma-farm/issues/422)). Before its base's business is open the city has no day, so nobody visits and no sign goes up | Days 10 of spring, 20 of summer, 16 of autumn, 10 and 27 of winter (`CITY.days`, as days of the 120-day year), for the five cities in the pack's order. None is a festival, and no plan has to move for one |

- **The women you've freed visiting on their city's day** are on the market's sign as what the city knows: visitors home with
  their city for its day, glad to be back, one or however many there are. A woman's city is her coven's, wherever she was freed, so
  the deep's Queens visit too. The sign never says coven, rank or anything of the night: who anybody is after dark is the night's
  (the canon's `games/farm/hub.md`; [the world](world.md)). The pack names them in time
  ([#429](https://github.com/luismlorenzana/uma-farm/issues/429)); until then the game says it in its own plain words.
- **Once its node is freed,** the city's day says it's free ([the night](night.md#a-citys-arc)).
- **What each sign needs,** all on the market's sign but the colour, which is on the cleared street's own place:

  | Sign | Up when |
  |---|---|
  | Bunting, and music from somewhere | The day after its street was cleared, and only that day |
  | Somebody who was lost is home | From the day a team's Lost comes home, for 7 days (`LOST_HOME`); gone on the 8th |
  | A city's day, its base's stall | On its day, once its base's business is open |
  | Its visitors, glad to be back | On its day, once its base's business is open, with one or more of its women freed |
  | The city is free | On its day, once its base's business is open and its node is freed |

## Your house

> **Built** in [#376](https://github.com/luismlorenzana/uma-farm/issues/376): the rooms door upstairs (`packages/rules/world/house.ts`),
> `SIDES` and `homePart`, the choice (`life/room` in `apps/web/src/days/projects.ts`) and the rooms page (`Rooms` in
> `apps/web/src/city/Pages.tsx`). **Placed** in [#392](https://github.com/luismlorenzana/uma-farm/issues/392), on uma-life 5.9's
> `life/home` and `life/stayed` (uma-platform [#477](https://github.com/luismlorenzana/uma-platform/issues/477)): `placedHome` and
> `AT_HOME` in `apps/web/src/days/projects.ts`, the rooms page's knock, and `GuestRoom` in `apps/web/src/days/Town.tsx`. Held by
> `home.test.ts`.

The house is your home, your office and everybody's table (`games/farm/player.md`, "The house").

- **A room for each woman who moves in.** Upstairs, off the landing, the rooms page lists every woman at True Love. Each chooses
  which room is hers alone: the side with the **early light**, or the side with the **quiet afternoons**. She can change her mind;
  it's her room.
- **Her side of the day:** the early light's in the morning, the quiet side's in the afternoon. Once she's married, Life has her at
  home in the Lantern House then (`house-cafe` on Life's map), and if she'd have worked then, she works the other side. The page
  says whether she's in now; when she is, *Knock* is an ordinary visit, and *Make plans* is always there. A room chosen before the
  wedding places her from the morning after it.
- **A guest room,** for whoever's train is too late: after a supper, while the evening's open, one of the table may take it, and
  she's at the café first thing the next morning, then her day as usual. It's nobody's obligation, and nothing else follows from it.
- **The words** are the game's plain labels; the room's look is the pack's when it has one (`place/city-upstairs/<id>`).

## Upkeep: power, lantern fuel and the budget

> **Built** in [#366](https://github.com/luismlorenzana/uma-farm/issues/366), on uma-life's shared stores engine (`stores(config)`,
> uma-platform [#463](https://github.com/luismlorenzana/uma-platform/issues/463)) and uma-platform's research
> (`docs/ecosystem/place.md`, "The Farm"). The numbers are `UPKEEP` and `SHORT` in `packages/rules/world/upkeep.ts`; the module is
> `apps/web/src/days/upkeep.ts`; the dial and the stores are on the desk (`Upkeep` in `apps/web/src/days/Town.tsx`). How they're
> gathered, beyond the dial, is [below](#gathering).

The city asks for three things to keep running, and each one has a use by day and a use by night, as the research asks:

| Store | Starts · most | By day | By night |
|---|---|---|---|
| **Power,** the grid | 20 · 40 | Short, a district goes dark in the afternoon: its visits close until it's lit again | Short, the lamps you mended by day don't light as you come in, and you can't ride to one |
| **Lamp fuel** | 12 · 24 | Short, there's no fire at the night's lamps for camp, the moment with one of them | Short, a lamp gives half its Light |
| **The budget** | 30 · 90 | Short, the festival is smaller: the contest has no city's cheer | Short, the café can't pack supper |

**The budget's dial** settles all three on Life's new day, set once and changed whenever you like on the desk. It never spends a
visit or a part of the day, and nothing moves while the game is closed:

| Dial | Power | Lamp fuel | Budget | When |
|---|---|---|---|---|
| **Steady** (where a game starts) | −1 | −1 | +2 | The city as it runs |
| **Save** | −2 | −2 | +5 | Putting money by while the grid and the lamps run down |
| **Stock up** | +2 | +2 | −4 | Buying power and fuel before an op, or after a shortfall |

**A shortfall, a step at a time** (the engine counts the days a store came up short; paid again, it's gone, and it never ends
the game or touches a bond):

- **Power:** the quarter with the lowest standing goes dark the first day short, and one more every two days after, two at most
  (`SHORT.dim`). The desk says which.
- **Lamp fuel and the budget:** their effects hold from the first day short until the store is paid again.

**Before a city's op,** the trip shows the city's readiness beside the op's chapter (`readiness`): power 10, lamp fuel 6 and the
budget 10, each ticked or not. Each one kept up adds 10 to the op's one Light, so a city ready on all three starts its op on 110
rather than 80 ([the op](op.md)).

**The pace** (`upkeep.test.ts`, a year on uma-life's own settling):

| Who | What happens |
|---|---|
| **Turns the dial once a week by what's low** (stock up under 8 power or fuel, save under 12 budget, else steady), and gathers nothing | Never short of anything; the lowest power reaches is 15, fuel 7 and the budget 12; nothing sits at its cap |
| **Never touches the dial** | Short of lamp fuel from the thirteenth day and of power from the twenty-first, a step at a time; the budget only grows. The city goes on, dimmer |

## Gathering

> **Built** in [#367](https://github.com/luismlorenzana/uma-farm/issues/367), on the same shared stores engine, from uma-platform's
> research (`docs/ecosystem/place.md`, "The Farm") and the canon's `games/farm/index.md` (the place you run). The numbers are
> `UPKEEP.sources`, `UPKEEP.runs` and `GATHER` in `packages/rules/world/upkeep.ts`; `farmStores` there puts the Farm's own
> gathering on the engine. The desk gathers, sets the gardens up and keeps the market; a platform sends a trade run; a quarter
> offers an evening's shift (`apps/web/src/city/City.tsx`).

**What the city's other rules pay or bring** reaches the stores in the same command, as one event (`farm/stores`): the rule that
sends it checks first, so nothing is ever paid twice or half.

| Way | What you do | What it brings | Its rule |
|---|---|---|---|
| **Rooftop gardens and the city farm** | Set them up once at the desk, for 12 from the budget | 2 a day, to 6 waiting, sold through the café into the budget when you gather | **Until it's sold, what they grew is the café's garden menu:** a meal with her (a meal visit or a supper evening, Life's own, with its bond) eats 2 of it and sends **a supper more down with you that night**, packed or not. Once a day. Gather it, or eat it with her |
| **The women's shops** | Open with the first of their projects, when you cut its ribbon | 2 for the budget a day, to 6 waiting | Each keeper works her own project and rests one day of her own in the week (`restDay`, on Life's weekday: `weekdayOf`). On a day every keeper rests, the shops take nothing. The desk says who's resting, and Life has her off that day too ([below](#she-works-her-own-project)) |
| **The market** | Buy a lot of 4 power or 4 lamp fuel at the desk | The lot, at today's price | A unit costs 1 to 3 from the budget, moving day to day, the same for a save every time; the board shows the week ahead, today's cheapest marked |
| **A trade run by train** | Send one from a platform whose line runs | 6 power and 2 for the budget, back after 4 days | Never fails. One to each city at a time; gathered at the desk once it's back |
| **An evening's shift together** | In a quarter, an evening with nothing planned, with a woman you know | 6 for the budget, and 1 of that quarter's standing | You work it with her and eat after: Life's supper evening with her, its bond and the garden menu if the café has it. It's an evening with her, never one taken from her |
| **What the Hollow gives back** | Give a lost thing back the next day, as ever ([the night](night.md)) | 1 lamp fuel | Its light, burning bright for the city |

**What the budget pays for,** beside the dial: each ribbon ([the four steps](#the-four-steps)), the gardens once, and the market.
**What power pays for,** beside the dial: the public works the women look after ([facilities](#facilities)), a unit each a day.

**Never a chore, and never her time** (uma-platform's `docs/ecosystem/place.md`, its rules for all three games): the city keeps
three stores, never more; nothing builds past its cap and nothing spoils, so a week away from the desk loses only what wouldn't
fit; no way costs a visit or a part of the day, and the shift is an evening spent with her.



**The pace** (`upkeep.test.ts`, "neither starves nor floods over a year as somebody plays it"): four nights a week with two lost
things given back after each, three meals a week from the garden menu, a shift a week, the gardens, the shops and a trade run to
every city whose line runs (one more every 30 days, four at most) gathered every four days, a ribbon every four days while the works
go up (16 each) and every five after (12 each), every crew of the green belt given what it asks, public works looked after as
[how many the grid carries](#how-many-the-grid-carries) says (three at once), the market bought on its cheapest day when power or fuel is under 8, and the dial
turned weekly by what's low.

| Store | Lowest | Days at its cap, of 120 |
|---|---|---|
| Power | 2 | 1 |
| Lamp fuel | 11 | 17 |
| The budget | 4 | 20 |

Never short of anything, no facility ever dark, and nothing floods: what's gathered is spent on ribbons, facilities, the market and
the café's menu.

## Lantern night

> **Built** in [#407](https://github.com/luismlorenzana/uma-farm/issues/407), from the second round of
> [the pillars](pillars.md). From the canon's `games/farm/hub.md` ("Lantern night") and `games/farm/player.md` ("The Lantern
> House"). The numbers are `LANTERN_NIGHT` in `packages/rules/world/city.ts`; the day's side is `life/lower` and the evening in
> `apps/web/src/days/projects.ts`, the night's is `rpg/night` in `packages/rules/battle/module.ts`, and the lowering is on the
> well's page (`apps/web/src/night/Well.tsx`). Held by `lantern.test.ts` and `module.test.ts` ("lantern night").

The winter festival is the season's biggest night. The city lowers lights into its wells "for the lost", and at the Lantern House
you carry the lantern while the city thinks it's ceremony. It's the one night the city's custom and the well's work are the same.

| | The rule |
|---|---|
| **When** | The winter festival's day, as Life's calendar has it. It has no contest ([the contests](contests.md)) |
| **The lowering** | That evening, after dusk, at the courtyard well: *Lower a light.* Once, and it costs no visit and no part of the day. Whoever you spent the festival with lowers one beside you; with nobody, yours goes down alone |
| **The city's lights in the Hollow** | That night, from the courtyard well, once your light's lowered: every street lamp of the home crossing starts lit, as a lamp mended by day does (the grid has no say: these are the city's own lights), and the lantern starts with 10 more Light for each light lowered beside yours, 30 at most |
| **Supper on the city** | The city eats before and after: supper goes down with you that night whether or not you packed it and whatever the budget, and one supper more |
| **A good night to ask** | An evening with her that night (out, a date or supper) fills her Spark to full, as her Ember night does |
| **No story asked** | A light lowered needs no words. The game says only what's lowered and by whom |

## The green belt's agreements

> **Built** in [#408](https://github.com/luismlorenzana/uma-farm/issues/408), from the second round of
> [the pillars](pillars.md). From the canon's `games/farm/hub.md` ("The green belt") and `games/farm/player.md` ("Who you are").
> The numbers are `BELT` in `packages/rules/world/city.ts` (with `beltOn` and `givenOn`), the second good is `goodsOn` in
> `packages/rules/world/farms.ts`, the desk's words are in `apps/web/src/days/Town.tsx`, and the budget's paid in
> `apps/web/src/days/projects.ts`. Held by `city.test.ts`, `belt.test.ts` and `module.test.ts` ("the green belt's agreements at camp").

Each quarter's farm works under the Lantern House's old agreement with its crew. The crews farm, and the mayor keeps the
agreements.

| | The rule |
|---|---|
| **When** | From the second season (the first, they stand as you inherited them), the first five days of each: the desk's matter is one farm's agreement a day, in the quarters' order. A door that was waiting comes after the five; a woman bringing her project still comes first |
| **Keep it as it stands** | Nothing changes |
| **Give the crew what they ask** | 6 from the budget; its quarter's standing +1; and its cart brings a second good every morning that season (the next of its goods after the day's), so camp can choose either. The pantry and the farm's page show both |
| **Short of the budget** | The second answer waits until the budget can pay. The first is always there |
| **Never** | An agreement never lapses: one left unanswered stands as it is. It costs no visit and no part of the day |

Five asks a season at 6 is 30 from the budget: the year's simulation gives every crew what it asks, and still never runs short
([gathering](#gathering)).

## The radio's interview

> **Built** in [#409](https://github.com/luismlorenzana/uma-farm/issues/409), from the second round of
> [the pillars](pillars.md). From the canon's `games/farm/player.md` ("The mayor's chair": the radio wants you in its interview
> room every week). The numbers are `RADIO` in `packages/rules/world/city.ts` (with `isRadioDay`, `radioQuestion` and
> `interview`); the save is `life/radio` in `apps/web/src/days/projects.ts`, and the room is on the radio's sheet
> (`apps/web/src/city/Pages.tsx`). Held by `city.test.ts` and `radio.test.ts`. The host's own lines are
> [#413](https://github.com/luismlorenzana/uma-farm/issues/413), a `lane:story` piece.

| | The rule |
|---|---|
| **When** | Once a week, the day before the council sits ([the council](#the-council)), at the radio in your kitchen or the market. Once that day |
| **The question** | About the line waiting for the council that has the fewest yeses; with none waiting, about the quarter with the lowest standing |
| **Make the case for it** | Its quarter's standing +1, before tomorrow's vote |
| **Talk about the whole city** | Every quarter at the lowest standing +1 |
| **What it costs** | Nothing: no visit and no part of the day. Missed, the week goes on |
| **The city hears it** | The next day's radio says which answer you gave, in the game's words. The host's lines are a `lane:story` piece ([#413](https://github.com/luismlorenzana/uma-farm/issues/413)) |

The council's pace in [its table](#the-councils-pace) is played without the interview: a week's +1 to the line's quarter is one
fewer no now and then, never a passed vote by itself.

## Cheap to change

| To change | Where |
|---|---|
| Standing: where it starts, its most, what the desk and a ribbon give | `CITY.standing` in `packages/rules/world/city.ts` |
| Each project's ask and its days of work | `CITY.ask` and `CITY.work` |
| How many public works are in hand | `CITY.hand` |
| The council's day, how many yeses pass, and what the contrary two need | `CITY.council` |
| What each level of an effect does | `CITY.boons`, read by `boonsOf`, which the night (`module.ts`, `night.ts`) and the bench use |
| Which public work gives which effects, and her kind's | `WORK_EFFECTS` and `KIND_EFFECT` |
| The works' plain words | `WORKS` in `apps/web/src/days/projects.ts` |
| The stores, the dials, what a shortfall does and what an op asks | `UPKEEP` and `SHORT` in `packages/rules/world/upkeep.ts` |
| The gardens, the shops and the trade runs | `UPKEEP.sources` and `UPKEEP.runs` |
| What a facility draws, and a post's days on and off | `FACILITY` in `packages/rules/world/facilities.ts` |
| How the year's simulation keeps facilities | `KEEPING` in `packages/rules/sim/place.ts` |
| Lantern night's Light and suppers | `LANTERN_NIGHT` in `packages/rules/world/city.ts` |
| The green belt's season, its days, the crew's ask and what it gladdens | `BELT` |
| What the radio's interview gladdens | `RADIO` |
| The market, the garden menu, a shift, a rest day, what the Hollow gives back and each ribbon's cost | `GATHER` |

`city.test.ts` holds what has to stay true: standing's bounds, the hand of three, the four steps, her project's rules (Friend or
closer, one at a time, never twice, never a bond), the effects' levels, and the season's pace. `module.test.ts` holds that the
effects reach the night and the bench, and `week.test.ts` plays a week of the desk through Life.

## How the place is checked

> **Built** in [#406](https://github.com/luismlorenzana/uma-farm/issues/406), from the second round of [the pillars](pillars.md).

Two ways, and both run on every pull request:

| | What it holds |
|---|---|
| **The rules,** in domain tests | `city.test.ts` (standing, the four steps, the council and its pace), `facilities.test.ts` (who says yes, her days, the draw, dark, an effect only while active), `upkeep.test.ts` (the stores, their shortfalls and a year that neither starves nor floods, facilities kept), `upkeep.test.ts` in the web app (the stores beside Life, a ribbon's cost, the shift, the garden menu, the Hollow's fuel), `facilities.test.ts` in the web app (a public work kept from a new save) and `week.test.ts` (a week of the desk through Life) |
| **A person's thumb,** in CI's phone playthrough | `apps/web/scripts/check-play.mjs`, after the festival contest: days at the desk answering its matter, the dial turned to save, the gardens set up and gathered, a lot bought at the market, the council heard on its day (leaning on a seat when one's short), a ribbon cut at the desk and the next in its quarter's street; then the app closed and opened, with the dial and the gardens still there; a trade run sent from the platform whose line runs; and an evening's shift together in the market. Every press has to be in a thumb's reach |
