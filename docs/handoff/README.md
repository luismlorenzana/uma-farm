# Open work

This is the active queue. [Game mechanics](../game-mechanics.md) describes shipped behavior. [Roadmap](../roadmap.md) tracks planned work. [Page view](../pages/handoff.html).

## Now

Tiers 1–5 have 50 residents in each of five towns and a shared estate. The W112 married-life story edition gives each resident ten casual visits, three birthday visits and three anniversary visits. Fresh farms start on Spring 1 of Year 1 in the active edition. Existing Valley farms can open a new edition at their next unspent morning. Earned wedding milestones keep their dates during a regular edition upgrade, and new milestones count active spouses. [Tier releases](../tier-releases.md) · [Save recovery](../technical/architecture.md#dexie)

The Uma Library and gallery grids use lightweight standard previews. Live scenes, full-screen art and replays open the matching full-size file. Standard art uses a single verified disk copy with a byte budget. The Farm account stores the owner's Private mode toggle. Private image URLs are temporary and earned cards load replacements only while visible. Follow the [art release guide](../design/her-look.md#delivery) and [cache design](../technical/architecture.md#the-pwa-and-the-precache) for follow-up work.

The five towns share profession definitions and each farm has its own stock, buildings, projects and morning crew. The Festival agenda and eligible True Love visits use the active edition. [Current game](../roadmap.md#where-we-are)

## Three-game rollout

The [Lanternwell reader, save contract and Home-to-Road acceptance route](../technical/lanternwell-release-contract.md) are available for rehearsal. [LW3 · Accepted Story and Art cutover](tasks/lanternwell-authored-cutover.md) advances when the slice and art receipt are accepted. [Shared rollout](../three-game-rollout.md) · [Session prompts](../rollout-session-prompts.md)

## Open packets

| Work | What remains |
|---|---|
| Farm Base Art retirement | Compare the approved Platform repack with Farm's active and retained manifests and authorize each obsolete storage object only after readback. [Development packet](tasks/farm-base-art-runtime-retirement.md) |
| Lanternwell edition | Bind accepted Home and Adventure story, city presentation and standard art to the playable rehearsal. Review the signed-in rehearsal in the installed iPhone app. [Systems](../design/lanternwell-systems.md) · [City packages](../design/lanternwell-road-cities.md) · [Implementation packet](tasks/lanternwell-system-foundation.md) |
| Valley playability and married life | Verify farm navigation, field work, the Work Calendar, shorter night visits, full-image dialogue, private preferences and menu iconography. [Live audit](../technical/valley-live-audit.md) · [Implementation packet](tasks/valley-playability-and-night-life.md) · [Night story handoff](farm-night-story-brief.md) |
| Lanternwell Teams 1–2 | Close the ten heroine openings, daily windows, Team 2 endings and both shared party arcs using the pinned canon reader. [Implementation packet](tasks/lanternwell-two-party-release.md) |
| Lanternwell canon entry | Verify the accepted first session and normal Art before cutover. [Implementation and save retirement](tasks/farm-canon-entry.md) |
| Installed iPhone review | Check the full roster, five-town navigation and shared night on the installed app. Run one device pass for the [Field and Pond](tasks/F103-hd2d-farm.md), [painted maps and doors](tasks/F115-hd2d-map-navigation.md), and [indoor camera and lighting](tasks/F120-hd2d-interior-renderer.md). Measure startup, room frame times, memory and cached storage. Check a field, the Library room, a crowded room, a gallery page and a full-size replay in Balanced and Saver, including a warm offline launch. |
| Farm-work feedback | Review which farm jobs still need in-world animation or item feedback. [Roadmap Phase 3](../roadmap.md#phase-3-feel-and-polish) |
| Save reliability and release visibility | Verify alerts, scheduled exports and a restore exercise on a disposable save. Add in-app release notes. [Roadmap Phase 4](../roadmap.md#phase-4-steady) |

Sound, accessibility and a browser playthrough in CI remain [deferred](../roadmap.md#deferred).

## Standing work

| Work | Guide |
|---|---|
| Story authoring and private releases | [How the story reaches the game](../story-pack.md#how-the-story-reaches-the-game) |
| Regional tier editions | [Farm tier releases](../tier-releases.md) · [Story handoff](farm-tier-story-brief.md) |
| New looks, walking sets and illustration delivery | [The art brief](../design/her-look.md#the-art-brief) |
| Crew and economy balance | [Four-season crew balance](../design/seasonal-crew-balance.md) and [progression balance through Rank 10](../game-mechanics.md#progression-balance-through-farm-rank-10) |

## Your steps

Open [Uma Farm](https://uma-farm.web.app) on the installed iPhone. Use **Update ready → Restart** if the app offers it. Open an Uma's **Scenes → Illustrations**, then open an earned picture or replay. On the farm and in town, open a room and try Walk and Close. Report the device, view and location if scrolling, scene loading or movement hitches.

## Across the repos

- **uma-platform** publishes master art and the shared packages. Farm uses uma-stage for HD-2D and uma-kit for the app frame, sign-in and private content.
- **uma-story-authoring** holds the private drafts and the Farm Story Sandbox. The story and game ship independently. See [story delivery](../story-pack.md#how-the-story-reaches-the-game).
- **uma-farm** owns farm rules, the app, the API and save behavior. Private art and story material stay in ignored content folders and private buckets.

## How a packet reads

State why the work matters, what the owner decided, what to implement and what a playthrough must verify. Update the mechanics when rules change and remove the finished packet after delivery. Historical playthroughs stay dated in the mechanics and design documents.
