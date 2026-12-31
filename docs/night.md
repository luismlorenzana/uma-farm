# The night and the road

> **Status: 29 December 2026.** The spec of [#280](https://github.com/luismlorenzana/uma-farm/issues/280), in two parts: the
> night ([#337](https://github.com/luismlorenzana/uma-farm/issues/337)) and the road
> ([#338](https://github.com/luismlorenzana/uma-farm/issues/338)), then the night's extras
> ([#340](https://github.com/luismlorenzana/uma-farm/issues/340)) and the Hollow's regions
> ([#348](https://github.com/luismlorenzana/uma-farm/issues/348)). It builds on the fight's rules in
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
- **Seven regions:** the home crossing's, under the well, the gentlest; a mirror for each of the five cities, which you go
  down into from that city's trip; and the deep below them all, which the story opens. Each has its own streets and its own
  rank, and a city's op is fought in its own mirror ([below](#the-regions)).
- **The lantern's Light says when to go home.** You can go home from anywhere outside a fight, for free, and keep everything
  you found.
- **Camp,** once a night at a lamp you've mended: a farm good from this morning's carts, worked into one of the five's charms.
  It gives her one more keepsake's rule until you're home.
- **Lost things come home.** The next day, whoever carried one home gives it back, and tells you how it went. Each one given
  back brings the city 1 lamp fuel ([the city's gathering](city.md#gathering)).
- **The road:** a train to one of five cities, on adventure time. A city's arc is arrive, two streets, the op and the base. The
  streets are won by day, by talking, never by fighting. Then the base is the teams' to fix up, and each team spends an
  evening there.
- **Neither moves the calendar.** A night down takes no time from the day above, and a trip keeps its own time
  (`games/farm/battle.md`, on its clocks).

## Going down

| | The crossing | A city's mirror | A breach |
|---|---|---|---|
| **Where** | The well in your yard, behind the house, into the home crossing's region | The trip's **By night**, into that city's own region ([below](#the-regions)) | Wherever the story says: a scene goes grey around her |
| **When** | In the evening, once you've sat down with a team | On the trip, once its line runs | When a scene's `battle` step comes |
| **Who** | Five of one team whose party chat you've had. With more than one, you choose at the well | Five of one of that city's teams | The scene's own cast |
| **What it is** | A night out: three streets, a square, and home | The same, in the mirror's streets, and back to the trip | One fight, or a chapter's fight in its parts (the battle spec, "Which fight a chapter has") |
| **Built in** | `apps/web/src/night` | `apps/web/src/road/Road.tsx`, then `apps/web/src/night` | `apps/web/src/battle/StoryBattle.tsx`, since M1 |

- **The well opens with the party chat.** The canon's ladder puts the Hollow by night right after it (`pages/bonds.md`, the
  party chat), so the well stays shut until one team has had theirs. Before then it's only a well.
- **By night, never by day.** The well opens in the evening, the third part of Life's day. By day its page says to come back
  after dark, and the rules refuse a night at the well or the deep before the evening (`rpg/night`; a city's mirror keeps its
  trip's own night). Nothing in the city by day names the Hollow (`games/farm/hub.md`, on what the city knows), so the yard's page
  calls it the well and nothing more.
- **One night an evening.** The night's list is new every evening (below), so one night out is all an evening holds, down
  the well or into a city's mirror. Once you're home, it waits for tomorrow night. Going home early is still free: it only
  ends tonight's run.
- **Before you go down** you choose the team, how hard (Stroll, Normal or Hard) and whether easy fights rush themselves. The
  last two can change again at any lamp you've mended.
- **What the Mayor hears by day:** the well's page reads one of the pack's `street/<n>` lines, the piece the stories write
  for the place you'll walk by night (`pages/combat.md`), by day and in the evening alike. With none in the pack it says nothing.
- **Tonight's list** is on the well's page in the evening: its three things, and the street each might be on, one a street.

## A night out

The rules are the battle spec's (HR1 to HR7) and already run in `packages/rules/battle/night.ts`, `regions.ts` and `streets.ts`. This part
puts them on the screen.

| | What happens | The rule |
|---|---|---|
| **The streets** | Three streets and a square, walked with the left thumb. The five follow you | HR1 |
| **The lantern** | Raised, you see further and in colour, and find what's hidden. Lowered, you're harder to notice, and you see in grey: the street's colour shows only inside a raised lantern's reach (`colourReach`) | HR2 |
| **Fights you can see coming** | Each lost thing on a street has a beat to walk and a pale fan for what it sees. Flash one that hasn't seen you and your five go first. Run from one that has, and it may catch you from behind | HR3 |
| **Lamps to mend** | Each street ends at a dark lamp. Mending it gives back Light, health and Breath, once a night, and it's where you'd wake if you lost. You can't walk past one | HR5, HR7 |
| **Things to find** | Each street has one thing from tonight's list lying about, and the second street a pane of glass in a wall. Both only show by a raised lantern, and the rules refuse a find (or a side door) unless the walk says the lantern's raised. On paper it's raised for you | HR1 |
| **Something that isn't a fight** | The first street's shy one, the second's tram, the third's laid table (the battle spec, "A night out") | |
| **The square** | The coven woman, waiting. Free her and the night's over: everything's in colour | HR30 |
| **Losing** | Try the fight again, or wake at the last lamp with everything you found | "Difficulty, and losing" |

- **Who waits in the square** is the rules' own coven woman, with no name, of a different coven each night at the well
  ([below](#the-wells-square-and-the-run)). The pack's names for whoever holds each region are the story's
  (`games/farm/battle.md`; [#429](https://github.com/luismlorenzana/uma-farm/issues/429)).
- **At a lamp you've mended:** Light, health and Breath back (once), two of them talking, camp (once a night), how hard and
  rush, and the choice: carry on, look around, or go home.
- **Two of them talking** is the team's own lamp talk from the pack (`party/<n>/chat/lamp/<n>`, offered at a lamp), the first
  two lines of one they haven't had. Each one heard is kept in the save (`talked`, by `rpg/talked`), once a lamp, so the next
  lamp's is new; once they've had them all, they come round again. With none, the lamp is quiet.
- **Rush:** an easy fight plays itself, twice as fast, and stops the moment something needs you: something winding up, the
  lantern low, anybody hurt or out, or a coven woman (`rush` in `battle.ts`). Each of the five strikes, and casts her colour
  where it would knock a foe down, which is what makes an easy fight easy (`skills.test.ts`). It's off until you turn it on, and
  it's only offered once you've had a night out (`hadANight`), at the well and at a lamp (HR32: a button appears the first time
  it's useful).
- **Closing the game** anywhere in a night brings you back to the street you were on, near where you last did something. The
  day's page sends you back into it before anything else (`resumeAt`), and a trip's **By night** says *carry on* for a night in
  its mirror (`byNight`).

### When to turn back

The battle spec's HR5 and HR6, as they are: the lantern starts at 100 Light (90 on Hard), every fight carries what's left to
the next, and a red edge shows when it's low, in a fight and on the street alike: at 35% of its most (`lowLight`). **Go home** is always there outside a fight. It asks once, says you keep
everything you've found, and costs nothing but the run.

## The regions

> Built in [#348](https://github.com/luismlorenzana/uma-farm/issues/348), from the canon's `games/farm/battle.md` ("The
> regions") and `games/farm/homes.md` (each city is two covens' home turf), and the battle spec's HR1 to HR7. The rules are
> in `packages/rules/battle/regions.ts`.

The canon has seven regions of the Hollow. Each is a region as HR1 has it: **three streets and a heart**, made by hand, with
what's in them changing from night to night. Every night before this was the home crossing's, and it still is, unchanged.

![The seven regions, each street from above](pages/regions.svg)

*Drawn from the rules: `pnpm --filter @farm/rules figure` draws it again, and a test fails when it and the rules disagree.*

| Region | In the rules | Its city's covens | Rank | What stands in its streets | Its heart | Its pane | How you get there |
|---|---|---|---|---|---|---|---|
| **The home crossing's** | `well` | | 1 | Market stalls, planters, crates, café tables, postboxes, a tram | A fountain | Flame | The well in your yard, by night |
| **A city's mirror** | `storm-steel` | Storm, Steel | 18 | Strongboxes, postboxes, crates, tables, a tram | A vault door | Dream | That city's trip, by night |
| **A city's mirror** | `tide-dream` | Tide, Dream | 24 | Bollards, crates, tables, a tram | A stage | Steel | That city's trip, by night |
| **A city's mirror** | `flame-radiance` | Flame, Radiance | 29 | Machines, crates, tables, a tram | A chimney | Shade | That city's trip, by night |
| **A city's mirror** | `shade-frost` | Shade, Frost | 33 | Snowbanks, postboxes, crates, tables, a tram | A stair | Radiance | That city's trip, by night |
| **A city's mirror** | `gale-thorn` | Gale, Thorn | 37 | Hedges, planters, stalls, tables, a tram | A rotunda | Gale | That city's trip, by night |
| **The deep** | `deep` | | 41 | Shelves, crates, tables, postboxes, a tram | A bell | Tide | From the courtyard well, once every city's mirror is clear ([below](#the-deep)) |

- **What every region has:** three streets, each with two lost things out on their beats, tonight's list's thing lying
  somewhere, a side door, a lamp at the end you can't walk past, and one of the three stops that aren't fights (the shy one,
  the tram's bell and the laid table), each street a different one. The second street has a pane in its wall. Then the heart,
  with its landmark, and whoever holds it.
- **Its rank** is the place's (HR24): the gap between it and your lantern's rank is what changes its fights, 4% a rank. A
  lantern eight ranks above a region frees its lost things with a flash (HR3), and its fights rush themselves (HR24). Each
  region's rank is where one save's lantern stands as it first goes down there, over a whole campaign the simulator plays
  ([the battle spec, "Growing"](rpg/definition.md#growing), [#351](https://github.com/luismlorenzana/uma-farm/issues/351)).
- **Which city's mirror is which.** No city is named in the code. A city's mirror is the one held by its own two covens, so the
  game reads it from the pack: the coven women the city's own chapters name, and each one's sheet (`foe/<slot>/sheet`), which
  says her coven. A city whose chapters name nobody takes the mirror of its place in the pack's order. `mirrorOf` in
  `apps/web/src/road/mirror.ts`.
- **A city's mirror, by night.** Once a city's line runs (its teams' party chat), its trip's screen has **By night**: one of
  that city's teams goes down into its mirror. It's the same night out as the well's, and the same one night a day: going down
  anywhere counts. When the mirror's rank is six or more above your lantern's (about a quarter more on every foe), it says
  what's down there is a good deal stronger than your lantern yet, and that the well's nights are kinder. It never stops you. A trip keeps no calendar, so it needn't be evening. When you're home from it, you're back on the trip.
- **What stays at home.** Lamps are mended by day only in the home crossing's, so riding to one is only from the well. Supper
  the café packed goes down with you anywhere.
- **A city's op is fought in its own mirror:** the street behind its fights is dressed as that region, and its second front's lost
  things are that region's kinds ([the op's page](op.md)). Its fights are at your lantern's own rank, though, like every story's
  fight: the story says when you get there, so no rank walls it off. The region's rank is for its nights.
- **Who holds a heart:** in a city's mirror, one of its own two covens' women, the Lieutenants first and the Heralds once its op
  is won, each freed for good ([the foes' page](foes.md#who-meets-whom), [#350](https://github.com/luismlorenzana/uma-farm/issues/350)).
  With them all freed, the heart is clear. The home crossing's keeps the rules' own coven woman, a different coven each night, and
  the deep a Queen ([below](#the-deep)). Each coven has its
  own half of the mirror's streets ([below](#the-covens-halves)).
- **Its lost things** are its own kinds, three or four to a region, on the four shapes of street fight
  ([the foes' page](foes.md#the-kinds), [#349](https://github.com/luismlorenzana/uma-farm/issues/349)).
- **The deep** opens once every city's mirror is clear ([below](#the-deep)).

### The deep

> **Built** in [#423](https://github.com/luismlorenzana/uma-farm/issues/423), on the golden stand-ins. From the canon's
> `games/farm/battle.md` (the deep lies under all the mirrors). `deepOpen`, `holderOf` and `CLEAR_MIRRORS` in
> `packages/rules/battle/regions.ts`; the gate on `rpg/night` in `module.ts`; the way down on the well's page
> (`apps/web/src/night/Well.tsx`). Held by `night.test.ts` and the campaign simulator (`campaign.test.ts`).

| | The rule |
|---|---|
| **When it opens** | Once every city's mirror is clear: all four of its coven women freed, its two Lieutenants and, after its op, its two Heralds. Until then the rules refuse a night there |
| **The way down** | From the courtyard well, after dark: the well's page offers *Down to: the crossing, or the deep*. No riding to a lamp: the deep is walked from its way in |
| **A night there** | Its three streets and its heart, at its rank (41), with its own lost things and its own pane, as any region's |
| **Who holds its heart** | A Queen, in the rules' own plain words, of another coven each time one is freed: every coven in turn, the outer then the inner of each city's mirror. Freed, she leaves a keepsake as any coven woman does, and the save counts her |
| **Freeing it** | The deep stays open, and the next Queen holds its heart the next night. The deep by night is play; the game's finale is fought there too, with everybody ([the finale](story.md#the-finale-and-the-ending), [#434](https://github.com/luismlorenzana/uma-farm/issues/434)) |
| **The pace** | The campaign simulator, a careful player one night a day, clears every mirror and goes down into the deep, where the page's region table gives its odds |

### The covens' halves

> Built in [#356](https://github.com/luismlorenzana/uma-farm/issues/356), from the battle spec's HR4. The rules are in
> `packages/rules/battle/halves.ts`, each number one knob in `HALVES` in `numbers.ts`, and the walk plays them in
> `apps/web/src/battle/stage/roam.ts`.

Each city is two covens' home turf, so its mirror has two halves, each with its coven's rule, and the rule also changes the
streets. Each street rule is its coven's fight rule carried over to walking, the way HR4's two are. These are the defaults the
owner can change after playing them live at M3's stop.

- **Whose half:** the first street is the outer coven's, the second the inner's, and the third belongs to whoever holds the
  heart tonight, so the last street leads into her own ground (the inner coven's, when nobody does). The heart has no half.
- **On the screen:** the half's coven colour as a pane in the street's corner, by its name, and what the rule does, said once
  the first time it does it to you, never again tonight, on foot and on paper alike (HR32: one new idea at a time, never a
  lesson).

| Coven | Its rule in a fight | Its rule in the street | Knob |
|---|---|---|---|
| **Storm** | Lightning on whoever last held the light | Hold the lantern up 6 seconds and lightning strikes: 5 Light, and every lost thing in earshot turns to look | `storm` |
| **Shade** | Puts out the turn line | The lantern only reaches half as far: you see less, and find less | `shade` |
| **Steel** | Buys a skill, and it's locked | Everything has a price: a find (the list's thing, the pane, the side door) or a lamp costs 5 Light | `steel` |
| **Tide** | The turn line runs forwards, then backwards | Every 20 seconds the tide turns, and every lost thing's beat runs the other way. Its mark turns over at low tide | `tide` |
| **Dream** | Three of her, one real | Two of every three walking a beat are reflections. A raised lantern greys them; a flash on one is wasted (2 Light), and it's gone | `dream` |
| **Flame** | Heats up each turn | The street heats: every 15 seconds the lost things notice you from a step further. A lamp cools it | `flame` |
| **Radiance** | A spotlight on one Heroine | A spotlight sweeps the street there and back. Step into it and every lost thing that can see you notices you | `radiance` |
| **Frost** | The same thing twice running freezes | Stand still 3 seconds and you're frozen for 2: no walking, no flash. Keep moving | `frost` |
| **Gale** | Every pass gives her a step up the line | Every 4 seconds a gust pushes you a step on, and walking back into the wind is half as quick | `gale` |
| **Thorn** | Roots grow and heal her | Roots close the side door and grow across each lost thing's lane. A raised lantern beside one withers it | `thorn` |

- **On a phone that draws the street on paper**, the night is a list, with no walking and no clock, so only what isn't walking
  holds there: Steel's price and Thorn's closed door, with the half's mark. The rest are the street's.
- **What it costs:** the Light the rules say (Storm's lightning, Steel's price, Dream's wasted flash), never the last of it, and
  never a fight of its own.

### Places' names

A region's six places are the canon's: the way in, its three streets, its heart and its camp. Their names are the pack's, at
`place/hollow-<region>/<part>`, where `<part>` is `way`, `street-1`, `street-2`, `street-3`, `heart` or `camp`. Until the pack
has one, the game says "The first street", "The square" and so on. The way in's name is what the trip's **By night** says,
and for the well and the deep what the well's page calls each way down. The camp's is the camp panel's title.

### Its look

Each region is dressed in code, as the home crossing's street always was: its own fronts and bunting colours, a tint on its
paving, what stands in its streets and its landmark, all grey until the lantern reaches them (`apps/web/src/battle/stage/street.ts`).
It's the cheapest look that holds up. The HD-2D kit (uma-platform's `kit-farm`) is the farm's by day and has no pieces for the
Hollow, so nothing new is drawn for it, and nothing waits on art.

## Camp

**Camp** is made at a lamp you've mended, once a night: a lamp you've mended is a way back you know, which is where the canon
makes camp (`games/farm/power.md`). The city's projects can give two or three camps a night, one a lamp ([running the city](city.md#what-a-finished-project-changes)). You choose one of the five and one of this morning's goods (five, and one more from each farm whose crew was given what they asked this season: [the green belt's agreements](city.md#the-green-belts-agreements)), and it's worked into her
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
| **A chapter's lost thing** | Each chapter with a fight brings one thing home (`games/farm/index.md`): the first time a chapter's fight is won (a team's, a city's, a pair's, or the story's own, such as the reveal's and the finale's), its first carries one of the lost things home, and gives it back the next day like a night's finds (one a chapter; a heroine's opening brings none) | Here: `chapterOf`, `lostOf` and `brought` in `packages/rules/battle/module.ts` ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)) |
| **The Lost** | People the Hollow took. Each team's Act I brings one home (`games/farm/battle.md`): when the team's `lost` chapter brings its thing home, somebody the Hollow took is home too. Life hears it as a moment (`lost-home`) by whoever fought, once a team, and the market's sign says so for 7 days | Here: `lostHome`, `homeNow` and `LOST_HOME` in `apps/web/src/days/projects.ts` ([#421](https://github.com/luismlorenzana/uma-farm/issues/421)). Who they are and what they say are the story's, a `lane:story` piece ([#427](https://github.com/luismlorenzana/uma-farm/issues/427)) |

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
| **When a line runs** | Once one of its city's teams has played its Act I (`games/farm/index.md`: a city's arc opens after its teams' Act I): every chapter of act 1 the pack has for that team, played from the book a chapter at a time after its party chat. The golden campaign's are its first job, somebody lost brought home, and its first named foe. A pack with no Act I for the team opens the line on the party chat. A team's city is its `home` in the pack |
| **The trip** | A screen of its own (`road/<city>`): the city's arc, its base, and the way back to the station. It runs on adventure time: no part of the day goes by, however much you play. **Back to the station** takes the train home for good: the trip page no longer puts you back on it as it closes ([#382](https://github.com/luismlorenzana/uma-farm/issues/382)) |
| **On the road** | From the train there to the train home you're on the trip, and the day's page sends you back to it. Nothing at home offers a scene of its own meanwhile. The save keeps which city (`road` in `packages/rules/road`) |
| **Who's there** | Each chapter's own cast, from the pack, the first of them leading |

**Act I, from the book** ([#420](https://github.com/luismlorenzana/uma-farm/issues/420)). After a team's party chat, the
Chapters book offers its Act I as the team's next chapter together, one at a time in the order their `after` puts them; a chapter
never runs on into the next by itself. Once the last is played, the team's city's line runs, and its arc's first chapter is open
(`actOneOf`, `actOneDone` and `teamsHome` in `apps/web/src/road/arc.ts`; `together` in `apps/web/src/chapters.ts`). Held by
`arc.test.ts` and `chapters.test.ts`, and CI's playthrough plays the invented team's three before it takes the train.

### A city's arc

The arc's order is the canon's (`games/farm/homes.md`). What each chapter is, in the golden campaign's words (uma-platform
`packages/stand-in-story/src/campaign.ts`):

| Chapter | What it is | How it plays here |
|---|---|---|
| **arrive** | A new place, its people, and what's wrong with it | A quiet chapter: its scene |
| **street-1, street-2** | One side of the place, taken back; then the other side | Its scenes in order, and each `@battle` step is **a bout by day** (below), never a fight |
| **op** | Five Leaders free the place together | Its scenes, and its fights in the Hollow: its objective is [the op on two fronts](op.md) |
| **base** | It's theirs to look after now | A quiet chapter, then the base's page |
| **node** (Act IV) | The two who rule the dark in this place | On the trip once everything in its `after` is done, the city's pair's homecoming in the golden campaign ([after a city's base](story.md#after-a-citys-base)). Its fights are in the city's own mirror, its two Queens one after the other as the battle spec's IV splits them, with the foes the chapter names ([#433](https://github.com/luismlorenzana/uma-farm/issues/433)) |

Each of the first five opens when the one before it is done. A chapter plays its scenes one after another, and when its last
one ends, you're back on the trip's screen.

**A city freed by its node.** Once its node is done, the city is free for good: on its city's day the market's sign says so
([running the city](city.md#the-night-and-the-road-come-home)), as well as that its base has a stall. Held by `arc.test.ts`, and
CI's playthrough takes the train back and plays the invented town's node.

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
  is [running the city's](city.md#the-night-and-the-road-come-home), built in
  [#373](https://github.com/luismlorenzana/uma-farm/issues/373): a level of one of the city's effects for good, and its city's day.
- **Each team's evening:** for every team from that city whose party chat you've had and whose Act I is done, its
  `party/<n>/evening` chapter plays from the base, once the `base` chapter is done, where the canon puts it in Act II
  (`games/farm/index.md`): the same order the line follows ([a city's arc](#a-citys-arc-with-the-node), `teamsHome` in
  `apps/web/src/road/arc.ts`). It plays as a chapter: its scene, then back to the trip.

## The night's extras

> Built in [#340](https://github.com/luismlorenzana/uma-farm/issues/340), from the battle spec's HR1, HR5, HR7, HR26 and HR29.

Five things that make a night your own: what you do by day for it, and what you find and change down there.

| | By day | By night | The rule |
|---|---|---|---|
| **A lamp mended by day** | At the well's page, by day: mend one of the three street lamps, one a day. It stays mended | Its street's lamp is lit when you come into the street: its gift comes at once, it's where you'd wake, and you can go on from anywhere in that street, on foot too (a button to the lamp wherever you are). **You can ride** from the well straight to any street whose lamp you've mended, and start there | HR7, HR29 |
| **Supper** | At the well's page, by day: ask the café to make up supper, once a day | You carry three down that night. **Eat one** outside a fight for 15 Light | HR5, HR29 |
| **A side door** | | Each of the three streets has a hidden way round, in a different place each night. A raised lantern finds it, and then it takes you straight to that street's lamp | HR1 |
| **Changing your five** | | At a lamp you've mended: anybody whose party chat you've had, up to five. Whoever stays keeps how she is; whoever comes in is rested | HR7 |
| **Keepsakes** | At your workbench, at home: make one, once a week | Free her in the square, and what she leaves behind is a keepsake | HR26 |
| **Lantern night** | The winter festival, after dusk, at the well's page: lower a light, beside whoever went with you | Every lamp of the home crossing is lit, 10 more Light for each light beside yours (30 at most), and supper and one more go down with you ([running the city](city.md#lantern-night)) | HR29 |

- **Which keepsake.** The next one you haven't got, in the battle spec's order (HR26). There are twelve, so finding and making
  them goes on for a long time, and the last one found is the last one there is.
- **Putting one in her charm** is on her page's Battle tab, at home: her charm holds two, and three from the lantern's 15th rank.
  A keepsake that goes in one charm leaves any other (HR26).
- **Riding past streets** leaves what's in them: their fights, their lamps' gifts and the thing on tonight's list there. It's a
  shortcut, not a free night.
- **What it costs:** nothing but the choice. Mending, packing and making each take a tap at home and no part of the day, as
  the Mayor's errands do on the desk.
- **The words** are the game's plain labels. A keepsake's name is the pack's (HR26): the world piece `keepsake/<id>/name`, a scene with one narrate step as a kind's name is, read by
  `readKeepsakeNames` (`apps/web/src/battle/keepsakes.ts`) for the workbench and her charm. Until it has one, the game's own word
  stands, and the screen says what the keepsake does beside it.

## Built in M4

From [the pillars review](pillars.md)'s rounds. Each packet set its numbers here, in the same pull request as its code.

### What you noticed by day

> **Built** in [#374](https://github.com/luismlorenzana/uma-farm/issues/374), from the battle spec's HR29 ("You meet a coven woman
> in public and notice what she misses → you can answer her offer") and HR30, and the canon's `games/farm/homes.md` (each street
> half is a coven's public face). The review found the rules had the answer (`know`, and `noticed` in a fight's order) and nothing
> in play ever set it. Now `noticedIn` and `road/notice` in `packages/rules/road` keep it, `known` and the night in
> `packages/rules/battle/module.ts` read it, and the bout says so (`apps/web/src/road/Bout.tsx`).

- **Where you notice:** a street chapter's `objective` bout is its coven's public face ([a bout by day](#a-bout-by-day)). The
  first street's coven is the city's outer one, and the second's its inner, as in [the covens' halves](#the-covens-halves).
- **How:** win that bout without a wrong answer (it's won at its third right answer, so every answer you gave was right), and
  you've noticed what that coven's women miss: the bout says so. A win with a slip carries the chapter on, as before, and notices
  nothing.
- **What it does:** in any fight against one of that coven's women (a chapter's named fight, her op on the first front, the heart
  of her city's mirror, or the well's square on a night it's her coven) her offer has the third answer, *I know what you lost*,
  once a fight: she's dazzled, with a third of that mask left (HR30).
- **It's kept** in the save, by coven, for good. The words are the pack's: `foe/<slot>/lost/<n>`, which the story already writes for
  her offer, says what you noticed.

### The well's square, and the run

> **Built** in [#375](https://github.com/luismlorenzana/uma-farm/issues/375), from the battle spec's HR4, HR6 and HR30, and the
> canon's `games/farm/foes.md` (ten covens). The review found every night at the well ended against the same Storm Herald, and HR6's
> run wasn't built. The rules are `squareTonight` in `packages/rules/battle/regions.ts`, `lastSquare` and the run's rank in
> `module.ts`, and `finds` in `night.ts`; the numbers are `NIGHT.square` and `NIGHT.run`.

- **A different coven each night.** The home crossing's square holds the rules' own coven woman, and tonight's coven is
  one of the ten, dealt from the night's seed, never last night's. She has her coven's rule, her rank's masks and one twist (the
  foes' page), and her pane is her coven's colour.
- **Her rank grows with the lantern:** a Lieutenant, two masks, until the lantern's rank 10; a Herald, three masks, from there.
- **The run** (HR6: staying is greed, never a trap). Each lamp you've lit tonight without going home makes what you find better:
  a thing on tonight's list brings the lantern 5 rank points more for each lamp lit before you found it, so 5, 10, 15 or 20. Going
  home keeps everything, and the next night's run starts again.
- **The well's page** names tonight's coven by its colour, so you can bring the five who answer her.
- **What it does to the odds:** a varied square is harder to plan for than the one Storm Herald was. A careful player who meets the
  streets head on now frees her about 55 times in 100 once there (it was 69 against the Herald), 79 after working late and 81
  after supper for six ([the battle spec's night table](rpg/definition.md#whats-built)). A loss there costs only the run.
- **The run speeds the lantern:** each region's rank moved up two or three to match where a save now arrives (the table
  [above](#the-regions), and the battle spec's campaign), and the campaign ends near rank 44.

## What the story lane writes

The code builds on what's there and says plain words of its own until the story has its piece.
[#339](https://github.com/luismlorenzana/uma-farm/issues/339), for the story lane, names the kinds of piece, never their words:

| Piece | What it is |
|---|---|
| `back/<thing>/<n>` | The day after a night: whoever carried a lost thing home gives it back and tells the Mayor. `{who}` is her. One set for each kind of thing on the list |
| `bout/<kind>/<mood>/<n>` | What the other side says in a bout by day, by the street's kind and the round's mood |
| `place/<city>-base/<job>` | What each of a base's three jobs is, in that base's own words |
| `keepsake/<id>/name` | A keepsake's name, for each of the twelve (HR26): a world piece the story writes, a scene with one narrate step, made plain (uma-platform [#531](https://github.com/luismlorenzana/uma-platform/issues/531)) |
| `place/hollow-<region>/<part>` | The name of each of a region's six places: `way`, `street-1`, `street-2`, `street-3`, `heart` and `camp`, for each of `well`, `storm-steel`, `tide-dream`, `flame-radiance`, `shade-frost`, `gale-thorn` and `deep` ([The regions](#places-names)) |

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
| Side doors | `packages/rules/battle/regions.ts` (`doors`), `night.ts` (`rpg/door`), the street on the stage | #340 |
| Changing your five | `night.ts` (`rpg/five`), `apps/web/src/night/Five.tsx` | #340 |
| Keepsakes found and made, and her charm | `module.ts` (`rpg/make`), `apps/web/src/city/Pages.tsx` (the workbench), `apps/web/src/battle/HerBattle.tsx` | #340 |
| The seven regions, their streets and ranks, and the map of them | `packages/rules/battle/regions.ts`, `packages/rules/sim/regions.ts` | [#348](https://github.com/luismlorenzana/uma-farm/issues/348) |
| A city's mirror by night, from its trip, and its op fought there | `apps/web/src/road/Road.tsx` and `mirror.ts` (`mirrorOf`), `apps/web/src/battle/StoryBattle.tsx` | #348 |
| Each region's look | `apps/web/src/battle/stage/street.ts` (`LOOKS`, and the props and landmarks) | #348 |
