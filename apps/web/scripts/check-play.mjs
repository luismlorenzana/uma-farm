// Plays the game in a real Chrome the way a person does, from the title with a new save: her first scene, her opening's fight won, her
// page, a day on the calendar, then the app closed and opened, and a second game where the fight's lost. It fails when one of the first
// ten minutes' promises comes too late, and when anything is gone afterwards. It runs with `build`, on a build of its own with nobody
// signed in.
//   pnpm --filter web play [--tell] [--minutes] [--packs <folder>] [--record <folder>]
// `--tell` says every press and its minute. `--minutes` stops once the first ten are kept or missed. `--packs` plays real packs in
// place of the invented story. `--record` keeps a picture of every screen, for the atlas. What it all means: uma-platform's docs/ux.md,
// "The playthrough".
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkPlaythrough, findChrome, sayPlayed } from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'
import { loadPlayers, playFight } from './fight.ts'

/** What this game can't do yet, and the packet that brings it. The day it can, the check says to take it out of here. */
const NOT_YET = {}

const option = (name) => { const at = process.argv.indexOf(name); return at < 0 ? undefined : resolve(process.env.INIT_CWD ?? '.', process.argv[at + 1]) }
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/play'), record = option('--record') ?? process.env.PLAY_RECORD, packs = option('--packs')
const tell = process.argv.includes('--tell') ? console.log : undefined, only = process.argv.includes('--minutes') ? 'minutes' : undefined

/** uma-engine's own invented story has no fight in it, so the build plays a short one that has her opening's. */
const STORY = {
  name: 'her-opening', enforce: 'pre',
  resolveId: (id, from) => (id === '@luismlorenzana/uma-engine/sample' && from?.endsWith('/src/Game.tsx') ? resolve(web, 'scripts/play-pack.ts') : undefined),
}

if (!findChrome() && !process.env.CI) console.log('Play: skipped, there’s no Chrome on this machine. CI has one.')
else {
  // Nobody's settings: a real build won't start without some, and this one never signs anybody in.
  Object.assign(process.env, { VITE_FIREBASE_API_KEY: 'check', VITE_FIREBASE_AUTH_DOMAIN: 'check.invalid', VITE_FIREBASE_PROJECT_ID: 'check', VITE_FIREBASE_APP_ID: 'check' })
  await build({ root: web, logLevel: 'warn', plugins: [STORY], build: { outDir: dist, emptyOutDir: true } })
  const players = await loadPlayers()
  /** One try each way. The simulated players are sure of it: whoever thinks always wins her opening, and whoever only strikes never does. */
  const fight = async (page, how) => {
    const end = await playFight(page, how, players)
    await page.touch(end === 'won' ? `[data-do='done']` : `[data-do='later']`)
    return end
  }
  const played = await checkPlaythrough({ dist, record, packs, tell, only, notYet: NOT_YET, fight })
  console.log(sayPlayed(played).join('\n'))
  if (played.faults.length) process.exitCode = 1
}
