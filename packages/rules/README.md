# Uma Farm's rules

The game's own rules: pure, seeded and tested, with no React, no network and no storage. Every fight can be replayed from its
commands.

| Folder | What | Spec |
|---|---|---|
| `battle/` | The Hollow's fight and the night around it, imported as `@farm/rules/battle` | [docs/rpg/definition.md](../../docs/rpg/definition.md) |
| `sim/` | Simple players in code, and every table of odds on the spec page. Never shipped | The same |

```sh
pnpm --filter @farm/rules test
pnpm --filter @farm/rules simulate    # prints the odds as the rules are now
```

## `battle/`

| File | What it holds |
|---|---|
| `elements.ts` | The shared lists: ten elements, ways of fighting, the five parts, lifts and drops, habits, flourishes, petals, keepsakes, moods and troubles |
| `sheets.ts` | A Heroine from her five choices, and the check for a whole cast (HR22) |
| `numbers.ts` | Every number that decides how hard it is |
| `fight.ts` | What a fight is made of, and the small questions the rest ask of it |
| `battle.ts` | Whose turn it is and what she may do: skills, the chain, the lantern, Full Bloom, asking and offers (HR8–HR21, HR23, HR27) |
| `hits.ts` | What a Heroine does to a foe, and what follows from it |
| `foes.ts` | What a foe does with her move, and who stands in the way (HR14, HR30) |
| `glass.ts` | The forty panes, how many the lantern holds, and melting (HR18) |
| `encounters.ts` | Which foes are in which fight, coloured by who's meant to answer them (HR31, HR33) |
| `streets.ts` | The three streets and the square, and how a lost thing notices, chases and gives up (HR1–HR3) |
| `night.ts` | What carries from fight to fight, the lamps, and going home (HR3–HR7) |
| `module.ts` | The Hollow's part of a save: the lantern's rank, glass, petals and keepsakes (HR24–HR26). `rpg` is the uma-engine `Module` the shell takes |
| `contracts.ts` | What it shares with uma-engine |

**Know before you build on it:**

- **Life says what she is to you.** `rpg` asks `world.bond(her)` as a fight or a night begins, whatever the command says, and
  sends `battle/done` when a fight or a whole night is put away.
- **`readyFor(state, id, sheet)`** makes the Heroine who goes down: her sheet, her open petals, and what's in her charm.
- **Change a number, then run `simulate`** and write what it prints on the spec page. `sim/tables.test.ts` fails until they agree.
- **A new rule for a fight** goes in with its name in `elements.ts`, its number in `numbers.ts`, and its own line in
  `hers.test.ts`, which fails if one of the forty flourishes hasn't been tried. `sim/anything.test.ts` then plays 600 fights
  with everything on and random moves.
- **It joins the first load:** the save needs every module's rules as it opens. With them the app is at 177 KB of 180, before
  any screen.
