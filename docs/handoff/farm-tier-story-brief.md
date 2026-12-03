# Story handoff for Tier 1

Prepare the first playable five-town story edition from the current FX5 candidate. Use the Farm worktree's ignored `content/tier-releases/tier-1-roster.json` as the selection. Its `active` list has 50 characters. Match them by `storyId` and use `rankerId` to reconcile Ranker changes. Keep the wider FX5 candidate as the authoring source for future editions. Deliver the filtered game files in a separate private candidate so the release can be checked on its own.

## Start with these sources

- The regional candidate in `uma-story-authoring/content/farm/candidates/fx/`, including `fx/identities.json`, `fx/towns.json`, and the existing chapters, scenes and pair files.
- FX5's `packets/fx/fx5/handback/delivery.md` and the [five-town story format](../five-town-story-format.md).
- `content/tier-releases/tier-1-audit.json` in the Farm worktree for the slot, route, visit, staffing and published-art baseline. No roster selection from a title, nickname, tier label, portrait, or franchise name.

## Write the playable Tier 1 edition

| Work | What to deliver |
|---|---|
| Cast and books | Include the 50 selected cast entries, bibles and routes. Keep game IDs and already-earned scene and pair keys. Check all current profile and Library text, birthdays, ranks, class groupings, talents and unlock cues for references outside the tier. Fill the story as each character's own route, with a full first meeting through post-marriage life. Reuse the accepted Willowmere writing where it fits the smaller roster. |
| Shared scenes | Review the 183 route events with exact inactive speaker or actor references first. Check all 50 routes and all shared files for prose references as well. For a required beat, write a complete Tier 1 version that preserves the intent and beat, using an appropriate active speaker, a generic service line or a solo version. Keep the wider original for a later tier when its full cast is available. Optional beats may wait if their absence leaves the player a complete path. |
| Pair talks and duos | Include Tier 1 ties and pair levels whose participants, cameos, and triggers all fit the release. The candidate has 123 ties, 107 pair files and four household duos by Tier 1 endpoint. Review each retained file against the roster, including paired night dialogue. Keep cross-tier relationships in the authoring backlog and attach them to their debut tier. A Tier 1 actor remains eligible for solo relationship progress, proposals, wedding, Greater Love and True Love without any duo. |
| Places and jobs | Keep the shared town spots, venues, professions and service rules with five local openings and local names, notes, and household branches as needed. The towns use the current FX5 map and stable place IDs. Leave an office seat unfilled when her assigned character is outside Tier 1. Use neutral lines when a counter is open without its assigned Uma. The fourteen common story roles can appear in any town according to the FX5 contract. |
| Visits and dates | The candidate's 160 Tier 1 newcomer visits already name active hosts. Verify host co-presence against Tier 1 routes, seasonal rotation and retained schedules. Keep the original outing when a visit cannot play. Use a character's own town for normal jobs, homes and places. The owner will send any approved display-name changes through the world fields. |
| Estate, festivals and endings | First meetings, affection ranks, proposals, weddings, moving in, solo visits, post-marriage birthdays and anniversaries, plus five-spouse celebrations and the finale all need playable text with the Tier 1 cast. Keep the common Farmhouse cue and the single valley Harvest Cup. Use a release-appropriate cast and speaker set for every shared event. |
| Art cues | Give the game session per-scene outfit, expression, place/backdrop, splash, and replay cue IDs. Mark optional or intentionally shared art so the release can check coverage correctly. Send art requirements to the owner. |

## Hand back one package per tier

Deliver the accepted candidate, a membership list, and a decision table for every changed or deferred beat. For a bridge, name its stable route event or pair key, its required participant IDs, the tier that introduces it, and whether an earlier same-key version exists. Use separate source editions for alternate scripts. The compiled release presents only the chosen edition and keeps earlier earned receipts valid when the new script becomes playable.

Include a count by town, unresolved references, rejected or skipped pieces, explicit fallback choices, and the story-check output. Resolve the inherited FX1 dream minimum and FX5 distribution conflict in the story project so the Tier 1 release gate is intentional and green. Report the accepted rule in the handback. Run the full gate on the actual delivery tree and include the game reader's full required-route check when available.

Later tiers follow the same procedure. Author the added characters' complete stories and their bridges to previously released actors. Keep the Tier 1 edition separately reproducible. Leave unreleased material in the private candidate. The Farm game session compiles and promotes the release with the matching build and assets. [Release packet](tasks/farm-tier-releases.md)
