# Valley live-game audit

Checked December 9, 2026. Production `/api/ready` returned `ok: true` and `regional: true` for build `7846f3f5`. The checked-out Git tree matched that build. Story counts use the published edition snapshot `b009cb56`, read by the game’s reader as story `37e5f3f1`. Crew findings use disposable fixtures. This audit did not read the owner’s save or open any private images.

## Where progress lives

| Town | Farm | Save sector |
|---|---|---|
| Willowmere | Summerfield | `town-1` |
| Rookhaven | Oakfield | `town-2` |
| Larkcliff | Highfield | `town-3` |
| Emberwick | Amberfield | `town-4` |
| Heronsford | Reedfield | `town-5` |

| Scope | What the live game keeps there |
|---|---|
| Each farm | Fields, row plans, planted crops and crop mastery, animals and the feed silo, the Coop and Barn, gathering and mining progress, buildings and projects, station loads, Kitchen and Restaurant workshop state, Warehouse, shipping bin, pantry, market, tools and tool copies, Forge queue, Ring Bench state, production reserves, work records, and local Farm Rank. A Coop built on Summerfield does not build one on Oakfield. Gold pays for each order from the same wallet, and a finished product stays in the farm that made it. |
| Resident and home sector | Relationship, Library, gifts, rank and job orders follow the Uma. Her regular crew shift uses her home farm and its tools even after she moves to the estate. Her chapter’s farm gate reads her home farm. Office staffing and date availability use her schedule. Talking and ready special events are accessible without waiting for a compatible date shift. |
| Valley | One civil date, gold balance, loan limit and liabilities, settlement ledger, relationship credits, and relationship and Library history. Income from all farms is settled at night. Sending eligible stock transfers an exact grade from one warehouse to another during the source farm’s turn. |
| Shared estate | Spouse rooms across five wings, one night with ten visits, one shared morning and marriage milestones. Staying uses the last visit after all ten are spent. Continued married life and home rooms are shared across all five sectors. |
| Mixed scope | The Forge, its orders, rings and tool stocks are local. The Romance 8 receipt that qualifies the player for Ring Bench access is Valley-wide, and the nightly check runs for each farm. Requests use the town’s local goods and workshop state, with proceeds going to the shared account. Festival dates are Valley-wide. The current festival journal and expedition records sit in shared save state, while their actions read farm context. Audit each festival and expedition surface for the entry lot, reward destination and participant credit before changing either rule. |

This follows `packages/domain/src/region/{farms,play,turn}.ts`, the v9 parser and `apps/web/src/save/regional-game.ts`. The active-town projection is a full game-action view with the active farm’s stock and a Valley-wide social roster. A crew calculation instead projects only workers attached to that farm. The shared night’s general game-action view falls back to `town-1`; spending a visit has its own estate rules.

## Confirmed mismatches and limits

| Area | Live behavior and evidence | Docs correction or follow-up |
|---|---|---|
| Farm navigation | The Valley map can browse any farm. In the active sector, its destinations lead to the full farm UI, and **Farm tools** opens `/farm-work`. In other sectors, the farm sections are limited previews. `FarmEntry` and `RegionPage` take different paths into `FarmMap`; `FieldScreen` and `WhatNext` use `useLoopSave()`, which projects the active sector. The Forge is available through the active farm’s Work area or menu. | Document current access. Give each farm one named workspace with direct destinations. Carry a selected sector through views and enforce the active turn at writes. |
| Time and skipping | Two Morning and three Afternoon actions in each town, sequentially. The last action advances after the active UI closes. Completing or skipping Morning runs that local crew once. Shared night alone advances the date. `region/turn.ts`, `region/play.ts`, `RegionalAutoAdvance.tsx`. | Historical 5+5 diagrams and five-visit references describe the old single-town loop. Keep historical studies dated and point to the Valley rules. |
| Crew jobs | `work-coverage.ts` queries cleared plots for ripeness, water, soil and seeds. Unplanned or unsuitable land may produce no executable crop job. Unplanned prep is optional and `auto-crew.ts` discards optional non-gathering work. A matching plan promotes soil prep. Sowing still needs a tilled tile, an applicable season and seed, and spare capacity. The auto matcher also reserves some gathering and applies explicit tasks first. | Report blocked and idle jobs separately. Add bounded default field intent, seed procurement and a deterministic per-farm priority order. The owner’s exact field, crew, seed and calendar state remains unverified. |
| Work forecast | The Ledger permits order edits in the active daytime pass. Other farms’ Work Calendars can be inspected. Future forecasts use current crops and stock with the selected date’s rota, with daily work reset. It does not grow intervening crops. | Label the distinction between completed work, forecast, blocked work and staffing gaps. Validate the forecast against the same per-town dispatcher the real shift uses. |
| Night completion | `VisitScene` reaches the end of the final beat, then mounts a separate **Finish** sheet. The button really does commit the visit in `RegionPage` and `region/play.ts`. The tenth visit’s **Stay after the last visit** is another action on the estate page. Morning playback can also end on an acknowledgement. | Put the commit on the final story interaction, with meaningful choices on the last eligible visit and a clear retry if the commit fails. |
| Solo dialogue | The published game reader loaded 250 bibles and zero with `marriedLife`. The 5 pajamas, 5 birthdays and 5 anniversaries per Uma comprise 3,750 possible slot scripts. All 15,000 supported beat fields are absent. `visitScript` and `visitBeats` therefore use shared default lines for solo visits. The same read found 75 configured duos with dialogue entries. | A complete route release checks cast, bibles and routes. It does not require married-life scripts. Give night writing its own coverage and validation gate. |
| Replays | A visit receipt stores the day, participants, wardrobe slots, occasion and selected duo art sequence, plus an overnight marker where applicable. It does not pin dialogue. Replays resolve lines again from the current pack. | Correct the claim that the existing game preserves the original words. Pin new authored variants by ID and revision and preserve legacy replay lookup. |
| Private art | `private-splashes.ts` keeps the opt-in in memory and aborts the image fetch plus decode after 2.5 seconds. Exact standard-art hashes and a guarded private index determine coverage. The prior count-only publishing receipt verified 400 variants for 40 Tier 1 Umas. A missing variant, slow fetch/decode, temporary service failure or mismatched hash can all show standard art. | A persisted setting fixes reload resets. Stable request handling and coverage checks are separately needed to diagnose intermittent substitutions. The cause of any given occurrence on the owner’s iPhone is unverified. |
| Library art and scene layout | Full-size gallery and eligible replays already use private substitution. Library scene cards and Gallery grid fetch only standard thumbnails. The viewer fits the full image. The shared scene player instead uses `object-cover`, a bottom shade and a centered text panel up to 46 rem. | Use the private resolver on unlocked splash cards as well as viewers and replays. Fit full scene art on black with compact bottom-right dialogue. |
| Account and infrastructure | The save remains local-first with revisioned cloud sync. A privacy preference does not currently have an account record. The API code accepts a 16 MiB JSON save body, while the architecture page cited 1 MB. | Correct the technical reference. Keep the planned preference separate from saves and provide status-only release checks. |

## How these gaps made it to release

The Valley release added farm state for five sectors and projected one sector at a time into screens built for a single
farm. That was enough for the rules to run independently, but left the full tools and destination links tied to the turn
cursor. Browsing a farm and working a farm became two different paths on the same map. A test that exercises only the active
sector will miss the mismatch. Use deliberately different farm data in back, deep-link and town-switch tests.

Earlier crop balance runs began with row plans, stock, equipment and enough workers on one farm. They show the capacity
of a planned farm under sustained demand. They do not cover the first field on a sparsely staffed Valley farm or an owner
who expects the crew to get started automatically. Include that scenario in regression tests before retuning the economy.

The story gate treats a bible and its route as required coverage, and the art gate treats a valid bedside image as ready.
Both pass independently of the visit-specific lines. A slideshow with the right look and correct point award therefore
can still speak only defaults. Track playable dialogue coverage and line identity separately from routes, art and rewards.

## Reproduced crew case

A disposable Spring 1 morning with one eligible auto-worker, one overgrown field and no seeds produced one forage, one fish and one cook action. It prepared zero field tiles. The planner listed all 40 prep tiles as optional. Adding a Spring carrot plan to the same farm redirected all three actions to soil work and prepared one tile. Adding seeds to that fixture did not make the crew finish every step in one shift. This isolates one cause of the reported pattern and shows why a row plan by itself is an incomplete remedy for the first morning. Skipping the same fixture to shared night recorded its worker on the home farm, no worker on the next farm, and the same civil date.

## Checks for the implementation review

A device playthrough still needs to check route continuity, whether the progress labels make sense during a complete day, private mode after a real restart, and performance in the installed Home Screen app. Review local and shared wallet and stock mutations with disposable saves, including contest rewards and expedition returns, before proposing wider changes to the economy. Keep the production save and the released art indexes outside this implementation’s write scope.

The [implementation packet](../handoff/tasks/valley-playability-and-night-life.md) includes the fixtures, ownership decisions, story handoff and release checks.

## December 10 follow-up

The production readiness check identified regional build `19721d1c` at the start of this review. The five saved farm
sectors already held their own building orders, ranch state, points and inventory. The map controls were drawn over the
art and lacked direct access to ring stock, shop offers and a browsed farm's rank breakdown. The regional office view
displayed job reports without providing the corresponding service links. These were navigation and presentation gaps.

The follow-up places controls and resident portraits outside the map hotspots. Rank, shop and Warehouse routes use the
town being browsed. Purchases require that town's daytime pass. The regression fixture bought a Coop on one farm using
the shared wallet, advanced through all five crew shifts and shared night, and verified that the other farm stayed
unbuilt. It also opened the separate Rings shelves for a farm that held a ring and one that held none.

The original private-art row above describes the December 9 baseline. The current implementation persists the account
preference and uses no-store requests for the images, with temporary in-memory reuse during the authenticated session.
See the [current private art rules](architecture.md) and the [farm and town navigation](../game-mechanics.md).

## Player journey review

The follow-up traced the selected town, active pass, local stock and shared save through each handoff. The review started
from production build `b0e16368` and used invented saves with different stock, buildings, crew and relationships in each
tested town.

| Journey | Behavior checked |
|---|---|
| Start the day and advance | The morning summary opens the farm, town or work board for the first town. The action counter names the active town in Fast advance. Skipping runs each pending morning shift. Shared night advances one date. |
| Browse and work | Fields, Work Calendar, Farm Rank and What Next read the selected farm. Planning stays available on browsed farms. The turn controls and manual actions follow the active pass. |
| Buy, build and produce | Town rooms and service sheets show the selected farm. The Shop, Kitchen, Restaurant and Requests board are browsable between turns. Actions and spending require the matching turn. A Coop order and its materials stay local, while the shared wallet pays. |
| Meet residents and fill the Library | Farm and town surfaces retain the selected resident and her portrait. Social availability follows the relationship rules. The local Requests unlock counts met residents of the receiving town. |
| Move goods and inspect rings | The Warehouse and transfer sheet keep the source farm and exact grade. When viewing a farm out of turn, its stock can be inspected and the transfer action stays closed. |
| Plan a festival | Entry previews and preparation links use stock from the selected farm. Contest entry and stock reservations require the active pass. Replacing or expiring a plan returns exact lots to its source farm. Festival dates and recorded results are shared. |
| Visit a spouse and replay art | The night counter opens the shared estate. A spouse's Library shortcut opens her own visit choices directly, including available duo partners. Reopened private art checks the owner guard and current image validator before using device bytes. |

The account cache test checks reuse across reopening, sign-out and preference changes with invented images. The device
cache is separate from save data, so restoring a safety copy cannot restore cached private images or the account setting.

## Landscape interaction review

The Valley rail covers recurring destinations. A map header shows actions tied to the visible place. The inventory's
grouped shelf list is the entry point for held goods, including rings. Commissioning and proposal actions still link to
the relevant stock where the player needs it. These patterns follow the separation of map, store and inventory in
farm games and the progressive disclosure principle of keeping common tasks available first.
[Stardew Valley interface reference](https://interfaceingame.com/games/stardew-valley/) · [Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)

Use 844 × 390 and 667 × 375 landscape viewports. Measure content after the rail, safe areas, toolbar and portrait strip.
Most original paintings are 3:2. The wide town viewport starts from a 2.34:1 crop (1.5 ÷ 0.64) and limits the crop on short
screens to preserve the farthest 44-point taps. The large farm paintings have individual original and crop ratios.
Painting and hotspot coordinates scale together. The estate's visit and wing views can trim the painting's sides
while leaving all five wings tappable. For future edge-to-edge town paintings, the available canvas measured about
3:1 and 2.4:1 on the two test viewports. A wide painting should keep entrances and their labels within both frames.

| Journey | What to verify |
|---|---|
| Travel and meet | The map fits its allotted area. The toolbar and map doors stay tappable when a full town's portraits are present. The strip scrolls sideways without widening the page. People keeps four cards per row. |
| Buy | Seed stock counts match the selected farm before confirming. The selected farm receives the purchase and the shared wallet pays. Browsing a different town leaves its purchase actions off. |
| Inspect rings | From Farm, open Stock and choose the Rings shelf. Empty and populated stock both have a route. A commission remains under the Ring Bench. |
| Visit | The header and controls stay put while spouse rows scroll. A visit or an occasion is beside its eligible spouse or pair. Unavailable reasons stay available below ready visits. |

The Chrome check covered all five town maps at both sizes with an invented 50-resident town, a 44-point right inset
and a 10-point bottom inset. Town 2's painting used 547 of 735 points at 844 × 390 and 506 of 558 points at 667 × 375.
Both frames kept all seven district controls within the painting. A six-spouse estate fit four or three complete solo
rows before scrolling, respectively. The same estate exercised a ready duo and a separate locked pair.

### Town panoramas

Willowmere, Rookhaven, Heronsford, Emberwick and Larkcliff have original 2172 × 724 paintings. The town files are in
the web client's `world/region-art` folder. Each painting places the seven districts on two terraces and keeps a scenery
margin around the buildings. The source-relative rectangles in `town-paintings.ts` tie each district's link to its
painted location. The main map scales the painting uniformly and fills the viewport while its protected central area
fits. On unusually tall or wide canvases the protected area takes precedence over filling the frame.
The directory frames the selected district from its own town painting alongside that district's services.

Verify both 844 × 390 and 667 × 375 with the landscape rail, toolbar, phone insets and portrait strip present. At each size
every town should use the full map area, keep its building bounds in frame, and accept a tap in the center of each of its
seven painted districts. Open each directory and return to the town. The portrait strip and the map toolbar remain part
of the same check.

The stand-in Chrome playthrough measured a 691 × 234 map area at 844 × 390 with 44-point side insets and a 21-point
bottom inset. The 667 × 375 layout had a 602 × 240 map area without insets. The paintings covered both map areas.
All 70 district taps opened their matching directories. **Town map** returns from a directory to the overview.

### Farm panoramas

Summerfield, Oakfield, Reedfield, Amberfield and Highfield use original 2172 × 724 paintings. The farm and town maps
share a renderer. The six source-relative footprints per farm in `farm-paintings.ts` follow the fields, forest trail,
pond, barns, workshops and estate gate. Scenic margins protect the orchard, crop beds, roofs and barnyards when the
map grows taller without the crew strip. The four local HD-2D areas, workshop directory and shared estate keep
their existing routes and save rules.

Validate each farm at 844 × 390 and 667 × 375 with and without assigned crew. Check the protected bounds against the
frame and tap each entrance through to the expected destination. Inside the fields and barns, verify that the plot,
Coop and Barn doors still read the selected farm.

### Shared estate panorama

The estate uses the same painting renderer as the farms and towns. The five source-relative rectangles in
`estate-painting.ts` align the links to their wings clockwise from the rear. A compact side panel keeps the wing
positions stable when switching from Tonight to a wing. Scenic margins can crop while all five buildings, the
fountain and the front gate stay in frame.

At 844 × 390 and 667 × 375, verify a populated Tonight panel, the empty Tonight panel and a spouse-focused
view. Tap each wing in the painted map and verify the matching room list. Check the full-width map
from Rooms and return to Tonight from a selected wing.

### Valley panorama and navigation art

The Valley painting has eleven direct links tied to landmark footprints in `valley-painting.ts`. Each town and each
farm link carries its own sector and the estate goes to the shared grounds. These links are available during daytime
and shared night, with ordinary action limits at the destination.

The twelve overview paintings cover the Valley, five towns, five farms and the shared estate. The thirty-five town
district views use close-ups of their own paintings and open the existing service routes. Farm area views use the
local HD-2D scenes and destination lists. Office and farm interiors open their modeled rooms and outdoor stops use
their location views. The pre-Valley farm and town routes retain their illustrated maps for older saves.

### Painted building entrances

`town-buildings.ts` records the seventeen entrance footprints per town on the same image as the district. The close-up
frames those entrances and keeps the service directory beside the art. A painted entrance opens its local building.
A shared building lists its other counters inside. Older direct profession links keep their original URL and sector.
The two visible portraits come from the current location list, ordered with workers on duty first. A count includes
any additional people. Jobs at the Inn, Bakery and Salon use the same counter location for presence and entry.
