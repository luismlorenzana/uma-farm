# Farm tier releases

Ship Tier 1 as the first five-town release. It contains the ten Tier 1 members of each Ranker franchise group. Every town and farm opens in that release, with ten residents per town and one shared estate. Later tiers add their own cast and story to the same save. The release team selects each tier explicitly.

Use the [story-session brief](../farm-tier-story-brief.md) for writing. Use the [FX5 format](../../five-town-story-format.md) for town and location fields. The regional implementation is staged on the Tier 1 draft branch. Production still runs the refreshed single-town cast.

## Tier 1 scope

| Ranker group | Town and farm | Runtime lane | Save sector | Tier 1 residents |
|---|---|---|---|---:|
| UMA | Willowmere and Summerfield | `uma` | `town-1` | 10 |
| GEN | Rookhaven and Oakfield | `human` | `town-2` | 10 |
| ZZZ | Larkcliff and Highfield | `aasimar` | `town-3` | 10 |
| WUWA | Emberwick and Amberfield | `tiefling` | `town-4` | 10 |
| HSR | Heronsford and Reedfield | `elf` | `town-5` | 10 |

Select by canonical tier ID (`T1`), franchise group, and stable Ranker identity. Keep the existing FX5 runtime lane and sector IDs. Town display names come from the accepted world file. Store the game's stable character ID separately. Slot, tier label, name, home, and outfit can change without becoming identity keys. The published Ranker uses `T1`–`T5` for the five base tiers and `T6`–`T10` for labels DLC 1–5. DLC membership needs a separate explicit Farm decision.

Use `candidates/fx/editions/tier-1/roster.json` in the Farm story authoring directory. W74 pins revision 468 of `rankerCanon.franchiseRankings`. The Farm worktree keeps a byte-identical copy at `content/tier-releases/tier-1-roster.json` and the intake receipts in `content/tier-releases/w74/`. The version 2 annex carries stable `rankerId` and `storyId` through the same runtime normalizer. Recheck the source generation when building a release. Re-pinning changed picks requires a new diff, handoff, and validation against the active release.

### Accepted W74 intake

| Surface | Verified intake | Release work |
|---|---|---|
| Roster | All 50 identities join to the accepted story and their assigned towns. Ten are active in release 26. The remaining 40 release-26 characters have later-tier mappings. | Preserve inactive existing-save records and reactivate by stable ID. |
| Story | The accepted `candidates/tier-1/` tree has 213 game files. The Farm readers found zero errors. All 50 routes are complete and authored, with 3,920 events. The compiler staged and verified 225 immutable objects with an empty development master. | Pair the accepted story with the scoped master and approved art for production. Keep the authoring package separate from the release. |
| Shared interactions | The game reader found 121 ties, 107 pair files and 150 scheduled visits. The accepted edition carries the paths and keys for this tier. | Stage later bridges when their required actors are active. |
| Offices | There are 25 definitions in each town. Twelve offices have two assigned workers, 26 have one, and 87 have empty seats. | Verify actual visits, shifts and services during the approved-edition playthrough. |
| Art and actors | The five new story IDs resolve in the game pack. The inspected local master snapshot has no character or outfit records for them. Gallery publication and runtime delivery have separate checks. | Bind the five new actor IDs to their Ranker identities and deliver scoped runtime data and the approved standard-art receipt for all 50. |

## 1. Build a release from selected tiers

1. **Import and lock.** Read a pinned Ranker snapshot and a reviewed Farm identity/placement map. Fail for duplicates, unresolved active IDs, accidental cross-town placements, invalid slots, or an existing actor remapped to a different game ID. Export only the non-live roster mapping for other tiers. Its permitted fields are stable IDs, tier, lane, slot and town. Future bios, names for display, birthdays, job schedules, story text, metadata such as scene IDs or art pointers, and media stay in the authoring workspace.
2. **Compile explicit contributions.** Each tier supplies its own actors and scenes and any bridges it makes playable. Select the Tier 1 contribution with the common town shell, then construct complete game-readable `cast.json`, `ties.json`, `town.json`, `world.json`, `opening.json`, and `household.json`, plus the selected `umas/`, `routes/`, and `pairs/`. Separate the authoring library from the projected release tree. Keep FX5's `world.json.expansionCast` in that tree to the 40 active newcomers. A future bridge belongs to the first approved pack in which all required participants are released.
3. **Validate the projected release.** Validate structured references across cast, class links, events and speakers, gates, partner IDs, visits, residence branches, house lines, notes, festivals, duos, indexes and gallery receipts. Require active membership for every playable actor reference and also review prose for mentions of unreleased characters. Support the approved shared story roles and generic service text as explicit exceptions independent of the roster. A required scene with an out-of-tier guest needs an approved playable version. A missing required scene or unresolved reference fails the release. The existing permissive story pack reader can still serve drafts for authoring.
4. **Pin the publication.** Extend the existing ship workflow with a Farm regional release pointer. Before promotion it must name exact hashes for the roster selection, compiled story index and Farm-only art/data manifest, an ordered list of activated tier IDs, and compatible app and save versions. Upload all immutable files, validate them through the same readers the app uses, then promote the pointer with a generation precondition. Reuse the previous complete pointer for recovery whenever it is compatible with the current save. Validate proposed pack selection without changing production during dry runs.

At runtime use the selected roster as the single active-cast source. The current web client loads shared master rows before applying its cast lens. The API currently accepts any correctly shaped story hash path. For the regional release, serve Farm-scoped data and filter story and art requests through the approved manifest. A syntactically valid hash or an old URL alone grants no access. Bind scene assets and owner-private lookups to the active release's standard hashes and apply the existing owner-only test boundary. Key warm-cache reads to the active content revision. Fail closed to the last compatible validated release if a pointer, index or dependency is unavailable. Do not download the all-tier master as a fallback.

## 2. Make the regional build playable with 50

- Integrate the existing regional development branch with the normal New Game, Continue, Account, Farm, Town, Calendar, Library and progression entry points. Replace the all-250 readiness check in `packages/domain/src/region/roster.ts` and the all-paired assumption in `region/staff.ts`. Load regional FX5 fields through the normal story reader and map stable town IDs to the existing save sectors.
- Keep 25 office definitions per sector. Preserve existing early and late slots and days off for each assigned resident, with zero, one or two active workers per office. When the assigned worker is absent, the existing service is staffed at the counter with neutral service text and no character receipt. Open the Library → Kitchen → Café chain, shared Requests, shops, credit and building services even during an unstaffed shift. Never fabricate a romanceable worker. Check that the authored daily stops and crew shifts still work with sparse staff.
- Run five daytime passes on the same date, with the existing regional five-action option as the launch budget (2 Morning + 3 Afternoon per town) and ten shared estate night actions. Preserve exactly-once crew shifts, local fields, inventory, rank, buildings, animals, production, upkeep, requests and calendars. Use the resident's home farm for relationship farm gates. Advance the date once after the shared night. Travel, visits, dated encounters and the valley festival route must resolve in the correct sector. Verify every town can progress independently with its Tier 1 crew.
- Use the active roster for People, Library, relationship filters, the map, gifts, dates, weddings, library discoveries, night visits, pair and duo availability, events, and birthdays. Require co-presence for shared conversations when applicable. Add later tiers without resetting receipts or moving earlier residents. Use stable pair and event keys for unlocks and replays.
- Present five town Library collections and an All Towns view, with one book per Uma. Keep town, sort, relationship filter and shelf when opening a book and returning. Show her actual home town's weekly schedule and the estate's shared night budget. Apply the same town choices to People and Hearts, and label active-town visitors.
- Keep the Valley menu, town maps, both calendars, and the Ledger linked by town. The regular Calendar shares one date, filters local events and retains valley celebrations. The work calendar can preview any farm. Work orders edit the active farm during its daytime pass. Keep gold, loans and nightly accounts at valley scope and farm stock, rank and work at farm scope.
- Track rank milestones per farm and pay each achievement's gold once into the shared wallet. Give the Diary a farm selector with read-only off-pass projects, and let the active Ledger send exact-grade stock to another farm without spending an action. At dawn, open a single event-first summary and resume any estate wake-up scene. What Next forecasts the valley settlement with the active farm's local job list and the shared night budget.
- Keep the 50-spouse soft ending reachable with the Tier 1 roster. Test every five-spouse celebration, the 50th marriage in its own year, and the Greater Festival one year later. Check that farming, requests and town progress continue after the celebration. A new tier adds a new relationship option and has no effect on a celebration already earned.

## 3. Carry existing saves through the change

Migrate on the client after the full release validates. Keep the current date, resources, plots, town progress, money, furniture, equipment, recipes, loans, and all earned milestones. Start the other towns with their own farms, and place the existing farm in `town-1`. Preserve relationships, assignments, marriage, gifts, events, and unlock receipts by stable ID. Where a previous resident is outside Tier 1, hold those records in a dormant portion of the save. Keep the records out of gameplay, crew, event, receipt, and presentation queries while she is inactive. Reactivate them when her tier arrives and recheck room assignments and scheduled events against the current date. Show preserved milestone dates and counts with neutral text whenever one of the named participants is inactive.

Only active spouses count for future milestones. Preserve historical replay receipts and allow a replay when its required cast and assets are available. A locked or queued unavailable replay uses generic wording. Validate safety-copy creation, sync revisions, interrupted migration and retries, and opening an old client after a newer save syncs. Refreshes and rollbacks may never erase earned state or reopen the same one-time event. The earlier relationship-refund request remains a separate owner migration with a dry-run receipt, an explicit activation step, and no application during this cutover.

## 4. Art acceptance for a full Tier 1 release

The owner authors and approves art. The release team translates the Tier 1 roster and scene references into an asset checklist, binds approved standard hashes, and verifies the runtime release. Shared world and inventory art may be reused where it matches the scene or object.

| Area | Tier 1 acceptance |
|---|---|
| World | Check the regional overview, five town and farm maps, estate and wings, clickable districts, doors and room destinations. Match accepted labels to map bounds. Verify HD-2D rooms and farm plots, landscape framing and small-screen navigation. |
| Identity and base | All 50 have Spring, the other nine approved standard full-body looks, Library and in-world profile thumbnails, correct IDs and art for the chosen outfits. Verify exact neutral bases and expression layers for the dialogue scenes that use them. |
| Walking | All 50 have the three approved walking wardrobes (Spring, Farm Work, Pajamas) with four-direction walk and idle in the current 64×88 runtime format. Check Town, farm work, rooms and estate. |
| Story | Match every required Tier 1 illustration cue and backdrop in the accepted routes, replays, pair scenes and shared events. Verify gallery thumbnail and full-size hashes separately. Reuse shared place backgrounds and approved base-only treatment where explicitly recorded for a scene. |
| Night | For each actor check five numbered pajamas (`PJM01`, `PJM02`, `PJM05`, `PJM09`, `PJM10`) and five anniversary looks. Verify solo bedside reuse through the scene, normal night rotation, post-marriage birthdays and anniversaries, and Library receipts. Apply the current approved duo behavior or its explicit launch fallback. |
| Packaging | Verify that base-only fallback resolves to the same Tier 1 actor when an optional expression, splash, or sprite is missing or offline. Required visual coverage must pass for a full release. A future-tier image, thumbnail, sprite, art recipe, parallax scene or variant can never supply a fallback. |

## 5. Release checks and promotion

| Gate | Evidence to capture |
|---|---|
| Tier 1 boundary | Build from an isolated Tier 1 projection. Counts must be 50 active, 10 per town and 40 newcomers. Outside roster mapping, detect zero later-tier actor references, bytes advertised by an index, extra playable books, jobs, events or gallery cards. Request known inactive story and art hashes through the regional API and check refusal. Run offline and through a cache that previously opened the earlier game. |
| Fresh and migrated day | Start a new farm and a disposable release-26 save with both T1 and later-tier relationships, open all five towns, make the five passes and ten shared night visits, reload mid-day and mid-night, then verify one date advance, one run per local crew, and one settlement. |
| Town and economy | Test 0/1/2 assigned office seats, paired schedules, farm helpers and married workers. Complete Library → Kitchen → Café in each sector. Exercise loans, surplus, herd, crops, processing, fish, contests, local materials and a home-town rank gate. Simulate all four 30-day seasons with the small launch crews. Watch for grind, empty shifts, unpayable upkeep and inventory leaking between towns. |
| Relationships and replays | Follow meetings and weddings in different towns, seasonal visits, co-present pair dialogue, spouse housing and night rotation. Verify full closure of required paths for all 50 through automated route checks and sample end-to-end play. Exercise each existing spouse-count milestone with fixtures, including earned history and the post-finale loop. |
| Add a tier | Use a synthetic Tier 2 then the eventual approved Tier 2. The 50 existing actors, dates and receipts stay stable, new actors enter their own town, deferred bridges appear, and still-inactive tiers remain absent. Test a rejected package and a same-version rollback. |
| Device and delivery | Run repository lint, tests, privacy checks and the 180 KB gzip check. Play both landscape sizes and an installed iPhone in Balanced and Saver, warm and offline. Stage the release against its exact app build. Verify CI, compatible save reads, pointer readback and Account versions before reporting it live. |
| Navigation | At both landscape sizes, visit all five Library collections, return from a book to its filtered shelf, and check People, Hearts, and calendar scopes. Open the menu over a town map. Preview a different farm's work calendar and verify editing belongs to the active farm. Check shared-night links and the ten-visit counter. |

Development order is roster lock and story handoff → compiler and release/API boundaries → regional runtime and save migration → Tier 1 story and owner-approved art integration → isolated playthrough, device validation and promotion. Tier 1 production is gated on this packet's release checks. The existing single-town app remains available during development.

### Local staging commands

- Build invented Tier 1 content with `node scripts/story/tier-preview.mjs`. Add `--second` to test a cumulative Tier 2 package.
- Run the local API with `AUTH_MODE=disabled`, a disposable `LOCAL_SAVE_FILE` and `REGIONAL_RELEASE_DIR` set to the printed candidate path. Use the normal signed-out development app. Keep owner-private mode off. A preview with a development pointer cannot load on the production build.
- For the approved private edition, use `node scripts/story/tier-release.mjs --from=<story-edition> --out=<ignored-content> --roster=<annex> --tiers=T1 --master=<scoped-runtime-directory> --receipt=<approved-art-receipt> --build=<commit>`. Pass `--previous=<roster>` when adding a tier to an existing release. The compiler checks all required route pieces and rejects missing and scaffolded events. The master source has `manifest.json` and its release-relative files. The art receipt lists each exact path, SHA-256, its `actors`, visual `looks` and splash status, and the reviewed scene coverage.
- Run `node scripts/story/tier-promote.mjs --candidate=<staged-directory>` for local readback. Once the approved build and content are ready, add `--promote --deployed-build=<commit> --expect-generation=<generation>`. The promotion verifies immutable files before changing the pointer in the existing private Farm bucket. The match condition prevents a stale operation from overwriting a newer release.
- For the initial rollout, keep the repository variable `REGIONAL_RELEASE_ENABLED` unset while the compatible baseline is staged. Upload and read back the approved pointer for the exact build, then set the variable to `1` and run the verified deploy. The API revision has no live traffic while its tagged readiness probe checks the content indexes and confirms the private API guard. A missing or incompatible pointer leaves traffic on the current revision. Verify the existing app until activation and the scoped Account versions immediately after activation.
- A new pointer records its reviewed build and the regional save/content compatibility revision. Subsequent app-only updates on the same compatibility revision use the approved pointer as it stands. Test an update and rollback to a regional-compatible app/API pair before activation. Roll back only to a build that reads the current regional save and edition. These checks never rewind an active player's save or remove a published tier.

### Synthetic playthrough

Starting Spring 1 with ten already-recruited workers per town, standard auto-work and automatic surplus shipping, the
five farms completed 120 morning shifts each. No shift used a worker from another town. The test planted a carrot in
each town, resumed a saved pass and a saved mid-night, spent all ten estate visits, and finished the year at 265,950g
with zero arrears from 28,500g starting cash. The same mostly idle fixture ended the year with 53,690g owed. These are
controlled saved-roster checks.

The Tier 2 fixture verified that the save can open the next 50 characters without remapping the first 50, restores a previously inactive receipt and admits a newly eligible pair. W74 passed the story compiler. Promotion still requires the reviewed standard-art receipt and device checks against the exact release.

### W74 game-reader playthrough

The staged W74 pack reopened all five sectors from a disposable release-26 save. The cutover kept its date, cash,
inventory and wedding history, including an inactive spouse's dormant record. Each sector had ten correctly assigned
residents. The five passes and the shared evening advanced the date once. The preview master carries no approved art.

On a fresh calendar, 149 of W74's 150 visits had a free Morning or Afternoon window and placed both participants at the
authored stop. On Summer 2 the Heronsford visitor works Morning and the Larkcliff host works Afternoon. The game keeps the
ordinary outing for that visit. The scoped master and approved art are the next packaging gate.

### W74 fresh solo playthrough

The disposable run started with 500g and no workers. It played all five farms each date, using the 2 + 3 action budget,
and saved and reloaded at each season boundary. The first year closed at 89,740g with zero arrears and all five farms
at Rank 2. The run tended 29 plantings and harvested 19 of them. One full authored courtship used mostly talks,
available gifts and the authored event outcomes. Romance 8 completed on day 294, a financed Copper Ring was ordered
on day 295, and the proposal and calendar wedding completed on days 352 and 353. The save placed the spouse in the
estate. This is one solo route and spending pattern. The approved-edition phone and deployment checks remain open.
