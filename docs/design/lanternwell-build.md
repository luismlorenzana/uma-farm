# Lanternwell build plan

**Implementation plan · December 17, 2026**

Lanternwell is the new edition of Uma Farm. The Keeper inherits the Lantern House and its well. Around it, five city quarters and their green-belt farms run on the existing life-sim calendar. On the road, the Keeper and the teams follow a chapter itinerary through five other cities. They enter the Hollow through the well or a breach. There the heroines Bloom, the Keeper carries their light, and the party can bring lost things home. A heroine’s first Bloom and her reckoning give her a personal opening and climax within the larger team and city campaign.

The first build proves one Bloom and one return home. The next slice enters the Hollow from a road checkpoint. Later slices add team encounters, a complete city and its base, then the planned campaign in authored waves. [First Bloom implementation packet](../handoff/tasks/lanternwell-first-bloom.md) · [Shipped Valley mechanics](../game-mechanics.md)

## Starting evidence and ownership

The December 17 local NB1 snapshot has five bible files, 174 place definitions, and populated story fields for the 200 heroines, 40 teams, five quarters, five road cities, seven Hollow regions, ten factions, 130 Hollowed slots, and 480 authored relationships. The frozen graph has 693 chapter records with explicit prerequisites, cast, enemy assignments, area, and battle requirements. This is a read-only inventory of definitions. The NB1 handback is present. Game readiness depends on an accepted foundation and separately playable chapter content.

- **NB1 foundation** owns the frozen Ranker identities, team membership, pairs, world, places, enemy slots, romance floors, relationship edges, and chapter plan. It supplies definitions for the compiler and catalogue. The accepted snapshot is the game session’s source.
- **NB2 home writing** supplies opening, routines, house and farm scenes, social routes, and eligible relationship and household events. The home schedule and economy are game rules, and their ordinary progression is independent of Adventure.
- **NB3 Adventure writing** supplies scripts and outcomes against the planned chapter IDs, in the four party waves. The game session owns travel, encounter definitions and balance, saving, rewards, and release. Use synthetic fixtures for the first engine build and for every automated test.
- **The Relay** gives the authors a common identity reference. Each game owns its own continuity, memories, and relationships. Cross-book facts and bibles remain authoring material.

Keep authoring sources and story handbacks in the ignored Story Authoring workspace. Read the accepted candidate through a game-owned compiler. The live runtime reads verified release data from Farm’s normal content service. [Story pack baseline](../story-pack.md) · [Retained edition delivery](../tier-releases.md#morning-cutover)

## The three play contexts

| Context | Player-facing loop | What advances it |
| --- | --- | --- |
| **Lanternwell** | Lantern House, café, five quarters, five farms and their crews, work, relationships, calendar duties, festivals, and household nights. | The existing local Morning and Afternoon passes, crew shifts, and shared night. Existing Farm rules own the date and action counters. |
| **Road** | Travel, street scenes, ordinary public identities, allies and rivals, choices, and eventually shared city bases. | Chapter nodes, dialogue choices, location edges, and Adventure receipts. Its time of day can be authored as part of the scene. |
| **Hollow** | Enter by the well or breach, light a charm, Bloom, fight, recover a lost thing, and return. | Expedition checkpoints and deterministic combat commands. The outer context is held at its saved position while the encounter is underway. |

Keep one installed shell, sign-in, and account. Home uses the existing rail and Calendar. Adventure shows the lead or team, the chapter goal, and the next destination. The Hollow is a battle location reached from either side. Load Road, the battle renderer, and encounter assets on demand. Maintain the installed iPhone’s landscape sizes, safe areas, and 180 KB gzip initial JavaScript limit.

### Clock and return contract

Enter the Hollow from the Lantern House well or from a declared Road breach. A breach links a street location to its Hollow encounter and returns to the same Road checkpoint. Story scripts can expose a portal or select a chapter edge. Only the game transition can enter a combat context. Validate every battle reference against a Hollow place or an explicitly declared breach.

Record the caller and its return checkpoint on entry. For Home, capture the date, quarter, phase, spent actions, visit count, and relevant crew and project receipts. For Road, capture the chapter, location, and scene or navigation cursor. A success or a recovery returns to that context. Any intended inventory or narrative change crosses through an explicit, once-only result. Ordinary travel, transforming, fighting, pausing, and reopening leave the Home clock alone.

Keep the Home auto-advance controller under the Home route. When leaving after a final action with settlement still pending, restore a usable pending state on return. The player can continue the Home phase from its normal turn control. Reject stale route actions after a committed transition. When returning after a separate Home session or a cloud update, use the current Home save and an appropriate location link. A checkpoint is a navigation reference, never an instruction to restore past play. [Current auto-advance seam](../../apps/web/src/world/RegionalAutoAdvance.tsx)

## Save and edition boundary

Lanternwell is a fresh story world with a different roster and role assignments. Give it a distinct world identity and a separately versioned save schema. Pin content editions within that world. The existing Valley release’s dawn cutover deliberately preserves its active roster and home placements. Keep the current Valley parser and edition behavior available during Lanternwell development. [Regional roster continuity](../../packages/domain/src/region/tier.ts) · [Current save parser](../../packages/domain/src/save/save.ts)

Prototype with a separate disposable local profile and synthetic or approved content. Reuse Farm’s authenticated envelope, local persistence, expected revision checks, whole-save sync, safety copies, and refusal of newer builds. Agree on the owner-facing Valley retention and Lanternwell activation flow ahead of the production rehearsal. Verify an export and restore of an existing Valley record and an independent Lanternwell record. Measure the actual serialized and stored sizes before choosing how two resumable editions fit into the account’s storage. A future cutover needs the owner’s choice for opening the new world and the tested recovery path.

A Lanternwell save has three kinds of durable state.

| State | Owned facts |
| --- | --- |
| **Home** | Date, quarter and phase, crew and settlement receipts, farm and café stock, contacts and Keeper bonds, household and earned scenes. |
| **Adventure** | Per-chapter cursor, choice outcomes, travel and city-base receipts, lit charms, gear, experience, revealed identities, and other typed progression results. |
| **Active Hollow encounter** | Return checkpoint, encounter attempt ID, immutable input and rules revision, action history or checkpoint, and terminal receipt. A resumed fight uses the original bond effect, loadout, enemies, and seed. |

A terminal battle command stamps progress and its reward in one write. A craft stamps the source debit and charm upgrade in one write. Commands check the current expected save revision and specific entity or turn context. Retry returns the prior accepted outcome or refreshes the stale state. The API validates and stores the client envelope. Player history and versioned receipts go in the save. Released scripts, art, private drafting evidence, and current UI selections stay with their respective content or device layers.

## The content compiler and release

Use the accepted NB1 foundation and its source version as a read-only input. Implement the compiler and schemas in Farm. Adapt neutral content hashing, retained edition resolution, and scoped asset delivery from the current runtime. Bind the compiler outputs together under one versioned Lanternwell manifest. The run-time game consumes compiled files. The Story Sandbox can use the same game-owned validator on an unpublished candidate.

| Inputs | Game outputs and checks |
| --- | --- |
| **Heroines and team tables** | Stable world actor IDs and typed Ranker references, five distinct members per team, valid lead and quarter, cohort, city roots, valid same-city pairs, and mappings for sisters or alternate outfits. The lead marker selects a viewpoint. |
| **Places, quarters, cities, regions, factions** | A typed map of Home districts and farms, Road cities and bases, Hollow regions, and declared entry and return links. Resolve every authored place to its allowed context. Advance a base through an explicit campaign receipt. |
| **Relationships and story profiles** | Published summaries and safe eligibility flags, character-to-character ties, and approved presentation references. Keeper bond progress remains save data. Carry friend-only or unresolved eligibility as friendship capability. Resolve adult-evidence decisions in authoring and keep that evidence there. |
| **Hollowed slots** | Bind one durable actor to its public portrayal, pact encounter references, and the state in which each identity may be displayed. Release only the references a chapter can use. Resolve exact faction, role, and city assignments. |
| **Chapter plan and scripts** | Keep the plan ID, prerequisite IDs, kind, act, wave, declared leads and cast, allowed area, enemy assignments, and battle count. Scripts provide nodes, lines, choices and named consequences. Encounter definitions and rewards are typed gameplay data. |
| **Standard presentation assets** | Verified file references, credit and provenance where relevant, first-use/lazy-use expectations, and authored fallback for missing optional cues. Use invented images and standard assets in preview. |

Have distinct validations for **a coherent foundation** and **a playable release slice**. Validate the full foundation for duplicate identities, missing references, invalid membership, impossible locations, and cycles in required chapter dependencies. Validate a release for its complete prerequisite closure, scene and dialogue compatibility, combat targeting and starter-kit viability, permitted actors, real return paths, and replay availability. A planned catalogue record can exist before it is playable. Only stage a release when its advertised path is complete.

Publish immutable files before the verified index through the project’s authenticated release path. Keep previously referenced editions for in-progress chapters, saved battles, and journal replays. Open an updated Adventure edition at a safe chapter boundary. Use the Home story handoff at its own safe cutover. A missing optional illustration can fall back to approved standard presentation, and missing required data has a clear retry state. Cached verified chapters remain usable offline. Large text and art loads follow the active actor, chapter, or location. Benchmark the full 200-person catalogue and the largest battle and replay payload on the iPhone.

## Home life in the new edition

Reuse the five sector turn budgets, local stocks and crews, daily planning, kitchen and crafting, and the estate’s household behavior. Identify each sector through the new quarter and farm definition. Place the Lantern House and café in the city map, with the well in its courtyard. New place, resident, job, and scenario bindings come through the new edition. Develop the city shell and ordinary working day with placeholders as NB2 is written, then verify its staffed locations, event availability, friendship, eligible romance, weddings, and shared nights with accepted content.

Friendship and trust apply across the full cast with a valid story route. One central domain policy governs romance eligibility at command time, including choices launched by direct links, gifts and route rewards, dates away, proposals, household events, and replay variant selection. Surface the same policy in the UI. Treat the separate authored relationships as character-to-character ties. Showing an established tie gives neither participant a Keeper bond or a romance flag.

Make the pilot’s required home loop playable without a battle. Home can acknowledge the events of Adventure through named eligible follow-ups. A Road base can eventually supply an additional social destination. Its nights and business settlement need a documented rule for how they relate to the Home action budget and economy before opening repeatable activities. The first city base milestone delivers its unlock, access, and one authored evening on Adventure time.

## Hollow combat and character progression

A first Bloom is a required story event for its heroine. The Keeper lights her charm as part of the opening. Give the pilot a friendship-level starting effect through the Adventure introduction. Existing Home romance and prior Home calendar actions are optional inputs. Record the lit charm and completed Bloom separately. A paused or lost first encounter can then resume or retry without granting the transformation or reward twice.

Start with one heroine, one approachable encounter, and one visible lantern threat. The Keeper is present as the source of the light. The player’s attacks come from the heroine. Represent the lantern as an objective with its own protection state outside the fighter slots. An enemy intent can point to the lantern, and the heroine can respond with an available Guard or Break. Initial defeat behavior is a recoverable retreat or retry. Tune so the starter kit wins at baseline, including any required weakness match and lantern response. The first content wave earns wider encounter variety after this loop is readable.

Extend the same pure battle transition to 1–5 heroine fighters and 1–5 opponents. Roles and gifts come from each heroine and her team. Use an ordered command log and explicit effects for focus, damage, Break, protection and recovery. The Keeper is excluded from the controllable combatant list. Two fronts use separate fights and receipts with one declared shared completion. Keep the earlier deterministic save, choice, and replay patterns available in Farm-owned code. Use the solo action economy for the first Bloom and tune rules for multi-hero turns when testing the first fixed team.

Each crossover has a visible action and a durable receipt. The pilot proves these three effects.

- **Bond to light.** Read the eligible band at the start of an encounter and snapshot it. Friendship and trust reach the main route. Optional eligible romance and household progress may increase their versioned combat bonus. Rejoining or replaying a saved fight uses its existing snapshot.
- **Farm to charm.** Spend one eligible exact-grade lot from the selected Home farm and one earned component at an Adventure camp. The named recipe upgrades one charm. Validate available stock net of reserves, consume both inputs atomically, and leave the date and Home actions intact. [Stock calculation](../../packages/domain/src/region/play.ts)
- **Lost thing to home.** Return a single typed reward and a follow-up receipt. The Home engine evaluates its schedule and eligibility when the player looks for the scene. Opening the journal is a read. A second copy of the settlement leaves the same one receipt.

Hollowed results belong to the chapter graph. An early victory can repel a particular opponent. A later scene can reveal a public identity or free her from the pact. Track those facts separately for street availability, appearances, and replays. The result screen follows the authored encounter outcome. This also allows later base visits to reference the freed character after her story earns it.

## Full campaign and delivery phases

The plan has 360 Act I, 266 Act II, 60 Act III, and seven Act IV records. The party waves group authoring work. Playable release slices follow the frozen prerequisites. In each of Waves 1–3, ten base evenings and fifteen Act III pair chapters have a dependency on a later wave. The first authored release can use eligible Blooms, team chapters, and other complete paths. Stage the related city and pair prerequisites with a later slice before exposing those entries. Develop the common engine once and add packaged chapters through it. Test readiness per slice so a later draft or optional asset never opens a broken path.

| Build phase | What becomes playable | Story and release gate |
| --- | --- | --- |
| **1. Foundation and isolation** | Game-owned compiler, typed definitions and sample catalogue, isolated Lanternwell profile, Home/Adventure routing, and exact return checkpoints. | Run invented accepted-format input and bad-input fixtures. Compare a representative accepted NB1 snapshot when available. A legacy Valley save round-trips independently. |
| **2. First Bloom** | The Lantern House well, one heroine’s first lighting and transformation, one Hollow fight, retry and resume, one charm recipe and one lost thing returned home. | Use the first scheduled Bloom plan record when its script and standard assets are approved. The synthetic chapter works before NB3. Run the [first Bloom acceptance packet](../handoff/tasks/lanternwell-first-bloom.md) with a fresh and developed disposable Home. |
| **3. Home and the first Road breach** | The first complete NB2 home routine and relationship route. A street chapter reaches a Hollow breach and returns to its Road checkpoint. One fixed team introduces roster selection, team effects and multiple fighters. | Review normal Home play independent of Adventure progress. Verify the Road/Hollow return and friendship-only eligibility end to end. Balance 1- and 5-fighter encounters before filling the city arcs. |
| **4. One city from arrival to base** | The first real city’s arrival, street and Hollow operations, its base unlock and first evening. Demonstrate a personal reckoning and one earned public or pact identity reveal. | Exercise a synthetic city while authored prerequisites are pending. Ship the first authored city when it is finishable with the required team and chapter closure. Review location spacing, agency, team turn length and the social return. Keep repeatable base operations on the documented clock and reward policy. |
| **5. Four party waves and the act graph** | All Act I Blooms and team chapters, the five Act II street and Hollow arcs, base evenings and reckonings, then twenty Act III paired crossings and homecomings. | Stage each accepted wave with real dependency-closure checks. Stop at clear endings for the advertised slice. The shared reveal requires the planned five-city outcomes. Verify separate fronts and one shared receipt for pair operations. |
| **6. Court, ending and edition launch** | The five late city nodes, the Court and ending, and repeatable Home play after the story. | Complete the ending on Adventure prerequisites. Rehearse backup, rollback and Valley retention with disposable saves. Check full cast and content load, iPhone performance, home/road/base navigation, offline play, and signed-in release readiness. |

### What to review before scaling

- **First playtest.** On a disposable fresh save, one Bloom is understandable from the UI. Read enemy intent, use Guard or Break for the lantern, win with the starter kit, and return to the exact Home action. With a developed profile, take one combat benefit and verify its visible effect.
- **State safety.** Repeat from a fully spent daytime pass and a shared night. Suspend and reload before the threshold, mid-fight and around settlement. Simulate offline play, stale commands, and a sync conflict. Compare Home turn state and reward receipts before and after every round trip. Restore both a legacy Valley and a Lanternwell fixture.
- **Content and presentation.** Meet a heroine and a rival in context. Identify the difference between her normal scene, her Bloom and a breach scene through their presentation and actions. Verify her journal replay, friendship states, and the first bridge back home. Use both landscape sizes, Balanced and Saver, and a warm offline launch.
- **Scale.** Check plan and release indexes against all 693 planned records, all teams and pairs, and the approved roster. Exercise one complete city and one two-front pair before filling later chapters, then measure the largest supported battle, save, and content scope.

The first implementation decision is the exact value and recovery behavior of lantern protection after the solo playtest. Repeatable base income and evenings need their own proposal after the first city. The production archive and new-game experience are an explicit release decision. None of these prevents building the first compiler, route boundary, and disposable Bloom fixture.
