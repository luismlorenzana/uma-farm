# The night and the road

> **Status: 29 December 2026.** The spec of [#280](https://github.com/luismlorenzana/uma-farm/issues/280), in two parts: the
> night ([#337](https://github.com/luismlorenzana/uma-farm/issues/337)) and the road
> ([#338](https://github.com/luismlorenzana/uma-farm/issues/338)). It builds on the fight's rules in
> [the battle spec](rpg/definition.md) ("The night, as a loop", "Exploring" and "When to turn back"), and from the canon's
> `games/farm/battle.md` (the ways in, the Lost and the clocks), `games/farm/power.md` (camp and the farm goods),
> `games/farm/homes.md` (the five cities, their arc and their bases), `games/farm/hub.md` (the green belt) and
> `games/farm/index.md` (its three parts and its story). Where this page and the canon differ, the canon wins. The rules are in
> `packages/rules/battle` (the night and camp) and `packages/rules/road` (the road), and the screens in `apps/web/src/night` and
> `apps/web/src/road`.

## The short answer

- **Two ways in.** The **crossing** is the well in your own yard: you go down by night, as often as an evening allows. A
  **breach** is the story's: the Hollow breaks into a real place, and a scene's fight plays where it is.
- **A night out** is three streets and a square, with five of a team you've sat down with. You see the fights coming, mend
  the lamps, find what's lying about, and meet the coven woman in the square.
- **The lantern's Light says when to go home.** You can go home from anywhere outside a fight, for free, and keep everything
  you found.
- **Camp,** once a night at a lamp you've mended: a farm good from this morning's carts, worked into one of the five's charms.
  It gives her one more keepsake's rule until you're home.
- **Lost things come home.** The next day, whoever carried one home gives it back, and tells you how it went.
- **The road:** a train to one of five cities, on adventure time. A city's arc is arrive, two streets, the op and the base. The
  streets are won by day, by talking, never by fighting. Then the base is the teams' to fix up, and each team spends an
  evening there.
- **Neither moves the calendar.** A night down takes no time from the day above, and a trip keeps its own time
  (`games/farm/battle.md`, on its clocks).

## Going down

| | The crossing | A breach |
|---|---|---|
| **Where** | The well in your yard, behind the house | Wherever the story says: a scene goes grey around her |
| **When** | In the evening, once you've sat down with a team, one night an evening | When a scene's `battle` step comes |
| **Who** | Five of one team whose party chat you've had. With more than one, you choose at the well | The scene's own cast |
| **What it is** | A night out: three streets, a square, and home | One fight, or a chapter's fight in its parts (the battle spec, "Which fight a chapter has") |
| **Built in** | `apps/web/src/night` | `apps/web/src/battle/StoryBattle.tsx`, since M1 |

- **The well opens with the party chat.** The canon's ladder puts the Hollow by night right after it (`pages/bonds.md`, the
  party chat), so the well stays shut until one team has had theirs. Before then it's only a well.
- **By night, never by day.** The well opens in the evening, the third part of Life's day. By day its page says to come back
  after dark. Nothing in the city by day names the Hollow (`games/farm/hub.md`, on what the city knows), so the yard's page
  calls it the well and nothing more.
- **One night an evening.** The night's list is new every evening (below), so one night out is all an evening holds. Once
  you're home, the well waits for tomorrow night. Going home early is still free: it only ends tonight's run.
- **Before you go down** you choose the team, how hard (Stroll, Normal or Hard) and whether easy fights rush themselves. The
  last two can change again at any lamp you've mended.
- **What the Mayor hears by day:** the well's page reads one of the pack's `street/<n>` lines, the piece the stories write
  for the place you'll walk by night (`pages/combat.md`). With none in the pack it says nothing.

## A night out

The rules are the battle spec's (HR1 to HR7) and already run in `packages/rules/battle/night.ts` and `streets.ts`. This part
puts them on the screen.

| | What happens | The rule |
|---|---|---|
| **The streets** | Three streets and a square, walked with the left thumb. The five follow you | HR1 |
| **The lantern** | Raised, you see further and in colour, and find what's hidden. Lowered, you're harder to notice | HR2 |
| **Fights you can see coming** | Each lost thing on a street has a beat to walk and a pale fan for what it sees. Flash one that hasn't seen you and your five go first. Run from one that has, and it may catch you from behind | HR3 |
| **Lamps to mend** | Each street ends at a dark lamp. Mending it gives back Light, health and Breath, once a night, and it's where you'd wake if you lost. You can't walk past one | HR5, HR7 |
| **Things to find** | Each street has one thing from tonight's list lying about, and the second street a pane of glass in a wall. Both only show by a raised lantern | HR1 |
| **Something that isn't a fight** | The first street's shy one, the second's tram, the third's laid table (the battle spec, "A night out") | |
| **The square** | The coven woman, waiting. Free her and the night's over: everything's in colour | HR30 |
| **Losing** | Try the fight again, or wake at the last lamp with everything you found | "Difficulty, and losing" |

- **Who waits in the square** is the rules' own coven woman, with no name (the battle spec, "A night out"). Who holds each
  region by name is the story's (`games/farm/battle.md`), in slice 3.
- **At a lamp you've mended:** Light, health and Breath back (once), two of them talking, camp (once a night), how hard and
  rush, and the choice: carry on, look around, or go home.
- **Two of them talking** is the team's own lamp talk from the pack (`party/<n>/chat/lamp/<n>`, offered at a lamp), the first
  two lines of one they haven't had. With none, the lamp is quiet.
- **Rush:** an easy fight plays itself, a plain hit at a time and twice as fast, and stops the moment something needs you:
  something winding up, the lantern low, anybody hurt or out, or a coven woman (`rush` in `battle.ts`). It's off until you
  turn it on, and it's only offered once you've had a night out.
- **Closing the game** anywhere in a night brings you back to the street you were on, near where you last did something.

### When to turn back

The battle spec's HR5 and HR6, as they are: the lantern starts at 100 Light (90 on Hard), every fight carries what's left to
the next, and a red edge shows when it's low. **Go home** is always there outside a fight. It asks once, says you keep
everything you've found, and costs nothing but the run.

## Camp

**Camp** is made at a lamp you've mended, once a night: a lamp you've mended is a way back you know, which is where the canon
makes camp (`games/farm/power.md`). You choose one of the five and one of this morning's five goods, and it's worked into her
charm. Until you're home she has one more keepsake's rule, on top of what her charm holds.

**Which rule** depends on the farm the good came from. Each farm's goods do for a charm what the canon says they do
(`games/farm/hub.md` and `games/farm/power.md`), as the nearest of the keepsakes the fight already has (the battle spec,
HR26):

| The farm, by its quarter (`docs/world.md`) | Its goods | The keepsake's rule |
|---|---|---|
| **The market's** | Fruit, herbs, beans | **Tinted:** her first Strike of a fight carries her colour |
| **The hill's** | Greens, tea, dye | **Warm:** she starts each fight with a third of her Colour |
| **The river's** | Milk, cheese, cress | **Breather:** whoever she guards gets 4 Breath |
| **The works'** | Flax, oil, thread | **Footing:** the first time she'd be Dazzled, she isn't |
| **The shore's** | Honey, wool, asters | **Clings:** once a fight, a blow that would put her out leaves her standing |

- **This morning's goods** are the five carts' (`cartsOn(seed, day)` in `@farm/rules/world`): one from each farm, so every
  rule is on offer every night, and the good's own name changes day to day.
- **She already has it?** Then the good still goes in, and does nothing more. The screen says so before you choose.
- **What it costs:** nothing. It's one choice a night, made for a fight you can see coming.
- **What Life hears:** a moment, `camp` by her, with the night's other moments when you're home.
- **The words** for camp are the good's and whose it is, as the canon asks of every camp (`games/farm/power.md`). A camp scene
  in a chapter is the story's own: the `camp` part of a chapter with a fight.

## Lost things, and the Lost

| | What it is | Where it's built |
|---|---|---|
| **Lost things** | Each evening's list names three things, one a street (the battle spec, "Why go down"). Whatever you bring home is given back the next day | Here |
| **A chapter's lost thing** | Each chapter with a fight brings one thing home (`games/farm/index.md`) | The story's chapters, in slice 3 |
| **The Lost** | People the Hollow took. Each team's Act I brings one home (`games/farm/battle.md`) | The team's `lost` chapter, in slice 3 |

**The next day's conversation.** When you're home, each thing you found is carried by one of the five: the first by the team's
first, the next by the second, and so on. From the next day on, a button on the day's page says who has what. It opens the
two of you, her face and what she says about giving it back, and then it's given back for good. It never costs a visit or a
part of the day, and it waits as long as you like.

- **What she says** is the pack's `back/<thing>/<n>`, with `{who}` for her name ([below](#what-the-story-lane-writes)).
  Until it's written, the game says a plain line of its own about the thing, with no story in it.
- **Why the next day:** the canon has her climb out on the night she went down, and what she found goes back by day
  (`games/farm/battle.md`; the battle spec, HR29: "Someone gets it back, and says so").
- **The lantern** gets its 5 for each thing when you come home (HR24), as now.

## The road

> Built in [#338](https://github.com/luismlorenzana/uma-farm/issues/338).

**The two ways out of the city** are the well and the station (`docs/world.md`). The station's five platforms each go to one
of the five cities, in the pack's order of its `home/<city>/…` chapters.

| | What it is |
|---|---|
| **When a line runs** | Once one of its city's teams has had its party chat. A team's city is its `home` in the pack |
| **The trip** | A screen of its own (`road/<city>`): the city's arc, its base, and the way back to the station. It runs on adventure time: no part of the day goes by, however much you play |
| **On the road** | From the train there to the train home you're on the trip, and the day's page sends you back to it. Nothing at home offers a scene of its own meanwhile. The save keeps which city (`road` in `packages/rules/road`) |
| **Who's there** | Each chapter's own cast, from the pack, the first of them leading |

**Until slice 3.** A city's arc opens after its teams' Act I (`games/farm/index.md`), and Act I is slice 3's
([the roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md), "Slice 2": "until slice 3 it plays without Act I's chapters around it").
So until then, a chapter's `after` counts only what's inside its own city's arc, and the line opens with the party chat. The
story's packet for slice 3 takes this sentence out.

### A city's arc

The arc's order is the canon's (`games/farm/homes.md`). What each chapter is, in the golden campaign's words (uma-platform
`packages/stand-in-story/src/campaign.ts`):

| Chapter | What it is | How it plays here |
|---|---|---|
| **arrive** | A new place, its people, and what's wrong with it | A quiet chapter: its scene |
| **street-1, street-2** | One side of the place, taken back; then the other side | Its scenes in order, and each `@battle` step is **a bout by day** (below), never a fight |
| **op** | Five Leaders free the place together | Its scenes, and its fights in the Hollow: its objective is [the op on two fronts](op.md) |
| **base** | It's theirs to look after now | A quiet chapter, then the base's page |

Each opens when the one before it is done. A chapter plays its scenes one after another, and when its last one ends, you're
back on the trip's screen.

### A bout by day

In the canon a city's streets are won by day without a blow, and nobody fights in a real street (`games/farm/homes.md`). So a
street chapter's two `@battle` steps are bouts, built on the asking you already know from the Hollow (the battle spec,
"Asking"):

1. **The other side comes at you,** in one of four moods: proud, shy, cross or wistful. It's stamped on them.
2. **You choose one of the five to answer, and how:** kind, cheeky or practical. Each mood takes one answer well, the same as
   a lost thing's (`MOODS` in `elements.ts`).
3. **Read it right and the round is yours.** Each of the five answers once a bout, so you spread it round.
4. **A friend helps.** Whoever's your Friend or closer nods at the answer she'd give, as she does when a lost thing talks.

| | Rounds | To win | Its moods |
|---|---|---|---|
| **The street's `road` bout** | 3 | 2 | Any of the four |
| **Its `objective`: the street's public face** | 5 | 3 | Its kind leans on two of the four, twice as often |

- **Its public face** is one of the canon's six: a deal, a contest, a race, a heist, an exposure or a flirt, fixed for that street
  of that city. The kind is its title, and which moods it leans on is the hint.

  | A deal | A contest | A race | A heist | An exposure | A flirt |
  |---|---|---|---|---|---|
  | proud, cross | proud, wistful | cross, shy | shy, wistful | cross, wistful | shy, proud |

- **Losing** costs nothing: it starts again at once, since losing never takes anything away in these games (`pages/combat.md`).
  A bout isn't saved: close the game in the middle and it starts again.
- **The report** to the scene is a win, with no Spark spent and nothing found: it's a day out, not a night down.
- **The words** are the game's own labels, and the moods' names. What the other side says is the story's (`bout/<kind>/<mood>/<n>`,
  [#339](https://github.com/luismlorenzana/uma-farm/issues/339)), and until it's written, the mood alone is stamped on them.

### The base

Once the `base` chapter is done, the trip's screen has the base: its name from the pack (`place/<city>-base`), or "The base".

- **Three jobs to fix it up:** keeping the weather out, making it somewhere to live, and opening its business. One tap each,
  in any order, whenever you're on a trip, each with a line saying it's done. The canon says what each base needs
  (`games/farm/homes.md`), so the pack can name each job (`place/<city>-base/<job>`), and until it does they have these plain
  names.
- **When all three are done,** its business is open. What the business then brings home to the city (`games/farm/homes.md`)
  is later work.
- **Each team's evening:** for every team from that city whose party chat you've had, its `party/<n>/evening` chapter plays
  from the base, once the `base` chapter is done, where the canon puts it in Act II (`games/farm/index.md`). It plays as a
  chapter: its scene, then back to the trip.

## The night's extras

> Built in [#340](https://github.com/luismlorenzana/uma-farm/issues/340), from the battle spec's HR1, HR5, HR7, HR26 and HR29.

Five things that make a night your own: what you do by day for it, and what you find and change down there.

| | By day | By night | The rule |
|---|---|---|---|
| **A lamp mended by day** | At the well's page, by day: mend one of the three street lamps, one a day. It stays mended | Its street's lamp is lit when you come into the street: its gift comes at once, it's where you'd wake, and you can go on from anywhere in that street. **You can ride** from the well straight to any street whose lamp you've mended, and start there | HR7, HR29 |
| **Supper** | At the well's page, by day: ask the café to make up supper, once a day | You carry three down that night. **Eat one** outside a fight for 15 Light | HR5, HR29 |
| **A side door** | | Each of the three streets has a hidden way round, in a different place each night. A raised lantern finds it, and then it takes you straight to that street's lamp | HR1 |
| **Changing your five** | | At a lamp you've mended: anybody whose party chat you've had, up to five. Whoever stays keeps how she is; whoever comes in is rested | HR7 |
| **Keepsakes** | At your workbench, at home: make one, once a week | Free her in the square, and what she leaves behind is a keepsake | HR26 |

- **Which keepsake.** The next one you haven't got, in the battle spec's order (HR26). There are twelve, so finding and making
  them goes on for a long time, and the last one found is the last one there is.
- **Putting one in her charm** is on her page's Battle tab, at home: her charm holds two, and three from the lantern's 15th rank.
  A keepsake that goes in one charm leaves any other (HR26).
- **Riding past streets** leaves what's in them: their fights, their lamps' gifts and the thing on tonight's list there. It's a
  shortcut, not a free night.
- **What it costs:** nothing but the choice. Mending, packing and making each take a tap at home and no part of the day, as
  the Mayor's errands do on the desk.
- **The words** are the game's plain labels. A keepsake's name is the pack's (HR26), and until it has one, the screen says what
  the keepsake does.

## What the story lane writes

The code builds on what's there and says plain words of its own until the story has its piece.
[#339](https://github.com/luismlorenzana/uma-farm/issues/339), for the story lane, names the kinds of piece, never their words:

| Piece | What it is |
|---|---|
| `back/<thing>/<n>` | The day after a night: whoever carried a lost thing home gives it back and tells the Mayor. `{who}` is her. One set for each kind of thing on the list |
| `bout/<kind>/<mood>/<n>` | What the other side says in a bout by day, by the street's kind and the round's mood |
| `place/<city>-base/<job>` | What each of a base's three jobs is, in that base's own words |

## What's built

| | Where | Part |
|---|---|---|
| The well, its page and going down | `apps/web/src/night/Well.tsx`, `packages/rules/world/house.ts` | [#337](https://github.com/luismlorenzana/uma-farm/issues/337) |
| The streets on the screen, moved from `harvest/rpg/` | `apps/web/src/night/Streets.tsx`, `apps/web/src/battle/stage/roam.ts` and `arena.ts` | #337 |
| Camp | `packages/rules/battle/night.ts` (`camp`), `apps/web/src/night/Camp.tsx` | #337 |
| Lost things given back | `packages/rules/battle/module.ts` (`rpg/return`), `apps/web/src/night/Back.tsx` | #337 |
| How hard, and rush | `packages/rules/battle/module.ts` (`rpg/setting`), `apps/web/src/battle/Fight.tsx` | #337 |
| The trains, the trip and a city's arc | `apps/web/src/road` | [#338](https://github.com/luismlorenzana/uma-farm/issues/338) |
| A bout by day | `packages/rules/road` | #338 |
| The base and its evenings | `apps/web/src/road` | #338 |
| Lamps mended by day, riding to one, and supper | `packages/rules/battle/night.ts` and `module.ts` (`rpg/mend`, `rpg/pack`, `rpg/eat`), `apps/web/src/night/Well.tsx` | [#340](https://github.com/luismlorenzana/uma-farm/issues/340) |
| Side doors | `packages/rules/battle/streets.ts` (`doors`), `night.ts` (`rpg/door`), the street on the stage | #340 |
| Changing your five | `night.ts` (`rpg/five`), `apps/web/src/night/Five.tsx` | #340 |
| Keepsakes found and made, and her charm | `module.ts` (`rpg/make`), `apps/web/src/city/Pages.tsx` (the workbench), `apps/web/src/battle/HerBattle.tsx` | #340 |
