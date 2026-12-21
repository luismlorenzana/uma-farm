# Farm tier releases

The Valley edition includes Tiers 1–5 across five towns and farms, with 50 residents per town and one shared estate. Ranker revision 489 assigns its cast by franchise group and stable identity. The W112 story edition builds on those routes and adds 4,000 solo married-life visits with their morning continuations. It retains 259 retired visit IDs for replay and keeps the published duo scripts and standard art.

Newly compiled editions bind the packaged roster envelope to the story and standard art versions. A content-only update
with the same Ranker placement therefore gets a new edition ID and uses the normal verified morning cutover. Preserve
published night variant IDs and contents for replay when preparing a new story pack.

| Ranker group | Town and farm | Save sector |
|---|---|---|
| UMA | Willowmere and Summerfield | town-1 |
| GEN | Rookhaven and Oakfield | town-2 |
| HSR | Heronsford and Reedfield | town-5 |
| WUWA | Emberwick and Amberfield | town-4 |
| ZZZ | Larkcliff and Highfield | town-3 |

Rows follow the daytime itinerary. Each town keeps its save sector and roster when the order changes.

## Roster and story

Pin the Ranker annex by revision and the reviewed story IDs by actor. Towns and farms use the [five-town story format](five-town-story-format.md). The [story handoff](handoff/farm-tier-story-brief.md) defines the package an author delivers.

Select the released tiers explicitly. The release contains their cast, authored routes and shared scenes, plus the common town shell. For inactive tiers, ship only the mapping of stable IDs, tier, lane, slot and town. Prose, birthdays, schedules, scene keys and art for those actors stay in the authoring workspace. A new bridge becomes playable when every participant is active and the approved edition includes the scene. An office can have zero, one or two assigned workers. The counter stays available with neutral service text when the worker is absent.

An existing save opens the valley at the next unspent morning. Its farm becomes town-1. The remaining farms start independently. Earned wedding milestones keep their dates, and inactive relationship and scene receipts are held until their actors return. Only active spouses count for future milestones. An edition update must retain every previously released actor at the same home town.

## Morning cutover

A Valley save's `region.edition` holds the roster hash. Its roster, stories and art stay together through all town passes and the shared night. The game checks for an approved edition at the first town's unspent Morning. It verifies the candidate's indexes and loads its core story and master data before switching the save and both content readers together. Large pictures, routes and pair conversations load on demand from the selected edition. If the new content cannot be opened, the farm plays the morning on its saved edition and tries again at an unspent morning. Fresh farms start on the currently promoted edition.

The publisher archives the outgoing pointer by hash when the roster hash changes. The active pointer lists those previously promoted snapshots under `retained`. The signed-in API serves only objects in the active pointer or those verified snapshots. A device opening an older save can fetch its story and art on demand, even if it has never cached them. The master reader uses immutable object paths, so two editions may reuse a logical filename with different bytes. An art refresh with the same roster hash stays on the same edition.

## Build and readback

- Use `node scripts/story/tier-preview.mjs` to create an invented Tier 1 candidate. Add `--second` for a cumulative Tier 2 preview. Run it locally with a disposable save and keep owner-private mode off.
- Compile an approved edition with `node scripts/story/tier-release.mjs --from=<story-edition> --out=<ignored-content> --roster=<annex> --tiers=T1 --master=<scoped-source> --receipt=<approved-art-receipt> --build=<commit>`. When expanding, pass the cumulative tiers and `--previous=<active-roster>`.
- The approved standard-art receipt contains each exact path, SHA-256, active actors and look coverage. It records the reviewed story scene coverage. Verify dialogues and approved outfit expressions, thumbnails and full-size replays, and the Spring and Farm Work 64×88 walking wardrobes. Seasonal walking variants can be included when approved. The runtime scope blocks inactive actors' art and story paths.
- The regional pointer supports up to 30,000 immutable files so the 250-resident edition can include dialogue layers, walking atlases and both sizes of scene art.
- Farm ships only the spring, summer, fall and winter avatar crops. Generate those four profile crops per resident. The tier compiler removes other profile bindings and drops their files when no retained art references them. Dialogue bases and facial expressions keep their own bindings.
- Run `node scripts/story/tier-promote.mjs --candidate=<staged-directory>` for local readback. For promotion, stage with compatibility revision 2 and deploy the morning cutover baseline first. Run with `--promote --deployed-build=<commit> --expect-generation=<generation>` to verify the immutable files, archive the outgoing edition when the roster changes, and update the pointer with its generation precondition.

## Production and device checks

For a first rollout, deploy the compatible baseline with `REGIONAL_RELEASE_ENABLED` unset. After the verified pointer names that build, set the variable to `1` and use the protected production workflow. Its tagged revision must pass readiness and signed-out authorization checks before receiving traffic. Verify the live build, regional mode, active release digest and save guard.

For every edition, test fresh and migrated saves, independent farms and the shared night, refusal for unreleased story and art, and compatible update and rollback. Test reopening a mid-day save after promotion, reading its previous art, completing the day and reopening the next morning. Play both landscape sizes and check the installed iPhone in Balanced and Saver, online and warm offline. Use a disposable save for recovery and crossover tests. After a revision 2 promotion, production rollback uses a web/API pair that understands retained editions and keeps the current pointer and saves.

The full edition has 250 authored routes and 602 shared conversations. All 75 current duo pairings have authored dialogue. Shared illustrations are available for 58 pairings, and the other pairings use the standard portrait fallback. Fresh farms open on Spring 1 of Year 1. The installed-iPhone review remains in the [active queue](handoff/README.md#open-packets).

## Standard wardrobe cutover

Pass `--wardrobe=<staged wardrobe.json>` to compile an edition from the ordered character and outfit catalogs.
The active roster uses the catalog's stable actor and story IDs. The required Valley rows are BASE01–06 and BASE09–10. BASE07 is Magical Girl, BASE08 is Awakened, and DATE01 is the optional regular Night outfit. Check any included optional rows with the same exact actor ID, stable slot and approved source digest as required rows. Approved dialogue crops stay pinned to the source base. Every selected painting needs its full-size file and Library thumbnail in the
master data. Add `wardrobeSourceSha256` to the approved master receipt entries using the source base for a
dialogue crop and the exact approved painting for its two sizes. Only include values supported by the authoring
or packing receipts.

Use the existing morning cutover and retained editions for deployed saves. The compiler projects seasonal profile crops, removes retired numbered night wardrobes and superseded bases and splashes from the new index, and keeps every object referenced by surviving metadata. Verify coverage and the active and retained references through the [retirement packet](handoff/tasks/farm-base-art-runtime-retirement.md).

The Valley renderer opens the save's original edition, then resolves historical Kimono and Dinner outfits to Garden Party. A retained resident can use the active Garden Party plate when her saved Story ID and Ranker ID match the active selection. Her seasonal portrait or silhouette remains available if the optional plate is missing. Date, replay and gallery receipts keep their original IDs. A compatible artwork resolver can show the resident's Garden Party painting, her regular fallback or the scene without a painting.

The signed outing detachment is bound to the current active pointer digest and verifies the archived indexes. It excludes retired base, face, scene and preview objects only when no surviving descriptor aliases the same physical file. It can be applied alongside the numbered-night proof.

A signed derived visual sidecar can cover the active regional pointer and its retained master digests. It lists exact old visual hashes and the separate neutral replacement files by resident and outfit. Readers verify the original packs first, then omit those hashes from dialogue, profile fallback and walking lookups. Keep portrait crops with current provenance, dedicated scene art, and any physical bytes still shared by an approved consumer.

The signed standard splash policy names exact encoded full images and previews from the old wardrobe and Duo cohorts. The cold reader resolves those cues through the ordinary stage and retains reveal IDs. Publishing a new edition checks the exact retired game digests and named old standard sources. A fresh approved image for the same cue can enter normally.


### Approved full-body plates

A regional edition can include a separate immutable Base Art selection. Each row pins one active Ranker actor, her
story ID, an exact outfit key and the SHA-256 of a standard approved PNG. The Farm art-only cutover keeps the
current Story and scoped master descriptors, archives the outgoing edition and changes the roster's content revision
so an existing save picks it up at the normal unspent Morning. The active pointer generation guards the cutover.

Run the read-only stage with
`node --experimental-strip-types --import ./scripts/story/register-resolver.mjs scripts/story/tier-plates.mjs --source=<verified-art-receipt> --out=<ignored-directory> --expect-generation=<generation>`.
The receipt pins the standard source index, canonical layout and role catalog generations and lists the exact actor
slots. After the reader deploys, repeat with `--promote --build=<deployed-sha> --expect-plates=<staged-sha256>`.
The publisher checks each source and destination object, writes the previous snapshot, then advances the Farm pointer.

Choose **Uma Library → resident → Profile → Wardrobe** to see her selected full-body plate. The default is the
current season when present. A scene can show the exact matching plate when it has no portrait for that outfit.
The independently approved portrait, expressions, avatar crops, walking sprites and scene illustrations keep their
existing bindings. The full-body PNG carries no Neutral frame or expression approval.

## Official Valley

The official 200-resident edition uses the same regional artifacts with an explicit `official` release family and the separate `regional/official-active.json` selector. The private `/api/region-official` reader verifies only that family's edition and immutable objects. The previous selector and its retained editions use the established reader. Both families may reference the same exact standard object in the Farm bucket.

New Valley starts with an empty account in the official edition. The PWA path is `/official-valley`. It uses the same farm, town, relationships and Calendar routes under that path. The device save uses `uma-farm-valley-official` and the cloud endpoint uses `/api/save/official-valley`. The saved family is checked before writing. The existing device and cloud paths keep the original farm. Compatible dawn adoption remains inside the current family.

Run `scripts/story/official-valley.mjs` with the verified private previous-edition files, exact current standard plate receipt and signed Ranker identity crosswalk. Use the existing Node Story resolver. A candidate requires every one of the 11 Base Art slots for every resident. The candidate receipt records exact published Valley routes carried forward and the residents who use the native baseline. Incoming residents get stable local IDs recorded beside their exact Ranker picks. Subsequent editions preserve those assignments. The official edition does not take Lanternwell story files as input.


### Story-only date updates

For a new group of selectable dates, Story hands back the exact accepted event object for each resident, event and first venue. Keep the existing route IDs, venue, outfit, choice order and choice answers. A reached invitation has a `yes` continuation for staying and a `not-yet` continuation for goodnight. Author both closures in the event's normal `then` steps. A route cannot finish before its consent outcome or require an interactive minigame in this picker.

Use an accepted `official-valley-date-continuations` manifest at version 1. Its `previous` object pins the current official selector's `edition`, `generation` and `sha256`. Each `events` row names its `actorId`, `routeId`, `venueId`, relative `path`, `bytes` and `sha256`. Give the game's operator the exact independent approval-manifest digest. Keep the event JSON and the acceptance receipt in ignored Story content.

Compile with `node --experimental-strip-types --import ./scripts/story/register-resolver.mjs scripts/story/official-valley-dates.mjs <verified-predecessor-directory> <approved-receipt> <approved-receipt-sha> <ignored-content-output> [deployed-build]`. The new text goes into the event's direct date steps while the existing outing steps stay exact. The compiler advances the Story and roster fingerprints. All other releases and the exact official cast and plates keep their scope. Both outcomes must run to closure in the native player before an event can enter the candidate.

Stage and select with `scripts/story/official-valley-publish.mjs stage|select <candidate> <approved-art-receipt> <previous-Valley-pointer-sha> <approved-Story-receipt> <approved-Story-receipt-sha>` using the same Node resolver. The signed operator verifies the old official selector, its retained editions, accepted routes, unchanged art and production readiness. It archives the exact previous selector bytes before selecting with a generation precondition. The selection receipt includes the exact new pointer for the next group. A matching retry verifies the already published pointer.

Existing profiles adopt at the first unspent morning in the first town when the date is closed. Reload a paused date against its recorded edition. Past dates replay that edition's choices and closing scene without spending time or paying a reward. Both the Calendar and the resident's relationship page open Dates.

### New Valley personal endings

Use the same signed Story successor with a version 1 `official-valley-personal-endings` receipt. Pin the exact current official selector in `previous`. Each event row uses the same actor, venue, relative file, byte length, and SHA-256 fields as the date receipt. Include one new `personal-ending` event per resident. Add a `wedding` or `s5` event to the receipt only when Story accepts that resident's missing or revised dependency. The original selector and route files remain in the official archive.

Set `ending` on the event to `{ "dateId": "<selected date event>", "dateVenue": "<selected date venue>" }`. The first step places the closing scene at its own native venue. Its speakers belong to the official cast or registered town NPCs. Use dialogue, narrative, existing relationship flags and wording choices. Every path reaches closure. The opening gate checks a recorded stay from the specified selected date, marriage, a household room and the S5 memory. This event grants one completion receipt without changing the social clock or awarding another relationship reward.

From New Valley, open **Library → resident → Relationship → Personal ending**. Pause mid-scene, reload and choose **Resume ending**, then choose **Finish ending** at the close. Open **Replay personal ending** on the same relationship page. After a compatible dawn adoption the open scene and replay use the exact archived edition, recorded venue and original flag snapshot. The Story-only selector checks the accepted payload and its dependency events before selecting and keeps both the roster and standard art bindings stable.
