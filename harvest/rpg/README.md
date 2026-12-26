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

## What changed under it

#277 finished the rules after these screens were written. In `@farm/rules/battle` now:

| Then | Now |
|---|---|
| Parts `star`, `shield`, `healer`, `muse` | The canon's five: `striker`, `guard`, `support`, `blaster`, and `trickster` as before. Lifts are a Support's second skill, and a Blaster leaves drops |
| Two skills, `colour` and `part` | Four: `second` and `other` too. `skillsOf(fight)` says which she has, and `aimOf(hero, how)` whether to ask who for |
| `costOf(fight, 'colour')`, `N.colourCost`, `N.partCost` | `costOf` takes any skill, and the numbers are `N.cost` |
| `hero.bright` and the `bright` event | `hero.states` and `foe.states`: three lifts and three drops with turns left. The event is `state` |
| `answers: boolean` | How hard she hits back, 0 when she doesn't |
| `panes: Element[]` | `Pane[]`: `elementOf` and `cutOf` read one, and `priceOf` says what it costs. `wash` and `ward` are the wide pane and the ward that are up |
| `forAll`, `helps` | `aimOf` |
| Encounters by element | `encounter(id, { heroes, panes })`: a foe's colour comes from who's meant to answer it |
| New events | `ward`, `decoy`, `keepsake`, and one for each coven's rule and twist (`fight.ts`). `crack` is also a Blaster's sting |
| The Herald's plan `storm`, and one boss at `foes[0]` | Plan `lead`, up to three of them, with `dealer` saying whose offer it is. Doubles and roots are foes too, and `counted(fight)` leaves them out |
| Nothing hidden | `unsure(fight)`: what a Shade or a Dream woman hides until the lantern acts. Never read a foe's `plan` to draw her |
| `Host.tonight`'s bonds | Not needed: `rpg` asks Life itself. `noticed` still is |

**The room it has: none.** With the rules plugged in, the first load is 180.3 KB of 180. The shell has to load them as the game
opens (uma-platform [#313](https://github.com/luismlorenzana/uma-platform/issues/313)), and everything here loads on demand, its host too.

**Before it ships:**

- `Streets.tsx`, `Night.tsx` and `Page.tsx` play the invented five by name. A real party comes from the pack.
- The petals' screens have tests, and nobody has looked at them on a phone yet.
- `rpg.css` is one file of long lines. Split it as the screens move.
