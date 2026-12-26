# The harvest

Pieces of the old repo that the new game will use and that can't run without an app around them. **Nothing here is built,
checked or shipped.** [#273](https://github.com/luismlorenzana/uma-farm/issues/273) has the whole inventory and why each
piece was kept.

| Folder | What | Taken by |
|---|---|---|
| [`next/`](next/README.md) | The game's entry on the shared shell: its words, its parts, sign-in and the app icon | [#274](https://github.com/luismlorenzana/uma-farm/issues/274) |
| [`rpg/`](rpg/README.md) | The Hollow on screen: the fight, the walk and the three streets | [#278](https://github.com/luismlorenzana/uma-farm/issues/278), then [#280](https://github.com/luismlorenzana/uma-farm/issues/280) |

The packet that takes a piece moves it into the new structure and deletes its folder. This folder is empty by launch
([#286](https://github.com/luismlorenzana/uma-farm/issues/286)).

**Checked as they were moved,** on 26 December 2026: both folders passed a type check and all their tests (36), run against
`packages/rules` here and the sources of uma-engine, uma-life and uma-stand-in-art on uma-platform's `main` that day.
