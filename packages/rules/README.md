# Uma Farm's rules

The game's own rules: pure, seeded and tested, with no React, no network and no storage. Every fight can be
replayed from its commands.

| Folder | What | Spec |
|---|---|---|
| `battle/` | The Hollow's fight and the night around it, imported as `@farm/rules/battle` | [docs/rpg/definition.md](../../docs/rpg/definition.md) |

```sh
pnpm --filter @farm/rules test
```

## `battle/`

Harvested from the old repo by [#273](https://github.com/luismlorenzana/uma-farm/issues/273), with the flourishes and
petals from `feat/rpg-petals`. [#277](https://github.com/luismlorenzana/uma-farm/issues/277) checks each rule against
the spec and the canon and finishes it.

| File | What it holds |
|---|---|
| `battle.ts` | One fight: the turn line, Dazzle and Kindle, passing, the glass, Full Bloom, asking, masks and offers (HR8–HR23, HR27, HR30) |
| `elements.ts` | The ten elements, ways of fighting, parts, habits, moods, troubles and petals |
| `encounters.ts` | Which foes are in which fight. `first` takes the opposite of whatever colour she has (HR31) |
| `streets.ts` | The three streets and the square, and how a lost thing notices, chases and gives up (HR1–HR3) |
| `night.ts` | What carries from fight to fight, the lamps, and going home (HR3–HR7) |
| `module.ts` | The Hollow's part of a save. `rpg` is the uma-engine `Module` the shell takes |
| `numbers.ts` | Every number that decides how hard it is |
| `contracts.ts` | What it shares with uma-engine: its refusals, and a copy of the bond until uma-platform [#283](https://github.com/luismlorenzana/uma-platform/issues/283) is released |

**Know before you build on it:**

- **The petals work and aren't balanced.** With each petal's first side on, hitting with your own colours and nothing else
  wins the fight against three every time, up from 58%. Leave `flourish` and `petals` out of a Heroine's row and the
  fight is as it was. The spec's "What's built" has the table.
- **A trouble jumps from any foe that falls** while a Heroine with that flourish stands, whoever left it. The spec says
  only a trouble *she* left. It makes no difference while only a Trickster leaves them.
- **Five parts are built of the spec's six,** and the canon's `games/farm/power.md` has its own five. #277 settles it.
