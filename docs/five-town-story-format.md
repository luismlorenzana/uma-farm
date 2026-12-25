# Five-town story format for FX5

> **The retired Valley edition's story format.** It builds on that edition's cast of fifty, its five towns and its save
> sectors, and is kept for the code that still reads it. The installed game is the Lanternwell edition: its story comes
> from the Lanternwell book through the compiler ([build plan](design/lanternwell-build.md)), and its story canon is the
> Farm's own canon in the private uma-canon workspace.

For release membership, follow [Farm tier releases](tier-releases.md). The format below applies to the full FX5 authoring candidate. Tier 1 uses the ten current Tier 1 actors in each town, with scoped release data and sparse office staffing.

FX5 can author against this contract. It extends the current Farm story files and keeps the existing fifty's cast entries, dialogue, routes, jobs, notes, and opening in their current form. Examples use invented actors, houses, and lines.

The live Valley edition has five stable save sectors, separate farms and office staff, and one estate night. The reader
accepts regional fields in [authored.ts](../packages/domain/src/story/authored.ts) and
[pack.ts](../packages/domain/src/story/pack.ts). [The regional story adapter](../packages/domain/src/region/tier-story.ts)
projects one shared pack into the local town, world and opening. The authored contract below covers W67 and FX5.
See the [live audit](technical/valley-live-audit.md) for the UI and save behavior.

Paths below are relative to the Farm story pack root. Keep the existing files and `version: 1` where present.

## 1. Her town

Set `cast.json.umas[].town` for each of the 200 newcomers. An omitted town for anyone outside the 200 means `willowmere`. Reject an unknown town ID and reject a newcomer whose town is missing or disagrees with the W67 roster. The town does not change the actor's ID, existing birthday record, or Library identity.

| Authored ID | Town | Farm | Existing save sector |
| --- | --- | --- | --- |
| `willowmere` | Willowmere | Summerfield | `town-1` |
| `rookhaven` | Rookhaven | Oakfield | `town-2` |
| `heronsford` | Heronsford | Reedfield | `town-5` |
| `emberwick` | Emberwick | Amberfield | `town-4` |
| `larkcliff` | Larkcliff | Highfield | `town-3` |

Rows follow the daytime itinerary. The adapter maps authored IDs to the existing save sectors. Preview labels and paintings can change without changing these keys. The farm and town share their sector key.

Example cast entry fields:

```json
{ "characterId": "9900001", "town": "rookhaven", "home": "example-stable" }
```

## 2. Places

Use one `town.json`. The six spots keep their IDs in every town: `plaza`, `market`, `cafe`, `harbour`, `library`, and `track`. The usual shops, offices, and workplaces also keep their IDs. `town.json.locations[]` declares extra place IDs once. `town.json.professions[].at` points to a shared workplace ID. In play, the town and place ID together identify the physical location.

Put local display words at `world.json.towns.<town>.places.<placeId>` as `{ "name": "...", "line": "..." }`. Fill both fields for the six spots. A work site or farm place can use the same shape. If a local override is missing, use the game's common place text. Willowmere keeps its legacy `town.json.spots[].name` and `blurb` and top-level `world.json.places`. Retain existing scene cues such as `hilltop-track` and localize the corresponding town spot under `track`.

Example at `world.json.towns.rookhaven.places.track`:

```json
{ "name": "Example Track", "line": "The path follows the ridge." }
```

## 3. Homes

Keep one house identity in `town.json.locations[]` where `kind` is `home`. Add `towns`, keyed by the town ID, with a local `line` for each branch. Keep the common `id` and `name`, and reuse the house's existing color. Her `cast.json.umas[].home` stays the bare location ID and resolves in her own town. Legacy homes without `towns` belong to Willowmere. Set a one-entry map even for a new home confined to one town. Include a `willowmere` entry if an existing home gains a new branch and still has Willowmere residents.

Example location:

```json
{
  "id": "example-stable",
  "kind": "home",
  "name": "Example Stable",
  "towns": {
    "rookhaven": { "line": "Its rooms overlook the quay." },
    "larkcliff": { "line": "Its rooms look out over the steps." }
  }
}
```

The 43 newcomer homes resolve to 99 house-and-town instances, including 36 split houses. These are residence records. Public navigation can continue to show a town home through its local Inn, as the current game does. Married rooms are allocated separately at the estate.

## 4. The world

Keep `world.json.names.region` for the valley. The existing top-level `names.town`, `names.farm`, `history`, `places`, `seasons`, and `notes` carry Willowmere's presentation. Add the four neighboring entries under `world.json.towns`. Each row uses `names.town` and `names.farm` for its names, `line` and `farmLine` for their descriptions, `water` and `landmark` for local geography, and `places` and `notes` for local text. Optional `history` uses the existing array-of-lines shape. Top-level `calendarDays`, `festivals`, and `days` still describe the shared calendar.

Example at `world.json.towns.rookhaven`:

```json
{
  "names": { "town": "Rookhaven", "farm": "Oakfield" },
  "line": "Example town description.",
  "farmLine": "Example farm description.",
  "water": "Example water description.",
  "landmark": "Example landmark description.",
  "places": { "harbour": { "name": "Example Quay", "line": "Example harbour line." } },
  "notes": [{ "id": "example-note", "title": "An example note", "lines": ["Example note line."] }]
}
```

Local notes can use the existing `unlock` trigger shape. Evaluate local farm and place triggers in the note's town. The game scopes new note receipts by town and note ID. Willowmere's existing note IDs keep their save meaning.

## 5. Openings and access

Keep `opening.json.steps` and optional `about` for Willowmere. Add four entries at `opening.json.towns.<town>`, each with `steps` and optional `about`. Use the existing `say`, `narrate`, `thought`, `wait`, and `place` opening steps. Each new opening plays once per save on the first morning pass in its own sector. An existing save can reach that pass on its current date.

Example at `opening.json.towns.rookhaven`:

```json
{ "steps": [{ "place": "gate" }, { "narrate": "Example first-morning line." }] }
```

All five towns are available in sector order from the first regional day once the regional release is active. There is no separate Farm Rank or per-town unlock field. The game reads each local opening on the first pass through its sector and records a separate receipt for that sector.

## 6. Jobs, visits, and pair talks

A normal `cast.json.umas[].job.at`, `freeAt`, or `routine[].at` resolves in her home town. Keep `job.what`, `job.days` and `job.seasons` in their current shapes. A weekly regional office keeps its shared `town.json.professions[].id`, `at` and `off`. `partners` keeps its Willowmere pair. The new `town.json.professions[].partnersByTown.<town>` can supply an ordered `[earlyActorId, lateActorId]` pair for a new town. The game will use those assignments in the existing regional staffing code. FX5 can complete the authored jobs and routines without selecting the 100 extra office pairs. They are required for full regional activation.

Example fields on an existing profession entry:

```json
{ "partnersByTown": { "rookhaven": ["9900001", "9900003"] } }
```

A visit is one `cast.json.umas[].routine[]` row with a different `town`, one `seasons` value, one `days` value, `at` for the host's place, `host` for the classmate's cast ID, and `replaces` for the visitor's existing outing day in that season. Both day fields are integers from 1 to 30. Follow W67's ring rotation. Spring advances one sector, Summer two, Autumn three, and Winter four. These dates recur with the seasons. The visit date can equal `replaces`. When the dates differ, suppress the ordinary effective stop on `replaces` for that season only and require that the destination date was otherwise free of authored outings. This moves a job or routine outing without changing recurring job days in the other seasons. The visitor takes one town pass on the visit date. The fifty get no visit rows.

Example routine row for a Rookhaven newcomer in Spring:

```json
{ "town": "larkcliff", "at": "library", "host": "9900002", "seasons": ["spring"], "days": [9], "replaces": 6 }
```

Count distinct season dates whose effective `job` or `routine` stop puts her away from home. W48's authoring pattern is two job dates and two routine dates. The replacement preserves **four authored town days and 26 other days in each 30-day season**. A home-only day is one of the 26. Weekly office shifts and actual crew turns are separate gameplay. They can add presence in town or keep a character on her farm. The five daytime passes share one calendar date.

Validate the authored year before publication. The host needs an effective local stop at the same place on the visit date and cannot be visiting elsewhere then. The destination must match the seasonal ring step. The visitor must give up an actual authored outing and cannot have two effective social stops on the visit date. Plan one visit for every newcomer per season. The game places both characters at the authored stop during a shared free Morning or Afternoon window. Work and expeditions keep their time. A visit without a shared window, or with an inactive destination or host, leaves the ordinary outing in the schedule.

Cross-town classmates can use their existing `pairs/<a>-<b>.json` when they meet at the same town and place, or together at the estate, with the ordinary tie and bond requirements met. Keep `a`, `b`, `levels[].hearts` and any `levels[].place`. `place` is the scene cue. There is one pair file across the valley. Existing earned Library and Diary replays keep their pair IDs and existing playback rules.

## 7. Her chapters

Keep the existing shape in `cast.json.umas[].chapters[].gate`. The game evaluates farm requirements against her home farm, even while she is on a visit or the farmer is viewing another farm. Conditions on shared relationship receipts remain shared. The chapter and event checks read the home farm projection from `region/play.ts`.

Example for a Rookhaven Uma:

```json
{ "kind": "built", "place": "quarry" }
```

This reads Oakfield's Quarry. An upgrade in Summerfield alone leaves it locked.

## 8. The centre

Keep the `routes/<id>.json.events[]` row with `id: "moving-in"` and the existing `umas/<id>.json.marriedLife.<kind>.<slot>` scripts. `household.json` still holds `houseLines`, `duos`, `duoLines`, `scenes`, `celebrations`, and `finale`. A duo's lines stay at `household.json.duoLines.<pairKey>.<actorId>.bedside` and the other existing beat keys. The moving-in scene, night visits, bedside lines, duo nights, and household scenes play at the shared Farmhouse. The game picks a wing and room from the estate save independently of her home town. It applies the existing scenes across one shared night with ten visits.

For example, keep the route event key `moving-in` and write “her room” in place of a town-qualified room name. FX5 adds no fields to household, room, or night scripts. New household and duo writing for the 200 belongs to GX7.

## 9. Festivals and the Harvest Cup

Keep the shared festival dates and text in `world.json.festivals[]`. Keep her existing `routes/<id>.json.events[].id` for the festival day and night events, for example `flower-show` for the day. The four local festivals use her town and farm context. A local venue line may go in `world.json.towns.<town>.places.festival`. FX5 adds no town field to the festival row or any route event.

Example calendar entry fields:

```json
{ "id": "harvest-cup", "season": "winter", "day": 28 }
```

The Harvest Cup remains the valley's one race in the story at Willowmere's Hilltop Track. The current game plays the Harvest Cup as a judged farm-produce contest at the Festival Ground. FX5 authors one `harvest-cup` and no additional Cup per town. Regional entry routing and any playable racing are game work. The Great Harvest finale is separate at `household.json.finale` and happens once at the central Farmhouse.

## 10. The town's fourteen people

Keep one `town.json.people[]` list with the existing `characterId` and `game` role. All fourteen can appear in authored scenes in each town. Example `say` step: `{ "say": "hollis-pryor", "line": "Example opening line." }`. An exact character ID can name a specific person. Daily office service is handled by its local scheduled profession provider. There are no additional copies of the fourteen story roles to author in FX5.

## 11. Packs

FX5's complete regional candidate lists all 200 newcomer IDs in `world.json.expansionCast`. Every ID resolves to
one `cast.json.umas[]` entry with a town, a bible and a route. Example field: `"expansionCast": ["9900001", "9900002"]`.
The live edition includes all five tiers. Smaller tier releases validate their active members and can leave office
seats open. The requirements for any cutover are in the tier release guide.

GX10 delivery follows **50 characters per main tier**, ten in each of the five towns, including ten Umas in Willowmere. The release builder selects active membership from the pinned Ranker tiers and projects `world.json.expansionCast` to the active newcomers. The town format is shared across tiers. The [tier release guide](tier-releases.md) defines sparse office staffing and when cross-tier content becomes playable.

## FX5 acceptance

- **T1 and T2:** Each newcomer has the W67 town. No legacy character or original dialogue needs a new field. All five town and farm pairs resolve to the existing sectors.
- **T3:** All 99 home branches resolve, including 36 split houses. Shared public place IDs resolve in every town without town-suffixed copies.
- **T4 and T5:** There are four local world entries with six named spots each and four first-morning openings. Original local text and the opening still resolve in Willowmere.
- **T6:** Plan 800 visits across an authored year. Verify the host, venue, and date, and preserve four authored town days per newcomer per season.
- **T7:** Keep actor and place IDs stable. Verify contextual names, the local progression gate, pair co-presence and existing replays, the shared estate, and one Harvest Cup. Apply the same checks to future tier releases.
