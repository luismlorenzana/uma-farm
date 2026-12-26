# uma-farm

A personal landscape life sim and romance for the owner's iPhone, with a magical-girl adventure by night: as the Mayor
of Lanternwell you run the city by day, and go down into the Hollow at night with the Heroines who bloom.

**Where it stands (26 December 2026): live, at its first milestone.** https://uma-farm.web.app serves the new game, tagged
`live-2026-12-26-1`, and changes only at a milestone's stop. [Going live](infra/README.md#going-live) is the only deploy.
The old game's code, server, saves and push job are gone, and nothing old is supported.
The new game opens on its title and plays an invented opening with her first fight in it, then the days after it. It's built from the shared canon and the packets in [the issues](https://github.com/luismlorenzana/uma-farm/issues),
in the waves [uma-platform's roadmap](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/roadmap.md)
gives. [The dispatch guide](https://github.com/luismlorenzana/uma-platform/blob/main/docs/ecosystem/dispatch.md) says how
a session takes one.

## Where things are

| Path | What |
|---|---|
| [Issues](https://github.com/luismlorenzana/uma-farm/issues) | **Start here:** the packets, wave by wave |
| [apps/web/](apps/web/README.md) | **The new game:** the shared shell in the Farm's look, the city, and the Hollow's fight |
| [apps/api/](apps/api/package.json) | Its API: uma-server, and the game's name. Not deployed yet |
| [docs/](docs/README.md) | A spec page for each system: [the battle](docs/rpg/definition.md), [the city](docs/world.md), and [the look and the words](docs/look.md) |
| [packages/rules/](packages/rules/README.md) | The new game's rules, pure and tested: the battle, and the city's places. Its screens are in [apps/web/](apps/web/README.md#the-fight) |
| [harvest/](harvest/README.md) | What the old repo left for the new game, waiting for the packets that take it. Not built |
| [infra/](infra/README.md) | How the game goes live, the API's cloud pieces, and what they cost |
| [apps/placeholder/](apps/placeholder/README.md) | What the site served before the new game went live. Nothing uses it now |
| [AGENTS.md](AGENTS.md), [CLAUDE.md](CLAUDE.md) | How to work here |

## The other Uma repos

- **uma-platform:** the shared libraries, the Uma Platform app, the tools and the cross-game roadmap.
- **uma-quest** and **uma-cyberpunk:** the other two games, restarting the same way.
- **uma-canon** and **uma-story:** private sibling folders, not git: the shared canon and the three books.
- uma-rpg, uma-racer and uma-puzzle are dormant.

## Reading the story

The book lives in the story home, the private sibling folder `uma-story`. In the sibling uma-platform checkout,
`node tools/story-viewer/sync.mjs pull` brings it and `node tools/story-viewer/serve.mjs` opens the story viewer at
http://127.0.0.1:4329. Signed in, the same viewer is at https://uma-platform.web.app/story. Verdicts live in the home.
