# Lanternwell release and save contract

LW1 owns the versioned compiler, the authenticated reader and the device journal. LW2 uses the journal to run Home, Road and Hollow. LW3 owns the accepted Story and standard Art cutover.

## Release input and owner reader

Manifest v1 describes one playable release. `kind` is `accepted` or `rehearsal`. Local development also allows `draft`. `profile` is a stable lowercase slug of up to 64 characters. Use `accepted` and `rehearsal` for their respective default profiles. `commands` names the command semantics and accepts 1 for retained journals or 2 for the Home Calendar and prepared-front commands. `release` is the lowercase SHA-256 of the UTF-8 payload and `bytes` is its exact length.

| Owner API path | Content |
|---|---|
| `/api/lanternwell/release.json` | Advertised accepted manifest |
| `/api/lanternwell/rehearsal-release.json` | Advertised rehearsal manifest |
| `/api/lanternwell/book.<release>.json` | Immutable payload for a current or retained pin |
| `/api/lanternwell/catalog.json` and `/api/lanternwell/rehearsal.json` | Deployed v1 wire formats. Used when the corresponding manifest returns 404 |

The book is the canonical catalog v1 projection with a playable campaign v1. Object keys sort recursively, array order is preserved and the UTF-8 JSON ends at the closing brace. Stable keys identify areas, places, actors and chapters. Node and choice keys live inside their chapter. An encounter is the chapter and its encounter node ID. Fighter and enemy keys identify combatants in that encounter. The checks resolve chapter prerequisites, entrances, Hollow locations, actors, node targets and encounter branches. A chapter may appear in the directory as planned. Each admitted script includes its full playable prerequisite closure.

Run `pnpm lanternwell:prepare --registers <approved-registers> --scripts <approved-campaign.json> --out <private-staging>` for an accepted book. `--profile <slug>` declares its persistent slot. `--rehearsal` takes the foundation projection and materializes generated scripts into the immutable book. It also emits the deployed-format projection. The compiler writes the book before the pointer and leaves earlier books in place. LW3 verifies Story acceptance, Ranker and standard Art receipts, reads the candidate and prior payload through the owner API, then selects the pointer through the established private release path. Keep every referenced immutable book available. The pointer alone can roll back what is offered to new profiles. An existing profile continues on its recorded pin.

## Profile and offline recovery

`profileRef(owner, {kind, profile})` uses the JSON tuple `[owner, "lanternwell", kind, profile]` in IndexedDB `uma-farm-lanternwell`. Its v2 row stores the release digest, command version and committed commands. The revision is the command count. Valley has its independent `uma-farm` database and cloud save. Journal v1 used `[owner, canonicalBookDigest]`. The importer replays its commands using the exact known book and copies them with that pin into the default stable scope. The original journal and cached book rows survive the migration. A v1 journal whose book has disappeared requires that exact book to become available again.

Menu → Lanternwell lists **Accepted Story** and **Rehearsal** separately. A new scope starts an independent profile. Continue opens the saved pin using the verified local book first, then its immutable archive. Try again passes through the same verification. A missing archive or a future journal produces a recoverable error and the profile selector stays available. An invalid advertised book leaves previously saved profiles selectable. The signed-in route requires the owner session. An explicit API authorization refusal blocks profile discovery.

**Use latest** applies to an advertised successor of the same scope. Adoption requires an idle checkpoint with no active chapter or date. Command version 2 can replay the version 1 prefix unchanged and the adoption check verifies that the whole saved state matches. This includes completed scenes and expeditions after their final receipt. A pending choice, camp or fight keeps its pin. The comparison requires all old definitions and scripts to match by key and checks that replay on the candidate produces the same whole saved state. A compatible add-only release can then be committed with the same command count. The transaction stores the previous pin and journal in `checkpoints` before updating the current profile. A changed or removed definition returns the first affected key. Leave the prior profile accessible and use a different profile slug for an incompatible book that should open independently.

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

The recorder uses the command version of the loaded pin. Version 1 journals continue through the original `start`, `visit`, `craft` and `deploy` commands. Version 2 adds `spark-visit`, `book-date`, `start-date`, `answer-date`, `open-route` and `enter-front`. `open-route` captures the initiating Lanternwell tab and venue. `enter-front` validates the selected seats and commits the exact party, elemental definition, fitting, ration, and per-fighter Spark charges. `fight` and `retry` read that input and `finish` issues one chapter receipt. The Journal replays the frozen actions as a read. Current rehearsal projections offer version 2. A retained version 1 profile opens on its recorded pin, and **Use latest** runs the idle adoption check and archives the old journal. The server serves books and never applies commands.

The invented fixture checks run through `pnpm test:ci`. The compiler test prints the rehearsal, accepted and add-only pins. The API test covers owner access, retained readback and corrupt bytes. The device tests cover legacy import, Valley isolation, future saves, duplicate settlement, paused choice and fight reopen, compatible idle adoption, and recovery of the old checkpoint into a separate profile. The checked game commit and CI run are recorded with the LW1 pull request.

## LW3 authored closure

Publish a command version 2 candidate from the W131 foundation and an accepted NB2 Part S dependency group. One social-to-combat path needs an eligible heroine's Home introduction and route, her date-night venue, invitation, Yes and Not tonight text, and all four perk lines. Bind date definitions in `campaign.dates` by actor and place. `minRomance` gives the compiled booking requirement. `campaign.perks` maps the same actor to `early`, `middle`, `romance` and `top` lines. The game owns the weekly calendar, consumption and result rules. A book can omit dates for unadmitted heroines.

Bind her first Bloom or the selected Adventure chapter with its full prerequisite closure. Include the venue, opening, choices, battle definitions and outcome, and confirm the frozen encounter carries an eligible party and W131 elements. An encounter may declare `seats` within its rated fighter list and an exact `rationGrade`. Fighters and foes may carry the W131 `element`. Style fields support rehearsal and retained fronts. An accepted scenario needs the Part S enemy and outcome bindings for each front it admits.

The standard Art receipt needs the heroine's regular base and expressions for the date invitation and its outcomes, the approved date scene and venue plate where required, the public entrance and Hollow arena with their anchors, the heroine Bloom figure or portrait, and the encounter's approved foes, pact forms and effects. Each entry records the exact hash, the consumer, and the available approved fallback. Keep the previous book and the rehearsal available through readback. [LW3 acceptance and rollout](../handoff/tasks/lanternwell-authored-cutover.md)

## Review readback

Run `pnpm lanternwell:readback --candidate <private-candidate-dir> --served <private-release-snapshot> --expected-previous <absent|sha256>` against the staged candidate and a private snapshot of the currently served objects. Supply the SHA-256 of the exact selected pointer bytes from that snapshot. Use `absent` only when both accepted pointer paths are absent. The check reads the candidate by its immutable address, verifies the previous selected payload and rehearsal, and reads the selected pointer again to catch a change during readback. A deployed rehearsal projection is normalized to the same pinned book the game can reopen. A versioned rehearsal is verified from its archive.

The local receipt lists pins, playable chapter and date counts, and the compatibility verdict. The API fixture runs the same readback against the owner-guarded endpoints, including a wrong prior pointer, a missing prior archive, a changed pointer and a rejected token. For live selection, record the expected GCS generation and use it as the publication precondition. Repeat owner-authenticated readback on the uploaded archive before advancing the pointer. Review readback has no publishing action. [Authored cutover gates](../handoff/tasks/lanternwell-authored-cutover.md)

## Installed acceptance route

1. Open **Menu → Lanternwell → Rehearsal** or the accepted candidate. Use **Use latest** at idle for an older rehearsal profile.
2. Open **People**, pick an eligible heroine, and visit until courtship is available. Book a date in her profile. Advance the normal Home passes to the booked night, open **Home → Calendar → Attend date**, and reopen at the choice. Check Yes and Not tonight on separate bookings.
3. Use the active quarter's **Farm work** and **Stock** to make iron and a ration. Reserve the matching lot and check that it is unavailable in Prepare. Release it, check in at the **Road** venue or Home well, and open the available chapter. Select the fighter, fitting and ration in **Prepare**.
4. Enter, suspend, reopen and retry the Hollow front. Compare the recorded party, Spark charges, inventory, Home date and actions. Record the result, verify the return venue and tab, then open **Menu → Journal** and replay the front.

[Architecture](architecture.md#lanternwell) · [LW3](../handoff/tasks/lanternwell-authored-cutover.md)
