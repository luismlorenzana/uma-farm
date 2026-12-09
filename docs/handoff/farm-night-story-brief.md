# Farm story handoff · Married-life visits

The live Valley pack has 250 character bibles and 75 scripted casual duos. Its solo night visits are using shared defaults because the runtime pack has no solo married-life scripts. Author this pass in the Farm Story Sandbox and private Farm story workspace. The game session owns the reader, sequencing, Library replays and scene presentation.

## First delivery

Choose one active Uma from each of Willowmere, Rookhaven, Larkcliff, Emberwick and Heronsford. Start with two casual visits per Uma, with a morning continuation in each, and one birthday or anniversary visit per Uma. Pick voices that differ in warmth, humor, reserve and initiative. Keep their existing actor IDs, route details, phrasing, relationships and job histories. Preview the scenes in the Sandbox, then give the game session the five actor IDs, pack directory and counts, a concise conditions list, any proposed art cues and the current validation result. The long-term target is ten casual visits, three birthdays and three anniversaries per Uma across the 250 active Umas. Each variant includes a morning continuation. Work by release tier. Keep the existing duo scenes and scope new duo writing separately.

## Scene direction

Write the wife and husband winding down and sharing a bed, with affectionate, consensual, non-explicit intimacy. Each visit needs a reason to happen tonight, a small emotional shift and an ending specific to this relationship. Let her initiate, tease, ask for comfort, tell a story from her day, bring up a shared memory or propose a small ritual. Vary the scale from a quiet ritual to a conversation that matters. Use details from her existing route and her own way of speaking. A birthday should feel like hers. An anniversary should reflect the relationship they have actually built. The morning should continue the specific evening when the player stays. Keep beats short for a compact dialogue box. Use `neutral`, `tender` and `loving` as the baseline expressions.

## Game-facing format

In each existing `umas/<id>.json`, add `nightVisits: { "version": 1, "variants": [...] }`. Each variant defines a stable `id` within that Uma's bible, `kind` (`pajamas`, `birthday` or `anniversary`), optional `when`, and `beats` with one to eight steps each for `sitting`, `bedside`, `farewell` and `morning`. Supported steps are the actor or `you` speaking, and narration. Each text step is limited to 160 characters. Use lowercase hyphenated IDs. Preserve released IDs and text for historical replays. To revise a released variant's story, add a new ID and mark the old variant `retired: true` so the selector skips it.

`when` can contain `seasons` (the lower-case season names), `greaterLoveMin` (0–120), `anniversaryMin` (whole years, for anniversary visits), and `memory` (a route or shared memory ID already earned by this Uma). Conditions combine with AND. Leave at least two casual and one of each occasion unconditional by the full release. Supply length and coverage counts per actor. The game prefers eligible unseen scenes, then the least recently seen. Wardrobe rotation is independent. The active solo look's bedside illustration stays up across the visit, with its existing private variant substitution when available. There is no new art prerequisite.

Example of one invented variant for an Uma with ID `9900001`:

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

Keep `marriedLife` slot scripts, `household.json.duoLines` and existing art IDs intact. Story authors work with the standard scene ID and never need to review owner-private images. Run the normal Farm story checks and authoring review, then hand back the candidate for integration and in-game validation before publishing it. Keep drafts and art out of Git.

Run `pnpm story:status --ids <five-ids> --night-visits --from <candidate>` for the pilot. Run `pnpm story:status --all --require-night-visits --from <candidate>` for full coverage in a reviewed tier pack. For a subsequent release add `--previous-night-pack <last-released-directory>` to check it preserves the stories older receipts replay. The full gate checks valid active scenes, unconditional coverage and exact duplicate variants. Voice, near-duplicate passages and cue reviews remain part of editorial review.
