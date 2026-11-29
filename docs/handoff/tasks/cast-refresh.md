# Cast refresh

Keep the roster refresh local while the replacement story is being authored. The private transition packet supplies the pinned Ranker Canon, generated tier plan and reviewed identity changes. Use ignored content folders for those inputs, the generated snapshot and any save copies or reports.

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

## Remaining work

Build and exercise the versioned save migration, recovery and compatibility paths in a later slice. The replacement story must pass validation against the pinned roster before the refresh can ship.
