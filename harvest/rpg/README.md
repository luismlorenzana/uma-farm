# The streets, waiting

What's left of the old battle's screens, now that the fight is in the app (`apps/web/src/battle/`): the night out in three streets and a
square, and the short walk before her opening. They implement [the spec](../../docs/rpg/definition.md)'s "Exploring" and "A night out". The
rules under them run already, in `@farm/rules/battle`.

**Taken by** [#280](https://github.com/luismlorenzana/uma-farm/issues/280), and the walk perhaps by
[#284](https://github.com/luismlorenzana/uma-farm/issues/284).

| File | What |
|---|---|
| `Streets.tsx`, `Streets.test.tsx` | The night out: the streets, the lamps, what you find, and going home |
| `Stick.tsx` | The thumb that walks, anywhere on the left |
| `Walk.tsx` | Twenty seconds of grey street before her first fight. The scene as written lights the lantern itself, so nothing opens this now |
| `stage/roam.ts` | Who's out on a street, what they see, and who's behind you |
| `stage/out.ts` | The parts of the arena a street needs: opening one, walking it, its lamp, its tram, and the space cleared for a fight. Methods, to go back into `apps/web/src/battle/stage/arena.ts` |
| `words.ts` | The streets' words, and the walk's |
| `streets.css` | How it all looked, in pixels |

`apps/web/src/battle/stage/street.ts` still builds a whole region from its plan, though only the fight's own street is opened.

**What has changed under it:**

| Then | Now |
|---|---|
| `useHost()`, with sound and a mute button of its own | `useTable()` (`host.tsx`). Sound is the shell's |
| Five invented Heroines in `cast.ts` | `readCast` (`cast.ts`) brings anybody from the pack, with her sheet |
| `useArena()` and `LookStage` | `useStage()`, which falls back to paper, and `SceneStage`. A street has no paper version yet |
| Pixels, and a smaller layout for the smaller phone | Letters: 52 by 24, and never fewer than 43 by 22. `hollow.css` shows how |
| The lamps' talk, written here | The pack's `party/<n>/chat/lamp/<n>`, offered at a lamp by `useChats()` |
| `Night` played one named fight | A night's fights come from `rpg/meet`. `Fight` takes a stage and hands back a report |

**Before it ships:** it has never been played on a phone.
