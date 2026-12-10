# Valley playability and married life

The Valley needs five farms the player can identify and manage. Night visits need a shorter interaction flow, character-specific scenes and a predictable full-image layout. The [live audit](../../technical/valley-live-audit.md) records the pre-change build and the evidence for each discrepancy. The [story handoff](../farm-night-story-brief.md) is ready for the writing session.

## Delivery order

| Pass | Deliverable | Done when |
|---|---|---|
| 0. Live reference | Reconcile mechanics, roadmap, design, architecture and story docs against the deployed build. Keep historical studies dated. | Current docs distinguish five farms, shared systems and the old single-town model. |
| 1. Farm navigation | A named Farm screen and farm-aware links, local locks, and an overview of the next actionable project. | The player can find and inspect Fields, Coop, Barn, stations, Forge, Ring Bench, Warehouse, Work and What Next for any farm in two taps from its Farm screen. |
| 2. Crew reliability | Diagnose missing field jobs, give Auto Work a safe starter plan, and make work forecasts explain blocked and completed jobs. | A newly staffed farm gets a first crop through its lifecycle without a hand-built list of six orders. Each farm is simulated and checked independently. |
| 3. Shared night | Rework estate navigation and finish the visit on its final meaningful interaction. | One completed visit gives one receipt and the correct reward. Staying and replay have their own meaningful endings. |
| 4. Splash presentation | Shared full-image frame and compact bottom-right dialogue. | Live, replay and choice scenes fit their art safely at both landscape sizes. |
| 5. Account privacy | Owner account preference, stable resolution, and private coverage in earned Library splash art. | An enabled account survives reopen and device change. Missing variants fall back reliably. Settings, placeholders and standard assets never expose private pixels in agent tests. |
| 6. Authored night stories | A versioned story format, tooling, five-character writing pilot, full roster and published content validation. | Each active Uma has distinctive casual and occasion visits, with stable replays and independently measured fallbacks. |
| 7. Menus and iconography | Apply the same semantic icons and interaction hierarchy to Farm, Work, Estate, then the rest of the app. | Common actions are findable at both sizes and the player can read scope, rank, status and the next action at a glance. |

Passes 3 and 4 can ship independently of final stories. Settle the story format early so the pilot can run while the farms are being repaired. Use ordinary app PRs and separately approved story and art releases. Each behavioral PR updates the mechanics page, regenerates the docs and verifies the production build after deployment. No save reset or balance change is needed for passes 1, 3, 4, 5 and 7.

The first app release added Warehouse inspection for all five farms, local crew orders, shorter visits, and the initial set of farm and town icons. The completion checklist tracks the follow-up work and identifies the checks that need the owner's installed app or an approved authoring candidate.

## Completion checklist

| Topic | Implementation and verification |
|---|---|
| Character names | Use the published character name for an active Uma with no outfit row. Test through the story lens and the shared name resolver. |
| Farm workspaces | Browse and plan a named farm between passes. Inspect plots, animals, stations, Warehouse, Forge and Ring Bench without spending the active farm's actions. Verify a selected sector with different stock and plans. |
| What Next | Show the selected farm's starting goals, rank path, workshops, animals and exact shortages. Pin projects outside the active pass. |
| Crew work | Test automatic rows on several cleared plots, policy off and stock only, six-by-two calendar coverage, saved blocked jobs, and the live save's aggregate forecast. |
| Night and replays | Explain estate room, expedition and duo restrictions. Check final choice idempotency, morning continuation and playback from the recorded regional edition. Store the edition reference so 4,000 dialogs do not inflate the cloud save. |
| Scene geometry | Fit art with the compact box or two-column choices on both landscape sizes. Run the installed iPhone check separately. |
| Private mode | Verify exact approved preview and full-size lookups with invented assets. Owner-only preview approval and the cross-device setting check remain separate. |
| App-wide visual language | Apply the semantic registry across the HUD, map doors, People, Library, calendars, Ledger, Diary, shop, stock, Forge and Account. Verify on the two landscape viewports. |
| Night writing | Receive the approved W85 game handoff, integrate the five pilot Umas, and verify the remaining waves as they arrive. A preview tree without authored visits stays on the existing release. |

## Verification recorded during implementation

A disposable Valley ran 120 dates using the current published profession schedules, with 0, 1, 10, 20 and 50 hired workers
on its five different farms, 120,000g for the shared opening wallet, and no manual actions. It exercised the default starter
row and existing gathering, cooking and surplus rules. The farms had no built animal homes or stations. Counts below are
job actions per season, so regrowing crops can yield several harvests from one planting.

| Hired on one farm | Spring plant / harvest | Summer plant / harvest | Autumn plant / harvest | Winter plant / harvest |
|---:|---:|---:|---:|---:|
| 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| 1 | 8 / 5 | 5 / 6 | 9 / 8 | 7 / 7 |
| 10 | 50 / 49 | 8 / 65 | 42 / 40 | 42 / 42 |
| 20 | 56 / 56 | 8 / 64 | 48 / 40 | 48 / 48 |
| 50 | 56 / 56 | 8 / 64 | 48 / 40 | 48 / 48 |

The shared account had no arrears on any season boundary. This verifies that an eligible crew can start harvesting on an
unplanned farm across all seasons. It does not establish the capacity of large farms with competing animal or station work.
The extra output from a larger roster on this fixture went to cooking, shipping and gathering once the starter row was covered.

A second 120-day fixture used the published rota with prebuilt Coops, Barns and three stations, planted plans, opening
stock and trained crew. No manual actions were taken. The table counts unfed animal-days, actionable dry tile-days after
the shift, and station load actions. Each season's harvest reached every planned plot at crews of 10,
20 and 50. Water work skipped crops that could no longer ripen before their season ended.

| Crew | Planned plots | Spring / Summer / Autumn / Winter harvest actions | Unfed animal-days | Actionable dry tile-days | Mill / Sawmill / Smokehouse loads |
|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 0 / 0 / 0 / 0 | 138 | 0 | 0 / 0 / 0 |
| 10 | 2 | 26 / 60 / 22 / 23 | 0 | 29 | 3 / 13 / 7 |
| 20 | 3 | 34 / 96 / 31 / 31 | 0 | 12 | 2 / 20 / 5 |
| 50 | 5 | 54 / 160 / 53 / 51 | 0 | 0 | 2 / 17 / 6 |

One worker with two animals could not sustain the full enterprise. In the staffed tests, station production followed
stock targets and suitable inputs. These numbers describe the given builds and orders, with one managed row per plot.

## 1. Five farm workspaces

**Recommended model.** Keep all five farms independent and keep one wallet and one estate. Put the town and farm names together at the top of each farm page. Show the active daytime turn separately from the location being viewed. The persistent town picker changes view without spending an action. Fast advance remains an explicit move forward in the day. A closed turn can be inspected. Free crew orders and tracking changes can be scheduled ahead or for the next shift once a shift has finished, with timing shown before confirmation. Manual work, purchases, build orders and workshop bookings that affect the current turn still require the farm's active daytime pass. Keep crew and crop writes transactional with the existing save commit flow.

```text
  Oakfield · Rookhaven     Rank 2       Browsing · your turn is at Summerfield
  [Fields] [Animals] [Gather] [Workshop]           [Farm work] [What Next?]
  ┌─────────────────────────────────┐  ┌──────────────────────────────────┐
  │ Painted farm map · local doors  │  │ Next · Finish the Sawmill       │
  │                                 │  │ 4 logs needed   [View project]  │
  │ Field · Coop · Barn · Workshop  │  │ Morning crew · planned          │
  └─────────────────────────────────┘  └──────────────────────────────────┘
```

- Define a typed local destination with `town`, feature and optional detail (`plot`, `station`, `order`). Use one URL builder and resolver across `RouteEntries`, `RegionPage`, `FarmMap`, `FieldScreen`, `BookPage`, `DiaryPage`, `WhatNext`, Forge, Warehouse and the menu. Preserve the sector through back, tabs, mini-game exits, query overlays, reload and older deep links. Correct desktop and iPhone navigation using the same routes. Remove the split between the proxy Farm Details panel and the main farm workspace. Keep the existing paintings and entrances.
- Read local features through `regionalFarm` and the viewed town’s story words. Use a single access helper returning scope, availability and why. Keep `regionalActionView` for the active writes and shared social rules. Reject stale turn tokens and mismatched scopes at the mutation boundary. Never substitute the primary farm under a different farm’s heading. Regression test directly typed URLs, an inactive or missing scope, default app entry, the estate, and the previous active path. Keep town screens and the calendar coherent when a turn auto-advances while browsing.
- Model job plans and other zero-action configuration separately from manual transactions. If enabled for all farms, add narrow commands that update that farm’s order or plan and the correct worker id without spending or advancing the turn. Show **Applies next shift** after the shift has run. Validate stock and reservations when work executes.
- Put **What Next?** on every Farm page. Show one immediate objective with a primary action, prerequisite and missing quantity or cost. Put two alternatives and the full ranked unlock path one level deeper. Resolve plots, animal purchases, Coop/Barn upgrades, stations, planks, tools, rings, heirlooms, Kitchen, Restaurant and requests from the same rule data as their real screens. Separate farm milestones from estate and Valley-wide goals. Example for a project is `Sawmill → 4 logs short → Assign crew to gather logs` with a named local warehouse. Buying animals and ordering player projects stay player decisions. Show a planning link and why when an action cannot happen in the current phase.
- Make the workshop sections distinguish the tool/heirloom Forge from the independent Ring Bench. Show their actual local unlock prerequisites, queue and inventory. Keep taking a local order and leaving the page in a different town from losing its context. Confirm which farm receives tools, rings, dish orders and exact stock when a linked interaction crosses venues. Verify two towns with intentionally different building levels and inventories before repeating across all five.

## 2. Auto Work and Work Calendar

- Add a read-only trace behind Work Details. Start with `assigned sector → eligible today → auto enabled → capacity → work candidates → applied jobs/blockers`. Include explicit task, plan or goal, sector, plot/row or venue, eligible tiles, local stock and acceptable grade, remaining actions, conditional blocker, reason job was deferred and who took it. In the UI, show concise reasons such as **No seeds**, **Too late to sow**, **Crop is still growing**, **Crew off today**, **Shift already ran**, **No farmhands here**, **Needs Mill inputs**, and **Overgrown row ready to clear**. Put priority internals into a developer trace produced with fixture or redacted aggregate data.
- Introduce bounded default field intent for unplanned starting land. Recommend starting with one designated row on Plot 1 and an in-season base seed that matures before the season ends. Respect explicit seasonal crop/grade plans, idle rows and owner reserves. Expand managed rows by safe capacity to maintain crops and by policy, with a clear per-farm opt-out. Automatic clearing and tilling are eligible only where a managed plan or explicit order needs them. Keep major plot unlocks and deliberate crop choices with the player. Recommend stock-first sowing, then use the existing restock policy for a capped seed purchase only if the specific farm allows it and the shared cash floor permits it. Recheck liquidity at execution so five farms cannot spend the same gold.
- Offer distinct work for field preparation, eligible planting, watering and harvesting. Process dependent work against the updated local state, coordinate multiple workers per plot, preserve grade targets and seed reserves, and defer opening new ground when ready crops, watering or animal feed are going unmet. Run station jobs when exact inputs arrive in the same shift where capacity remains. Keep lumber and food goals visible in crew priorities. Use remaining actions for gathering, supply goals and shipping under existing controls. Test the edges around the last free action so plantable, urgent tiles cannot be silently edged out forever by gathering or reserve logic. No jobs should compete across towns for the same exact seed lot, tool copy or plot tile.
- Make the Work Calendar show **Scheduled**, **Worked**, **Open** and **Blocked** by job group, preserving the 6×2 calendar shape. Use green check marks and an amber gap marker with counts and labels. Show a forecast indicator on future dates and expose per-day receipts in the detail pane. Use the same dispatcher and phase context for forecasts, live shifts and Fast advance. Future forecasts can continue to use a snapshot of current stock and crops with that day’s shifts, with the assumption visible. A new projection must not turn reserved festival, kitchen or Forge actions into extra crew actions.
- Run a deterministic comparison with zero, one, 10, 20 and 50 rostered workers on a farm and distinct crew sizes on all five farms. Cover four seasons and the season boundary, without comparing a Valley total with an old single-farm roster. Report each job category, workers on shift, assigned versus used actions, plots and rows maintained, crops lost to watering or harvest gaps, animals fed/collected, logs and planks produced, station loads delayed for stock, planted grades, gold/food/upkeep and spare actions. Include an underseeded farm, an idle row, orchard, first build, absent worker, late-season crop, family of animals, simultaneous Saw and Mill orders, planner disabled, skipped morning, repeated step request and reload. Publish the baseline and measured trade-offs before changing economy constants.

## 3. A shorter shared night

- Make the estate open on **Tonight** with remaining visits, eligible spouses sorted by relationship, occasion shortcuts and **Start next day**. Provide Solo and Duo where eligible. Open wings and rooms from an estate management control. Show actual blockers, including no room, expedition, birthday preference or duo gate. Distinguish the existing estate pajamas duo offer from shared occasion variants documented in the older UI. Put regression tests around all supported birthday, anniversary and duo offers before relabeling them.
- Use `NightVisits`, `LifeScene` and `RegionPage` to submit the visit from its final story action. **Goodnight** records the visit once and returns to the estate list. No completion button appears after a successful commit. On the last eligible visit give a choice of **Goodnight** and **Stay until morning**, with both recording the same visit, and one setting the existing stay flag in the same local transaction. Keep **Start next day** separate so the date never changes on a dialogue tap. If the player ends a night early, preserve the current stay rule. Confirm whether the stay choice should also be available on an early final visit before changing that rule.
- Validate actor eligibility, phase, slot and visit selection when the player confirms. Hold the final scene while saving and show **Retry** in place on failure. Leaving before confirmation consumes no visit. Reload after a successful commit restores the receipt without another award. Verify rapid double taps, a competing save revision, rotating the phone, going Back, and failed writes. The receipt and every selected asset stay linked to the participants’ existing gallery rules. Replay always bypasses spending and awards. Morning playback runs once if earned and continues straight to the day summary.

## 4. Full-image dialogue frame

```text
  ┌────────────────────────────────────────────────────┐
  │ black │            full illustration        │black│
  │       │                                     │ Back│
  │       │                          ┌──────────────┐ │
  │       │                          │ Name         │ │
  │       │                          │ Dialogue     │ │
  │       │                          │   Continue › │ │
  │       │                          └──────────────┘ │
  └────────────────────────────────────────────────────┘
```

- Update the shared `ArtHost`/`ArtLayer`, `Stage` and scene `Frame` layouts. Render the entire illustration with `object-fit: contain` centered on black. Keep aspect ratio, with side bars for wide phones and top/bottom bars for taller presentation where needed. Remove the large gradients over the artwork. Keep affordances inside landscape safe areas, including an inset Back target of at least 44×44 points. Use the same layout for standard and private splashes across every scene player. Portrait-only scenes keep their current composition.
- Anchor dialogue and speaker bottom right. Prototype a width around 44% of the usable stage, up to 320 px at the reference sizes, with a readable minimum and brief lines. Replace hidden `line-clamp` overflow with scripted pagination or a scrollable transcript/expanded view for a long line. Make choices reviewable without overlapping their advance target. Prefer a dedicated choice layout for four or more options. Add an optional **View art** control to temporarily hide dialogue and restore it at the same beat. Keep the illustration stable across beats with the same cue and keep `Back` available from the hidden state.
- Validate with synthetic images at 16:9, 4:3 and an unusually wide ratio with clearly marked corners. Run at 844×390 and 667×375, with simulated safe areas on each side, an installed iPhone owner review, short and long dialogue, split narration, choices, Log, Auto, reduced motion, missing images and scene transitions. Assert every image edge is visible and the dialogue and controls stay inside their safe targets. For a private screenshot review, use invented art in the same layout.

## 5. Account preference and private art resolution

- Recommend an owner-only, versioned Farm account preference keyed by the verified uid, with `privateSplashes: boolean` and a revision for competing updates. Store it in a settings document apart from the gameplay save, never inside a save backup. Implement authenticated GET and PATCH, default false, no-store, narrow field validation and explicit success/failure UI. Hydrate after owner auth. Clear rendering state on sign-out, auth change, or opt-out. Use standard art while signed out, uncertain or offline without authorization. A failed save of the preference should report that it has not synced. Keep `Private mode` disabled for normal previews and agent checks, using synthetic accounts for tests.
- Separate preference state, exact-variant availability and image fetch/decode status. Reuse one resolver on `ArtHost`, the Library Scenes cards, Illustration tiles, the full-size viewer and replays. Resolve the selected standard scene hash (including fallback and duo art) even when its standard file is slow. The server should distinguish a genuine missing exact match from retryable failures. If availability queries are needed, return presence only for a small set of eligible standard hashes on demand. Give requests a short explicit loading state and a bounded same-scene retry for transient failures. Keep the same image through consecutive beats and let a genuine miss fall back cleanly. Derive timing from synthetic throttled iPhone profiles. An opt-out or account change must abort requests, revoke image URLs, clear any currently shown private layer immediately, and remove private items from ephemeral resolution state.
- Apply the toggle to **earned splash art** in both Library grid views, their viewers and replays wherever exact approved variants exist. Locked cards stay locked. Portraits and covers keep their standard portrait pipeline. Keep grid bandwidth bounded with lazy loading and a concurrency limit. Prefer separately approved, private thumbnail counterparts published through the owner’s opaque workflow, behind the same guard and no-store. A missing private preview can use the standard thumbnail and the approved private full-size asset still opens in the viewer. Confirm this interim behavior before shipping private thumbnail rollout. Avoid fetching a whole gallery of full-size PNGs on entry.
- Preserve exact normal hash matching, owner-only route and content verification. Keep private image bytes out of the service worker, IndexedDB, shared caches, telemetry, Git and agent previews. Exercise missing and stale variants, a transient endpoint failure, corrupt invented bytes, decode delay, concurrent scenes, leaving mid-fetch, changing the setting while a scene is open, reload, signed-out requests, account switching, offline behavior, and no unauthorized presence lookup. Production checks are counts and signed-out status only. Owner reviews images on their device.

## 6. Story-session handoff

**Pilot.** Start with five Umas, one per town, selected with the owner. Supply two polished sample visits for each Uma before scaling to compare voice and pacing. For release target ten casual stories, three birthday stories and three anniversary stories for each of 250 Umas, or 4,000 solo scenes, with a morning continuation authored as part of each casual scene. Author birthday and anniversary continuations wherever a stay is available. Use batches by tier, with per-actor coverage instead of a headline script count. Keep the 75 existing duo scripts usable. The scope and format of new duo writing can follow the separate duo design.

**Character direction.** A spouse is sharing private time with her husband after a day of her own. Give each scene a reason to happen tonight, a distinct mood and some change between the first and last lines. Use her habits, humor, preferred forms of affection, work, established route motifs and memories. Let her initiate and respond in her own register. Use affectionate, consensual, non-explicit romance. A useful coverage mix includes playful teasing, unwinding after work, talking through a small worry, a seasonal ritual, recalling a real date or wedding detail, sharing plans and quietly falling asleep. Birthday stories make the occasion hers. Anniversary stories can use the actual years married and one remembered detail. Give each wife a distinct morning response, including some quiet beats. Use neutral, tender and loving as the baseline expressions and align new cues with approved portrait expressions. Write lines short enough for the bottom-right stage. Read a mix aloud with names hidden to check if voices are distinguishable.

**Runtime contract proposal.** Preserve current `umas/<id>.json.marriedLife.<kind>.<slot>` reads, and the existing `household.json.duoLines` surface. Add a versioned collection keyed by stable actor ID and stable visit variant ID. Share the existing `Step` validator and release tooling. Keep character voice independent of the selected wardrobe slot. Example shape for implementation and Sandbox preview, using invented text only:

```json
{
  "id": "rain-at-the-eaves",
  "kind": "pajamas",
  "when": { "seasons": ["spring", "autumn"] },
  "beats": {
    "sitting": [{ "say": "9900001", "line": "Want to listen to the rain with me?", "emote": "tender" }],
    "bedside": [{ "say": "9900001", "line": "Stay a little closer, love.", "emote": "loving" }],
    "farewell": [{ "say": "9900001", "line": "Goodnight.", "emote": "tender" }],
    "morning": [{ "say": "9900001", "line": "We can open the curtains together.", "emote": "neutral" }]
  }
}
```

- Allow controlled selectors for kind, season, Greater Love band, anniversary year and a small allowlist of earned shared memories or time since wedding. Never require a farm unlock to play a standard married visit. Always require enough unconditional casual/occasion picks for fresh spouses. Select reproducibly from eligible picks, prefer unseen, then least recently played, and keep a short recent window from the same receipt history. Avoid zero candidates when filters overlap. Choose the look on its existing rotation and keep the same solo bedside splash through the story unless an approved cue intentionally changes it. Keep exact standard cue IDs and independent private substitution.
- Record the variant ID and immutable story revision on a new visit receipt. Retain the original variant or a compatible immutable snapshot when rotating content so a replay keeps its words, art cues, participants and wardrobe. Bound saved history and keep story bodies in the private story release. Test old receipts without a variant, retired looks, unknown variants, daily/seasonal changes, cross-tier pairs, hidden actors and inactive story snapshots. Resolve existing slot lines and current fallback if the selected version cannot load. When playing new content, surface aggregate fallback counts during QA.
- Add scene collection coverage to the Story Sandbox and validator. Check active actor ownership, unique IDs, valid emotes, beat order and required beats, missing illustration cues, no inactive actors, unplayable condition sets, duplicate text or trivial template overlap, missing unconditional picks and replay revision reachability. Review voice separately, through the normal authoring process. Ship with the standard Farm story publisher. Approved private image data stays outside the writing and validation workflow. Preview in the actual game player, including last visit, morning and Library replays, before calling a tier's story ready.

## 7. Visual language and screen hierarchy

The strongest references answer different navigation problems. *Animal Crossing* uses its map for location and a companion list for residents and facilities. Farm can keep each painting readable with a dependable district legend and People adjacent to the Town map. *Pikmin 4* gives each area its own progress and details on selection. Show a compact per-farm rank, crew and status in the picker, with the rest on the Farm page. *Into the Breach* previews intent before commitment. Work should show what the crew can do and why a task will be skipped before the player advances. Ren’Py’s authored show/hide model makes the artwork and the dialogue separate surfaces. Use the same principle for full-image viewing without changing the game’s art. These are interaction references for original Uma Farm artwork and layout. [Animal Crossing map reference](https://nookipedia.com/wiki/Map) · [Pikmin 4 area selection](https://www.pikminwiki.com/Area_selection_screen) · [Subset Games](https://www.subsetgames.com/itb.html) · [Ren’Py dialogue Windows](https://renpy.org/doc/html/dialogue.html)

Use a fixed vocabulary of icons, with distinct silhouettes and a noun or verb at first use, everywhere a player makes a new decision, and anywhere an icon alone would be ambiguous. Color supports shape, text and number. Keep 44×44 pt interactive targets inside safe areas. Repeat the same glyph for the same meaning, including in maps, menus, calendar entries, task cards, relationship badges and contextual help. Use the game’s existing item assets for goods and character portraits for people, with a small original 24 px line-icon set for categories and states. [Apple design for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games/) · [Apple game controls](https://developer.apple.com/design/human-interface-guidelines/game-controls) · [Microsoft icons and additional cues](https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/103)

| Family | Proposed icons and accompanying labels |
|---|---|
| Valley and five sectors | Five-point Valley map; Willowmere willow canopy; Rookhaven rook or tower; Larkcliff lark over a cliff; Emberwick lantern flame; Heronsford wading heron. A farm uses its sector emblem with a field glyph and name, e.g. **Oakfield · Rookhaven**. Estate uses a pentagonal house. A turn marker names the active town separately. |
| Main destinations | Farm furrows, Town roofline, People portrait group, Library shelf, Ledger coins and book, Diary journal, Calendar calendar grid, Work clipboard/wrench, What Next route arrow. Account gear, Guides question mark, and Back chevron are utility actions. |
| Relationship | Acquaintance person outline, Friendship paired people, Farmhand glove, Romance outlined heart, Married linked bands, Greater Love filled heart with increasing pips, True Love heart with star. Keep the current exclusive People buckets for Friendship 0–2, Friendship 3–10 through confession, Romance through wedding, Married below True Love, and True Love. Use the paired-people `Friends 3–10` label for that relationship filter and the glove for actual crew membership. Show numeric level or points with icons. |
| Progress and resources | Farm Rank terraced plot with number 1–10, relationship tier on its own badge, gold coin, item grade pip and number, loan document, exact stock crate, transfer two arrows, ship bin, surplus stack, protected supply shield, project blueprint, discovery spark, unlocked recipe open recipe book. |
| Farm destinations and jobs | Field furrows and hoe (clear/till), sowing seed, watering drop, harvest basket, seed envelope (save seed), orchard branch, forest tree, forage leaf, chop axe, fish hook, Mine pick, Quarry stone face, animals hoof, Coop hen, Barn barn profile, feed trough, Mill wheel, Sawmill saw blade, Smokehouse chimney, Smelter crucible, Cutter gem wheel, Kitchen pot, Restaurant cloche, Forge anvil, Ring Bench ring and bench, Tool Rack hanging tools, heirloom pendant. Use a tray with inward arrow for a station load, next to the station glyph. |
| Town and occasions | Civic flag, Inn bed/key, shop awning, Library book, Café cup, Requests clipboard, Festivals pennant, Harvest Cup trophy, Birthday cake, Anniversary paired rings and date, expedition compass; use the 25 office definitions’ actual function for their sub-views. |
| Day and results | Rising sun, high sun and moon for Morning/Afternoon/Night; clock or queue for scheduled; check for complete; hatch or outlined gap for unmet; lock for inaccessible; alert with reason for blocked; fast-forward for skip with crew; sync state cloud with check or warning. |
| Scene and privacy | Image frame for illustration, play triangle for replay, text panel for log or show dialogue, eye for View art, shield/lock for Private mode, a standard image placeholder for a locked card. Never mark a variant on a card that is not yet earned. |

Use the same function glyph wherever the office and its action coincide. The production services map supplies the 25
IDs. Each office card pairs its glyph with the displayed profession name.

| Offices | Glyphs in matching order |
|---|---|
| Grocer · Seed merchant · Rancher · Animal nurse · Florist | Shopping basket · Seed packet · Hoof · Hoof with care cross · Blossom |
| Smith · Carpenter · Miller · Boatwright · Dock steward | Anvil · Beam with square · Mill wheel · Hull and mallet · Mooring post |
| Cook · Café host · Baker · Beekeeper · Innkeeper | Pot · Cup · Loaf · Honeycomb · Key and bed |
| Librarian · Archivist · Tailor · Courier · Musician | Open book · Archive box · Spool · Envelope · Musical note |
| Bell keeper · Orchard keeper · Woodland guide · Fisher · Expedition outfitter | Bell · Fruit branch · Trail sign · Hook · Packed rucksack |

- Build a semantic icon registry and design tokens for line weight, active/disabled/locked state, labels, and colors. Reuse the UI kit’s matching symbols where practical. Add contextual counters only if the player can act on them. Maps keep one local action rail or sheet, a named scope and a single turn control. Move menu overflow to categories or detail pages. Start with Farm/Work/Estate at both viewport sizes, then apply to Town, People, Library, calendars, Ledger, Diary, shops, Forge and Account. Keep every important path reachable with two taps from the relevant home screen. Remove duplicate controls when two routes lead to the same action. Keep the contextual help that currently works.
- Walk the following tasks with no tooltip prompts, then repeat on the installed iPhone with the owner. Identify which farm owns a Coop, find the reason a plot received no work, send one exact-grade item, locate a local Forge order, start a night visit, return from a replay, find a town’s resident, and inspect a project blocker. Record any wrong town selection, dead end, ambiguous glyph, clipped label or double tap. Confirm the new icon bundle does not break the 180 KiB main JS limit. Manual device validation is part of these passes.

## Review choices

The recommended defaults are one named workspace per farm with planning allowed outside its active pass, one starter row per farm under Auto Work, the current tenth-visit stay rule, five pilot Umas before the 250-person writing rollout, and private thumbnails only when there is a separately approved private preview. These choices determine scope and can be adjusted before implementation. The hard requirements are independent farms with honest scope, readable artwork, short night interaction flow, distinctive written visits, persistence of the owner's private setting, and count-only private verification.
