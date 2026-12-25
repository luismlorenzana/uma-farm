# Lanternwell release and save contract

LW1 owns the versioned compiler, the authenticated reader and the device journal. LW2 uses the journal to run Home, Road and Hollow. LW3 owns the accepted Story and standard Art cutover.

## Canon entry

The installed title reads the owner-guarded accepted manifest at `release.json` for a fresh game. The opening must be present in the verified immutable book. A returning device opens its recorded book and command version before checking for any newer selection. The canon identity and opening command begin together under `[owner, "lanternwell-canon-souls"]`. Completed commands and compatible updates use the existing journal revision and archive guards. The release picker and historical keys stay outside the canon entry. Production readiness verifies the accepted Lanternwell selector and immutable book with the same opening and schedule rules as the browser. Archived Valley operator checks use the separate Valley readiness route. [First session and cutover](https://github.com/luismlorenzana/uma-farm/issues/260)

The canon game stores its journal envelope at the authenticated `/api/save/lanternwell-souls` route in `lanternwellSoulSaves/{owner}`. A write carries the last read cloud revision and appends to the known journal. Repeating an identical upload can recover a committed response. A diverging revision keeps the device copy available. Restore verifies the account, family, pinned book and command replay before replacing the local envelope. The retired Valley endpoints return 410 to an authenticated old client before any record read, upload or rescue. Canon saves and historical book archives have their own readers.

Home schedules project the job and routine places from scoped accepted Story. A matching routine takes precedence on its exact season and day. An introduction uses the same schedule and current Home pass in the map, profile and command reducer. The optional `presentation.areaMaps` rows bind an approved image, its intrinsic size and place IDs at normalized positions. The venue directory provides the same destinations through text.

## Release input and owner reader

Manifest v1 describes one playable release. `kind` is `accepted` or `rehearsal`. Local development also allows `draft`. `profile` is a stable lowercase slug of up to 64 characters. Use `accepted` and `rehearsal` for their respective default profiles. `commands` names the command semantics and accepts 1 for retained journals, 2 for the Home Calendar and prepared fronts, and 3 for authored Home scenes. `release` is the lowercase SHA-256 of the UTF-8 payload and `bytes` is its exact length.

| Owner API path | Content |
|---|---|
| `/api/lanternwell/release.json` | Advertised accepted manifest |
| `/api/lanternwell/rehearsal-release.json` | Advertised rehearsal manifest |
| `/api/lanternwell/book.<release>.json` | Immutable payload for a current or retained pin |
| `/api/lanternwell/asset.<sha256>.webp` | Immutable standard WebP used by a book binding |
| `/api/lanternwell/derived-visuals.json` | Optional standard visual selection for exact book pins |
| `/api/lanternwell/catalog.json` and `/api/lanternwell/rehearsal.json` | Deployed v1 wire formats. Used when the corresponding manifest returns 404 |

The book is the canonical catalog v1 projection with a playable campaign v1. Object keys sort recursively, array order is preserved and the UTF-8 JSON ends at the closing brace. Stable keys identify areas, places, actors and chapters. Node and choice keys live inside their chapter. An encounter is the chapter and its encounter node ID. Fighter and enemy keys identify combatants in that encounter. The checks resolve chapter prerequisites, entrances, Hollow locations, actors, node targets and encounter branches. A chapter may appear in the directory as planned. Each admitted script includes its full playable prerequisite closure.

A campaign may include `presentation.version: 1`. Its asset table maps stable IDs to SHA-256 and byte length. The compiler resolves each binding against the stable IDs in the same book.

| Binding | Consumer | Fallback |
|---|---|---|
| `portraits` by actor, with `base` and keyed `expressions` | Home profile, date, dialogue and Hollow fighter | Regular base for an optional expression or fighter form |
| `places` by place ID | Venue, public entry or Hollow arena | Venue schematic |
| `dates` by actor and `invitation`, `accept` or `decline` | Home Calendar date beat | Booked venue plate or schematic, with the regular portrait |
| `scenes` by chapter and node, optionally with a speaking actor and expression | Opening, encounter plate or ending | Entry or encounter venue plate for a scene, or the existing scene text |
| `fronts` by chapter and encounter node, with keyed `fighters` and `foes` | Exact combatants in the committed encounter | Regular fighter portrait or foe schematic |

A portrait may include optional `outfits` keyed by the stable Farm outfit IDs. Each outfit declares a base and its own expressions. The book's `presentation.master` records the Platform master version and art index SHA-256. The standard Art receipt must carry that same pin. `presentation.homeScenes` selects an outfit and expression by authored scene ID. A date beat or chapter dialogue binding can select the outfit the same way. When no outfit is selected, profiles and dialogue can use the seasonal base with the regular portrait as fallback. Keep full replacements bound to their exact encounter. Magical Girl opens after lighting the lantern. The Awakened form uses the saved Full Bloom or fighter Duo Bloom state when bound.

The authenticated owner reader verifies the hashed WebP address and serves it with immutable private caching. Older books can omit the table. A paused date, scene or front reads the saved book's bindings. Compatible visual changes can be adopted through the idle profile update.

An optional signed derived visual selection retires exact portrait or expression WebPs whose roles are fully accounted for. The display resolves a declared same-actor outfit crop while the book, command journal and recorded encounter remain pinned. The original regular portrait and native figure cover an unavailable optional current image. A supported scene plate or preview keeps its binding and timing.

When a standard scene plate retires, prefer the available venue plate and then the native schematic. The release publisher verifies every new candidate asset. For an archived edition it can apply the exact signed visual retirement for that book pin before checking the remaining assets. The publisher checks the current retirement policy before writing new artifacts or selecting a candidate, including exact old source digests in the standard Art receipt.

Run `pnpm lanternwell:prepare --registers <approved-registers> --scripts <approved-campaign.json> --out <private-staging>` for an accepted book. `--profile <slug>` declares its persistent slot. `--rehearsal` takes the foundation projection and materializes generated scripts into the immutable book. It also emits the deployed-format projection. For an illustrated campaign, pass `--standard-assets <approved-standard-exports>` containing the WebP objects at their exact hashed names. The compiler verifies the copied bytes and writes assets and books before the pointer. It leaves earlier books in place. LW3 verifies Story acceptance, Ranker and standard Art receipts, reads the candidate and prior payload through the owner API, then selects the pointer through the established private release path. Keep every referenced immutable book available. The pointer alone can roll back what is offered to new profiles. An existing profile continues on its recorded pin.

## Profile and offline recovery

`profileRef(owner, {kind, profile})` uses the JSON tuple `[owner, "lanternwell", kind, profile]` in IndexedDB `uma-farm-lanternwell`. Its v2 row stores the release digest, command version and committed commands. The revision is the command count. Valley has its independent `uma-farm` database and cloud save. Journal v1 used `[owner, canonicalBookDigest]`. The importer replays its commands using the exact known book and copies them with that pin into the default stable scope. The original journal and cached book rows survive the migration. A v1 journal whose book has disappeared requires that exact book to become available again.

Menu → Lanternwell lists **Accepted Story** and **Rehearsal** separately. A new scope starts an independent profile. Continue opens the saved pin using the verified local book first, then its immutable archive. Try again passes through the same verification. A missing archive or a future journal produces a recoverable error and the profile selector stays available. An invalid advertised book leaves previously saved profiles selectable. The signed-in route requires the owner session. An explicit API authorization refusal blocks profile discovery.

**Use latest** applies to an advertised successor of the same scope. Adoption requires an idle checkpoint with no active chapter, Home visit or date. Newer command versions replay the older prefix unchanged, and the adoption check verifies that the whole saved state matches. This includes completed scenes and expeditions after their final receipt. A pending Home scene, chapter choice, camp or fight keeps its pin. The comparison requires all old definitions and scripts to match by key and checks that replay on the candidate produces the same whole saved state. A compatible add-only release can then be committed with the same command count. The transaction stores the previous pin and journal in `checkpoints` before updating the current profile. A changed or removed definition returns the first affected key. Leave the prior profile accessible and use a different profile slug for an incompatible book that should open independently.

**Resume checkpoint** opens the recorded book and restores its journal into a separate playable profile. Selecting the same checkpoint again continues that restored profile. The current profile and archived journal keep their own progress. If the cached book is missing, the reader tries the pinned archive before creating the restored profile.

## Calls for LW2 and LW3

| Call | Result |
|---|---|
| `loadLanternwellSelection(owner)` | Verified advertised choices, stored profile refs, archived checkpoints and recoverable read warnings |
| `readLanternwellArchive(pin, kind)` | Verified book from the exact immutable path |
| `prepareProfile(owner, choice, readArchive)` | Create the selected profile once or open its recorded book |
| `readProfile(ref, readArchive)` | Replayed view with the profile ref, exact pin, revision, rules and play state |
| `settleProfile(view, command)` | Commit one reducer action when both the pin and revision still match. Catch `StaleLanternwell` and reload |
| `adoptProfile(view, choice)` | `current`, `busy`, `incompatible` or `adopted`. A successful commit saves the verified book, new pin and old checkpoint together |
| `restoreCheckpoint(owner, id, readArchive)` | Open the archived journal in its own profile after verifying the recorded release |

The recorder uses the command version of the loaded pin. Version 1 journals continue through the original `start`, `visit`, `craft` and `deploy` commands. Version 2 adds `spark-visit`, `book-date`, `start-date`, `answer-date`, `open-route` and `enter-front`. `open-route` captures the initiating Lanternwell tab and venue. `enter-front` validates the selected seats and commits the exact party, elemental definition, fitting, ration, and per-fighter Spark charges. `fight` and `retry` read that input and `finish` issues one chapter receipt. The Journal replays the frozen actions as a read. Old rehearsal projections offer version 2. Books compiled with `campaign.homeStories` require command version 3. `start-home-story` validates the due scene, phase and any exact meal lot. `next-home-story` and `answer-home-story` check both the active opening and line. A saved scene keeps its Home phase and blocks opening another visit or attending or answering another date until it ends. Booking an unoccupied future night remains available. Road travel, chapter progress and combat keep their own cursor. A scene pays its visit and any meal at entry and applies its earned bond change to the current bond on completion, so interleaved combat commitments retain their costs. Version 3 keeps the original commands for historical replay. A retained version 1 profile opens on its recorded pin, and **Use latest** runs the idle adoption check and archives the old journal. The server serves books and never applies commands.

The invented fixture checks run through `pnpm test:ci`. The compiler test prints the rehearsal, accepted and add-only pins. The API test covers owner access, retained readback and corrupt bytes. The device tests cover legacy import, Valley isolation, future saves, duplicate settlement, paused choice and fight reopen, compatible idle adoption, and recovery of the old checkpoint into a separate profile. The checked game commit and CI run are recorded with the LW1 pull request.

## Authored Home scenes

An optional `campaign.homeStories` array binds one route per resident by `actor`. Each scene has a unique stable `id` across the book, a Home `place` ID and an ordered `lines` array. Use a venue in her quarter or Lantern House. The compiler admits these fields.

| Field | Eligibility and result |
|---|---|
| `first` | Required daytime first meeting in her quarter. One visit and its usual talk reward. |
| `visits` | Required list in play order. Repeat visits cycle after the last row. Sharing a free ration in a repeat visit uses that exact lot and gives the usual meal Spark. |
| `courtship` | Optional for romance-eligible actors. Opens at Friendship 3 and gives the normal Romance 1 on completion. |
| `participation.invite` and `participation.gathering` | Optional pair. The direct invitation opens at Friendship 3 and records membership on completion. The gathering is an ordinary estate-night visit at Lantern House. |
| `date.invitation`, `date.stay`, `date.decline` | Optional group with a matching `campaign.dates` booking and `courtship` scene. All three use the booked venue. The invitation spends one shared night visit. The choice records one booking result. Stay grants the existing date reward. |
| `date.nextDay.stay` and `date.nextDay.decline` | Required when the date group is present. The matching once-per-booking visit opens from the following Home day at the normal quarter or estate-night schedule. |

Author the legacy date text and four perk lines alongside the optional scene group. An actor with earlier earned Friendship, Romance or a legacy date keeps that progress. Home membership and dialogue never admit a fighter to an encounter. A later add-only book can add another actor's route. Existing Home route definitions and scene IDs are compared at adoption and their completed receipts resolve against the recorded book.

After compiling, read back the candidate and check the `homeScenes` count. For a book with authored Home scenes, the publisher requires the scoped Story receipt's `homeScenes` list to match the exact IDs in the candidate. Standard Art approval covers the admitted resident bases and every bound asset. Keep NB2 Part S selection behind both approvals.

## LW3 authored closure

Publish an accepted candidate from the W131 foundation and an accepted NB2 Part S dependency group. Use command version 3 for a Home-scene book and version 2 for a book without that group. One social-to-combat path needs an eligible heroine's Home introduction and route, her date-night venue, invitation, Yes and Not tonight text, and all four perk lines. Bind date definitions in `campaign.dates` by actor and place. `minRomance` gives the compiled booking requirement. `campaign.perks` maps the same actor to `early`, `middle`, `romance` and `top` lines. The game owns the weekly calendar, consumption and result rules. A book can omit dates for unadmitted heroines.

Bind her first Bloom or the selected Adventure chapter with its full prerequisite closure. Include the venue, opening, choices, battle definitions and outcome, and confirm the frozen encounter carries an eligible party and W131 elements. An encounter may declare `seats` within its rated fighter list and an exact `rationGrade`. Fighters and foes may carry the W131 `element`. Style fields support rehearsal and retained fronts. An accepted scenario needs the Part S enemy and outcome bindings for each front it admits.

The standard Art receipt needs the heroine's regular base and expressions for the date invitation and its outcomes, the approved date scene and venue plate where required, the public entrance and Hollow arena with their anchors, the heroine Bloom figure or portrait, and the encounter's approved foes, pact forms and effects. Each entry records the exact hash, the consumer, and the available approved fallback. Keep the previous book and the rehearsal available through readback. [LW3 acceptance and rollout](https://github.com/luismlorenzana/uma-farm/issues/261)

## Review readback

Run `pnpm lanternwell:readback --candidate <private-candidate-dir> --served <private-release-snapshot> --expected-previous <absent|sha256>` against the staged candidate and a private snapshot of the currently served objects. Supply the SHA-256 of the exact selected pointer bytes from that snapshot. Use `absent` only when both accepted pointer paths are absent. The check reads the candidate by its immutable address, verifies the previous selected payload and rehearsal, and reads the selected pointer again to catch a change during readback. A deployed rehearsal projection is normalized to the same pinned book the game can reopen. A versioned rehearsal is verified from its archive.

The local receipt lists pins, playable chapter and date counts, verified standard asset counts, and the compatibility verdict. The API fixture runs the same readback against the owner-guarded endpoints, including a wrong prior pointer, a missing prior archive, a changed pointer and a rejected token. Run review readback before requesting publication. [Authored cutover gates](https://github.com/luismlorenzana/uma-farm/issues/261)

## Guarded publishing

Run the publisher with both approval receipts and the expected state of the accepted pointer.

```sh
pnpm lanternwell:publish --candidate <staging-dir> --story-receipt <story-receipt.json> --art-receipt <standard-art-receipt.json> --expected-previous <absent-or-storage-sha256> --expected-generation <generation> --fixture-store <fixture-dir>
```

- The Story receipt is JSON with `version: 1`, `kind: lanternwell-story`, `status: approved`, the exact `release` hash, a scoped `receipt` ID, `foundation` and `ranker` pins, `sourceDigests`, and the exact admitted `chapters` and date scopes in `dates`. Use the actor ID for an existing default date and `actor/route` for a named date. Home-scene books also require the exact `homeScenes` IDs, including scenes owned by named date routes. The candidate needs the four bond lines for each admitted date. Keep the source approvals that establish the booking, both outcomes, Well entry, fight and return with the receipt.
- The standard Art receipt is JSON with `version: 1`, `kind: lanternwell-standard-art`, `status: approved`, the exact `release` hash, a scoped `receipt` ID, and one `assets` row per bound asset with its `id`, `sha256`, `sourceSha256` and `format: standard`. The candidate needs a regular portrait for each admitted Home-scene actor, date actor and eligible fighter. The book supplies the exact consumer bindings and the approved handoff records any optional fallbacks used by the route. Keep approval records and assets in the designated staging paths.
- With `--fixture-store`, the workflow uses local synthetic object generations. For production use `--bucket <configured Farm story bucket>` with Farm’s scoped Story Cloud IAM configuration. An existing `LANTERNWELL_OWNER_TOKEN` can add an exact signed owner-API probe. The app still uses Firebase authentication for all Lanternwell routes.
- Use the digest of the exact stored accepted pointer bytes and the generation of `release.json`. Use generation `0` when `release.json` is absent. Use `absent` only when the versioned and legacy Accepted Story pointers are both absent. The owner API can normalize the pointer bytes, so take the publishing digest from object storage.
- The default stage writes immutable books, assets and pointer archives with create-only conditions. It verifies the candidate, rehearsal and exact previous selection through signed storage. The publisher archives the prior pointer and the canonical rehearsal payload. Add `--select --deployed-build <production-commit>` with the exact current `--expected-previous` and `--expected-generation`. The deployed Farm build must return ready and its unsigned Lanternwell routes must return 401. The operator writes `release.json` using the live generation and checks the selected bytes, rehearsal and deployed build afterwards. If verification fails, an automatic rollback restores the previous pointer or its absence only while the generation written by this attempt remains live.

## Named dates and surface encounters

The native `choose-home-date` command opens a released route from **Home → Calendar → Dates** or **People → resident → Dates**. It validates the exact actor, route, invitation, venue and phase on the recorded book. Direct instances have their own increasing key and keep their presentation revision. The invitation and closing lines advance by their recorded event and line. The action and the allowed relationship effect post together at the terminal line. Scheduled commands and their receipts retain their original meaning. See the [calendar presentation reader](calendar-presentation.md) for standard Art and the shared fixture check.


Command version 5 supports named date rows and separates a chapter's scene entry from its gameplay checkpoint. Existing command and book projections retain their hashes and date behavior.

- A named date row requires an actor-scoped `id`, a player-facing `label` and a registered quarter, estate or farm venue. The existing default date keeps its implicit scope and can coexist with named rows. The date row can carry its own `story` with invitation, stay, decline, optional next-day scenes and choice labels. An authored date needs the actor's courtship scene. The invitation must use the booked place. Scene IDs remain unique across resident and date stories.
- `book-date.route` is recorded in the booking. Attendance, both outcomes, replay and the next-day visit resolve the recorded route. A default booking continues to resolve by actor. The one-date-per-night and one-date-per-actor-week rules apply across all venues. Standard date presentation can name the same `route` alongside the actor and beat.
- A script's `entry` is the gameplay checkpoint. An optional `sceneEntry` resolves the opening scene location from the place register. Explicit scene-node places still take precedence. Fronts use their declared `place`. Set `arena: "surface"` for an authored breach at a Home quarter site on a Home Hollow chapter. All other encounters use the chapter's existing Hollow validation. Scene and arena locations leave recorded return navigation, Home actions and bookings intact.
- A compatible successor may append a named route for an existing actor while retaining the exact default date and earlier route definitions. Active scenes, chapters and fights stay on their original book until the idle adoption boundary.

## Checked Story compiler

Use `pnpm lanternwell:compile-checked --source <private-book> --checked <closure.json> --previous <pinned-book-dir>` to verify checked dependency groups privately. The compiler verifies the source parts, frozen registers, scoped gate log and exact predecessor Story proof. A private compile reports counts and a digest. Candidate output also requires `--receipt <accepted-scoped-story.json> --standard-evidence <existing-approved-art.json> --out <ignored-dir>`. Prepare the resulting campaign with `lanternwell:prepare` using the same profile ID, frozen registers and exact standard assets. The standard evidence carries `masterVersion`, `artSha256` and `actorCoverage` rows keyed by the exact Lanternwell `actor`. Each row carries `existingApprovedOn` and `bases` by canonical Farm outfit key, with the delivered WebP's `sha256` and `bytes`. Use `spring` for the regular baseline, `pajamas` for Date 01 and `magical-transformation-var01` and `magical-transformation-var02` for Combat 01 and 02. An approved full-body PNG can supply a literal Neutral portrait through the derivation receipt below. Authored portraits and expressions keep the normal Art receipt.

A successor can identify its preceding `presentation.master` as `previousMaster` when adopting a newer verified master pin. The compiler keeps the predecessor's existing approved asset bytes and outfit bindings. An optional `bindings` section can add `assets`, `places`, `scenes`, `dates` and `fronts` using the book's stable keys. Binding gaps keep the native layout or schematic and do not fetch an image. The guarded publisher checks the exact standard Art scope for the complete book.

### Literal Neutral delivery

For an unchanged literal crop, use an actor coverage row with `derivation: "literal-neutral"` and add its exact WebP descriptors to the canonical outfit keys. Supply `--derived-neutral-receipt <json>` and `--derived-neutral-proofs <private-dir>` to the publisher. This is separate from the standard Art receipt. Keep the standard Art receipt for independently approved files, including authored expressions. Its asset list and the derived receipt together must cover the exact book without overlap.

The derivation receipt carries `version: 1`, `kind: lanternwell-derived-neutral`, a scoped `receipt` ID, the exact book `release`, its required `previousPointer`, and the normal Farm `sourceIndex` generation and SHA-256. Each asset declares `id`, `actor`, canonical `outfit`, `sourceSha256`, `sourceOwnerApprovalSha256`, the bounded `crop` rectangle, `pngSha256`, `webpSha256` and decoded `rgbaSha256`. The owner-approval SHA-256 hashes the canonical published normal Art row for the exact source PNG. Production reads that index directly at its pinned generation. Keep the approved source as `source.<sha256>.png` and the derived PNG as `neutral.<sha256>.png` inside the private proof directory. The publisher independently checks both decodes against the unresampled source rectangle and verifies the exact actor and outfit use. A derived Neutral receipt grants no creative or expression approval.

Storage-only staging can verify the required predecessor from its immutable archive before that predecessor is live. The stage also checks the actual live pointer and generation and retains the rehearsal. Selection requires the exact predecessor to be live and the deployed-build and signed storage checks above. [Cloud Storage generation checks](https://cloud.google.com/storage/docs/request-preconditions)

Command version 6 supports named Home venue scopes, chained venue and activity beats, optional rank scenes, farm surface breaches and authored Road conditions. A Home scene keeps its original action cost across its beats. A relationship scene records its completed root so a resume or replay cannot earn it twice. The compiled first date keeps its checked Stay and Goodnight labels, both branch scripts, and their corresponding next-day lines. A story activity offers its checked success and miss text through a Home choice. The game uses its existing date and marriage schedule.

For a larger checked closure, use the immediately preceding Accepted book. The compiler matches reused Home routes against the predecessor's exact approved sources. It keeps the existing date, memory, chapter and presentation bindings, and appends definitions for the new scope.

A Road option can record a flag scoped to its chapter. A condition can read that flag from the current or a completed prerequisite chapter. It resolves against the saved choice before the next scene appears. The book keeps authored names, Bloom and charm cues, exact fighter sides, arena identities and return dialogue. Farm uses its existing frozen encounter and retry rules. Stage an additive successor against the prior pointer bytes and rehearsal. A private stage with an archived predecessor does not advertise or select a live book.

A sealed release uses its accepted Story receipt to pin the source index, Art consumer handback, plan and gate. The compiler verifies their bytes, the seven pinned registers for this book, all scoped pieces, and the preceding approval files. Use `--review-out <ignored-dir>` in place of `--out` for a compiled review book with missing required portrait bindings. Review output contains the campaign and compiler evidence. Selecting a book requires separate exact standard Art and Story receipts plus the deployed-build and signed storage checks.

Command version 7 adds release-pinned household invitations and married evenings. The evening and morning share a stable replay key. Each step spends one visit and settles once. The book retains the wedding-night rank scene and uses the same current portrait rules for the other evenings.

The installed canon writes \`start-home-story.calendar: 1\` on new attended dates and Home scenes. A scheduled date spends its booked visit on entry and records Stay or Goodnight only at its terminal line. Direct dates spend the action at their terminal line. Old unmarked journal commands replay with their saved cursor and original settlement behavior. A paused legacy Stay has already paid its reward. Completing it records the scene without raising Romance again or undoing a later Spark cost. Date and household follow-ups are available during the resident's daytime pass on D+1. Birthdays use the pinned cast ordered by team and stable actor ID, with public and weekly quiet days reserved. An anniversary uses the actual completed vows date from the following year. Home and Road keep their independent cursors and clocks. A paid legacy Stay still resumes in Calendar when its receipt has already cleared the active booking.

Command version 8 binds authored proposal, wedding and move-in scenes. Version 9 adds personal endings and their exact completed prerequisites. **Heroines → Profile** opens an available scene. **Calendar → Weddings** links to the booked profile. Proposal records its wedding on completion. Vows record the actual marriage day after the booked night opens. A move-in scene follows the wedding-night memory. New venue-linked commands carry `atVenue` and validate the registered Home venue for the introduction, invitation, courtship, rank memories and relationship milestones. Older command variants keep their recorded behavior. A personal ending requires her completed affirmative courtship, exact ceremony and household move, and the completion receipt for her exact Spouse 5 memory. A previously settled wedding can replay the added ceremony without altering the actual marriage date or bond. Keep existing scene IDs and compare the successor against the archived prior book. A scoped Home handback can be compiled in memory for private review. Candidate output requires its exact independently accepted Story receipt, the existing predecessor checks and separate standard Art evidence.

For a personal-ending handback, pass `--home-endings --checked <relationship source index>` to `lanternwell:compile-checked`. A private compile reports the book digest without writing candidate files. Candidate output verifies the exact issued ending receipt and previous Story receipt. The compiler retains the accepted W134 opening, dates, Home routes, rank memories and chapters, and it appends ceremony, move-in and ending scenes. It checks the archived wedding-night and S5 definitions against each accepted Home file. The Art pin and immutable wardrobe bytes carry forward. A formal proposal uses the current same-actor Garden Party slot where the source names the retired Dinner outfit. A missing ending background uses the native venue. New scene lines carry the exact registered speaker and optional expression request. A named speaker without a bound portrait stays text-only.

## Authored Home acceptance route

1. Open a candidate that binds Home scenes. On a fresh morning, use **Home → Visits → resident → Introduce yourself**. Leave with a line open and use **Continue visit** on reopen. Verify one daytime action and one completed meeting in **Home scenes**.
2. Use later passes for repeat visits. Plant and harvest greens, cook a ration, and share the exact free lot on a repeat visit. At Friendship 3, complete **Ask to court**. Use **Invite to Lantern House** on a separate eligible visit and open **House visit** from the estate-night roster.
3. Book from the same resident's profile. On the scheduled night open **Calendar → Attend date**, resume the invitation, and check **Stay** and **Not tonight** on separate bookings or profiles. Reopen the result scene and verify the booking and reward once. On the following day take the matching **Next-day visit**. Replay from Calendar or **Home scenes** and compare clock, stock and bond.
4. Enter the solo first Bloom through the **Well**, select the authored fighter and pack a free fitting lot and ration. Compare the frozen exact lots, grade, bond rank, Spark charge and combat stats. Finish and check the recorded Well and Home tab. The Home turn and bookings retain the values recorded at departure.

## Installed acceptance route

1. Open **Menu → Lanternwell → Rehearsal** or the accepted candidate. Use **Use latest** at idle for an older rehearsal profile.
2. Open the date venue through **Home**, or open **Heroines**. Pick the admitted heroine and visit until courtship is available. Book a date in her profile. Advance the normal Home passes to the booked night, open **Home → Calendar → Attend date**, and reopen at the choice. Check Yes and Not tonight on separate bookings.
3. Use the active quarter's **Farm work** and **Stock** to make iron and a ration. Reserve the matching lot and check that it is unavailable in Prepare. Release it, check in at the **Road** venue or Home well, and open the available chapter. Select the fighter, fitting and ration in **Prepare**.
4. For the authored solo entry, use **Home** to open the **Well**, then start her first Bloom. Enter, suspend, reopen and retry the Hollow front. Compare the recorded party, Spark charges, inventory, Home date and actions. Record the result, verify the return venue and tab, then open **Menu → Journal** and replay the front.

## Heroine openings and daily dates

Command version 10 accepts additive heroine opening scripts and daily date windows. In the checked chapter source, `heroineOpening` names the exact `actor` and separate `attack` and `awakening` scene beat IDs. The compiler projects them to dialogue nodes. The attack is the first node. Both scenes need a registered Home place and the sole lead must belong to the chapter’s team. A party encounter seats the heroine with the other declared fighters. The chapter is independently selectable after the Mayor’s opening. It records its own Chapter result. The existing Home introduction, participation and courtship each keep their own acceptance and receipts. Keep previously released chapters and their scene IDs verbatim. New starts belong to new stable chapter IDs.

A named authored date may add `daily: "evening"` or `daily: "local"`. The evening window fits after any Home shift and supports nightly booking. The local window needs the heroine’s pinned schedule, the exact date venue and its active daytime pass. Existing dates without a window still use their published flow. An already-declared window is part of the saved Story release contract and cannot change during compatible adoption. The receipt must cover the exact actor, route and author-approved venue and outcomes. Verify one after-shift route per eligible seat and a full week through rollover before claiming daily coverage.

The UI and reducer inspect the same Home slot. `book-date` and `choose-home-date` carry `calendar: 2` for daily rules. Commands already recorded without it retain their original lock and credit behavior after adoption. A daily reservation gets a strictly increasing reservation ID. `cancel-date` checks that ID and the current Home phase, and cancels only an unplayed reservation. It preserves spent actions and prevents a stale cancellation from removing a rebooked slot. Dates use the existing terminal Stay and Goodnight settlement, next-day story and read-only Journal.

A later Silverbank chapter can stay listed in the directory until its own Story and standard Art scope is approved.

[Architecture](architecture.md#lanternwell) · [LW3](https://github.com/luismlorenzana/uma-farm/issues/261)


## Authored opening and choices

Command version 4 adds a dated profile's authored opening, named Home choices and the separate courtship answers.
Each opening scene names its Home place and advances through the saved Home cursor without spending a Home action.
A courtship branch can defer romance. Its final line settles the chosen result once. A booked date can branch before
its invitation decision and move to an authored Home venue after the decision. Its booking place and turn still govern
the action cost and outcome. A next-day scene is included only when that outcome has approved text.

Version 4 chapter scenes can name the registered location of the dialogue. An ending with no narrative line gives the
normal record-and-return control. The recorded Home and Road cursors, archived books and version 1–3 commands
retain their original meanings.

Use the publisher's storage-stage mode with the same exact approved receipts and prior generation to prepare
immutable bytes and verify the canonical rehearsal directly in the private bucket. The mode cannot select
a release. The production operator verifies the deployed build and exact selection through signed storage before selection. The operator checks the Farm standard splash policy along with the Lanternwell derived-media policy before it stages or selects a book.
