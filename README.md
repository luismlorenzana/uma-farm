# uma-farm

A personal landscape life sim and romance for the owner's iPhone, with a magical-girl adventure by night: as the Mayor
of Lanternwell you run the city by day, and go down into the Hollow at night with the Heroines who bloom.

**Where it stands (25 December 2026): offline, and restarting.** https://uma-farm.web.app serves a placeholder that
clears any old copy from a device. The old game's server, saves and push job are gone, and nothing old is supported.
The new game is built from the shared canon and the packets in [the issues](https://github.com/luismlorenzana/uma-farm/issues),
in the waves [uma-platform's roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md)
gives. [The dispatch guide](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/dispatch.md) says how
a session takes one.

## Where things are

| Path | What |
|---|---|
| [Issues](https://github.com/luismlorenzana/uma-farm/issues) | **Start here:** the packets, wave by wave |
| [docs/rpg/definition.md](docs/rpg/definition.md) | The battle spec: the new game's fights, foes and the Hollow |
| [apps/placeholder/](apps/placeholder/README.md) | What the site serves until the launch packet replaces it |
| [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) | How to work here |

## The old game, until the harvest

The rest of the tree is the old game: `apps/web`, `apps/api`, `packages/domain`, `scripts/`, `infra/`, and every doc
outside `docs/rpg/`. It stays only until the harvest ([#273](https://github.com/luismlorenzana/uma-farm/issues/273))
keeps what passes its four-part test, in `packages/rules` and `harvest/`, and deletes the rest. Read it as prior art,
never as the spec. The draft pull request [#241](https://github.com/luismlorenzana/uma-farm/pull/241) is a harvest
source: never merge it.

## The other Uma repos

- **uma-platform:** the shared libraries, the Uma Platform app, the tools and the cross-game roadmap.
- **uma-quest** and **uma-cyberpunk:** the other two games, restarting the same way.
- **uma-canon** and **uma-story:** private sibling folders, not git: the shared canon and the three books.
- uma-rpg, uma-racer and uma-puzzle are dormant.

## Reading the story

The book lives in the story home, the private sibling folder `uma-story`. In the sibling uma-platform checkout,
`node tools/story-viewer/sync.mjs pull` brings it and `node tools/story-viewer/serve.mjs` opens the story viewer at
http://127.0.0.1:4329. Signed in, the same viewer is at https://uma-platform.web.app/story. Verdicts live in the home.
