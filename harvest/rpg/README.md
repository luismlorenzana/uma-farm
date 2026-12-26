# The Hollow on screen

The battle's screens over the rules in `@farm/rules/battle`: her opening, the fight, and a night out in three streets and a
square. They implement [the spec](../../docs/rpg/definition.md)'s "The first fight", "Exploring", "The screen", "The
camera" and "The hit". The petals' screens are from `feat/rpg-petals`.

**Taken by** [#278](https://github.com/luismlorenzana/uma-farm/issues/278) (the fight) and
[#280](https://github.com/luismlorenzana/uma-farm/issues/280) (the streets, the lamps and home).

| Files | What | For |
|---|---|---|
| `Fight.tsx`, `Hud.tsx`, `Glass.tsx`, `parts.tsx`, `spread.ts` | The fight: commands, the turn line, the five, the lantern, asking, offers, and the windows of glass behind a Bloom | #278 |
| `Night.tsx`, `Walk.tsx`, `Bloom.tsx`, `StoryBattle.tsx` | One fight from the street to its end. `StoryBattle` is what a scene's `battle` step opens | #278, #284 |
| `Page.tsx` | Her page: her flourish and her two petals. Nothing opens it yet. The spec puts it at the Lantern House | #278 |
| `Streets.tsx`, `Stick.tsx` | The night out, and the thumb that walks it. Nothing opens it yet: the two ways in are #280's | #280 |
| `stage/`, `useArena.ts` | The three.js stage on uma-stage's `LookStage`: the street, the camera, the figures and the walking | Both |
| `art/paper.ts`, `cast.ts` | Paper figures drawn in code, and five invented Heroines. Stand-ins until the pack and the art library send real ones | Both |
| `theme.ts`, `rpg.css` | The look: stained glass on grey, element colours and shapes, how long a hit holds | Both |
| `words.ts` | Every word it shows. All stand-ins, until the golden texts | Both |
| `host.tsx` | What it needs from the game around it: the save's part, a way to change it, the day's bonds, and sound | Both |
| `sound.ts` | The names the screens call, and sounds made by the phone. Sound is parked, so only `SILENT` runs | Both |
| `extension.tsx` | How the shell finds the fights: the rules in the save, and a host around each screen. It moves to `apps/web/src/battle/extension.tsx` with them | #278 |

**What it used from the old app:** its package for the rules (now `@farm/rules/battle`), three.js, and uma-stage's look
path. Nothing else: no save, no API and no master data.

**Left behind:** the dev page, the menu that opened any fight, and the "how was your evening?" picker that set your bonds.
They were for trying it out, and the real game has no such screens. `Host.tonight` takes the picker's place: Life fills it.

**Before it ships:**

- `Streets.tsx`, `Night.tsx` and `Page.tsx` play the invented five by name. A real party comes from the pack.
- The petals' screens have tests, and nobody has looked at them on a phone yet.
- `rpg.css` is one file of long lines. Split it as the screens move.
