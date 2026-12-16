# Uma Farm Valley and Adventure specification

**Implementation draft · December 16, 2026**

Uma Farm runs two game engines in one installed app. The Valley remains the player's calendar-based farm and relationship simulation. Adventure is a full party RPG with character-led campaigns, its own travel, encounters, gear, and progression. A player can run a whole campaign on Spring 1 without advancing a Valley action. Existing social progress makes Adventure richer, Farm production can supply equipment, and Adventure can bring rewards and new stories home. [Shipped Valley rules](../game-mechanics.md) · [Story reconciliation packet](../handoff/tasks/farm-adventure-story-reconciliation.md)

The architecture and first playable release are specified here. Numerical values in **Pilot combat and growth** are initial tuning defaults. Campaign premises, lead selection, places, and canon decisions follow the story packet. This document describes planned behavior. The mechanics reference describes the game in production.

## Player experience

| Surface | Behavior |
| --- | --- |
| **Valley rail and Calendar** | Keep the current destinations and action rules. Add **Adventure** to the shell as a permanent destination. The selected Valley farm, work view, and normal turn controls remain Valley context. |
| **Adventure home** | Show **Continue** for the most recently active campaign, **Campaigns** for available leads and chapters, **Party** for the current loadout, and **Journal** for earned scenes. A chapter entry shows its lead, completed prerequisites, and suggested level where relevant. |
| **Campaign play** | The current place offers travel, scenes, encounters, and camp actions. Story and combat use the full landscape stage. Show the chapter objective and the next actionable destination. A player can return to the Valley from any committed checkpoint, scene beat, unresolved choice, or battle turn. |
| **Return to Valley** | Open the prior route and selected farm when that view is still available. Fall back to the current Valley map if the route is stale or the game opened directly into Adventure. Current saved progress wins over a remembered route. A navigation return resumes the existing state without settling a pending Valley phase. |
| **Resume and recovery** | A restart restores the saved Adventure checkpoint from the Farm account. Show a retry when an action could not be committed and request connectivity when the exact required files are missing. The Valley stays available when Adventure content is unavailable. |

The Valley may continue advancing through its ordinary commands while an Adventure is paused. Adventure resumes its own chapter or encounter with the saved data. The rail changes displayed context inside Adventure. It uses the objective and campaign navigation in place of the Valley action counter. The landscape targets are 844×390 and 667×375, with 44 pt controls, safe area handling, and the existing portrait rotation card.

### Calendar and navigation boundary

The Valley keeps the existing order of Willowmere, Rookhaven, Heronsford, Emberwick, and Larkcliff, with two Morning actions, one local crew shift, and three Afternoon actions per town, then a shared ten-visit estate night. Only existing Valley rules spend those actions, settle a crew shift, advance the active town, or change the civil date.

Adventure entry, travel, camp, dialogue, choices, spells, gear, experience, defeat, and chapter completion use Adventure commands. Required Adventure gates read authored campaign prerequisites and combat outcomes. Valley dates, seasons, shifts, farm ranks, and relationship stages have no bearing on required progression. Valley data can supply optional combat modifiers, purchases from available stock, and authored reactions. It can also determine whether a proposed Valley follow-up is visible under its normal rules.

Mount the lazy `/adventure` route alongside the Valley routes under the same account and update shell. Keep the Valley's auto-advance effect within its route lifecycle. Finish an already submitted Valley command before capturing the return position. If the last Valley action has been spent and its automatic transition is pending, keep that phase pending while in Adventure. On the first return to that exhausted phase, show the existing next-phase action for the player to confirm. Persist enough navigation state to make reload at that boundary deterministic. A resumed route must never reapply a previous command or roll a newer Valley save backward. [Regional auto-advance](../../apps/web/src/world/RegionalAutoAdvance.tsx) · [Valley turn rules](../../packages/domain/src/region/turn.ts)

## Ownership and command boundaries

| State or rule | Authority | Allowed cross-mode effect |
| --- | --- | --- |
| Date, town pass, crops, livestock, crew and jobs, local projects, Valley finances | Valley engine | An explicit Adventure craft can debit eligible named stock. A typed return reward can record a recipe, good, or event eligibility. |
| Resident identity, known actors, Friendship, Romance, marriage, estate rooms and visits, social receipts | Valley engine and the active Farm edition | Adventure can read confirmed identities and normalized relationship state. A campaign can grant eligibility for a Valley scene. The Valley owns the decision to play that scene and apply its effect. |
| Party, campaign position, choices, XP, levels, equipped weapons, combat supplies, encounters and battle snapshots | Adventure engine | Valley can inspect Adventure receipts and offer the corresponding released follow-up in its regular UI. |
| Stable identity, account, save, revision, bandwidth and content ownership | Farm app and API | One local-first save envelope and one revisioned cloud path. Content and game progress have separate versioning. |

Keep Adventure's campaign and combat rules pure in Farm-owned domain modules. Treat the UI as a caller that sends typed commands and renders legal actions, current outcomes, and effects. The Farm API validates and stores the complete envelope. It performs no game transitions. Port any selected source with provenance and tests at a recorded commit. Keep the production runtime on Farm's workspace and its existing Platform dependencies. Elarion is the reference for the campaign, choice, and objective reducer. Concord is the reference for later tactical and progression depth. [Elarion domain](https://github.com/luismlorenzana/uma-quest/tree/200082a0/packages/domain/src/elarion) · [Concord fight rules](https://github.com/luismlorenzana/uma-quest/blob/200082a0/docs/technical/fights.md)

Use three narrow command families. **Valley** runs the existing Farm domain with the current calendar context. **Adventure** reads its immutable content revision and updates Adventure state. **Cross-mode** operations validate both sides against one current envelope and return one combined change. Ordinary reads, content preloads, navigation, and journal replay leave the game envelope unchanged. Reloading rehydrates the last committed state.

## Campaign engine

### Campaign structure and travel

A campaign contains a stable lead, opening party, a set of locations and directed connections, and one or more chapters. A chapter declares prerequisites, an entry node, a graph of reachable nodes, and one or more terminal outcomes. Node kinds for the first release are **scene**, **choice**, **travel**, **camp**, **encounter**, and **resolution**. A resolution produces exactly one chapter receipt and makes the next eligible chapter discoverable. Multiple leads can have separate saved campaign positions. The first release has one playable lead and one encounter in progress at a time. Future campaigns can depend on explicitly named completed Adventure chapters across leads.

Starting a campaign selects its lead and authored baseline party from valid Adventure actors. A previously unmet Valley actor can lead or join a campaign in that capacity. The Valley's first meeting still occurs through its own route. Party selection and gear changes happen at authorized Adventure camps or hubs. A chapter with fixed participation declares it up front and supplies a viable party. The campaign always has a route to its next required scene or encounter. Travel follows its own map connections. An authored departure, nightfall, or time of year can appear in chapter presentation.

The common path is **Open chapter → take a route or play a scene → choose → fight or recover → resolve → unlock the next chapter**. The quest log is derived from the graph and saved receipts. It names missing prerequisites, a required lead or campsite, and a suggested level. Any hard lock comes from released Adventure progress or from the current encounter. Suggested level remains guidance. An unpublished chapter is outside the startable catalogue. A released campaign stays finishable with its advertised chapters and dependencies.

### Exploration and dungeon runs

A chapter location can be a staged town, a point on the campaign map, or a walked HD-2D dungeon. The pilot uses a short route with a camp, encounters, and a clear return path. Later dungeons can use authored room templates and a deterministic seed. Store the run's location, seed, room or waypoint checkpoint, cleared required encounters, carried resources, and earned loot receipts. Leaving preserves the run at its last checkpoint. At a retreat or wipe, recover through the authored edge and keep only previous committed rewards. Room transitions, travel, danger, resting, and discovery use Adventure events. A repeatable dungeon and a one-time chapter encounter have separate IDs and reward rules.

The full RPG grows by publishing more lead campaigns and connected exploration routes. Each lead's story has its own introduction, personal stakes, playable middle, and conclusion. Shared chapters can require completed lead chapters, and optional crossings can refer to their outcomes. The map and Journal expose these relationships through stable chapter references. A release can open another region or gear tier without extending the Valley calendar or requiring a specific year.

### Scenes, choices, and replays

Scene and option IDs are stable within their owning campaign and chapter. The player advances one beat per committed action. Skip advances through linear beats until the next unresolved choice or the scene end. Choosing writes the selected option and resulting scene cursor together. Conditional dialogue reads earlier committed outcomes and declared optional relationship bands. An eligible baseline line exists for each critical beat. In a playable scene, capture its optional relationship inputs at entry so a reload plays coherently.

The journal reads receipts with the original content revision and recorded choice IDs. Display a read-only replay using recorded scene outcomes and inputs. A later Valley wedding, new chapter edition, or balance patch leaves an earned replay's lines and outcome intact. Store scene references and small context facts rather than script text or image bytes in the save. If a legacy replay lacks optional context, play its baseline variant and preserve the receipt.

### Progress and recovery

Keep checkpoint, current node, scene cursor, choice IDs, chapters completed, and final outcomes per campaign. Each encounter declares a success edge and a retry or recovery edge. On defeat, record the attempt once and present the authored recovery or retry the same encounter input. On retry, use the original encounter seed and frozen preparation. On a deliberately authored retreat or recovery, allow a new setup with a new attempt ID. Objectives and enemy preparation remain deterministic within the attempt.

A paused encounter holds its combat state. Return to the Valley and reenter the encounter on the same turn. A result becomes permanent when the terminal command saves the final state and applies the reward together. After settlement, show the result from the receipt and advance once to the next node on confirmation. Journal playback never issues campaign commands.

## Party and combat engine

### Character identity and party rules

The shared crosswalk joins the released Farm stable Ranker identity and story actor ID to each imported Quest hero ID through a reviewed mapping. Store the stable Adventure actor ID in party, loadout, and chapter progress. Treat outfit IDs as presentation and source references. Resolve names and standard art from the current approved actor data. A same-person alternate outfit resolves to one actor. Sisters with distinct released histories remain distinct actors. Adventure-only enemies and supporting NPCs have explicit Adventure identities. A campaign can start with a valid unmapped Adventure actor and baseline effects. A relationship perk requires a resolved active Farm actor.

First release parties contain up to five unique actors. The lead is the player-facing campaign viewpoint. A traveler can keep her Valley profession, crew shift, household, and estate room while present in the RPG party. Party membership has no scheduling effect. Each party member has a role, base HP and power, a fixed character gift, one weapon, and a technique loadout. Additional classes, perks, weapon types, inventory, and multiple party presets can extend the same model through versioned rules and content.

### Pilot combat and growth

Use one tactical reducer for the pilot, based on Elarion's deterministic battle pattern. An encounter freezes its rules version, seed, party stats and loadouts, applicable bond effects, enemy definitions, objective, and opening resources. The screen renders enemy intent, target, damage type, visible weakness, shield, legal actions, and outcome. A sequence of accepted commands against the same frozen input produces the same result after reload and replay.

| Rule | First playable default |
| --- | --- |
| **Start and progress** | Start the authored party at level 1 with a complete starter kit. Pilot encounters begin with full HP and reset opening resources at preparation. A dungeon rules revision can introduce carried damage and camp recovery. The pilot grants XP to all participants on first encounter success, including actors who were down at victory. Total XP thresholds for levels 1–5 are 0, 20, 60, 120, and 200. Pilot encounter awards are 20 for the opening encounter, 40 for the objective, and 60 for the finale. Each earned level adds 3 maximum HP and 1 power. Later campaigns can expand the curve in a new rules revision. |
| **Round** | Publish enemy intent and its target at the beginning of a round. Each living party member takes one action in player-selected order, then the surviving unbroken foes act in deterministic order. Downed actors cannot act. If an announced target is unavailable, follow the encounter's fixed intent rule, defaulting to a skipped action. After the enemy phase reset the action set and publish the next intents. |
| **Actions** | **Strike** uses the weapon's damage type. **Guard** can protect self, an ally, or a defendable objective. The **Gift** is a fixed character action and a **Technique** spends shared Focus. Each action lists valid targets and its effect before confirmation. Use Blade, Bow, and Rite for pilot weakness types. |
| **Break and Focus** | A matching strike or tagged skill reduces shield by one. At zero, the foe skips that enemy phase. Further hits that round deal two extra damage. Its shield resets after that phase if it survives. One weakness hit per round earns one Focus for the party. Focus starts at one, caps at three, and a Technique spends one. |
| **Damage and protection** | Normal damage uses frozen power, weapon and action modifiers, Break bonus, and target mitigation, clamped to zero or above. The strongest active Guard amount applies to the next eligible hit and is then spent. Clear unused Guard at the next round start. Healing clamps to maximum HP. An authored aid or revive effect alone can raise a downed actor before victory. |
| **Objectives** | Defeat-all wins after the final foe falls. Defend wins when the required enemy phases end with the objective alive. Destruction of the objective or a fully downed party resolves loss before any new victory. Guard and healing follow the objective's allowed targets. Every required encounter is tuned to win with baseline equipment and zero Valley effects. |
| **Rewards and repeats** | A required encounter pays its declared XP and items once for the successful receipt. Defeat and retry award neither. A journal replay awards nothing. Repeatable exploration encounters must be explicitly marked by their pack with separate reward and balance rules. |

Keep equipment and XP definitions extensible, with safe integer bounds for combat values and collections. Use authored role, weakness, and objective combinations to give campaigns different tactical identities. Later combat depth can include class changes, dungeon carry, richer enemy states, narrated exploration, and follow-up fights informed by Concord. Add a mechanic to the same combat contract only when requirements and replay behavior are defined.

## How the engines affect each other

### Relationship support

Read the relationship state for the mapped, active Farm actor when starting a battle. Use the single applicable band. Baseline applies to an acquaintance, Friendship 0–2, or an unconfirmed identity. Relationship-based effects are optional power. Required fights and story outcomes stay available at baseline. Later perks can use this snapshot contract to provide a visible assist or support effect.

| Farm relationship at battle preparation | Opening Guard | Extra maximum and starting HP |
| --- | ---: | ---: |
| Baseline | 0 | 0 |
| Friendship 3 or higher, including a waiting confession | 1 | 0 |
| Romance 0–4 | 2 | 2 |
| Romance 5 or higher, including proposal and wedding | 2 | 4 |
| Spouse 0–2 | 3 | 4 |
| Spouse 3–5 | 3 | 6 |

Show the applied effect at preparation and on the affected actor's sheet. Snapshot the resolved effect, the recipient, and its input band. The same fight retains these values through reload, retry, and script replay. A new encounter uses current Valley state. Reading the bond applies no points. A cross-mode return scene grants points only through its Valley event rules when the player chooses to play it.

### Weapons and Farm supplies

Adventure has its own battle equipment and inventory. The pilot has one optional Adventure camp recipe with an exact-grade Farm material and an Adventure-earned part. The pilot recipe consumes one G1 Iron Ingot (`iron-ingot`, one star) and one fitting earned in Adventure, then creates a Grade 1 Adventure weapon with one extra power. The recipe can reject the G1 lot if the named farm assigned it to an existing reservation. Record weapon gain, source lot debit, and fitting debit as one command. Keep the baseline weapon viable. Other recipes can use ordinary goods or room upgrades once the first bridge is balanced.

At a camp, a player explicitly selects a named farm, exact good and grade, and a listed recipe. The confirmation shows what leaves each inventory and what it creates. The cross-mode action can take unreserved stock from that named farm during any Valley phase, including the shared night. This is an Adventure supply rule. It never calls the ordinary Valley Forge order, advances construction or another queue, spends a Valley action, substitutes another grade, drains a reserved lot, or sends Farm gold. Compute the unreserved quantity for that exact grade at commit time using the movableTownStock calculation. Preserve explicit commitments and the existing Valley reserve allocation. A short or protected lot fails the whole command with a reason. A stale confirmation refreshes the counts before retry. [Valley stock scope](../../packages/domain/src/region/farms.ts) · [Forge stock and action rules](../../packages/domain/src/forge/orders.ts)

### Rewards brought home

A chapter can award one typed return benefit in addition to Adventure rewards. The pilot grants a unique Valley follow-up eligibility receipt and its associated entry in the journal. A later reward type can add a named recipe, furnishing, or exact-grade material, with an explicit recipient and protected stock handling. The grant is recorded by chapter and reward ID, even if the player skips the results view or retries a sync. If a Valley choice is needed to claim or place it, keep the reward pending and show it in the relevant Valley screen. Entering a social follow-up still checks the Valley's actor, location, stage, and calendar. This lets the player finish Adventure immediately and meet the returning character at the next suitable time.

The pilot keeps Farm gold and Adventure combat rewards separate. Later exchange or expedition supply systems can add explicitly priced transactions once their balance and ownership rules are specified. Avoid implicit conversions at end of day or encounter completion. The absorbed Quest game uses this internal transaction model in place of the old planned consumable parcels.

### A complete pilot journey

An invented lead reaches a crossing from the Adventure catalogue on Spring 1. Her opening win earns a fitting and enough XP for level 2. At camp, the player can use the fitting with an eligible ingot, or keep the starting weapon. Choosing who to warn gives the later defense a different starting position and a corresponding dialogue branch. A Valley friendship can add opening cover while the encounter keeps the same success condition. The final success records a journal ending and offers a Valley follow-up. Returning shows the same Valley date, town, and spent action count. The player can continue the Valley day and find the new conversation through its normal rules.

## Save, sync, and edition changes

### Save shape and migration

Extend the strict Farm save from v9 to v10. A v10 envelope preserves all existing Valley fields and adds a versioned Adventure section. Its owned state includes per-campaign checkpoint and authored receipts, the active campaign reference, party and gear, progression, inventory, unresolved encounter or attempt, and one-time grant receipts. Available chapter listings and derived stats are recomputed from the approved content and state. Store durable facts for any replay-visible inputs. Keep battle and campaign content versions separate from the Farm save version.

The update can read and safely sync an existing v9 game with its current Valley progress. The first confirmed Adventure start writes the v10 save in one migration transaction with a local safety copy of the original. Previewing the catalogue is a read. Keep the account identity, date, placement, milestones, all relationships, unsynced play, and the original save's timestamps through the schema conversion. The player's confirmed first campaign command stamps the normal update time. Preserve a prior server version through the normal backup path. A newer save remains protected from an older client. [Shared save parser](../../packages/domain/src/save/save.ts) · [Device and cloud reconciliation](../../apps/web/src/save/reconcile.ts)

Concord's Quest v4 cloud record and Elarion's origin-local device progress need distinct, explicit import paths if their progress is brought into Farm. The pilot starts from the existing Farm save. Keep the Quest release accessible during migration development. A later reviewed importer must expose a preview and identity mapping, keep the source and the prior Farm envelope recoverable, and apply only an opted-in import through the Farm client. User data migration and eventual Quest retirement are their own delivery steps.

### Atomic commands and recovery

Each changing command includes an expected local save revision and relevant semantic context, such as the active encounter and action index, a scene step and choice ID, or named farm lot and recipe. Re-read the latest durable account row in a single local write transaction. Validate guards and current revisions, apply the pure domain transition, and persist the resulting envelope before acknowledging success. Duplicate rewards, settlements, and cross-mode transfers use stable operation or grant IDs. A replayed accepted command returns the recorded outcome or a refreshed state. An action with stale context requests retry without spending stock or granting XP again.

Use the current whole-save cloud revision and safety-copy behavior. One cloud revision carries both halves of every cross-mode change. Preserve the losing dirty envelope if another device's progress wins a conflict. Keep automatic field-level merges outside the pilot. Recover either coherent envelope from Account. When local persistence fails, retain the previously committed state and leave the action visibly retryable. Bound saved histories and keep pack text, renderer state, and images out of the cloud payload. Measure the full compressed stored document and API upload with a developed Valley, multiple Adventure campaigns, and the largest supported active fight.

## Story package and content delivery

Store normal drafts in the Story Authoring workspace. The Adventure pack is game-owned data with an immutable, hash-checked index. Keep the Farm roster and social pack on their existing first-Morning edition switch. Adventure stages a candidate independently and binds the selected revision at chapter start. A new release can offer new campaigns or future chapters at an Adventure checkpoint. Keep an in-progress chapter's nodes, encounters, actors, optional lines, and art references on its pinned revision. Retain prior chapter editions for earned journal entries and in-progress or offline saves.

| Record | Required contract |
| --- | --- |
| **Index** | Pack schema version, immutable edition ID, compatible engine and save ranges, file lengths and hashes, active campaign entries, and retained references. |
| **Campaign and chapter** | Stable IDs, lead identity, valid baseline party, entry location and node, declared chapter prerequisites, node graph, success or recovery destinations, completion outcomes, and reward IDs. Public listing copy stays within the short UI labels. |
| **Scene and choice** | Stable node, scene, choice, option, and named speaker IDs. Ordered dialogue, narration, fixed presentation cues, choice replies, and conditions based on earlier authored outcomes. Optional relationship reactions have a baseline. Protected Valley identity and assets resolve through the approved edition. |
| **Encounter** | Stable encounter ID, location and rules revision, bounded foe and objective data, optional deterministic seed reference, allowed party and loadouts, retry or recovery edge, and declared successful settlement. |
| **Rewards and art** | Stable typed grant IDs with explicit destination and quantity, standard art references with approved scope, and a readable fallback for any optional presentation asset. |

The importer validates duplicate and dangling IDs, non-reachable required nodes, choice branches that cannot resolve, impossible recovery, inactive or ambiguous actor mappings, unsupported steps, unbounded values, missing required assets, and replay availability of retained revisions. A required unsupported step blocks that chapter's release. An explicitly optional art cue can fall back to a standard portrait or location. Authored conditions query declared facts. Dialogue data cannot execute arbitrary state changes, allocate Farm gold, set affection, or advance time. The engine owns typed effects at reviewed transitions.

The story session hands over a candidate with checks, source mappings, and unresolved decisions. The Farm game reader reads the same schema in the editor preview and the runtime. Build an invented fixture first. Compile approved content through the Farm owner-guarded content boundary, with files uploaded before the verified index. Load chapter files and art on demand. Use the verified local copy for warm offline play when present, and retain the saved progress if a revision must be fetched. Keep private authoring sources and art outside git. [Reconciliation packet](../handoff/tasks/farm-adventure-story-reconciliation.md) · [Farm release conventions](../tier-releases.md)

## Implementation and acceptance

| Delivery | Done when |
| --- | --- |
| **1. Navigation and saves** | Mount the Adventure route, read v9, start v10 only on confirmation, and implement atomic guarded commands. Prove entry and return from every Morning, Afternoon, and shared night, including zero actions remaining and reload. Compare date, active sector, phase, action counters, estate visits, and crew receipts before and after a whole Adventure chapter. Verify a mature disposable Valley syncs and restores. |
| **2. One playable chapter** | Play an invented lead chapter from its opening through a travel choice, an ordinary fight, a defend objective, a finale, and the return reward. Exercise success, defeat and recovery, branch replay, and stale command retry. Install Adventure's deterministic battle and save formats before adding new RPG content. |
| **3. Meaningful links** | Deliver one visible optional bond effect, one exact-grade supply craft, and one return benefit. Beat the pilot with a fresh Valley, a mature Valley, and a baseline unmapped actor. Use two farms with deliberately different lots and protected stock. Verify the true quantities, reward idempotency, conflict recovery, and no Valley turn change. |
| **4. First authored release** | Apply the continuity handback to a reviewed lead. Preview all reachable paths through the real reader, including both choices, baseline and eligible bond reactions, and historical replay after an Adventure edition change. Validate stable identity and content hashes on warm offline resume. |
| **5. Extended campaigns and presentation** | Add distinct leads and shared events once the multi-chapter graph, gear economy, and save budgets are verified. Extend town and dungeon presentation through Farm's existing renderer stack. Review the installed iPhone at both landscape sizes, in Balanced and Saver, including warm offline battle and replay. Keep main JavaScript within the Farm 180 KB gzip limit. |

For implementation, keep the Valley rules in the existing domain and add focused Adventure modules for campaigns, combat, progression, and cross-mode commands. Make the combined command through Farm's normal write path, with explicit protection against a projected Valley save dropping the Adventure section. Write migration, deterministic replay, exact-stock, duplicate reward, and calendar-boundary tests before the first combined playthrough. Publish the future game rules to the mechanics reference as each implemented packet ships.

The owner's main creative decisions are the pilot lead, which Quest story material fits the Valley, the first campaign's setting and scope, and which later campaigns should share consequences. The pilot can progress on a synthetic lead while those choices are reconciled. Maintain a complete short journey before opening more maps, classes, or long-running campaigns.
