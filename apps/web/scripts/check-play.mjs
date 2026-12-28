// Plays the game in a real Chrome the way a person does, from the title with a new save: her first scene and the fight in it, won, her
// page, a day on the calendar, then the app closed and opened, and a second game where the fight's lost. It fails when one of the first
// ten minutes' promises comes too late, and when anything is gone afterwards. It runs with `build`, on the game as it goes live, with no
// API and nobody signed in.
//   pnpm --filter web play [--tell] [--minutes | --three] [--packs <folder>] [--record <folder>]
// For three fresh saves use --three --packs <folder>. Each first fight must prove the supplied digest.
// `--tell` says every press and its minute. `--minutes` stops once the first ten are kept or missed. `--packs` plays real packs in
// place of the invented opening (src/opening.ts). `--record` keeps a picture of every screen, for the atlas. What it all means: uma-platform's docs/ux.md,
// "The playthrough".
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as checks from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'
import { loadPlayers, playFight } from './fight.ts'
import { openingPieces } from '../src/opening.ts'

/** What this game can't do yet, and the packet that brings it. The day it can, the check says to take it out of here. */
const NOT_YET = {}

const { findChrome, sayPlayed } = checks
const option = (name) => {
  const at = process.argv.indexOf(name)
  if (at < 0) return undefined
  const folder = process.argv[at + 1]
  if (!folder || folder.startsWith('--')) throw new Error(name + ' needs a folder')
  return resolve(process.env.INIT_CWD ?? '.', folder)
}
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/play'), record = option('--record') ?? process.env.PLAY_RECORD, packs = option('--packs')
const three = process.argv.includes('--three')
if (three && !packs) throw new Error('Three timed runs require --packs <folder>')
if (three && !findChrome()) throw new Error('Three timed runs require Chrome')
if (three && (record || process.argv.includes('--tell'))) throw new Error('Use --three with --packs alone')
const tell = process.argv.includes('--tell') ? console.log : undefined, only = three || process.argv.includes('--minutes') ? 'minutes' : undefined

if (packs && !checks.playRuns) throw new Error('Packed runs require the Uma Kit release with pack verification')
if (!findChrome() && !process.env.CI) console.log('Play: skipped, there’s no Chrome on this machine. CI has one.')
else {
  // Nobody's settings: a real build won't start without some, and this one never signs anybody in.
  Object.assign(process.env, { VITE_FIREBASE_API_KEY: 'check', VITE_FIREBASE_AUTH_DOMAIN: 'check.invalid', VITE_FIREBASE_PROJECT_ID: 'check', VITE_FIREBASE_APP_ID: 'check' })
  await build({ root: web, logLevel: 'warn', build: { outDir: dist, emptyOutDir: true } })
  const players = await loadPlayers()
  /** One try each way. The simulated players are sure of it: whoever thinks always wins her opening, and whoever only strikes never does. */
  const fight = async (page, how) => {
    let knockedDown = false, usedTurn = false
    const end = await playFight(page, how, players, { seen: async (_, fight) => {
      if (knockedDown) usedTurn = true
      if (fight?.again && fight.foes.some(foe => foe.dazzled)) knockedDown = true
    } })
    if (how === 'well' && !usedTurn) throw new Error('The win missed the extra turn')
    await page.touch(end === 'won' ? `[data-do='done']` : `[data-do='later']`)
    return end
  }
  let run = 0
  const options = { dist, record, packs, tell, only, notYet: NOT_YET, fight, more: (page) => chapters(page, fight, !!packs) }
  const runs = packs ? checks.playRuns(options, three) : [await checks.checkPlaythrough(options)]
  for await (const played of runs) {
    if (three) console.log('Fresh save ' + (++run) + '/3')
    console.log(sayPlayed(played).join('\n'))
    if (played.faults.length) process.exitCode = 1
  }
  if (!process.exitCode && !only && !packs) {
    const { week } = await import('./check-week.mjs')
    await week()
    await week({ home: true })
  }
}

// docs/story.md. The offline fixture has one party. A released pack can introduce someone from any party.
async function chapters(page, fight, released) {
  const pause = () => new Promise((done) => setTimeout(done, 180))
  const read = async (until) => {
    for (let i = 0; i < 500; i++) {
      if (await page.has(until)) return
      if (!await page.press('.ue-choices button, .ue-earned, .ul-tier, .ue-tap')) await pause()
    }
    throw new Error(`Never reached ${until}`)
  }
  const meet = async () => {
    if (!released) {
      await book()
      await page.touch('.farm-rows button')
      await page.touch('.farm-rows [data-ask]:not(:disabled)')
    } else await page.go('/home')
    await page.until('.ul-day')
    for (let i = 0; i < 120; i++) {
      if (await page.press('.ul-person[data-new]:not(:disabled), .ul-person[data-wants]:not(:disabled)')) {
        await page.touch('.ul-visit .ul-ways button')
        // The walk stays mounted under the visit while the pack loads her meeting.
        await read('.ul-page, .ul-day:not(:has(.ul-visit))')
        return
      }
      if (await page.press('.fm-to-new')) { await pause(); continue }
      if (!await page.press('.fm-throw button, .ul-turn, .ul-done, .ul-door, .ul-after, .ul-stay, .ul-evening .ul-main, .ul-early, .ul-ticket, .ul-main')) await pause()
    }
    throw new Error('Nobody new came by')
  }
  const book = async () => {
    await page.go('/menu')
    await page.tap('Chapters')
    await page.until('.farm-rows button')
  }
  for (let count = 2; count <= (released ? 2 : 5); count++) {
    await meet()
    await book()
    await page.touch('.farm-rows button[data-ready]')
    if (count === 2 && !released) {
      const name = await page.eval("document.querySelector('.farm-rows [data-unread]').textContent.split(' · ')[0]")
      await page.go('/life/book')
      await page.tap(/lately\?$/)
      await page.until('.ul-port[data-known]')
      await page.tap(name)
      await page.touch('.farm-read')
    } else await page.touch('.farm-rows [data-unread]')
    await page.until('.ue-scene')
    await read('.ue-fight')
    if (await fight(page, 'well') !== 'won') throw new Error('The next chapter was lost')
    await read('.ul-day, .ul-page')
    await book()
    if (!released && !await page.eval(`document.querySelector('.farm-rows button').textContent.includes('${count} of 5')`)) throw new Error('The chapter wasn’t kept')
  }
  if (!released) {
    await page.go('/menu')
    await page.tap('Journal')
    await page.until('.ue-journal button')
    const pieces = openingPieces()
    const titles = ['party/1/chat/scene', 'heroine/sample-heroine/gathering'].map((id) => pieces.find((piece) => piece.id === id).data.title)
    for (let i = 0; i < 50; i++) {
      const latest = await page.eval("[...document.querySelectorAll('.ue-journal button b')].slice(0, 2).map((b) => b.textContent)")
      if (titles.every((title, at) => title === latest[at])) return
      await pause()
    }
    throw new Error('The last two scenes weren’t in the Journal')
  }
}
