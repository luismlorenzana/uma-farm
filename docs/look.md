# The Farm's look and words

> **Status: 26 December 2026. In the game,** from its first screen. The shell is the same in all three games
> ([uma-platform #278](https://github.com/luismlorenzana/uma-platform/issues/278)), and this is what makes it the Farm's.
> The tone comes from the canon's `pages/voice.md`, and the words from its `games/farm/index.md` and `games/farm/player.md`.
> Where they differ, the canon wins.

## The short answer

- **By day the city is paper:** café cream, brown ink and awning red, with soft corners.
- **By night the Hollow is grey,** and the menus are stained glass: panes cut on a slant, dark lead between them, lit from
  behind by your lantern.
- **The title is the city in the morning,** with the lantern lit in front of it, once its picture is approved. The app's icon is the
  same lantern.
- **One attribute turns day into night.** A screen in the Hollow puts `data-hollow` on its outermost element, and
  everything the shell draws around it changes.
- **The player is the Mayor,** a party is a **team**, and the romance bar is **Spark**. Spark is never named in a scene.

## Three places words can stand

| Where | What it looks like | What's there |
|---|---|---|
| **On a picture** | Pale words over a warm, dark shade | A scene's narration, the buttons in its corner, the name on a Heroine's own card |
| **On paper** | Brown ink on cream, and awning red for what matters most | The title, a new game, the menu, settings, the journal, every sheet, what people say, your answers |
| **In the Hollow** | Pale words on grey glass, and lantern amber for what matters most | The same parts, whenever the screen is in the Hollow or a scene is in a fight |

**The day's cream, ink and red are Uma Life's own.** Its screens and the shell's come one after the other all day, so
they share one paper.

**A part the shell adds later looks right before anybody dresses it.** Whatever isn't on the list of papers in
`farm.css` stays pale on dark, which can be read anywhere.

**A name plate is always dark on her colour.** Her colour can be any of 200, and most are light.

### The rules

| | By day | In the Hollow |
|---|---|---|
| **Shape** | Soft corners | Panes cut on a slant, never a rounded card |
| **Type** | A warm serif for titles, a round plain face for reading | One heavy, narrow, slanted face for names, titles and buttons, and a plain one for reading. Both are the phone's own, so nothing downloads |
| **Motion** | The shell's own | Panes snap in together, within 120 ms |
| **In the air** | Warm motes, rising | Pale ash, falling |
| **Colour as the only sign** | Never | Never: the strip on each pane is only glass |
| **Text size** | A page for reading grows all the way | A fight is a picture, so its words grow until it's full: never fewer than 43 letters across and 22 down |
| **Contrast** | At least 4.5 to 1 for every word, over any picture | The same |

A sheet in the Hollow hangs from a band of ten panes, one for each element, in the order and the colours of
[the battle spec](rpg/definition.md#how-it-looks-sounds-and-feels).

## The title

The game's name, a line under it, then **Continue**, **New game** and **Settings**. The words are on the left, so the
picture keeps its lantern on the right, on every phone.

The picture is drawn by code, and it isn't shown yet: since uma-engine 1.5 a title waits for an approved picture, in all three
games, and until then the words stand on plain cream. When one is approved and released in a pack it goes here, and nothing else
changes.

**The old icon is gone.** It was a carrot in a horseshoe over green fields, and the Farm is never about farming (the
canon's `games/farm/index.md`, "Never in the Farm").

## The words

| What | The Farm says | Where it's kept |
|---|---|---|
| **The player** | **Mayor.** It's how a scene speaks to you too, so it has no "the" in it. A line that needs one writes it | `WORDS.office` |
| **A party** | **A team,** and **teams** | Here. Nothing on screen says it yet: the cast's pages do ([uma-platform #282](https://github.com/luismlorenzana/uma-platform/issues/282)) |
| **The romance bar** | **Spark.** Screens may say it. A scene never does | Uma Life's own words for the Farm |
| **A new game asks** | What does the city call you? | `WORDS.askName` |
| **The line under the title** | A lamplit city that knows everybody | `WORDS.tagline` |
| **The five tiers** | You two have met · Friends · She trusts you · You're together · You promised | `WORDS.tiers` |

## Where it is

| To change | Where |
|---|---|
| **A colour, a shape or the type** | `apps/web/src/look/farm.css`, loaded after uma-engine's theme and Uma Life's styles |
| **The title's picture** | `apps/web/src/look/title.ts` |
| **The lantern** | `apps/web/src/look/lantern.svg`, which the title and the icons share |
| **The icons** | `apps/web/public/icons/`, four sizes made from `lantern.svg`. `maskable-512` has more room around it, because phones cut its corners off |
| **The words** | `apps/web/src/settings.ts` |

`apps/web/src/look/look.test.ts` holds the contrast in all three places, and the title's picture.
