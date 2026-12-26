# The game's entry, on the shared shell

This game's side of the shell the three games share: sign-in, its words, and where Life, the battle and the stand-ins plug
in. From the draft pull request [#241](https://github.com/luismlorenzana/uma-farm/pull/241) and
`feat/next-life-and-stand-ins`. It follows uma-engine's `Extension` and `Module`
contracts.

**Taken by** [#274](https://github.com/luismlorenzana/uma-farm/issues/274), once the shell
([uma-platform #278](https://github.com/luismlorenzana/uma-platform/issues/278)) and the skeleton
([uma-platform #273](https://github.com/luismlorenzana/uma-platform/issues/273)) are released.

| File | What |
|---|---|
| `NextGame.tsx` | The entry: uma-kit's sign-in and boot, then the shell |
| `settings.ts` | The game's words, and its extensions in order: Life, the battle, the pictures made in code, and a sketch behind them |
| `hollow.tsx` | The battle inside the shell: its rules in the save, and a host around each of its screens |
| `firebase-config.ts`, `env.production` | Sign-in. The values are the web app's public ones, safe in a build. They were `apps/web/.env.production` |
| `icons/` | The app icon the old game had on the phone, in the sizes an installed app needs. #274 decides whether it suits the new look |
| `courtship.test.ts` | Whoever the library restricts is never drawn in a courting picture. **Keep this one,** and point it at every picture layer the game adds |
| `next.test.tsx`, `hollow.test.ts` | A new game through its first scene and a reload, and the battle's part of the save |

**What it used from the old app:** its router and `app/firebase-config.ts`. The API side was one module in
`app.module.ts`, from uma-server:

```ts
NextModule.forRoot({
  game: 'farm',
  content: { bucket: process.env.STORY_BUCKET, dir: /* the ignored content/next/ folder, locally */ },
  saves: /* the save store in production, a local file in development */,
})
```

**The theme** is uma-engine's `themes/farm.css`. The Hollow's own is `../rpg/theme.ts`.

**Before it runs:**

- **The names will change.** uma-platform [#271](https://github.com/luismlorenzana/uma-platform/issues/271) renames
  `NextApp`, `useNext()` and `playFirstScene`, and nothing lives at `/next` any more. The code here already uses the
  names on uma-platform's `main` (`restrictsCourtship`, `courtshipRestricted`), which no release has yet.
- **`Host.tonight` isn't filled.** Pass each Heroine's bond from Life, by the contract in uma-platform
  [#283](https://github.com/luismlorenzana/uma-platform/issues/283). Until then nobody has a bond in a fight.
- **uma-engine's `playFirstScene` waits for the shell's own tier card,** and Life draws its own (`.ul-tier`), so
  `next.test.tsx` needs the helper fixed first.
