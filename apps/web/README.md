# Uma Farm's app

uma-kit's shell with the Farm's look, words and parts. `pnpm --filter web dev` runs it on http://127.0.0.1:5194, and
`pnpm --filter api dev` runs its API beside it. Without the API it says it's offline, and plays on.

| File | What |
|---|---|
| `src/settings.ts` | The game's words, and its parts in order: Life, the battle, the title's picture, and pictures drawn by code |
| `src/battle/` | The Hollow's fight on the phone, and the Battle tab on her page. [How it's put together](#the-fight) |
| `src/city/` | The city you walk. [How it's put together](#the-city) |
| `src/Game.tsx` | The shell, dressed |
| `src/opening.ts` | What plays until a story is released to the game, and all a visitor with no account ever sees: an invented opening with her first fight in it, and plain names for the places |
| `src/look/` | The Farm's look: its colours by day and in the Hollow, the title's picture, and the lantern. [The spec](../../docs/look.md) |
| `src/courtship.test.ts` | Whoever the library restricts is never drawn in a courting picture, by any layer the game adds |
| `src/firebase.ts`, `.env.production` | Sign-in. The values are the web app's public ones, safe in a build |
| `public/icons/` | The app's icon, `src/look/lantern.svg` in four sizes: `icon-192`, `icon-512`, `maskable-512` and `touch-180` |

## The fight

A scene opens it (`StoryBattle`), the rules decide everything, and the save has every move. [The spec](../../docs/rpg/definition.md) says
how it should look and feel.

| File in `src/battle/` | What |
|---|---|
| `extension.tsx` | How the shell finds it: the rules as the game opens, and the screens when a scene is about to need them |
| `StoryBattle.tsx`, `Meeting.tsx` | Who goes down and what's there, from the pack. Then one fight, from the street going grey to its end |
| `Fight.tsx` | Plays what the rules did, one event at a time, then waits for you |
| `Hud.tsx`, `Moments.tsx`, `Glass.tsx`, `parts.tsx` | What's on the screen: always, when it stops for something, the windows of glass, and the small marks |
| `reflect.ts`, `tell.ts`, `teach.ts` | What the picture knows after each event, what's said about it, and what's new to you |
| `cast.ts`, `lines.ts`, `words.ts` | Who everybody is and what they say, from the pack, and the game's own words |
| `stage/` | `Arena`, the street in 3D on uma-stage. `Flat`, the same fight on paper, for a phone that can't. `spots.ts`, where everybody stands |
| `art/paper.ts` | How fighters are drawn until they have pictures of their own |
| `HerBattle.tsx` | The Battle tab on her page |

**Playing it as a person would:** `pnpm --filter web play` starts at the title with a new save, wins her opening's fight, sees her page and
keeps an evening, closes the app in the middle twice, then starts a second game and loses the fight. It fails when one of [the first ten
minutes](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ux.md#the-playthrough) comes too late. `--tell` says every press and
its minute, and `--packs <folder>` plays a real story. It runs with `build`, on the game as it goes live.

**Seeing every kind of fight:** `node scripts/check-feel.mjs fights` plays them all in Chrome, through the real buttons, and holds each
screen to the shared rules. It runs with `build`. `scripts/fight-story.ts` is the invented story it plays, and `scripts/fight.ts` the robot
that plays it.

## The city

The places are data in `@farm/rules/world`, uma-stage walks them, and Life says who's where. [The spec](../../docs/world.md) says how it
should work.

| File in `src/city/` | What |
|---|---|
| `extension.ts` | How the shell finds it: a screen at `city/<place>`, and a line in the menu |
| `City.tsx` | The place you're in, its doors, who's in it, and the names over the fronts |
| `OnPaper.tsx` | The same place on a phone that can't draw in 3D |
| `Map.tsx`, `Pages.tsx` | The map, and what a door opens when it isn't another place |
| `who.ts` | Who's about, whether you can stop for her, and which of the pack's names belongs to what |
| `kit.ts` | The Farm's own things and paint over uma-stage's drawn city, and your lantern |
| `words.ts`, `city.css` | Its words, and how it looks |
