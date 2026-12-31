// Plays the game in a real Chrome the way a person does, from the title with a new save: her first scene and the fight in it, won, her
// page, a day on the calendar, the well's night, the road, a festival contest and the city run from the desk, then the app closed and
// opened, and a second game where the fight's lost. It fails when one of the first
// ten minutes' promises comes too late, and when anything is gone afterwards. It runs with `build`, on the game as it goes live, with no
// API and nobody signed in.
//   pnpm --filter web play [--tell] [--minutes | --three] [--packs <folder>] [--record <folder>]
// For three fresh saves use --three --packs <folder>. Each first fight must prove the supplied digest.
// `--tell` says every press and its minute. `--minutes` stops once the first ten are kept or missed. `--packs` plays real packs in
// place of the invented opening (src/opening.ts). `--record` keeps a picture of every screen, for the atlas and Uma Design: every one
// of the atlas's routes the Farm has (`ATLAS`), each where the run first reaches it, and on paper CI records them too and fails on
// one missing. What it all means: uma-platform's docs/ux.md, "The playthrough", and its docs/ecosystem/pillars.md, U1.
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as checks from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'
import { loadPlayers, nightApproach, playFight, winOnPaper } from './fight.ts'
import { openingPieces } from '../src/opening.ts'
import { WORDS as CITY } from '../src/city/words.ts'

/** What this game can't do yet, and the packet that brings it. The day it can, the check says to take it out of here. */
const NOT_YET = {}
/** Every route in uma-platform's atlas (docs/atlas/routes.json), as the Farm has each: the kit's run records the shell's and Life's,
 * this script the Farm's own (`page.at`), and the week's pass the date. A design refresh shows one picture of each. */
const ATLAS = ['title', 'new-game', 'menu', 'settings', 'journal', 'scene', 'road', 'chapters', 'ending', 'light', 'her', 'album', 'sheet',
  'day', 'calendar', 'evening', 'date', 'festival', 'messages', 'hub', 'place', 'travel', 'fight', 'party', 'run', 'siege']

const { findChrome, sayPlayed } = checks
/** Whom a 3D street's mark offers to talk to when she's not met yet. */
const NEW = CITY.new
const option = (name) => {
  const at = process.argv.indexOf(name)
  if (at < 0) return undefined
  const folder = process.argv[at + 1]
  if (!folder || folder.startsWith('--')) throw new Error(name + ' needs a folder')
  return resolve(process.env.INIT_CWD ?? '.', folder)
}
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/play'), packs = option('--packs')
const three = process.argv.includes('--three')
/** On paper, CI's whole run records into its cache when nobody's asked for a folder, so every route's picture is checked each time. */
const whole = !packs && !three && !process.argv.includes('--minutes'), onPaper = !!process.env.CI
const record = option('--record') ?? process.env.PLAY_RECORD ?? (whole && onPaper ? resolve(web, 'node_modules/.cache/play-record') : undefined)
if (three && !packs) throw new Error('Three timed runs require --packs <folder>')
if (three && !findChrome()) throw new Error('Three timed runs require Chrome')
if (three && (record || process.argv.includes('--tell'))) throw new Error('Use --three with --packs alone')
const tell = process.argv.includes('--tell') ? console.log : undefined, only = three || process.argv.includes('--minutes') ? 'minutes' : undefined

if (packs && !checks.playRuns) throw new Error('Packed runs require the Uma Kit release with pack verification')
if (!findChrome() && !process.env.CI) console.log('Play: skipped, there’s no Chrome on this machine. CI has one.')
else {


  await build({ root: web, mode: 'phone-check', logLevel: 'warn', build: { outDir: dist, emptyOutDir: true } })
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
  /** A night's fight: played well, and put away, won or lost. Only her opening has to show the extra turn. */
  const street = async (page, tries) => { const end = await playFight(page, 'well', players, { player: nightApproach(players, tries) }); await page.touch(end === 'won' ? `[data-do='done']` : `[data-do='later']`); return end }
  /** A chapter's fight on the road, played until it's won: a loss there starts it again. */
  const story = async (page) => { for (let tries = 0; tries < 6; tries++) { if (await playFight(page, 'well', players, { tries }) === 'won') { await page.touch(`[data-do='done']`); return } await page.touch(`[data-do='again']`) } throw new Error('A fight on the road was never won') }
  const options = { dist, record, packs, tell, only, notYet: NOT_YET, fight, more: (page) => chapters(page, fight, !!packs, street, story) }
  const runs = packs ? checks.playRuns(options, three) : [await checks.checkPlaythrough(options)]
  for await (const played of runs) {
    if (three) console.log('Fresh save ' + (++run) + '/3')
    console.log(sayPlayed(played).join('\n'))
    if (played.faults.length) process.exitCode = 1
  }
  if (!process.exitCode && !only && !packs) {
    const { week } = await import('./check-week.mjs')
    await week()
    await week({ home: true, record })
    // Every route the Farm has, recorded: on paper each one has to be there, and in 3D, where the night's streets aren't walked, it
    // says which weren't reached.
    if (record) {
      const missing = ATLAS.filter((id) => !existsSync(join(record, `${id}.webp`)))
      if (!missing.length) console.log(`Atlas: all ${ATLAS.length} of the Farm's screens recorded`)
      else if (onPaper) { console.log(`Atlas: ${missing.length} of the Farm's ${ATLAS.length} screens never recorded: ${missing.join(', ')}`); process.exitCode = 1 }
      else console.log(`Atlas: ${ATLAS.length - missing.length} of ${ATLAS.length} screens in 3D; on paper (CI=1) the run reaches ${missing.join(', ')} too`)
    }
  }
}

// docs/story.md. The offline fixture has one party. A released pack can introduce someone from any party.
async function chapters(page, fight, released, street, story) {
  const pause = () => new Promise((done) => setTimeout(done, 180))
  const read = async (until) => {
    for (let i = 0; i < 500; i++) {
      if (await page.has(until)) return
      if (!await page.press('.ue-choices button, .ue-earned, .ul-tier, .ue-tap')) await pause()
    }
    throw new Error(`Never reached ${until}. At ${await page.eval('location.pathname')}: ${await page.eval("document.body.innerText.replace(/\\s+/g, ' ').slice(0, 240)")} · buttons: ${await page.eval("[...document.querySelectorAll('button')].map((b) => (b.className || '-') + (b.dataset.do ? '[' + b.dataset.do + ']' : '')).slice(0, 16).join(' ')")}`)
  }
  const meet = async () => {
    if (!released) {
      await book()
      await page.touch('.farm-rows button')
      await page.touch('.farm-rows [data-ask]:not(:disabled)')
    } else await page.go('/home')
    await page.until('.ul-day')
    for (let i = 0; i < 120; i++) {
      // On paper and in the 3D street's list of who's at your spot, she's a button; in 3D she's also a mark over her head, which
      // walks you over to her (uma-stage's PlaceView, "Talk to …").
      if (await page.press(`.ul-person[data-new]:not(:disabled), .ul-person[data-wants]:not(:disabled), .cy [data-place] button[aria-label="Talk to ${NEW}"]`)) {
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
    await page.at('chapters')
  }
  // A real pack plays on until one of its released teams has had its party chat, so a line runs and a city's mirror can be
  // played (docs/night.md, "The regions"): the team furthest on, asked around for, each chapter read, then its gathering and
  // its party chat from the Chapters book (docs/story.md).
  const chatted = async () => { await page.go('/night'); await page.until('.nw-well article'); for (let i = 0; i < 20 && await page.has('.nw-well .ue-wait'); i++) await pause(); return page.has('.nw-day') }
  const team = async () => {
    for (let turn = 0; turn < 24 && !await chatted(); turn++) {
      await book()
      const furthest = await page.eval("(() => { const done = [...document.querySelectorAll('.farm-rows button')].map((b) => Number(/(\\d+) of/.exec(b.textContent)?.[1] ?? 0)); return done.indexOf(Math.max(...done)) + 1 })()")
      await page.touch(`.farm-rows button:nth-of-type(${furthest})`)
      await page.until('.farm-rows [data-ask], .farm-rows [data-unread], .farm-rows [data-main], .farm-rows button:disabled')
      if (await page.press('.farm-rows [data-main]:not(:disabled)')) { await read('.ul-day, .ul-page'); continue }
      if (await page.press('.farm-rows [data-unread]')) {
        await page.until('.ue-scene'); await read('.ue-fight')
        if (await fight(page, 'well') !== 'won') throw new Error('A chapter was lost')
        await read('.ul-day, .ul-page'); continue
      }
      // Ask around for whoever's not met yet, and she comes by the next day. Or, with everybody asked for, a day goes by.
      await page.press('.farm-rows [data-ask]:not(:disabled)')
      await meet()
    }
  }
  // docs/night.md, "When a line runs": the team's Act I from the book, a chapter at a time, a fight in each, before its city's line
  // runs. `row` is which party's row: the furthest on, for a real pack.
  const actOne = async (row = 1) => {
    let played = 0
    for (let i = 0; i < 8; i++) {
      await book()
      await page.touch(`.farm-rows button:nth-of-type(${row})`)
      for (let j = 0; j < 20 && !await page.has('.farm-rows [data-main]') && !await page.has('.farm-rows button:not([data-ask])'); j++) await pause()
      if (!await page.has('.farm-rows [data-main]:not(:disabled)')) break
      await page.touch('.farm-rows [data-main]')
      await page.until('.ue-scene'); await read('.ue-fight')
      await story(page)
      // Back to the day, whatever it is: an ordinary one, a festival's morning, or an evening.
      await read('.ul-day, .ul-page, .farm-rows, .ul-fair, .ul-evening')
      played++
    }
    if (!released && played < 3) throw new Error(`The team’s Act I stopped at ${played} of 3`)
    console.log(`Act I: ${played} chapters from the book, a fight in each`)
    return true
  }
  // docs/story.md, "After a city's base": the story's reveal, then the pair's Act III, from the book a chapter at a time. A chapter
  // runs on through its own scenes and fights by itself.
  const fromBook = async (fewest, said) => {
    const titles = []
    for (let i = 0; i < 8; i++) {
      await book()
      if (!await page.has('.farm-rows [data-story]:not(:disabled)')) break
      titles.push(await page.eval("document.querySelector('.farm-rows [data-story]').textContent"))
      const id = await page.eval("document.querySelector('.farm-rows [data-story]').dataset.story")
      await page.touch('.farm-rows [data-story]')
      await page.until('.ue-scene')
      if (id === 'story/ending') await page.at('ending')
      for (let k = 0; k < 6; k++) {
        await read('.ue-fight, .ul-day, .ul-page, .farm-rows, .ul-fair, .ul-evening')
        if (!await page.has('.ue-fight')) break
        await story(page)
      }
    }
    if (!released && titles.length < fewest) throw new Error(`${said} stopped at ${titles.length} of ${fewest}: ${titles.join(', ')}`)
    console.log(`${said}: ${titles.length} chapters from the book (${titles.map((one) => one.replace(/^The story · /, '')).join(', ')})`)
    return true
  }
  const afterBase = () => fromBook(4, 'After the base')
  // docs/story.md, "The finale, and the ending": the last fight, in the deep with everybody, then the game's ending.
  const theEnd = () => fromBook(2, 'The end')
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
    let kept = false
    for (let i = 0; i < 50 && !kept; i++) {
      const latest = await page.eval("[...document.querySelectorAll('.ue-journal button b')].slice(0, 2).map((b) => b.textContent)")
      kept = titles.every((title, at) => title === latest[at])
      if (!kept) await pause()
    }
    if (!kept) throw new Error('The last two scenes weren’t in the Journal')
    await herPages(page)
    const rode = await night(page, street, pause) && await actOne() && await road(page, story, pause) && await afterBase() && await node(page, story, pause) && await theEnd()
    await contest(page, pause)
    await city(page, pause, rode)
  } else {
    await team()
    if (!await chatted()) throw new Error('No team had its party chat, so no line ran')
    // Then that team's Act I, so its city's line runs.
    await book()
    await actOne(await page.eval("(() => { const done = [...document.querySelectorAll('.farm-rows button')].map((b) => Number(/(\\d+) of/.exec(b.textContent)?.[1] ?? 0)); return done.indexOf(Math.max(...done)) + 1 })()"))
    if (await atTheWell(page, street, pause, 3)) await mirror(page, street, pause, 3)
    else console.log('Mirror: the street is in 3D here, and only its paper version is walked. Run with CI=1 to play it.')
  }
}

// Her page's own tabs, for the atlas: how she fights (docs/story.md, her Battle tab), her road, and the messages since. The kit's run
// records the road and the messages where it meets her; these are the Farm's way there, from Everyone, whoever was met lately.
async function herPages(page) {
  await page.go('/life/book')
  await page.tap(/lately\?$/)
  await page.touch('.ul-port[data-known]')
  await page.until('.ul-page h1')
  await page.tap('Battle')
  await page.until('.hb')
  await page.at('sheet')
  await page.tap('Road')
  await page.until('.ul-road-list')
  await page.at('road')
  await page.go('/life/messages')
  await page.until('.ul-mail')
  await page.at('messages')
}

// docs/contests.md: the next festival with the team whose party chat you've had, its contest at the first stop, and on to the
// stalls. The fixture's calendar has two festivals early on, so one comes round whatever day the night and the road left off.
async function contest(page, pause) {
  const advance = '.ul-early, .ul-ticket, .ul-turn, .ul-done, .ul-door, .ul-after, .ul-stay, .ul-evening .ul-main, .ue-tap, .ue-choices button, .ue-earned, .ul-tier'
  // Still on the trip from the road: take the train home first, or the day's page sends you back to it.
  if (await page.has('.rd-trip [data-do=station]')) { await page.touch('.rd-trip [data-do=station]'); for (let i = 0; i < 20 && await page.has('.rd-trip'); i++) await pause() }
  await page.go('/home')
  for (let i = 0; i < 400 && !await page.has('.ul-with-five'); i++) {
    // The day's page sends you back to a trip you're still on: take the train home.
    if (await page.has('.rd-trip [data-do=station]')) { await page.touch('.rd-trip [data-do=station]'); await pause(); await page.go('/home'); continue }
    // A festival's morning opens on whoever's closest: pick each of them in turn until one has her five with her.
    if (await page.has('.ul-fair .ul-ask')) {
      const who = await page.eval("document.querySelectorAll('.ul-who button:not(.ul-stay)').length")
      for (let n = 1; n <= who && !await page.has('.ul-with-five'); n++) { await page.touch(`.ul-who button:nth-of-type(${n})`); await pause() }
      if (await page.has('.ul-with-five')) break
    }
    if (!await page.press(advance)) await pause()
  }
  if (!await page.has('.ul-with-five')) throw new Error(`No festival came round to take the team to. On the screen: ${await page.eval("document.body.innerText.slice(0, 200)")}`)
  await page.at('festival')
  await page.touch('.ul-with-five')
  await page.until('.fm-contest [data-do=start]')
  await page.at('party')
  // Seat the five as the screen suggests, cheer the first event, and start.
  await page.touch('.fm-contest [data-do=cheer]')
  await page.touch('.fm-contest [data-do=start]')
  await page.until('.fm-contest [data-do=done]')
  const won = await page.eval("document.querySelector('.fm-contest [role=status]').textContent")
  await page.touch('.fm-contest [data-do=done]')
  for (let i = 0; i < 50 && await page.has('.fm-contest'); i++) await pause()
  if (await page.has('.fm-contest')) throw new Error('The contest never let you go on to the stalls')
  console.log(`Contest: a festival with the team, five events seated, a cheer, and on to the stalls (${won})`)
}

// docs/night.md, "The regions", on a real pack: the train to the city of the team that's had its party chat, and one night in that
// city's own mirror from its trip, through its three streets to whoever holds its square. On paper, as CI's Chrome draws it.
async function mirror(page, street, pause, nights) {
  // One night a day, wherever you go down: the well's was tonight, so the train's tomorrow.
  const advance = '.ul-ticket, .ul-turn, .ul-done, .ul-door, .ul-after, .ul-stay, .ue-tap, .ue-choices button, .ue-earned, .ul-tier'
  // The well says so until the evening's over.
  const downTonight = async () => {
    await page.go('/night'); await page.until('.nw-well article')
    for (let i = 0; i < 20 && await page.has('.nw-well .ue-wait'); i++) await pause()
    return page.eval("document.querySelector('.nw-well article').textContent.includes('You’ve been down tonight')")
  }
  for (let day = 0; day < 6 && await downTonight(); day++) {
    await page.go('/home')
    await page.until('.ul-day, .ul-evening')
    for (let i = 0; i < 40; i++) if (!await page.press('.ul-early, ' + advance)) await pause()
  }
  if (await downTonight()) throw new Error('The evening never ended')
  await page.go('/city/station')
  await page.until('.cy [data-door]')
  // The platforms, one a city (`LINES` in packages/rules/world/house.ts): whichever has a train.
  const lines = await page.eval("[...document.querySelectorAll('[data-door^=line-]')].map((b) => b.dataset.door)")
  let found = false
  for (const line of lines) {
    await page.touch(`[data-door="${line}"]`)
    // The sheet says there's no train until it's read whether the line runs.
    for (let i = 0; i < 15 && !await page.has('[data-do=train]'); i++) await pause()
    if (await page.has('[data-do=train]')) { await page.touch('[data-do=train]'); found = true; break }
    await page.touch('.ue-sheet [data-main]')
  }
  if (!found) throw new Error('No line ran from the station')
  await page.until('.rd-arc')
  for (let i = 0; i < 40 && !await page.has('.rd-night [data-do=mirror]'); i++) await pause()
  if (!await page.has('.rd-night [data-do=mirror]')) throw new Error(`The trip had no way down by night: ${await page.has('.rd-night') ? await page.eval("document.querySelector('.rd-night').textContent") : 'no By night at all'}`)
  const city = await page.eval("location.pathname.split('/').pop()")
  await page.touch('.rd-night [data-do=mirror]')
  await page.until('.nw-out .nw-place')
  const region = await page.eval("document.querySelector('.nw-place').dataset.region")
  if (!region || region === 'well') throw new Error(`${city}'s mirror was the home crossing's`)
  if (!await page.has('.nw-paper')) { console.log('Mirror: the street is in 3D here, and only its paper version is walked. Run with CI=1 to play it.'); return }
  // Every name on the way is the pack's: none of them is the game's plain one.
  const named = await page.eval("document.querySelector('.nw-place h1').textContent")
  if (named === 'The first street') throw new Error(`${region}'s first street has no name from the pack`)
  await walk(page, street, region)
  await page.until('.rd-arc')
  console.log(`Mirror: a team's party chat on the pack, ${nights} nights at the well, the train, and a night in its city's own mirror (${region}) through three named streets to its square, and back on the trip`)
}

/** A night that's begun, on paper: every street's fights won, its lamp lit, on to the square, whoever holds it, and home. */
async function walk(page, street, region) {
  const win = (selector) => winOnPaper(page, selector, street, 8, `A fight in ${region} was never won`)
  for (let at = 0; at < 3; at++) {
    await page.until('.nw-list')
    while (await page.has('[data-paper^=meet-]')) await win('[data-paper^=meet-]')
    await page.touch('[data-paper=lamp]')
    await page.until('.nw-rest')
    await page.touch('[data-do=onward]')
  }
  await page.until('.nw-list')
  if (!await page.has('[data-paper=herald]')) throw new Error(`Nobody held ${region}'s square`)
  await win('[data-paper=herald]')
  await page.until('.nw-homeward')
  await page.touch('[data-do=goodnight]')
}

/** Nights at the well before a city's mirror, as somebody sensible spends a first week (the battle spec, "Growing"): a lantern
 * that hurries into a mirror far above it finds it much harder (HR24). On Stroll, which anybody may choose at the well. */
async function atTheWell(page, street, pause, nights) {
  const advance = '.ul-ticket, .ul-turn, .ul-done, .ul-door, .ul-after, .ul-stay, .ue-tap, .ue-choices button, .ue-earned, .ul-tier'
  for (let n = 0; n < nights; n++) {
    await page.go('/home')
    await page.until('.ul-day, .ul-evening')
    // Tomorrow evening: out of this one first, if it's evening now.
    for (let i = 0; i < 120 && await page.has('.ul-evening'); i++) if (!await page.press('.ul-early, ' + advance)) await pause()
    for (let i = 0; i < 160 && !await page.has('.ul-evening'); i++) if (!await page.press(advance)) await pause()
    if (!await page.has('.ul-evening')) throw new Error('The day never got to the evening')
    await page.go('/night')
    await page.until('[data-do=down]')
    await page.touch('[data-how=stroll]')
    await page.touch('[data-do=down]')
    await page.until('.nw-out')
    if (!await page.has('.nw-paper')) return false
    await walk(page, street, 'well')
    await page.until('.ul-day, .ul-evening')
  }
  return true
}

// docs/night.md. After the party chat the well opens: a night from the crossing through three streets and the square to the coven
// woman and home, with a camp and a lost thing brought home, and the next day it's given back. It's walked on paper, as CI's Chrome
// draws it; where the street is in 3D it says so and stops.
/** A person's minutes for a part of the run, at the kit's own pace (`checks.PACE`): every new line of words read once, and a moment
 * for each press, a longer one for a move in a fight. It counts the page's presses until it's stopped. */
function personClock(page) {
  const seen = new Set(), { touch, press } = page
  let seconds = 0
  const read = async () => {
    let words = 0
    for (const line of String(await page.eval('document.body.innerText')).split('\n').map((one) => one.trim()).filter(Boolean)) {
      if (seen.has(line)) continue
      seen.add(line); words += line.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length
    }
    return words
  }
  const counted = (act) => async (...args) => {
    const fighting = await page.has('.hw-fight'), did = await act.apply(page, args)
    if (did !== false) seconds += ((await read()) / checks.PACE.wordsAMinute) * 60 + (fighting ? checks.PACE.think : checks.PACE.press)
    return did
  }
  page.touch = counted(touch); page.press = counted(press)
  return { minutes: () => seconds / 60, stop: () => { page.touch = touch; page.press = press } }
}

async function night(page, fight, pause) {
  // Life's own way through a day: on to the next part, past a visit's end, a door, or a scene that's playing.
  const advance = '.ul-ticket, .ul-turn, .ul-done, .ul-door, .ul-after, .ul-stay, .ue-tap, .ue-choices button, .ue-earned, .ul-tier'
  // A fight that can't be won tonight is a night to go home from, as a player would, and down again tomorrow with tonight's
  // fights dealt anew (docs/night.md, "Losing"): never a roll that fails the check. Three nights at most.
  const LOST = 'A night’s fight was never won', win = (selector) => winOnPaper(page, selector, fight, 6, LOST)
  for (let nights = 1; ; nights++) {
    await page.go('/home')
    await page.until('.ul-day, .ul-evening')
    // After a night gone home from, tonight's over: an early night, and on to tomorrow evening.
    if (nights > 1) for (let i = 0; i < 120 && await page.has('.ul-evening'); i++) if (!await page.press('.ul-early, ' + advance)) await pause()
    for (let i = 0; i < 160 && !await page.has('.ul-evening'); i++) if (!await page.press(advance)) await pause()
    if (!await page.has('.ul-evening')) throw new Error('The day never got to the evening')
    await page.go('/night')
    await page.until('[data-do=down]')
    // Your glass, once, before the first night: the panes the lantern carries, chosen beside the workbench from the well's link
    // (docs/rpg/definition.md, HR18).
    if (nights === 1) {
      await page.touch('[data-do=glass]')
      await page.until('.ue-sheet')
      const unpicked = '.cy-glass [data-pane]:not(:disabled):not([aria-pressed=true])'
      for (let i = 0; i < 3 && await page.has(unpicked); i++) await page.touch(unpicked)
      if (await page.has('[data-do=hold]:not(:disabled)')) { await page.touch('[data-do=hold]'); await page.until('.ue-sheet [role=status]'); console.log('Glass: chosen before going down') }
      else console.log('Glass: none yet to choose')
      await page.go('/night')
      await page.until('[data-do=down]')
    }
    // The day's errands for tonight: the first street's lamp mended for good, and supper packed (docs/night.md, "The night's extras").
    if (await page.has('[data-mend="0"]:not(:disabled)')) await page.touch('[data-mend="0"]')
    if (await page.has('[data-do=pack]:not(:disabled)')) await page.touch('[data-do=pack]')
    await page.until('[data-do=pack]:disabled')
    await page.touch('[data-how=stroll]')
    await page.touch('[data-do=down]')
    await page.until('.nw-out')
    // In 3D the run can't walk the streets, so it goes home from the crossing as a person may, and the day goes on.
    if (!await page.has('.nw-paper')) {
      console.log('Night: the street is in 3D here, and only its paper version is walked. Run with CI=1 to play it.')
      await page.touch('.nw-purse [data-do=home]')
      await page.touch('.nw-ask .hw-on')
      await page.until('.nw-homeward')
      await page.touch('[data-do=goodnight]')
      await page.until('.ul-day, .ul-evening')
      return
    }
    try { await streets(); break } catch (error) {
      if (error?.message !== LOST || nights >= 3) throw error
      console.log(`Night: a fight not won on night ${nights}; the lantern goes home, and down again tomorrow`)
      await page.touch('.nw-purse [data-do=home]')
      await page.touch('.nw-ask .hw-on')
      await page.until('.nw-homeward')
      await page.touch('[data-do=goodnight]')
      await page.until('.ul-day, .ul-evening')
    }
  }
  async function streets() {
  // A night's length and each street's for a person (the battle spec, "A night"): measured, not set. The kit's clock counts only the
  // first ten minutes, so the night keeps its own, at the kit's pace.
  const clock = personClock(page), crossed = []
  try {
  for (let street = 0; street < 3; street++) {
    crossed.push(clock.minutes())
    await page.until('.nw-list')
    if (street === 0) await page.at('run')
    if (await page.has('[data-paper=find]')) await page.touch('[data-paper=find]')
    if (await page.has('[data-paper=glass]')) await page.touch('[data-paper=glass]')
    if (street === 0) {
      // The lamp mended by day is lit already, and supper's warm.
      if (!await page.eval("document.querySelector('[data-paper=lamp]').textContent.includes('Still lit')")) throw new Error('The lamp mended by day wasn’t lit')
      await page.touch('[data-do=eat]')
      await page.until('.nw-found')
    }
    if (street === 1) {
      // Round by the side door, past everybody, to the lamp.
      await page.touch('[data-paper=door-find]')
      await page.touch('[data-paper=door]')
      await page.until('.nw-rest')
      await page.touch('[data-do=onward]')
      continue
    }
    while (await page.has('[data-paper^=meet-]')) await win('[data-paper^=meet-]')
    await page.touch('[data-paper=lamp]')
    await page.until('.nw-rest')
    if (street === 0) {
      await page.touch('[data-do=camp]')
      await page.until('.nw-camp .nw-seats button')
      await page.at('party')
      await page.touch('.nw-camp .nw-seats button')
      await page.touch('.nw-camp .nw-goods button')
      await page.touch('[data-do=work]')
      await page.until('[data-do=onward]')
    }
    await page.touch('[data-do=onward]')
  }
  crossed.push(clock.minutes())
  await win('[data-paper=herald]')
  const tenths = (n) => Math.round(n * 10) / 10, streetsTook = crossed.slice(1).map((at, i) => tenths(at - crossed[i]))
  console.log(`Night: ${tenths(clock.minutes())} minutes for a person on paper, the heart's fight ${tenths(clock.minutes() - crossed[3])} of them; its streets ${streetsTook.join(', ')}`)
  } finally { clock.stop() }
  }
  await page.until('.nw-homeward')
  if (!await page.eval("document.querySelector('.nw-homeward').textContent.includes('home')")) throw new Error('Nothing was carried home')
  if (!await page.has('.nw-homeward [data-keepsake]')) throw new Error('She left no keepsake when she was freed')
  await page.touch('[data-do=goodnight]')
  await page.until('.ul-day, .ul-evening')
  // The next day, whoever carried it home gives it back. An early night gets there without anybody's evening.
  for (let i = 0; i < 120 && !await page.has('.fm-given'); i++) if (!await page.press('.ul-early, ' + advance)) await pause()
  if (!await page.has('.fm-given')) throw new Error('Nothing waited to be given back the next day')
  // One at a time, each by whoever carried it: a night gone home from carried its finds home too.
  for (let given = 0; given < 9 && await page.has('.fm-given'); given++) {
    await page.touch('.fm-given')
    await page.until('.nw-back [data-main]')
    await page.touch('.nw-back [data-main]')
    // Back to the day, whatever kind of day it is: an ordinary one or a festival.
    for (let i = 0; i < 50 && await page.has('.nw-back'); i++) await pause()
    if (await page.has('.nw-back')) throw new Error('It wasn’t given back')
    for (let i = 0; i < 10 && !await page.has('.fm-given'); i++) await pause()
  }
  if (await page.has('.fm-given')) throw new Error('Something was never given back')
  console.log('Night: a lamp mended and supper packed by day, the well, three streets with supper, camp and a side door, the square and a keepsake, home, and given back the next day')
  return true
}

// docs/night.md, "The road". The team's line runs now its party chat's had: the train from the station, the town's whole arc with its
// streets won by day and its op fought, the base fixed up, the team's evening there, and the train home. On paper, as for the night.
async function road(page, story, pause) {
  /** The mood a bout's in, and the answer it takes well: the Hollow's own table (`MOODS` in packages/rules/battle/elements.ts). */
  const ANSWER = { proud: 'cheeky', shy: 'kind', cross: 'plain', wistful: 'kind' }
  await page.go('/city/station')
  await page.tap(/^Go to Down the line/)
  await page.until('[data-do=train]')
  await page.at('travel')
  await page.touch('[data-do=train]')
  await page.until('.rd-arc')
  let bouts = 0, fights = 0, carried = 0
  for (let i = 0; i < 800; i++) {
    if (await page.has('.rd-bout [data-do=done]')) { bouts++; await page.touch('.rd-bout [data-do=done]'); continue }
    if (await page.has('.rd-bout [data-do=again]')) { await page.touch('.rd-bout [data-do=again]'); continue }
    if (await page.has('.rd-bout [data-mood]')) {
      const mood = await page.eval("document.querySelector('.rd-bout [data-mood]').dataset.mood")
      if (!await page.has('.rd-answers')) await page.touch('.rd-five button:not(:disabled)')
      await page.touch(`.rd-answers [data-answer=${ANSWER[mood]}]`)
      continue
    }
    // The op (docs/op.md): carry the lantern to your team first, hold that front, and it carries you back to the Leaders.
    if (await page.has('.hw-fronts[data-at="0"]') && !await page.eval("document.querySelector('.hw-fronts > span:nth-of-type(2)').textContent.includes('Held')")) {
      await page.at('siege')
      await page.until('.hw-fronts [data-do=carry]:not(:disabled)')
      await page.touch('.hw-fronts [data-do=carry]')
      await page.until('.hw-fronts[data-at="1"]')
      carried++
      continue
    }
    if (await page.has('.hw-fight')) { fights++; await story(page); continue }
    if (await page.has('.rd-arc')) {
      if (await page.press('.rd-trip [data-chapter]:not(:disabled)')) { await pause(); continue }
      if (await page.press('.rd-trip [data-job]:not(:disabled)')) { await pause(); continue }
      if (await page.has('.rd-base') && await page.has('.rd-evening i')) break
    }
    if (!await page.press('.ue-choices button, .ue-earned, .ul-tier, .ue-tap')) await pause()
  }
  const done = await page.eval("document.querySelectorAll('.rd-arc li[data-done]').length")
  if (done !== 5) throw new Error(`The town’s arc stopped at ${done} of 5`)
  if (bouts !== 4) throw new Error(`The streets were won in ${bouts} bouts, not 4`)
  if (fights < 3) throw new Error('The op was never fought')
  if (!carried) throw new Error('The op was fought on one front')
  if (!await page.eval("document.querySelector('.rd-base p').textContent.includes('business')")) throw new Error('The base was never fixed up')
  // docs/night.md, "The regions": by night, the town's own mirror, from its trip. Down into its first street, home again, and
  // back on the trip.
  await page.touch('.rd-night [data-do=mirror]')
  await page.until('.nw-out .nw-place')
  const region = await page.eval("document.querySelector('.nw-place').dataset.region")
  if (!region || region === 'well') throw new Error('The town’s mirror was the home crossing’s')
  await page.touch('.nw-purse [data-do=home]')
  await page.touch('.nw-ask .hw-on')
  await page.until('.nw-homeward')
  await page.touch('[data-do=goodnight]')
  await page.until('.rd-arc')
  if (!await page.has('.rd-night [role=status]')) throw new Error('The town’s mirror opened twice in a night')
  await page.touch('[data-do=station]')
  await page.until('.cy')
  console.log(`Road: the train, arrive, two streets won by day, the op on two fronts, the base fixed up, an evening there, a night in its mirror (${region}), and home`)
  return true
}

// docs/night.md, "A city's arc": Act IV's node, the two who rule the dark in the town, on its trip once the pair's home. The train
// back, the node's chapter played through its fight, and home.
async function node(page, story, pause) {
  await page.go('/city/station')
  await page.tap(/^Go to Down the line/)
  await page.until('[data-do=train]')
  await page.touch('[data-do=train]')
  await page.until('.rd-arc')
  for (let i = 0; i < 20 && !await page.has('.rd-trip [data-chapter=node]:not(:disabled)'); i++) await pause()
  if (!await page.has('.rd-trip [data-chapter=node]:not(:disabled)')) throw new Error(`The town’s node never opened: ${await page.eval("document.querySelector('.rd-arc')?.textContent.replace(/\\s+/g, ' ').slice(0, 200)")}`)
  await page.touch('.rd-trip [data-chapter=node]')
  let fights = 0
  for (let i = 0; i < 400; i++) {
    if (await page.has('.hw-fight')) { fights++; await story(page); continue }
    if (await page.has('.rd-arc') && !await page.has('.rd-trip [data-chapter=node]')) break
    if (!await page.press('.ue-choices button, .ue-earned, .ul-tier, .ue-tap')) await pause()
  }
  if (!fights) throw new Error('The town’s node was never fought')
  if (await page.has('.rd-trip [data-chapter=node]')) throw new Error('The town’s node was never done')
  await page.touch('[data-do=station]')
  await page.until('.cy')
  console.log(`Node: the train back, the town's node fought (${fights} fight${fights === 1 ? '' : 's'}), and home`)
  return true
}

// docs/city.md, "How the place is checked": the city run as a person runs it, by thumb. Days at the desk, answering its matter, the
// dial turned to save, the gardens set up and gathered, a lot bought at the market, the council heard on its day, a ribbon cut at the
// desk and another in the street; then the app closed and opened with all of it still there; a trade run from the platform whose line
// runs; and an evening's shift with her.
async function city(page, pause, rode) {
  // Life's way through a day, a festival's stalls and dusk among it (as check-week.mjs plays them), and on from a contest's result,
  // which shows again once the app's been opened anew.
  const advance = '.ul-early, .ul-ticket, .ul-turn, .ul-done, .ul-door, .ul-after, .ul-stay, .ul-evening .ul-main, .fm-contest [data-do=done], .ul-booths button:not(:disabled), .ul-told-here button, .ul-picks button, .ul-at-dusk .ul-main, .ue-tap, .ue-choices button, .ue-earned, .ul-tier'
  const home = async () => { if (await page.has('.rd-trip [data-do=station]')) { await page.touch('.rd-trip [data-do=station]'); await pause() } await page.go('/home') }
  /** The desk, on the next part of a day that has one: never the evening and never a festival. */
  const desk = async () => {
    for (let i = 0; i < 60; i++) {
      await page.go('/life/desk')
      for (let j = 0; j < 4 && !await page.has('.fm-desk'); j++) await pause()
      if (await page.has('.fm-desk')) return
      // Play on through the day on the page you're on (a festival's dusk is the screen's own, and gone if the app's opened anew),
      // until an ordinary part of a day comes round.
      await home()
      for (let j = 0; j < 60 && !(await page.has('.ul-day') && !await page.has('.ul-fair, .ul-evening')); j++) if (!await page.press(advance)) await pause()
    }
    throw new Error(`The desk never opened. At ${await page.eval('location.pathname')}: ${await page.eval("document.body.innerText.replace(/\\s+/g, ' ').slice(0, 300)")} · buttons: ${await page.eval("[...document.querySelectorAll('button')].map((b) => (b.className || '-') + (b.disabled ? '(off)' : '')).slice(0, 20).join(' ')")}`)
  }
  /** On to tomorrow: the evening, an early night, and the morning. */
  const tomorrow = async () => {
    await home()
    for (let i = 0; i < 160 && !await page.has('.ul-evening'); i++) if (!await page.press(advance)) await pause()
    for (let i = 0; i < 120 && await page.has('.ul-evening'); i++) if (!await page.press('.ul-early, ' + advance)) await pause()
  }
  const have = (store) => page.eval(`Number([...document.querySelectorAll('.fm-upkeep li')].find((li) => li.querySelector('span')?.textContent === '${store}')?.querySelector('b')?.textContent ?? NaN)`)
  // Home, where the city you walk begins (`/city`, docs/world.md): the atlas's hub.
  await home()
  await page.go('/city')
  await page.until('.cy [data-ready]')
  await page.at('hub')
  const did = { answered: 0, dial: false, gardens: false, bought: false, gathered: false, council: false, ribbon: false, street: false }
  for (let day = 0; day < 40 && !(did.gathered && did.council && did.ribbon && did.street && did.bought); day++) {
    await desk()
    if (await page.press('.fm-desk [data-do=answer-0]')) did.answered++
    if (!did.dial) {
      await page.touch('[data-dial=lean]')
      if (!await page.has('[data-dial=lean][aria-pressed=true]')) throw new Error('The dial didn’t turn')
      did.dial = true
    }
    // A ribbon ready: the first cut at the desk, the next in its quarter's street.
    const ready = await page.eval("[...document.querySelectorAll('.fm-hand li')].filter((li) => li.querySelector('[data-do=ribbon]')).map((li) => li.dataset.quarter)")
    if (ready.length && !did.ribbon) {
      await page.touch('.fm-hand [data-do=ribbon]')
      if (await page.has('.fm-desk [role=alert]')) console.log(`City: the ribbon waited: ${await page.eval("document.querySelector('.fm-desk [role=alert]').textContent")}`)
      else did.ribbon = true
    } else if (ready.length && !did.street) {
      await page.go(`/city/${ready[0]}`)
      await page.until('.fm-street [data-do=ribbon]')
      await page.at('place')
      await page.touch('.fm-street [data-do=ribbon]')
      for (let i = 0; i < 10 && await page.has('.fm-street [data-do=ribbon]'); i++) await pause()
      if (await page.has('.fm-street [role=alert]')) console.log(`City: the street’s ribbon waited: ${await page.eval("document.querySelector('.fm-street [role=alert]').textContent")}`)
      else if (await page.has('.fm-street [data-do=ribbon]')) throw new Error('The street’s ribbon was never cut')
      else did.street = true
      await desk()
    }
    if (!did.gardens && await page.has('[data-do=gardens]')) {
      await page.touch('[data-do=gardens]')
      if (await page.has('[data-do=gardens]')) throw new Error('The gardens were never set up')
      did.gardens = true
    }
    if (did.gardens && await page.has('[data-do=gather]:not(:disabled)')) { await page.touch('[data-do=gather]'); did.gathered = true }
    if (!did.bought && did.ribbon) {
      const before = await have('Lamp fuel')
      await page.touch('[data-do=buy-fuel]')
      if (await page.has('.fm-upkeep [role=alert]')) console.log(`City: the market waited: ${await page.eval("document.querySelector('.fm-upkeep [role=alert]').textContent")}`)
      else if (await have('Lamp fuel') <= before) throw new Error('The market’s lot never came')
      else did.bought = true
    }
    if (await page.has('.fm-council [data-do=sit]')) {
      await page.press('.fm-council [data-do=lean]')
      await page.touch('.fm-council [data-do=sit]')
      for (let i = 0; i < 10 && await page.has('.fm-council'); i++) await pause()
      if (await page.has('.fm-council')) throw new Error('The council never sat')
      did.council = true
    }
    await tomorrow()
  }
  const missed = Object.entries(did).filter(([, done]) => !done).map(([what]) => what)
  if (missed.length) throw new Error(`The city wasn’t run: ${missed.join(', ')} never happened`)
  // Closed and opened: the dial and the gardens are still the save's.
  await desk()
  await page.eval('location.reload()')
  await desk()
  if (!await page.has('[data-dial=lean][aria-pressed=true]')) throw new Error('The dial was forgotten')
  if (await page.has('[data-do=gardens]')) throw new Error('The gardens were forgotten')
  // A trade run from the platform whose line runs (docs/city.md, "Gathering").
  if (rode) {
    await page.go('/city/station')
    await page.tap(/^Go to Down the line/)
    await page.until('[data-do=trade], .ue-sheet [role=status]')
    if (await page.has('[data-do=trade]')) await page.touch('[data-do=trade]')
    await page.until('.ue-sheet [role=status]')
    if (!await page.eval("document.querySelector('.ue-sheet [role=status]').textContent.includes('trade run')")) throw new Error('The trade run never left')
    await page.touch('.ue-sheet [data-main]')
  }
  // An evening with nothing planned: a shift together in the market, and supper after.
  await home()
  for (let i = 0; i < 160 && !await page.has('.ul-evening'); i++) if (!await page.press('.ul-ticket, .ul-turn, .ul-done, .ul-door, .ul-after, .ul-stay, .ue-tap, .ue-choices button, .ue-earned, .ul-tier')) await pause()
  await page.go('/city/market')
  await page.until('.fm-street [data-do=shift]')
  await page.at('place')
  await page.touch('.fm-street [data-do=shift]')
  for (let i = 0; i < 10 && await page.has('.fm-street [data-do=shift]'); i++) await pause()
  if (await page.has('.fm-street [data-do=shift]')) throw new Error(`The shift was never worked: ${await page.eval("document.querySelector('.fm-street [role=alert]')?.textContent ?? 'no reason given'")}`)
  console.log(`City: ${did.answered} days at the desk answered, the dial turned, the gardens set up and gathered, a lot bought, the council heard, a ribbon cut at the desk and one in the street, all still there after closing${rode ? ', a trade run sent' : ''}, and a shift worked together`)
}
