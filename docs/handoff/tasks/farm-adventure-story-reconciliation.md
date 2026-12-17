# Reconcile the Valley and Adventure stories

**Historical handoff · December 16, 2026.** The [Lanternwell build plan](../../design/lanternwell-build.md) and the NB1, NB2, and NB3 packets in Story Authoring supersede this reconciliation brief. The prompt below records the earlier Quest adaptation.

Uma Farm is becoming one game with two forms of play. The Valley is where people live, work, become friends, fall in love, and build households. Adventure follows those same people through independently playable solo RPG stories. A traveler gets her own reason to set out, her own playable chapters, and a personal ending. Other travelers can appear where their lives cross. The first story delivery is one complete lead chapter grounded in the Valley, with a reason for the lead to leave, an outcome that matters to her, and a consequence the player can bring home. [Valley mechanics](../../game-mechanics.md) · [Adventure specification](../../design/farm-adventure-spec.md)

## Decisions to carry into the writing

| Decision | Implication for the draft |
| --- | --- |
| **One continuity and one cast identity per person** | An Uma can be resident, worker, spouse, and traveler. Use her released Farm character and relationship history as anchors. Campaign roles, training, rivalries, and gear can reveal parts of her life that the Valley rarely sees. Record an intentional change if a released fact needs revision. |
| **Valley romance follows its existing calendar and rail** | Courtship, gifts, dates, weddings, estate visits, shifts, festivals, and social rewards stay in the Valley's current rules. Adventure uses those relationships for optional reactions and combat support. A campaign scene can open a future Valley conversation. Playing the Valley conversation is what earns any relationship effect assigned to it. |
| **Adventure runs on chapter events** | A player can enter on the first morning or during an estate night and finish a campaign on the same Valley action. Use sequence cues such as “after we reach the crossing” and “when we return to camp.” An authored season or time of day belongs to that chapter's setting. Campaign access and outcomes work with every Valley date, weather, home, work assignment, and relationship state. |
| **The lead owns the story** | Write from one traveler’s point of view. Give her a personal motive, a place to explore, someone with a stake in the outcome, and a decision only she can make. Her core story and required fights play solo. Supporting characters and optional crossings give future leads another view of the same place or event. |
| **The systems reward each other** | Write a reason that Farm supplies can improve a piece of kit and that the campaign brings something home. Treat those connections as optional ways to prepare and as consequences of progress. The campaign's own resources support a fresh Valley start. |
| **Published social history stays intelligible** | Keep existing Valley scene, character, and replay receipts readable. Proposals, marriages, departures, or public changes in status that alter everyday Valley life require an explicitly reviewed Valley event and its existing eligibility. Adventure can change what someone knows, what she chooses in the field, or how she later speaks about the journey. |

## Source intake

| Read | Carry forward |
| --- | --- |
| **Farm's current rules and active roster** | Begin with the current Valley, the release's stable actor and home town references, and the relevant character bibles, social routes, pair ties, profession, and estate state. Read earned event keys and their triggers as continuity facts. [Valley scope](../../game-mechanics.md#which-farm-am-i-on) · [Tier releases](../../tier-releases.md) · [Farm story format](../../story-pack.md) |
| **Early Quest adventure drafts** | Start with the earlier solo story model, the playable prototype scenes, and Wave 1’s adventure drafts. The documented early archive is present in the normal Quest story tree at `archive/2026-11-10-racing/` with 21 JSON files. Compare those scenes with the later tournament revisions for character voice, local quests, travel, rivals, and personal consequences. Treat the circuit and the five-boss template as historical outlines. [Early story model](https://github.com/luismlorenzana/uma-quest/blob/6eef813/docs/design/story-sandbox.md#how-octopath-style-stories-are-built-and-what-we-take) · [Wave 1 archive reference](https://github.com/luismlorenzana/uma-quest/blob/200082a0/docs/tasks/Q54-wave-1-tournament-shape.md#context-read-first) |
| **Quest's normal Story Sandbox book** | Read the five current lead bundles with written scenes and compare their supporting characters, places, and rivals to the earlier versions. The December 16 intake found 20 bible-stage bundles, 86 outline-only chapter slots, and 14 chapters with 28 written scenes. The local export has zero authored chapters, and the legacy chapter parser rejected the in-memory conversion of all 14 candidates. Read the drafts for story value and prepare new game-facing data through the Adventure contract. [Sandbox](https://github.com/luismlorenzana/uma-story-authoring/blob/68f525e/README.md) · [Quest story model](https://github.com/luismlorenzana/uma-quest/blob/200082a0/docs/design/story-sandbox.md) · [Quest delivery contract](https://github.com/luismlorenzana/uma-quest/blob/200082a0/docs/tasks/Q89-story-chapters.md) |
| **Concord and Elarion** | Concord supplies the lead-by-lead structure, familiar rivals, local travel, and encounters. Elarion supplies implementation references for a saved choice and replay. Treat its castles, companies, and army campaign as a separate historical direction. Choose the pilot's village, road, ruin, or other local setting through the Valley continuity pass. [Concord rules](https://github.com/luismlorenzana/uma-quest/blob/200082a0/docs/game.md) · [Elarion campaign](https://github.com/luismlorenzana/uma-quest/blob/200082a0/docs/technical/elarion.md) |
| **Ranker and approved standard art** | Reconcile against the exact roster editions used for the candidate. Farm can resolve a stable identity to its story actor and her standard assets. Quest's old runtime uses outfit IDs. Keep the identity map explicit and review sisters, alternate outfits, absent actors, and inherited NPC names individually. [Farm roster contract](../../../packages/domain/src/region/tier.ts) |

Keep the source Quest bundles and Valley routes as references. Stage the integrated candidate separately in the ignored normal Farm authoring tree, with a reference to each source file and revision. Keep actor names, dialogue, source notes, and verdicts in the authoring workspace. Use approved standard visuals and invented fixtures for technical review. Report source categories and aggregate validation status in the handback.

## First pass for the story session

1. **Build the continuity map.** For the five Quest leads with scenes, make one private row per lead with her Quest hero ID, Farm story ID where confirmed, stable Ranker identity, Farm home and profession, campaign role, essential ties, and verdict. Include any necessary supporting speaker in the same pass. Record who needs an approved mapping or an Adventure-only identity. Assign a separate stable identity to each person whose released Farm history is distinct.
2. **Audit reusable beats.** For every relevant premise, established tie, place, conflict, and scene, mark the proposed treatment as **Keep**, **Adapt**, **Archive**, or **Decision needed**. Record the source reference, the existing Valley fact, the proposed portrayal, the affected scenes or receipts, and the reason. A tournament drawn from Quest's old circuit can become a challenge the lead reaches as her chapter unfolds. Its month belongs to the campaign's fiction.
3. **Choose the pilot lead.** Prefer a confirmed Valley identity, an existing supporting tie, and a motive that follows naturally from her life at home. The lead is available from the Adventure opening on a fresh farm. Keep the speaking cast small, with room for a local contact, rival, or another traveler. Give optional appearances their own lines and keep the lead's required path solo.
4. **Write one complete lead chapter.** Deliver her reason to leave, a place to explore, an opening encounter, one consequential choice, and a personal confrontation or decisive encounter. Let the choice change what she learns, how she approaches the encounter, or what she says at the end. Build both versions for her solo starter kit, with a believable retry or recovery. Give the ending an Adventure reward and one return thread for the Valley.
5. **Check the two views of the same person.** Read the Valley departure or return in three states where supported. Use a fresh save with no relationship, a friend or romantic partner, and a spouse. Keep the same core event and make optional lines specific to the state. A resident may set out as the Adventure lead while her Valley job, home, and household remain as the player's save records them.

## Pilot beats to hand back

| Beat | What the writer supplies | What the game supplies |
| --- | --- | --- |
| **Open** | Why she is going, what she wants, whom she hopes to meet, and the first visible destination. Write a neutral introduction usable on a fresh save. | A startable campaign entry, her solo starter kit, and the current approved identity bindings. |
| **Travel and choice** | A clear choice with durable option IDs, the reply for each option, and a later beat that shows the consequence. Specify any optional conditional lines and their default. | Choice persistence, a later condition tied to the chosen ID, an on-demand place or scene, and journal playback. |
| **Encounter** | A personal challenge, the person or local problem behind it, and what defeat and recovery mean to her. Supply encounter identifiers and expected outcome cues. | A starter-kit solo fight, enemy intents, reward bounds, retry behavior, and authoritative outcome flags. |
| **Resolve** | A result with personal meaning, a short recorded ending, and one follow-up for the Valley. Define who can acknowledge it and its neutral version. | A one-time completion receipt and a named reward or future Valley event eligibility. |
| **Return** | An optional scene or conversation cue that reflects a relationship without asserting one. Keep named support and outcome variations small enough to validate. | The existing Valley entrance, availability, calendar, and normal relationship effects when that event is played. |

## Candidate package and review

Deliver the following in the normal ignored Farm authoring workspace. Include paths and counts in the handback.

- A one-page continuity statement, with the chapter's relationship to the Valley, its dramatic sequence, and the rules for cross-campaign events.
- An identity map pinned to the selected Farm roster and the Quest authoring source, with counts for confirmed, Adventure-only, unresolved, and excluded actors. Include the lead, speakers, opponents, and optional cameo references.
- The continuity and scene reconciliations with a recommendation and a dependency for each unresolved decision. Preserve old IDs where they mean the same published thing. Use a new ID for a new canonical event, scene, option, or separate replay outcome.
- A chapter outline and playable scene tree with stable IDs for the campaign, chapter, locations, encounters, nodes, choices, options, and rewards. Provide optional expression and standard art cues and a plain fallback for each required scene. Provide the link back to the Valley event when one is proposed. [Game-facing story contract](../../design/farm-adventure-spec.md#story-package-and-content-delivery)
- The review record for every required branch. Play the same quest with the lead alone and without any Valley bond, play it again with an applicable bond, reload at a choice and encounter, and read the earned branch in the journal. Check source/target IDs, scene ordering, supported step types, and recovery reachability. Until the game reader exists, label the handback **Authoring candidate** and identify every feature that still needs a runtime check.

Editorial decisions such as the lead, which Quest plots carry forward, the location of the first personal quest, and any permanent changes to released Valley continuity belong in the handback. The game implementation owns clock boundaries, skill effects, gear, stock transfers, save mutation, and publishing. The pilot can proceed on a synthetic chapter while this reconciliation is underway. [Pilot implementation gates](../../design/farm-adventure-spec.md#implementation-and-acceptance)

## Prompt for the Story Authoring session

Paste the following into a fresh Story Authoring session.

```text
You own the first reconciliation and writing pass for Adventure in Uma Farm. Read the current Farm story packet and engine specification from GitHub if the local Farm checkout is behind.

Story packet
https://github.com/luismlorenzana/uma-farm/blob/main/docs/handoff/tasks/farm-adventure-story-reconciliation.md

Engine specification
https://github.com/luismlorenzana/uma-farm/blob/main/docs/design/farm-adventure-spec.md

We are returning to Quest's earlier solo traveler structure. The Valley is where the same characters live, work, build friendships and romances, and form households. In Adventure, each traveler has an independent opening, a personal goal, a place to explore, a local cast, and her own resolution. Later leads can cross paths where it matters to their respective stories. Put the first chapter’s emphasis on what this woman wants and what choosing to act costs her. Use Concord and the early drafts as creative references. Use Elarion only as a technical reference for saved choice and replay.

Follow the Story Authoring AGENTS.md and start with the original solo design and the earlier Wave 1 scenes in the normal Quest authoring tree, content/quest/stories/archive/2026-11-10-racing/. Compare them against the newer bundles and the released Farm story for the same leads. Bring forward the strongest motives, rivals, local problems, settings, dialogue, and encounters. Record what you kept or adapted, and why. Preserve the source drafts. A tournament can serve a specific traveler’s story when it fits; the pilot can have its own local route and ending.

Shortlist two leads with confirmed Farm identities and recommend one. Write her complete first chapter on a fresh Valley: departure, a short journey or local exploration, an opening encounter, a meaningful choice, a personal concluding encounter, and a return thread. Supporting characters can speak and act in her story. She must be able to finish it as the only playable traveler with her starter kit and no Valley bond. Use Adventure's own sequence to pace the story. It must play at any Valley calendar state. Give the chapter a baseline version and any natural optional relationship reactions so months of Valley play enrich it without changing its required path.

Stage the candidate in the ignored normal Farm authoring workspace. Return the source and identity crosswalks, the recommended lead and premise, the complete chapter and both branch walkthroughs, the return hook, candidate paths, and canon decisions for the owner. Keep the work at authoring-candidate status while the Farm game reader is being built.
```
