# Cast refresh

The CR1 story candidate is verified against the pinned Ranker roster. Its story and Farm art use the standard private channels. The private transition packet supplies the pinned Ranker Canon, generated tier plan and reviewed identity changes. Use ignored content folders for those inputs, the generated snapshot and any save copies or reports.

## Prepare the snapshot and dry run

Use Node 22.18 or later. From the baseline Farm checkout, run:

```sh
node --no-warnings scripts/roster/snapshot.mjs <transition-folder>
node --no-warnings scripts/roster/impact.mjs <snapshot-json> <local-save-json>
node --no-warnings --test scripts/roster/impact.test.mjs
```

The first command checks the pinned source files and writes the ordered roster and its fingerprint to standard output. Capture that JSON in the private transition folder and use the same copy for each dry run. Keep the baseline checkout or its launch list available through the refresh so the snapshot can be reproduced.

The second command reads a local v5 or v6 save or a save envelope and writes a count-only report with case-specific milestone dates. It uses the game parser and converts v5 calendar turns in memory. The report covers named identity fields and known composite receipt keys. A record with two retired participants counts once under records and twice under links. Treatment labels describe the migration work to plan. The command has no file writes, cloud connection, refunds or in-game effects.

## Wedding milestones

- Keep earned or unlocked wedding milestones, including a pending 50th-wedding celebration. Preserve scheduled dates and existing completion turns. The Greater Festival uses its original schedule one game year after that wedding.
- Count spouses in the refreshed active roster for any threshold yet to be earned. Previous milestones stay earned as the active count rebuilds. Preserve legacy household and finale receipts as well.
- Review any undated legacy spouse records separately. They contribute to the spouse count. Record unavailable dates explicitly.

## Private release and recovery

- `pnpm story:ship --cast-refresh --from <candidate-directory> --out <release-directory> --dry-run` checks the 50 routes, 25 professions and 75 duos against the new roster. The release goes to the separate `story-cast-1.json` index. Keep legacy `story.json` available for older clients. The story authoring candidate and its archive hold the private source history.
- The updated game validates the new index and caches it separately. It keeps the original IndexedDB row in a safety copy in the same transaction that stores its v7 replacement. The API also archives the first superseded cloud save and rejects a v6 upload after v7 is stored.
- Verify the 43 retained birthdays and seven reused birthday slots. Verify the newcomers’ five pajama bed splashes, five formal bed splashes and walking sprites for the exact identities before approving the app cutover. Shared duo art is optional until the duo rework. Visits and Library replays use shared illustrations when both galleries agree, then individual scenes, then portraits and the room. Missing dialogue uses the two speakers’ fallback lines.
- Rehearse upgrades, offline retry and stale-device recovery on disposable saves. Once a farm writes v7, use a v7-compatible app and story for recovery.
