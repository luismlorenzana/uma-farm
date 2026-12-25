# The road to a full game

Start here for the shipped game and the work still open. [Game mechanics](game-mechanics.md) is the rules reference, including generated tables. [Handoff](handoff/README.md) lists active checks. [Architecture](technical/architecture.md) explains the app and its releases. [Page view](pages/roadmap.html).

## What this game is

Uma Farm is the owner's private, landscape Home Screen game. Start by tending the farm and meeting the Umas in town. Invite friends to join the crew. As they take over daily work, the farmer has more time for town, outings and married life. Farms keep progressing after the closing celebration. Existing farms open the five-town edition as save v9 at an unspent morning, with device safety copies and cloud sync.

## Where we are

| Part | Shipped game |
|---|---|
| Days and calendar | Seasons have 30 days. The five daytime passes run Willowmere → Rookhaven → Heronsford → Emberwick → Larkcliff. Each has two Morning actions, a local crew shift, and three Afternoon actions. The estate shares ten night visits across the valley. Town travel is free. Calendar and Work Calendar use six columns and two rows per page. [Days and actions](game-mechanics.md#part-1--the-farms-days-and-work) · [Calendar](game-mechanics.md#the-calendar-screen) |
| Farm, town and rooms | Five distinct named farms and five town maps, with Work, What Next and Workshop on the farm bar. Indoor rooms have a fixed-facing HD-2D camera, Walk and Close views, 64×88 sprite cells, and Balanced with Saver available. Each farm's field path supports eight plots with a Grid view. [Which farm am I on?](game-mechanics.md#which-farm-am-i-on) · [Town](game-mechanics.md#the-town) |
| Production and work | Every farm uses the same catalogue of 51 seasonal crops and orchard plants, seven animal species, gathering and graded production. It has its own crew, work and stores. Auto Work can start one unplanned row and the Work Calendar separates forecast coverage and blockers. [Catalogue](game-mechanics.md#the-catalogue) · [Farmhands](game-mechanics.md#farmhands) |
| Farm Rank and finance | Each farm earns local rank and orders projects with local materials. What Next shows the selected farm and forecasts the active farm's existing work. Gold and up to three loans with partial repayment are shared. Standard surplus policies ship excess stock automatically. [What Next](game-mechanics.md#what-next) · [Upkeep and loans](game-mechanics.md#upkeep-and-loans) |
| Food and cooking | The farm kitchen covers daily meals. The Kitchen cooks its original catalogue and learned Restaurant dishes. The Restaurant has eight stages and 120 recipes tied to exact-grade ingredient discoveries. Dishes can be sold, used in other recipes or saved for meals. [Food](game-mechanics.md#food) · [Restaurant](game-mechanics.md#the-restaurant) |
| Town and events | The full edition has 50 residents per town with 25 office definitions and staggered days off. Counters stay open during unstaffed shifts. Friends can work farm shifts, and married Umas move from the Inn to the shared estate while keeping their weekly schedules. Library → Kitchen → Café connects to the shared Requests board. The Festival agenda links the day's events and contests. [Town professions](game-mechanics.md#town-professions-and-the-week) · [Festival agenda](game-mechanics.md#festival-agenda) |
| Relationships and marriage | Talks, gifts, outings and chapters develop each relationship. Routes have alternate scenes when a farm prerequisite blocks the original. A wedding date is chosen after a proposal. The Ring Bench offers ten rings. The Forge makes tools and four heirlooms. [Her chapters](game-mechanics.md#her-chapters) · [Forge](game-mechanics.md#the-forge-workshop) |
| Married life | Ten shared visits at the estate each night. The W112 story edition gives every resident ten authored casual visits, three birthdays and three anniversaries, each with a matching morning continuation. Greater Love opens numbered looks and True Love opens eligible duo visits. The 50th wedding opens the closing celebration in that year, with the Greater Festival on the same date the following year. [Greater Love and True Love](game-mechanics.md#greater-love-and-true-love) · [Celebrations](game-mechanics.md#celebrations-and-the-greater-festival) |
| Library, story and art | Books open on Relationship and track scenes, art, histories, discoveries and jewelry. Scenes fit the full illustration with dialogue at bottom right. Approved private variants can appear on earned cards, in live scenes and in full-size viewing and replays when the account enables Private mode. Story and art ship separately. [Library](game-mechanics.md#uma-library) · [Story releases](story-pack.md#how-the-story-reaches-the-game) |
| Guidance and recovery | Contextual Farm guides and the Menu explain decisions in place. Account shows build and release versions, cloud sync status and device safety copies. [Farm guides](game-mechanics.md#farm-guides) · [Save architecture](technical/architecture.md#dexie) |

## The finish line

Build **Lanternwell**, a new Uma Farm edition. Five quarters and their farms keep the calendar-based life sim. The Road
takes teams through five cities on chapter progress. The Hollow is the only place the heroines Bloom and fight. Their
Keeper bonds power the light, Farm goods improve their charms, and lost things open new moments at home.

The first integrated build covers the full Home and Road shell, all five city maps and bases, Chapters and People,
1–5 fighter Hollow encounters, and the shared rendering and authoring contracts. Use complete city fixtures and the
whole chapter catalogue in review. Stage approved story and art through the Home and Road loop by playable route, then
finish all four acts. [Build plan](design/lanternwell-build.md) · [Game systems](design/lanternwell-systems.md) · [City packages](design/lanternwell-road-cities.md) · [Implementation packet](handoff/tasks/lanternwell-system-foundation.md) · [Valley open checks](handoff/README.md#open-packets)

## The phases

### Phase 0: Clean slate (done)

Established one save, one private deployment and the mechanics reference. Git retains the earlier specs and finished packets.

### Phase 1: One game, built around the Umas (done)

Shipped the landscape loop, building progression, town introductions, individual routes, default story and the shared dialogue engine.

### Phase 2: The whole farm

The ranch, mines, sea, expeditions, Restaurant, contests, Library, Forge and long-game milestones are in. [Current mechanics](game-mechanics.md) describe their rules. [The early scaling studies](design/game-design.md#the-farm-at-scale-2026-11-15) record the rules and results at the time. [Four-season crew balance](design/seasonal-crew-balance.md) covers the later automatic work scheduler.

### Phase 3: Feel and polish

| Step | Open work |
|---|---|
| Valley playability and married life | Review the [implementation packet](handoff/tasks/valley-playability-and-night-life.md) against the [live audit](technical/valley-live-audit.md). |
| 3.2 Farm-work animation | Finish visible task feedback and item flights where needed. |
| 3.6 Speed and 3.7 HD-2D polish | Measure cold and warm startup, Library and replay memory, and frame times on an installed iPhone. Include the densest rooms and field plots in Walk and Close, in Balanced and Saver. [Device review](handoff/README.md#open-packets) |

### Phase 4: Steady

| Step | Open work |
|---|---|
| 4.1 Error reporting | Verify operational alerts reach the owner. |
| 4.2 Save reliability | Exercise a recovery on a disposable test save, including safety copies, interrupted sync and a renewed connection. Confirm scheduled exports and a restore procedure. |
| 4.4 Release visibility | Build, master data and story versions appear in Account. Add concise release notes in-game. |

### Deferred

- Sound and music.
- Accessibility review, including VoiceOver, reduced motion and text size.
- Browser playthrough in CI.

### Tier editions

Tiers 1–5 have shipped. Future editions can add their own cast, story, art and shared interactions through separate release decisions. [Farm tier releases](tier-releases.md) · [Story handoff](handoff/farm-tier-story-brief.md)

### Later: parcels to the other games

The one-way export to sibling games is parked while work focuses on the Farm.

## How we work from here

- Update [game mechanics](game-mechanics.md) with rule changes and regenerate docs with `pnpm docs:update`.
- Keep the roadmap for planned work and the [handoff](handoff/README.md) for active checks. Git keeps finished packets.
- Follow the standing [story guide](story-pack.md) and [art guide](design/her-look.md). Publish their private content separately from app code.

## Your steps now

Play the installed game and report what feels off. The [handoff](handoff/README.md#your-steps) has the current phone checks.
