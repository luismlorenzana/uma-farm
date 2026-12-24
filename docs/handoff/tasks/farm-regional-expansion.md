# Farm regional expansion

This packet records the pre-release development and test plan. The five-town edition is live. Use the
[live audit](../../technical/valley-live-audit.md) for current behavior and the
[Valley playability packet](valley-playability-and-night-life.md) for follow-up work.

Build five towns and their farms on one date, with one shared estate and night. The expansion integrates 200 new actors and adds a zero-action relationship credit balance. Activate the owner's reset after the full cast is available and the production refund preview has been reviewed.

## Development checkpoints

- The dev app has a playable `/region` route with an isolated local save. The overview links five town paintings, five farm maps, and the five-wing residence. Districts link to the existing modeled room types. The playtest uses the existing farm actions, runs morning workers only for their assigned town, saves the current pass on reload, and advances one shared date after the estate night. Town and farm labels are provisional.
- Ten new map paintings are original Farm assets under `apps/web/src/world/region-art/`. These cover the district overview, the central estate, four neighboring towns, and four neighboring farms. The original town and farm use their established plates. The overview anchors are in the same aspect-ratio frame as its image. The new JPEGs load with their destination.
- The browser playtest used 667 × 375 and 852 × 393 landscape layouts. It opened 125 office doors, 30 farm destinations, and five estate wings. It exercised a planted and watered tile, separate fields for the next town, a room move, and ten existing solo visit scenes. Reload preserved the daytime pass and the active night. The tenth visit left 10 Greater Love and the night advanced the shared date once.

- The regional domain handles two daytime budgets, five crew turns, separate stock, exact-grade transfers, and the capacity and occupancy of five estate wings. The map playtest now runs town-specific crew schedules and lists office providers by pass. A seven-day fixture covers 250 unique actors and 125 offices, with staggered days off and mutually exclusive office and farm shifts. The v9 save uses the normal device and API sync for the development account. Content activation, the remaining interactive farm and town services, and the authored scene player remain open.
- The game reader accepts authored names for expansion actors and can load a portrait with only a standard base. The candidate's selected 250 actors and all 15,600 newcomer events pass the game reader. The regional release still needs the approved standard bases, the town and job placements, and the location authoring pass.
- A credit-bearing save has a ledger, People and Library menus, and zero-action funded heart events. Owner maintenance can preview the Friendship and ordinary-ladder refund totals using `relationship-preview`. The reset and its historical archive are separate work before any apply.

## Save transition playtest

Start the dev web app with `VITE_FARM_STORY=stand-in` and `VITE_REGION_SAVE_PLAYTEST=1` and point it at a local API with a separate `LOCAL_SAVE_FILE`. Open `/region/account` at the start of a day. The transition keeps the original farm and uses the existing IndexedDB and cloud revision paths. The local device keeps a copy before migration, and Firestore keeps the prior version when the upload succeeds.

The browser replay migrated a v8 farm on Spring 12 with a planted field, a spouse and 1,240 credits. It rejected a stale v8 upload, kept the original field intact while planting on the second farm, reloaded after six visits, and completed ten visits before reaching Spring 13. The development account route uses invented people and scenery and does not activate the expansion in production.

The 250-resident capacity fixture with 150 Library receipts per person measured 1.59 MB. It passed upload and reload through the local API. The API accepts JSON up to 16 MiB. Large Firestore payloads use gzip bytes and the repository round-trips them without changing established text or map reads.

## Regional town services

All 25 office reports use the selected town’s schedule and farm state. The Library lesson, Kitchen stove game, and shared Requests board are playable across the five towns. Each farm holds its own recipes, ingredients, and orders. Earnings from every town reach the shared account once at night.

The River Town browser playthrough learned Trout Grill from a discovery, used the existing stove, accepted and delivered the Café order, and received 181g at night. The original farm’s stock stayed intact.

## Delivery sequence

1. Validate a two-town day against a fresh and a migrated save, then exercise five independently staffed farms.
2. Scope venues, jobs, art, story packs, and cast selection to stable Farm identities and region instances.
3. Verify spouse rooms, one ten-action night, and historical five-action night replays.
4. Exercise base-only art, exact art upgrades, and zero-action funded hearts through the normal game screens.
5. Rehearse the one-time relationship reset on a disposable save and compare the trust-credit and all-ordinary-point refund previews before touching production.
