# The Farm's city

> **Status: 26 December 2026. Built:** the places and their rules in `packages/rules/world`, and the screens in `apps/web/src/city`. What
> the city is, who lives where and what it knows is the canon's: `games/farm/hub.md`, `games/farm/player.md` and the shared
> `pages/world.md`. Where this page and the canon differ, the canon wins. How a place is walked and drawn is uma-stage's
> ([its guide](https://github.com/luismlorenzana/uma-platform/blob/main/packages/stage/README.md)). **Held** since
> [#472](https://github.com/luismlorenzana/uma-farm/issues/472): every rule here has a test, named in [how it's checked](#how-its-checked).

## The short answer

- **By day you walk the city to find her.** Five quarters, your own house and the station: ten places, joined by doors.
- **She's where her day put her.** Life says who's at work, who's out and who came along, and she's standing there.
- **The map reaches every quarter, the house and the station in one tap,** and shows who you know in each quarter at this time of
  day. The house's own rooms (the café, upstairs and the yard) are a door away from it, so the map has no button for each.
- **You're a lantern.** The player is never drawn, so what goes down the street is the light you carry.
- **Your house is home, office and a table for six.** The desk, the radio and the pantry are things in its rooms.
- **You never farm.** Five farms on the edge each send a cart in every morning, and the pantry has what came.
- **No name is written in this game's code.** Every place's name is the pack's.

## The places

| Id | What it is | What's there |
|---|---|---|
| `house` | Behind the café. You start here | The long table, your desk, the radio, the pantry, a workbench |
| `cafe` | The front of the house, open to the street | People, at the counter and the tables |
| `upstairs` | Your room, and one for whoever stays | The rooms: each woman who moves in chooses hers ([your house](city.md#your-house)) |
| `yard` | Out at the back | The well: by night, the way down ([the night](night.md)) |
| `market`, `hill`, `river`, `works`, `shore` | The five quarters, one for each group of Heroines | Somewhere for each of Life's four spots, a tram and a farm's cart |
| `station` | Its own hall, off the river | Five platforms, one for each city, and the trains to them ([the road](night.md#the-road)) |

- **Everywhere can be reached on foot.** The house opens on the café, upstairs and the yard; the café and the yard's gate open on the
  market. The market has a way to the hill, the works and the river, the river has one to the shore, and the station is off the river.
  The canon doesn't say which quarters touch, so that's this page's choice.
- **Two people fit at each spot:** her, and whoever's with her. Anybody else there is on the map but not in the street.
- **Two more are only passing through,** outdoors, in the café and in the station. They aren't Heroines, they have nothing to say, and
  they carry no mark. Your own rooms have nobody in them who wasn't asked in.

### Doors that open a page

| Door | Page |
|---|---|
| **The tram,** in every quarter | The map. The button in the corner opens it too |
| **The radio,** in the market and in your kitchen | The weather, then Life's small stories about other women, a line a day; and the day before the council sits, its interview room ([running the city](city.md#the-radios-interview)) |
| **Your desk** | Life's matter of the day. Two answers each day. Your choice marks its quarter on foot and on the map |
| **The pantry** | What five carts brought in this morning |
| **A farm's cart,** in every quarter | Its good today, and what else it sends |
| **A platform** | Where the line goes, and its train once one of that city's teams has played its Act I ([the road](night.md#the-road)). Until then, that it isn't running yet |
| **The well,** in the yard | [The night](night.md): only a well by day, and the way down by night once a team has had its party chat. By day it also has the errands for tonight: a street lamp to mend and supper to ask for |
| **Your workbench,** in the house | A keepsake made once a week ([the night's extras](night.md#the-nights-extras)) |

## Finding her

1. **The map** shows a face for everybody you know, in the quarter she's in now: four a quarter, and then how many more (`+2`), since a
   quarter's tile has room for four at 844 × 390. A red ring means she has something for you today. A `?` is the one new woman who's
   looking for you.
2. **In the street** she has a mark over her: `•••`, or `!` when she has something, or `?` when you haven't met.
3. **Tap her** and you walk up to her. You look at each other, and the visit is Life's.

- **No mark, no visit.** She has none when you've seen her today, when there's no time left, in the evening, or when this part of the day
  already belongs to another quarter. The map fades her there and says it's for another time of day. You can still walk anywhere.
- **Her visit opens over the city,** at `life/visit/<her>`, and going back brings you to the place you were in. The same streets sit under the day's ribbon and the full map. See [the day](life.md).

## The farms' carts

Fifteen goods, three to a farm. Each morning a farm sends one of its three, and sends all three before any comes round again. It's worked
out from the save's seed and the day, so nothing is stored. `cartsOn(seed, day)` is what a night's camp reads
([the night](night.md), "Camp").

## What the city knows by day

Nothing on these screens names the night, says what your light does, or says who anybody is after dark. The canon's table in
`games/farm/hub.md` is the rule, and it holds for every word added here.

## How it looks

- **Each quarter has its own paint** on the same drawn city: warm, slate, green-grey, brick red and pale. The house is the market's, and
  the station is the river's.
- **Three lights:** morning, day and dusk. A wet or snowy day is grey, with the lamps on. Indoors is lit, and warmer in the evening.
- **The name and the buttons stand along the bottom,** by your thumbs, because the doors at the back of a place are at the top. A name
  over a front shows once you're near enough to read it.
- **Words grow until the picture's full,** as in a fight: never fewer than 43 letters across and 22 down.

## What it costs

A measurement, not a rule: taken once, on 26 December 2026, on a computer, on the middle setting, against uma-stage's budget for a
mid-range phone. No test holds it; it's measured again when a place grows. The heaviest place of the ten:

| | The most any place uses | The budget |
|---|---|---|
| Draws a frame | 88 | 220 |
| Triangles | 35,000 | 180,000 |
| Memory for pictures | 25 MB | 140 MB |

A real phone's frame rate hasn't been measured. A phone that can't draw in 3D gets the same people
and doors as buttons on paper, and CI's Chrome is one of those.

## Names

A place's id says what it is, and its name comes from the pack at `place/<id>`:

| What | Its id in the pack | Until the pack has one |
|---|---|---|
| A quarter, or a spot in one | Life's own id for it | Life's id, read out |
| The house, the café, upstairs, the yard, the station, the radio | `city-house`, the café's and the station's Life ids, `city-upstairs`, `city-yard`, `city-radio` | A plain word: Home, The café, Upstairs, The yard, The station, The radio (`WORDS.places`) |
| A farm | `<Life's id for its quarter>-farm` | The same, read out |
| A city on the line | From the pack's own chapters, `home/<city>/…` | Its platform's number |

## Adding to it

- **A place** is data in `packages/rules/world`: patches of floor, things by name, doors and spots. `world.test.ts` walks every one, and
  says where one is wrong: a spot nobody can reach, or a door that doesn't come back.
- **A thing** is a function in `apps/web/src/city/kit.ts`, made of the drawn kit's own materials, so it's drawn in the same pass.
- **See it:** `node scripts/check-feel.mjs days` in `apps/web` walks it in a real Chrome, at both phone sizes and both ends of the text
  sizes.

## How it's checked

| What | The test |
|---|---|
| Ten places, five platforms, the joins (the yard's gate included), a table for six and the house's rooms | `world.test.ts`, "the places as the page counts them" |
| Fifteen goods, three a farm, and all three before any comes round again | `world.test.ts`, "the farms" |
| Her mark (`•••`, `!`, `?`), and none, with no visit, when seen, out of visits, in the evening or in another quarter's part | `who.test.ts`, "her mark in the street" (`markOf`, `about`) |
| Four faces a quarter and `+N`; a quarter faded for another time of day | `who.test.ts`, "the map" (`facesOf`, `laterIn`) |
| Two passers-by outdoors, in the café and in the station, none in your rooms, never a Heroine, with no mark | `who.test.ts`, "the places' passers-by" (`passersBy`) |
| Each quarter's paint, the three lights, indoors warmer at night, a wet day grey with its lamps on, the radio's forecast | `who.test.ts`, "how it looks" |
| A platform's train not running until a team's Act I | `arc.test.ts` (`lineRuns`) |
| The name and buttons along the bottom, and never fewer than 43 letters across and 22 down, at both sizes | `apps/web/scripts/check-feel.mjs`, in CI's build |

CI draws the city on paper, so the street's marks are never drawn under test: the logic behind them is held instead.

