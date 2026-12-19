# Lanternwell release and save contract

LW1 owns the versioned compiler, the authenticated reader and the device journal. LW2 uses the journal to run Home, Road and Hollow. LW3 owns the accepted Story and standard Art cutover.

## Release input and owner reader

Manifest v1 describes one playable release. `kind` is `accepted` or `rehearsal`. Local development also allows `draft`. `profile` is a stable lowercase slug of up to 64 characters. Use `accepted` and `rehearsal` for their respective default profiles. `commands` names the command semantics and currently accepts only 1. `release` is the lowercase SHA-256 of the UTF-8 payload and `bytes` is its exact length.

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

**Use latest** applies to an advertised successor of the same scope. Adoption requires the same command version and an idle checkpoint with no active chapter. This includes completed scenes and expeditions after their final receipt. A pending choice, camp or fight keeps its pin. The comparison requires all old definitions and scripts to match by key and checks that replay on the candidate produces the same whole saved state. A compatible add-only release can then be committed with the same command count. The transaction stores the previous pin and journal in `checkpoints` before updating the current profile. A changed or removed definition returns the first affected key. Leave the prior profile accessible and use a different profile slug for an incompatible book that should open independently.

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

LW2 dispatches commands through `GameProvider` and uses the rules from the loaded view. `deploy` freezes the Hollow input inside the replayable run. `fight` and `retry` use that input, and `finish` creates one chapter receipt. Any change to command semantics needs an explicit version and a reader for retained journals before promotion. The server serves books and never applies commands.

The invented fixture checks run through `pnpm test:ci`. The compiler test prints the rehearsal, accepted and add-only pins. The API test covers owner access, retained readback and corrupt bytes. The device tests cover legacy import, Valley isolation, future saves, duplicate settlement, paused choice and fight reopen, compatible idle adoption, and recovery of the old checkpoint into a separate profile. The checked game commit and CI run are recorded with the LW1 pull request.

[Architecture](architecture.md#lanternwell) · [LW2](../handoff/tasks/lanternwell-home-road-loop.md) · [LW3](../handoff/tasks/lanternwell-authored-cutover.md)
