# Uma Farm's app

uma-kit's shell with the Farm's look, words and parts. `pnpm --filter web dev` runs it on http://127.0.0.1:5194, and
`pnpm --filter api dev` runs its API beside it. Without the API it says it's offline, and plays on.

| File | What |
|---|---|
| `src/settings.ts` | The game's words, and its parts in order: Life, the battle, the title's picture, and pictures drawn by code |
| `src/battle/extension.tsx` | Where the battle plugs in, once it's there ([#278](https://github.com/luismlorenzana/uma-farm/issues/278)) |
| `src/Game.tsx` | The shell, dressed |
| `src/look/` | The Farm's look: its colours by day and in the Hollow, the title's picture, and the lantern. [The spec](../../docs/look.md) |
| `src/courtship.test.ts` | Whoever the library restricts is never drawn in a courting picture, by any layer the game adds |
| `src/firebase.ts`, `.env.production` | Sign-in. The values are the web app's public ones, safe in a build |
| `public/icons/` | The app's icon, `src/look/lantern.svg` in four sizes: `icon-192`, `icon-512`, `maskable-512` and `touch-180` |
