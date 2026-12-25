# uma-farm — working notes for Claude

Follow the owner-private splash restrictions in `AGENTS.md` in every session. Keep Private mode off during agent work.
Verify with synthetic fixtures and count-only publication receipts.

- Before working here, read the cross-game plan in the sibling repo: `../uma-platform/docs/architecture.md`,
  `docs/ecosystem/roadmap.md` and `docs/decisions.md` (also on GitHub at `luismlorenzana/uma-platform`).
- **What's being built now: [this repo's issues](https://github.com/luismlorenzana/uma-farm/issues),** in the order [uma-platform's roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md) gives. **How
  it works today: [the game mechanics](docs/game-mechanics.md),** with its tables generated from the code.
- **Start with your issue.** A packet still being worked is quoted inside its issue. New work is a new issue here, with a
  track, a game and a size label.
- **There's no decision log.** A call the owner makes goes into its issue and the mechanics or design document it changes, and
  the commit says what changed and why. Git keeps the history; old docs are never restored into the tree.
- **`docs/game-mechanics.md` is the game as built.** Every rule change updates it in the same commit, and
  `pnpm docs:update` regenerates its tables and every HTML page in `docs/pages/`.
- This game stands alone: its own save, rules and economy. It reads master data from uma-platform by stable IDs only,
  and never imports from uma-rpg, uma-racer or uma-quest at runtime.
  - Save v5 is the farm the owner keeps: a change grows it in place or migrates it, never a start-over. The server keeps
    older saves in `saveBackups`.
  - **Parcels are one-way** (parked until the farm's own game is done): the farm sends and the games receive. No server
    ever writes into a save, the farm's or a game's. Each game's accept list and caps are that game's to set.
- Shared changes (master data schema, shared packages, `uma-work`, `uma-kit/work`, `uma-post`, original art) happen in a
  uma-platform session as a request ([change protocol](https://github.com/luismlorenzana/uma-platform/blob/main/docs/change-protocol.md)),
  never a fork here.
- **Original-game content never goes in git:** no master data, outfit or character names, or Uma art. Test fixtures come
  from `@luismlorenzana/uma-data/testing`. Check `git status` before every commit;
  `scripts/check-private-content.test.mjs` runs in CI.
- **Claude commits and pushes to `main`** in Conventional Commits style. Delegated agents use a branch and a pull request.
  Claude merges and deploys its own packets unasked; ChatGPT may merge its own. When Claude reviews a ChatGPT pull
  request, it sends back only must-fixes (a broken rule, original-game content, a failing check, a real bug).
- **Art is split by kind (the owner, 2026-11-11 and 2026-11-12):** **ChatGPT draws
  character art only, end to end** (Uma sprites and keys, farm-work poses, enemies, the cast's busts and any other
  character portrait), and publishes those uma-art releases. **Claude draws all other art in code** (uma-platform's
  `scripts/pixel-art`: items, UI marks, crests, 48 px buildings, animal icons; and the HD-2D kits such as `kit-farm`)
  **and the art tools,** and versions and publishes those uma-art releases in a uma-platform session. A packet with both splits into parts, one per worker. The uma-farm packet that first uses the art pins it. If
  a ChatGPT code packet blocks a release, Claude takes it.

## Where a session may read

- **Read only the eight Uma folders,** side by side in the workspace: uma-farm, uma-quest, uma-cyberpunk,
  uma-platform, uma-canon, uma-story, uma-art-authoring and uma-story-authoring. Nothing else in the workspace (the
  dormant uma-rpg, uma-racer and uma-puzzle included) and nothing else on the computer: not the home folder, Desktop,
  Documents, Downloads or another drive. Claude Code's own session files (scratchpad, plans, this project's tool
  results) stay open, and a git worktree of one of the eight counts as that folder.
- **Never read commit history,** in any repo: no `git log`, `git show`, `git blame`, `git reflog`, `git rev-list` or
  `git cat-file`, no old file versions (`git show <rev>:<path>`, `git diff HEAD~3`, `git checkout <ref> -- <path>`),
  nothing under `.git/`, and no GitHub commit lists, on the web or through `gh api`. See current work with
  `git status`, `git diff` and branch names, and a pull request's change with `gh pr diff`.
- **Both are enforced.** `.claude/hooks/guard.mjs` runs before every file, shell and web tool. It refuses a path
  outside the eight folders, a history command, a Ranker folder and an owner-private folder, and `.claude/settings.json`
  denies the history commands as well. A refusal is final: don't reach the same thing another way. If a task truly
  needs something outside, tell the owner. The guard's source and tests are uma-platform's `tools/claude-guard/`, and
  `node tools/claude-guard/install.mjs` there copies it into all eight folders.

## Story canon

- The three Uma games share one creative canon, in the private sibling workspace `../uma-canon` (not a git repo), kept
  by the **Uma Story Canon** session: the shared pages in `pages/`, and this game's own canon in `games/farm/`. Each
  page says how things are now; there's no decision log and no numbered calls. Read it in the canon viewer:
  `node tools/canon-viewer/serve.mjs` in uma-platform, then http://127.0.0.1:4328. If `../uma-canon` is missing or stale, `node tools/canon-viewer/sync.mjs pull` in uma-platform brings it from its
  bucket. Signed in anywhere: https://uma-platform.web.app/canon.
- The books live in the story home, the private sibling folder `../uma-story` (not git), kept in
  `gs://uma-platform-content/uma-story/`: never committed here. This game's book has its own session (Uma Farm Story).
  `node tools/story-viewer/sync.mjs pull` in uma-platform brings it (before work), `push` sends a change (after). Read it
  in the story viewer, `node tools/story-viewer/serve.mjs` in uma-platform, then http://127.0.0.1:4329/#/books/farm, or
  signed in anywhere at https://uma-platform.web.app/story.
- Locally, `content/story-authoring/` links to this game's book, `../uma-story/books/farm/`. It holds `README.md` and
  `BOOK.json` (every path), `CANON.md` (where the canon is and how to read it) and the book. The game never reads the
  home at run time: it plays the releases it compiles from the book and publishes to its own bucket.
- Read the Farm's own canon before working on a story-facing system (combat, calendar, dates, romance, roster labels).
  Cite a canon page by its path, such as `games/farm/power.md`; never copy canon or story text into this repo.
- The map of every repo, path, session and release route is uma-platform's `docs/ecosystem`: locally,
  `../uma-platform/docs/ecosystem/README.md`.

## Autonomy: what you do without asking

The owner gave every session full autonomy to commit, publish and deploy (2026-11-08). Do the work end to end:
- **Commit and push to `main`** (Conventional Commits; `git status` first). Every push to `main` checks and deploys
  production at https://uma-farm.web.app. Watch the run with `gh run watch <id> -R luismlorenzana/uma-farm --exit-status`,
  and fix forward if it fails.
- **Write packets ahead:** the next piece's packet from the roadmap before it starts. Then work them one at a time:
  delete each packet when it ships, and take its step off the roadmap.
- **Merge your own pull requests,** and review ChatGPT's with must-fixes only. Take a ChatGPT code packet that blocks you.
- **Read the cloud freely** with the scoped gcloud (logs, describes, the troubleshooter), and re-run `infra/bootstrap.sh`,
  which changes nothing once in place.
- **Sibling repos** sit beside this one in the workspace: the other seven Uma folders (see Where a session may read).
  Read them freely. Change one only for a step a packet names (for example a "Both apps" request to uma-platform),
  following that repo's CLAUDE.md. If this session can't reach it, say in one line which session should take it.

**Ask in one line, then do it yourself:**
- creating or deleting cloud resources, or changing IAM, beyond what a packet already lists, with a free-tier cost
  table;
- making anything public: a repo, a bucket, a URL to private data;
- editing production data by hand, saves above all (see the production-save rules below);
- any change to uma-rpg beyond its freeze notes or a packet the owner approved, since it's frozen from uma-quest's Q4; the parcel receivers in uma-rpg and uma-racer need it too.

**Never:** change the active gcloud account, type credentials into a sign-in page, or commit original-game content.

## How the owner works

- **No open questions:** decide with a recommendation when a sensible default exists, and record it in the roadmap or
  the mechanics document it changes.
- **Plain answers:** answer the literal question first. Prefer the smallest fix over a redesign, and use a task table
  when work spreads.
- **Scope:** build the owner's spec literally, with no inherited filters. Deferred topics are discussion only.
- **The real game, never a sandbox:** no testing tools, cheats, jump-ahead shortcuts or debug panels; long paths are
  checked by domain simulations and Claude's own local runs, and the owner only plays.
- **The owner runs nothing:** never hand them a command. Their steps are only what needs their hands: a phone check, a
  review, a play, or a console entry with no API. Ask for one in one line, with the link.
- **Packets ahead:** keep the next piece written ahead of the work, so a session can always pick it up.
- **Reviews and status messages:**
  - list every HTML page and doc as a clickable link;
  - present every call (its id and one line), not highlights.
- **Docs:** clear, visual, full depth, each with a desktop HTML page (generated in `docs/pages/` by
  `scripts/docs-pages.mjs`).
- **Lean assets:** features first, and the cheapest art that looks fine; no heavy pipelines.
- **Cloud cost up front:** a free-tier cost table whenever a cloud resource is added.
- **Production saves:**
  - never move `save.account.updatedAt`;
  - never write into a save from a server;
  - a stale server date means stop and ask.

  These come from uma-rpg's 2026-10-30 incident, where a hand grant wiped unsynced progress.

## Building and running

`AGENTS.md` has the commands (`NODE_AUTH_TOKEN=$(gh auth token) pnpm install`, then `pnpm lint`, `pnpm test`,
`pnpm build`). `.claude/launch.json` starts `farm-api` (:8101, auth off) and `farm-web` (:5194, `/api` proxied). To try
the owner guard locally, run the built API with `ALLOWED_EMAIL` set and no `AUTH_MODE`. The dev API builds
`@farm/domain` before it starts, so it never reads a stale save version.

## Production (live since 2026-11-08)

[docs/technical/infrastructure.md](docs/technical/infrastructure.md) has every value. The cloud lives in GCP project
`uma-rpg`, beside uma-rpg and uma-quest, each app isolated: site https://uma-farm.web.app, Cloud Run `farm-api`, and
Firestore database `farm`. Every push to `main` verifies and deploys; watch it with
`gh run watch <id> -R luismlorenzana/uma-farm --exit-status`.

**Never change the active gcloud account.** Scope commands with
`CLOUDSDK_ACTIVE_CONFIG_NAME=default CLOUDSDK_CORE_PROJECT=uma-rpg`, and never run `gcloud config set`. Never touch
uma-rpg's or uma-quest's pieces in that project. Never type credentials into sign-in pages.
