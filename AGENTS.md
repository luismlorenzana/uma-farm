# AGENTS.md — guide for AI coding agents

uma-farm is a personal life sim and romance for the owner's iPhone, played as a landscape Home Screen app: the player is
the city's Mayor by day and goes down into the Hollow by night. **It's restarting, and live since M1's stop:** the
site serves the new game as far as the milestones have taken it, and the rest is built from the packets. Read this before changing anything.

## Read first

1. Your GitHub issue, uma-platform's roadmap (`../uma-platform/docs/ecosystem/roadmap.md`) and its dispatch guide
   (`docs/ecosystem/dispatch.md` there): what's being built, in what order, and how to claim a packet. Every task is an
   issue in this repo.
2. The creative canon (local only), in the private sibling workspace `../uma-canon`: the shared pages in `pages/` and
   this game's own canon in `games/farm/`. `content/story-authoring/CANON.md` (a link into the Farm book) says how to
   read it. Never commit or copy from either. Where a packet and the canon differ, the canon wins.
3. The specs in `docs/`: `docs/rpg/definition.md` is the battle's, and `docs/look.md` the look's and the words'.
4. `packages/rules/README.md` and `harvest/README.md`: the rules that already run, and the pieces waiting for their
   packets. The map of the whole workspace is uma-platform's `docs/ecosystem/README.md`.

## Hard rules

- **Original-game content never goes in git.**
  - Master data comes from uma-platform's private release, and test fixtures from `@luismlorenzana/uma-data/testing`.
  - Screenshots showing original art stay local.
  - `scripts/check-private-content.test.mjs` runs in CI.
- **Owner-private splash variants are owner-view only.** Agents must never open, render, screenshot, OCR, download, search,
  inspect embedded metadata from, or describe these images, their creative records, or private approval files. This
  applies to local albums, cloud objects and URLs, browser views, caches, and archives. Leave Private mode off during
  agent previews. Test with invented fixtures and verify production using HTTP status/build or count-only publishing
  receipts. Use only the dedicated art-authoring check/publish commands for authorized opaque transfers.
- **Don't push to `main`.** Work on `feat/<issue>-<slug>`, `fix/…` or `docs/…` and open a pull request. CI must pass.
- **Owner-authorized agent delivery:** use `gh` only for GitHub. After CI passes, merge the pull request and publish any
  needed uma-art release; no further owner approval is needed. Never bypass repository protection. Use worktrees outside
  `~/workspace`, and remove them after merging, preserving unfinished work.
- **Don't touch production infrastructure** unless your task says so: `.github/workflows/`, `infra/`, `firebase.json`,
  and `apps/web/.env.production`. Never run `infra/bootstrap.sh`: it makes cloud pieces, on the
  owner's word only. GCP project `uma-rpg` also runs other apps: never touch their pieces.
- **Never import from uma-rpg, uma-racer or uma-quest.**
- **No server ever writes into a save.**
- **Write it in the doc it changes:** a rule change updates its spec page in the same commit. A packet's issue closes
  with the pull request that finishes it. There's no decision log: the commit says what changed and why.

## Commands

Node 22.18 or newer and pnpm 10. The `@luismlorenzana/*` packages come from GitHub Packages, so export
`NODE_AUTH_TOKEN=$(gh auth token)` before installing.

| Command | What |
|---|---|
| `pnpm install` | Install the workspace |
| `pnpm lint` | Type-check every package |
| `pnpm test` | The script checks (size, private content, hosting site, the docs' pages), then every package's Vitest |
| `pnpm build` | Build the app, check the first load's budget, then look at every screen and play the game through in a real Chrome |
| `pnpm --filter web dev` | The game, on http://127.0.0.1:5194. Without its API it says it's offline, and plays on |
| `pnpm --filter api dev` | Its API, on :8101, with sign-in off and saves in the ignored `apps/api/.data/` |
| `pnpm docs:update` | Make the docs' pages again, the battle spec's among them |
| `node docs/rpg/model.mjs` | The battle spec's small model |
| `node tools/story-viewer/serve.mjs` in `uma-platform` | The [Farm book](http://127.0.0.1:4329/#/books/farm) in the story viewer, from the story home `../uma-story` (pull it first: `node tools/story-viewer/sync.mjs pull`) |

**Node 22:** where the machine's own is newer, add `--config.use-node-version=22.24.0` after `pnpm`, as the dispatch guide says.

## Conventions

- TypeScript strict with `noUncheckedIndexedAccess`; Vitest next to the code; no network in tests.
- **`harvest/` isn't built, checked or shipped.** Move a piece out of it with its packet, and never import from it.
- **Landscape first at 844×390** (check 667×375): the phone held sideways, 44 pt targets, safe areas on every side.
  Sheets are side panels from the right, lists go two columns where they fit, and held upright the app shows the
  "Turn your phone sideways" card.
- **Main JS ≤ 180 KB gzip.** Everything but the first screen loads on demand.
- **Player-facing text is short:** labels, counts, buttons and plain empty states. Explanations go behind a help button.
- Conventional Commits; the body explains why.
