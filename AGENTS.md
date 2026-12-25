# AGENTS.md — guide for AI coding agents

uma-farm is a personal life sim and romance for the owner's iPhone, played as a landscape Home Screen app: the Lanternwell edition, where the player is the city's Mayor by day and goes down into the Hollow by night. Read this before changing anything.

## Read first

1. Your GitHub issue, and uma-platform's roadmap (`../uma-platform/docs/ecosystem/roadmap.md`): what's being built now,
   and in what order. Every task is an issue in this repo.
2. `docs/design/lanternwell-systems.md`: the Lanternwell edition, where the game is going.
3. `docs/game-mechanics.md`: how the game works today. Look up any rule or screen there first. Its tables are generated
   from the code.
4. `docs/technical/architecture.md` and `docs/technical/infrastructure.md`: how it's built and where it runs.
5. The creative canon (local only), in the private sibling workspace `../uma-canon`: the shared pages in `pages/` and
   this game's own canon in `games/farm/`. `content/story-authoring/CANON.md` (a link into the Farm book) says how to
   read it. Never commit or copy from either. The map of the whole workspace is uma-platform's
   `docs/ecosystem/README.md`.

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
- **Don't push to `main`.** Work on `feat/…`, `fix/…` or `docs/…` and open a pull request. CI must pass.
- **Owner-authorized agent delivery:** use `gh` only for GitHub. After CI passes, merge the pull request and publish any
  needed uma-art release; no further owner approval is needed. Never bypass repository protection. Use worktrees outside
  `~/workspace`, and remove them after merging, preserving unfinished work.
- **Don't touch production infrastructure** unless your task says so: `.github/workflows/`, `infra/`, `firebase.json`,
  `.env.production` and `apps/api/Dockerfile`. GCP project `uma-rpg` also runs uma-rpg and uma-quest: never touch their
  pieces.
- **Never import from uma-rpg, uma-racer or uma-quest.** The few pieces copied from uma-rpg (the save's envelope and
  sync, the API's save and push modules) say so at their top and are owned here.
- **No server ever writes into a save.** Parcels, when they come, are one-way: the farm sends and the games receive.
- **Docs stay true:** a rule change updates `docs/game-mechanics.md` in the same commit (`pnpm docs:update` regenerates
  its tables and every page in `docs/pages/`). A finished packet is deleted in the commit that finishes it, and its
  roadmap step leaves the roadmap. There's no decision log: the commit says what changed and why.

## Commands

Node 22+ and pnpm 10. The `@luismlorenzana/*` packages come from GitHub Packages, so export
`NODE_AUTH_TOKEN=$(gh auth token)` before installing.

| Command | What |
|---|---|
| `pnpm install` | Install the workspace |
| `pnpm lint` | Type-check every package |
| `pnpm test` | The script checks (size, private content, hosting site, the docs' pages, the story tools), then every package's Vitest |
| `pnpm build` | Build everything; the web build ends with the 180 KB size check |
| `pnpm api` | The API on :8101, auth off (`AUTH_MODE=disabled`) |
| `pnpm web` | The web app on :5194, `/api` proxied to :8101 |
| `pnpm docs:update` | Regenerate the mechanics document's tables from the rules, then the HTML pages in `docs/pages/` |
| `node tools/story-viewer/serve.mjs` in `uma-platform` | The [Farm book](http://127.0.0.1:4329/#/books/farm) in the story viewer, from the story home `../uma-story` (pull it first: `node tools/story-viewer/sync.mjs pull`). `pnpm stories:import-canon` installs the neutral Farm authoring handoff. |

The preview pane starts both from `.claude/launch.json` (`farm-api`, `farm-web`). To try the guard locally, run the
built API with `ALLOWED_EMAIL` set and no `AUTH_MODE`. farm-api reads the accepted Lanternwell book through `/api/lanternwell/`. See the [Lanternwell release contract](docs/technical/lanternwell-release-contract.md).

## Conventions

- TypeScript strict with `noUncheckedIndexedAccess`; Vitest next to the code; no network in tests.
- **Landscape first at 844×390** (check 667×375): the phone held sideways, 44 pt targets, safe areas on every side.
  Sheets are side panels from the right, lists go two columns where they fit, and held upright the app shows the
  "Turn your phone sideways" card.
- **Main JS ≤ 180 KB gzip.** The Hub map and every page but Account load on demand.
- **Player-facing text is short:** labels, counts, buttons and plain empty states. Explanations go behind a help button.
- Conventional Commits; the body explains why.
