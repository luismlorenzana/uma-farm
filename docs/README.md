# Uma Farm's specs

One page for each system. Code and tests cite these pages by path, never a record id.

| Page | What it settles |
|---|---|
| [life.md](life.md) ([as a page](pages/life.html)) | Visits, desk choices, festivals and dates |
| [story.md](story.md) ([as a page](pages/story.html)) | Starting a save, finding chapters and completing a party |
| [rpg/definition.md](rpg/definition.md) ([as a page](rpg/definition.html)) | The battle: the Hollow, its fights and its foes |
| [foes.md](foes.md) ([as a page](pages/foes.html)) | The ten covens' rules, their ranks and twists, the lost things, and freeing |
| [look.md](look.md) ([as a page](pages/look.html)) | How the game looks by day and in the Hollow, its title, and what it calls things |
| [world.md](world.md) ([as a page](pages/world.html)) | The city you walk: its places, finding her, the map, the radio and the farms' carts |
| [night.md](night.md) ([as a page](pages/night.html)) | Going down at night, the streets, camp, lost things given back, and the road to the five cities |
| [op.md](op.md) ([as a page](pages/op.html)) | A city's op: two fronts at once, one lantern, and how they link |
| [pillars.md](pillars.md) ([as a page](pages/pillars.html)) | The four pillars reviewed against the docs and the code, and M4's packets in order |
| [city.md](city.md) ([as a page](pages/city.html)) | Running the city: standing, projects, the council, what comes home, and your house |
| [contests.md](contests.md) ([as a page](pages/contests.html)) | The festival contests: your team, five events and the hand-off |

- **A page opens with "The short answer":** what the system is and what it's for, in a few lines a player would understand. The
  detail comes after.
- **It cites the canon by path,** such as `games/farm/index.md` in uma-canon, and never copies canon or story text. Where they
  differ, the canon wins.
- **It changes in the same commit as the rule it describes.** There's no decision log.
- **It has a desktop page:** add the doc to `PAGES` in `scripts/docs-pages.mjs`, then run `pnpm docs:update`.
