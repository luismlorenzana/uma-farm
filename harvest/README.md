# The harvest

Pieces of the old repo that the new game will use and that can't run without an app around them. **Nothing here is built,
checked or shipped.** [#273](https://github.com/luismlorenzana/uma-farm/issues/273) has the whole inventory and why each
piece was kept.

| Folder | What | Taken by |
|---|---|---|
| [`rpg/`](rpg/README.md) | The Hollow on screen: the fight, the walk and the three streets | [#278](https://github.com/luismlorenzana/uma-farm/issues/278), then [#280](https://github.com/luismlorenzana/uma-farm/issues/280) |

The packet that takes a piece moves it into the new structure and deletes its folder. This folder is empty by launch
([#286](https://github.com/luismlorenzana/uma-farm/issues/286)).

**Checked on 26 December 2026,** in a copy of `apps/web` with `rpg/` at `src/battle/`, against the released uma-engine 1.2.0 and
uma-stage 0.11.0: types, the 33 tests and a build. The battle's rules join the first load there, and take it from 163 KB to
179.98 of the 180 it's allowed. #278 has to find room before it adds anything.
