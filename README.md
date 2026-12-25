# uma-farm

A personal landscape life sim and romance on the owner's iPhone, with a magical-girl adventure by night. As the Mayor of Lanternwell you run the city by day, take the road to five cities, and go down into the Hollow at night with the Heroines who bloom. Painted maps lead into playable HD-2D areas and rooms. [Play Uma Farm](https://uma-farm.web.app).

## Where things are

| Path | What |
|---|---|
| [docs/roadmap.md](docs/roadmap.md) | **Start here:** where the farm stands, what a full game means, and the phases to it ([page](docs/pages/roadmap.html)) |
| [docs/design/lanternwell-systems.md](docs/design/lanternwell-systems.md) | The Lanternwell edition: Home, the Road, Chapters, People and the Hollow, and how they connect |
| [docs/design/game-design.md](docs/design/game-design.md) | The retired Valley edition's design, kept for its farm-scale studies ([page](docs/pages/game-design.html)) |
| [docs/game-mechanics.md](docs/game-mechanics.md) | How the game works today, with its tables generated from the code ([page](docs/pages/game-mechanics.html)) |
| [docs/handoff/README.md](docs/handoff/README.md) | What's being built now, the open packets, and the owner's steps ([page](docs/pages/handoff.html)) |
| [docs/technical/architecture.md](docs/technical/architecture.md) | The app, the API, the save and its sync, builds, deploy, local setup ([page](docs/pages/architecture.html)) |
| [docs/technical/infrastructure.md](docs/technical/infrastructure.md) | Every cloud value ([page](docs/pages/infrastructure.html)) |
| [docs/design/her-look.md](docs/design/her-look.md) | Her outfits and the 22 expressions the busts show ([page](docs/pages/her-look.html)) |
| [Lanternwell release contract](docs/technical/lanternwell-release-contract.md) | The current Farm story format and delivery. Private drafts live in the sibling Story Authoring checkout. |
| [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) | How to work here |

## Layout

| Path | What |
|---|---|
| `apps/web` | `@farm/web`: React 19, Vite, Zustand, Dexie and uma-kit, an installable web app, laid out in landscape |
| `apps/api` | `@farm/api`: NestJS on Cloud Run behind uma-server's owner guard: the save, the story pack, push and the parcel ping |
| `packages/domain` | `@farm/domain`: the game's rules, pure, no I/O |
| `scripts/` | The size budget, the private-content guard, the hosting-site check, the story pack's release and publish, the docs' pages |
| `infra/bootstrap.sh` | The cloud's setup, safe to re-run |
| `.github/workflows/deploy.yml` | Lint, test and build on every push and pull request; every push to `main` deploys |

## The other Uma repos

- **uma-platform:** the shared master data and packages (uma-data, uma-kit, uma-work, uma-server, uma-art).
- **uma-quest:** the HD-2D travelers RPG; it shares the story's way of working.
- **uma-rpg:** the party RPG, frozen. Its GCP project hosts the farm's cloud.
- **uma-racer:** the racing game.

## Reading the story

The book lives in the story home, the private sibling folder `uma-story`. In the sibling uma-platform checkout,
`node tools/story-viewer/sync.mjs pull` brings it and `node tools/story-viewer/serve.mjs` opens the story viewer at
http://127.0.0.1:4329. Signed in, the same viewer is at https://uma-platform.web.app/story. Verdicts live in the home.

## Lanternwell release art

For a literal Neutral crop of approved Farm Base Art, use the separate derived-Neutral receipt in the [release contract](docs/technical/lanternwell-release-contract.md#literal-neutral-delivery). The publisher verifies the approved source, exact pixels and outfit binding. The normal Art receipt still covers artwork and expressions that need creative approval. Selection uses the deployed Farm build and signed storage operator verification.
