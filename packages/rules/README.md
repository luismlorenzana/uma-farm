# Uma Farm's rules

The game's own rules: pure, seeded and tested, with no React, no network and no storage. Every fight can be replayed from its
commands.

| Folder | What | Spec |
|---|---|---|
| `battle/` | The Hollow's fight and the night around it, imported as `@farm/rules/battle` | [docs/rpg/definition.md](../../docs/rpg/definition.md), and [docs/foes.md](../../docs/foes.md) for the foes |
| `road/` | The road: a bout by day in a city's street, the trip you're on, and the base's jobs, imported as `@farm/rules/road`. `road` is its uma-engine `Module` | [docs/night.md](../../docs/night.md), "The road" |
| `world/` | The city's places as data, who stands where, the farms' carts, and the city's facilities (`facilities.ts`), imported as `@farm/rules/world` | [docs/world.md](../../docs/world.md) |
| `sim/` | Simple players in code, and every table of odds on the spec page. Never shipped | The same |

```sh
pnpm --filter @farm/rules test
pnpm --filter @farm/rules simulate    # prints the odds as the rules are now
pnpm --filter @farm/rules figure      # draws docs/pages/regions.svg, the map of every region, from the rules
```

## `battle/`

| File | What it holds |
|---|---|
| `elements.ts` | The shared lists: ten elements, ways of fighting, the five parts, lifts and drops, habits, flourishes, petals, keepsakes, moods and troubles |
| `sheets.ts` | A Heroine from her five choices, one dealt to whoever has none yet, and the check for a whole cast (HR22) |
| `numbers.ts` | Every number that decides how hard it is |
| `fight.ts` | What a fight is made of, and the small questions the rest ask of it |
| `battle.ts` | Whose turn it is and what she may do: skills, the chain, the lantern, Full Bloom, asking and offers (HR8–HR21, HR23, HR27) |
| `hits.ts` | What a Heroine does to a foe, and what follows from it |
| `foes.ts` | What a foe does with her move, and who stands in the way (HR14, HR30) |
| `covens.ts` | The coven women: ten rules, three ranks, eight twists, and a woman from her sheet ([docs/foes.md](../../docs/foes.md)) |
| `glass.ts` | The forty panes, the ninety a freed woman can give you, how many the lantern holds, and melting (HR18) |
| `encounters.ts` | Which foes are in which fight, coloured by who's meant to answer them (HR31, HR33) |
| `meetings.ts` | Which fight a story means by its name, and in how many parts |
| `regions.ts` | The Hollow's seven regions, each three streets and a heart with its own rank and its kinds of lost thing, and what's in a street tonight (HR1, HR4) |
| `halves.ts` | Each coven's half of its city's mirror: whose half a street is, and each coven's rule there (HR4) |
| `kinds.ts` | The sixteen kinds of lost thing: each one's plan, habit, mood and stand-in picture (docs/foes.md, "The kinds") |
| `streets.ts` | What can stand in a street, and how a lost thing notices, chases and gives up (HR2, HR3) |
| `night.ts` | What carries from fight to fight, the lamps, camp, and going home (HR3–HR7, [docs/night.md](../../docs/night.md)) |
| `op.ts` | A city's op on two fronts: one lantern carried between them, one Light, and the links ([docs/op.md](../../docs/op.md)) |
| `module.ts` | The Hollow's part of a save: the lantern's rank, glass, petals and keepsakes (HR24–HR26), one night an evening, what's carried home and given back, and how hard. `rpg` is the uma-engine `Module` the shell takes, and it reads Life's day |
| `contracts.ts` | What it shares with uma-engine |

**Know before you build on it:**

- **Life says what she is to you.** `rpg` asks `world.bond(her)` as a fight or a night begins, whatever the command says, and
  sends `battle/done` when a fight or a whole night is put away.
- **`readyFor(state, id, sheet)`** makes the Heroine who goes down: her sheet, her open petals, and what's in her charm.
- **Change a number, then run `simulate`** and write what it prints on the spec page. `sim/tables.test.ts` fails until they agree.
- **A fight with coven women** gives them in its order: `leads: [{ slot, coven, rank, twist }]`, from the pack. `unsure(fight)` says what
  a Shade or a Dream woman is hiding from the player, and a screen has to honour it.
- **A new rule for a fight** goes in with its name in `elements.ts`, its number in `numbers.ts`, and its own line in
  `hers.test.ts`, which fails if one of the forty flourishes hasn't been tried. `sim/anything.test.ts` then plays 900 fights
  with everything on and random moves.
- **It loads as the game opens,** outside the first load, and the save isn't opened without it. `scripts/check-size.mjs` fails if it
  ever slips in.
- **An event for whatever changes.** The screen catches up with a step one event at a time (`apps/web/src/battle/reflect.ts`). A
  change with no event would make somebody's health jump, and `reflect.test.ts` would fail.
