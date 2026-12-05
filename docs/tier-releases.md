# Farm tier releases

The live Tier 1 edition opens five towns and farms, with ten residents per town and one shared estate. It uses the W74 story and Ranker revision 468, selected by franchise group and stable identity. Later tiers add their own cast, story, art and eligible shared scenes.

| Ranker group | Town and farm | Save sector |
|---|---|---|
| UMA | Willowmere and Summerfield | town-1 |
| GEN | Rookhaven and Oakfield | town-2 |
| ZZZ | Larkcliff and Highfield | town-3 |
| WUWA | Emberwick and Amberfield | town-4 |
| HSR | Heronsford and Reedfield | town-5 |

## Roster and story

Pin the Ranker annex by revision and the reviewed story IDs by actor. Towns and farms use the [five-town story format](five-town-story-format.md). The [story handoff](handoff/farm-tier-story-brief.md) defines the package an author delivers.

Select the released tiers explicitly. The release contains their cast, authored routes and shared scenes, plus the common town shell. For inactive tiers, ship only the mapping of stable IDs, tier, lane, slot and town. Prose, birthdays, schedules, scene keys and art for those actors stay in the authoring workspace. A new bridge becomes playable when every participant is active and the approved edition includes the scene. An office can have zero, one or two assigned workers. The counter stays available with neutral service text when the worker is absent.

An existing save opens the valley at the next unspent morning. Its farm becomes town-1. The remaining farms start independently. Earned wedding milestones keep their dates, and inactive relationship and scene receipts are held until their actors return. Only active spouses count for future milestones. An edition update must retain every previously released actor at the same home town.

## Build and readback

- Use `node scripts/story/tier-preview.mjs` to create an invented Tier 1 candidate. Add `--second` for a cumulative Tier 2 preview. Run it locally with a disposable save and keep owner-private mode off.
- Compile an approved edition with `node scripts/story/tier-release.mjs --from=<story-edition> --out=<ignored-content> --roster=<annex> --tiers=T1 --master=<scoped-source> --receipt=<approved-art-receipt> --build=<commit>`. When expanding, pass the cumulative tiers and `--previous=<active-roster>`.
- The approved standard-art receipt contains each exact path, SHA-256, active actors and look coverage. It records the reviewed story scene coverage. Verify dialogues and approved outfit expressions, thumbnails and full-size replays, all three 64×88 walking wardrobes, and the five pajama and five anniversary looks. The runtime scope blocks inactive actors' art and story paths.
- Farm ships only the spring, summer, fall and winter avatar crops. Generate those four profile crops per resident. The tier compiler removes other profile bindings and drops their files when no retained art references them. Dialogue bases and facial expressions keep their own bindings.
- Run `node scripts/story/tier-promote.mjs --candidate=<staged-directory>` for local readback. A promotion uses `--promote --deployed-build=<commit> --expect-generation=<generation>` after the compatible baseline is deployed. Verify immutable bytes in the existing private Farm bucket before updating the pointer with its generation precondition.

## Production and device checks

For a first rollout, deploy the compatible baseline with `REGIONAL_RELEASE_ENABLED` unset. After the verified pointer names that build, set the variable to `1` and use the protected production workflow. Its tagged revision must pass readiness and signed-out authorization checks before receiving traffic. Verify the live build, regional mode, active release digest and save guard.

For every edition, test fresh and migrated saves, independent farms and the shared night, scope refusal for known inactive story and art, and compatible update and rollback. Play both landscape sizes and check the installed iPhone in Balanced and Saver, online and warm offline. Use a disposable save for recovery and crossover tests. Any production rollback keeps the pointer and save and uses a web/API pair compatible with the active edition.

Tier 1 launched after desktop playthroughs, scoped content and save migration checks, and immutable readback. The installed-iPhone review remains in the [active queue](handoff/README.md#open-packets).
