# Chapters

## The short answer

Choose who to start with. Finish her chapter to start planning days. You can find someone else today and play her chapter from her page. Chapters groups the same stories by party and shows how many you have finished.

## Starting a save

The pack chooses the starting cast through `release/parties`. The first scene is the scene step of `story/first-day`. Carry the choice of lead through it into her own two scenes, `opening-1` and `opening-2`. The second has the solo encounter in [the battle spec](rpg/definition.md). Her page opens as soon as the first bond is recorded. Closing it resumes the next part, or opens the week if the chapter finished. A visit can still play `met` independently.

## Playing on

The day, introductions and asking around in the book use Life's calendar. A meeting makes her page available. Her page and Chapters use the same next unread scene. A chapter takes no calendar action. A finished chapter stays in the journal.

Read party membership in pack order. Count distinct finished chapters, including the one the player chose first. After all five, play the leader's `gathering` once, then the steps of `party/<number>/chat`. Both are conversation only. Continue the day afterwards. Then the team's Act I, its chapters of act 1, one at a time from the same button, each with its fight; once they're played its city's line runs ([the night](night.md#the-road), [#420](https://github.com/luismlorenzana/uma-farm/issues/420)). Save progress comes from completed scenes and the current scene, including a fight in progress.

## After a city's base

> **Built** in [#432](https://github.com/luismlorenzana/uma-farm/issues/432), on the golden stand-ins (uma-platform's
> `packages/stand-in-story/src/campaign.ts`: Act II's reveal, Act III per pair). `storyChapters`, `pairFront` and `nextOnTheRoad` in
> `apps/web/src/road/arc.ts`; the book's rows in `apps/web/src/ChapterPages.tsx`; the stronghold's two fronts in
> `apps/web/src/battle/StoryBattle.tsx`. Held by `arc.test.ts`, and CI's playthrough plays all four from the book.

| | The rule |
|---|---|
| **Which chapters** | The story's own (`story/<id>`) and each pair's (`pair/<n>/<id>`) of Acts II and III: the game's reveal, then a pair's crossing, its stronghold freed, and its homecoming. Acts IV and V are the deep's and home's |
| **When each opens** | Once everything in its `after` is done, as the pack writes it: the reveal after a city's base, a pair's crossing after the reveal and both its teams' evenings, and each of the rest after the one before |
| **Where it's played** | From the Chapters book, at its top: *The story · its title*, one button for each chapter open now. A chapter runs on through its own scenes and fights by itself, and never into the next chapter |
| **A pair's stronghold** | The `free` chapter's last fight is fought on two fronts, as a city's op is ([the op](op.md)): the pair's first team on the first, its sister team on the second, in their city's mirror, with the foes the chapter names. A team with no sister holds it alone |
| **Its fights** | Any other chapter fight is fought by the chapter's cast in the Hollow, and brings its lost thing home as every chapter does ([the night](night.md#lost-things-and-the-lost)) |

## The finale, and the ending

> **Built** in [#434](https://github.com/luismlorenzana/uma-farm/issues/434), on the golden stand-ins. `storyChapters`, `FINALE` and
> `finaleFronts` in `apps/web/src/road/arc.ts`; the finale's fronts and the deep in `apps/web/src/battle/StoryBattle.tsx`. Held by
> `arc.test.ts`, and CI's playthrough plays the invented finale and ending from the book.

| | The rule |
|---|---|
| **The finale** | The game's last fight, with everybody (`story/finale`, act 4): from the book once everything in its `after` is done, every city's node in the golden campaign. It's fought in the deep ([the night](night.md#the-deep)), on two fronts as an op is: its own five on the first, and on the second every team that has played its Act I, in the pack's order, up to three in waves; you choose their order when more than one could hold it |
| **The ending** | The game's ending (`story/ending`, act 5): from the book after the finale. Everybody who mattered, and then only a few |
| **The true ending** | The shared shell's to offer, as for every game: after the game's ending, once every side of the record is lit ([the two sides](#the-two-sides-of-the-shared-record)). The book never lists it |

## The first ten minutes

A new save gets a decision with a visible response. Keep that beat before the encounter. The second part goes straight from the scene into the fight. A second walk would repeat the action the scene just played. The first explanation belongs to the player’s partner. At the first knockdown she tells you why she can move again. Save that lesson through a retry. Each later fight introduces the next idea when it can actually be used.

The minute-five check asks for a pass. The opening in [HR31](rpg/definition.md#the-first-fight) is solo. A pass needs a second fighter under `games/farm/power.md`. Keep the extra move here and teach a handoff the first time another fighter can take it. Check both cases with the same phone controls. See #284.

Let the first page close onto the week once. Picking a face and a date pins a plan. Back takes you to the walk without spending a visit. A reload, a later chapter or a second visit to the page resumes normal play.

Check three consecutive fresh profiles at 844 × 390 with `pnpm --filter web play --packs <folder> --three`. Count the choice and response by minute two, a winnable and losable fight by five, her page by eight and a plan plus an action today by twenty. The word check and the first-use checks cover minute ten.
Use the golden pack built outside every repo. Each save, both completed scenes and the active opening must match
the supplied digest at the first fight. Keep the three verified digests and the four times per run.

## Sources

- Canon in `pages/bonds.md` and `games/farm/index.md`.
- Shared rules in `docs/life/definition.md` and pack addresses in `packages/stand-in-story/docs/pieces.md` in uma-platform.

## The two sides of the shared record

See the canon, `pages/soul.md` (the six sides), and the Platform contract for the shared record.

- **Heart** follows the closest bond. Each earned tier adds one fifth. True Love with any one companion fills it. The player can choose whom to get close to.
- **Deed** lights from the night's battles and the city's quests, as the canon names them: the covens freed and the acts
  ([#447](https://github.com/luismlorenzana/uma-farm/issues/447); `DEED`, `mirrorsCleared` and `actsDone` in `apps/web/src/sides.ts`,
  held by `sides.test.ts`). Wins alone light nothing.

  | Half | What lights it | Each |
  |---|---|---|
  | **The covens freed** | The five cities' mirrors, each by how far it's cleared: the save's `mirrors` against `CLEAR_MIRRORS` (two a coven, `packages/rules/battle/regions.ts`) | A tenth a mirror, in steps as it clears |
  | **The acts** | Act I: a city's arc begun (the road opens one only once one of its teams has played its Act I, so this is the first the save can show it); Act II: the reveal played; Act III: any pair's homecoming played; Act IV: the first city's node freed | An eighth an act |

  It's read from the save as it stands, so an older save counts what it's done, and the shared shell keeps the best each side has
  reached, so a side only ever fills. Act IV counts at the first node, not the finale, so the side's scene plays before the ending,
  never on top of it. **Act I from the save, not the book:** the record reads a side at once, with no time to open the pack, and a
  city's arc begun is the save's own sign that a team's Act I is done.

The shared shell keeps the best progress for the signed-in account. It waits for a free moment at home to offer a side scene. The true ending requires the ordinary ending here and both sides from all three games.
