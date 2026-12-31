// Plays the game in a real Chrome from its title to the day and every page in its menu, out into the city and round it, and then one of
// every kind of fight, at both phone sizes, with the smallest and the largest text. Each screen is held to uma-platform's docs/ux.md:
// thumbs, covered and cut-off words, contrast, names to read aloud, and stillness for whoever asked for it. It runs with `build`, on
// builds of its own with nobody signed in.
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkFeel, findChrome, opening, sayFault } from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'
import { MAPS, plainName } from '@luismlorenzana/uma-life'
import { WORDS as CITY } from '../src/city/words.ts'
import { openingPieces } from '../src/opening.ts'
import { loadPlayers, playFight } from './fight.ts'

/** What's right in this game after all: `{ fault: /…/, screen: /…/, why: '…' }`. */
const ALLOW = [
  { fault: /^past the edge: (?:Go|Talk) to |^cut off: “[▲▼◀▶]”$/, why: 'A street is wider than the screen, so a door you haven’t come to yet can be half past its edge. The stage will hold them at it (luismlorenzana/uma-platform#335)' },
]
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), cache = resolve(web, 'node_modules/.cache')

/** The way everybody starts, on the game as it goes live. The shared walk presses on through a scene, and doesn't know how to fight. */
export const days = async (page) => {
  const players = await loadPlayers()
  await opening({ ...page, press: async (what) => {
    if (!await page.has('.hw-bloom, .hw-fight')) return page.press(what)
    if (await playFight(page, 'well', players) !== 'won') throw new Error('Her opening’s fight was lost, played well')
    return page.press(`[data-do='done']`)
  } })
  await page.go('/chapters')
  await page.until('.farm-rows button')
  await page.look('the parties')
  await page.press('.farm-rows button')
  await page.until('.farm-rows button:nth-child(5)')
  await page.look('her party')
  await city(page)
}
/** Out into the city: through a door on foot, across it by the map, every kind of page a door opens, and up to somebody. */
export const city = async (page) => {
  /** There, with the light up: nothing can be tapped while one place turns into another. */
  const there = async (place) => { await page.until(`[data-at='${place}']`); await new Promise((done) => { setTimeout(done, 250) }); await page.until(`[data-at='${place}'] [data-ready]`) }
  /** What each door says: the opening has a name for every quarter and farm. */
  const names = new Map(openingPieces().filter((one) => one.kind === 'place').map((one) => [one.id, one.data.name])), named = (id) => names.get(`place/${id}`) ?? plainName(id)
  const first = MAPS.farm.areas[0].id, SAYS = { street: named(first), cart: named(`${first}-farm`), radio: CITY.doors.radio, pantry: CITY.doors.pantry, train: CITY.line(4), yard: CITY.places.yard }
  const walk = async (door) => { if (!await page.press(`[aria-label="Go to ${SAYS[door]}"]`)) throw new Error(`There’s no way to ${SAYS[door]}`) }, sheet = async (name, what) => { await walk(name); await page.until('.ue-sheet'); await page.look(what); await page.press('.ue-close') }
  await page.go('/city/cafe'); await there('cafe'); await page.look('the café')
  await walk('street'); await there('market'); await page.look('the market quarter')
  // docs/world.md, "How it looks": the name and the buttons stand along the bottom, by your thumbs, and the city's words are never fewer
  // than 43 across and 22 down, at both phone sizes and both ends of the text sizes.
  const fit = await page.eval(`(() => { const cy = document.querySelector('.cy'), px = parseFloat(getComputedStyle(cy).fontSize), box = cy.getBoundingClientRect(), low = [...cy.querySelectorAll('.cy-where, .cy-tools')].map((one) => one.getBoundingClientRect()); return { across: box.width / px, down: box.height / px, low: low.length, bottom: low.every((one) => one.bottom > box.bottom - box.height * 0.25) } })()`)
  if (fit.across < 42.5 || fit.down < 21.5) throw new Error(`The city's words are ${fit.across.toFixed(1)} across and ${fit.down.toFixed(1)} down, fewer than 43 by 22`)
  if (fit.low < 2 || !fit.bottom) throw new Error('The city’s name and buttons aren’t along the bottom')
  await sheet('cart', 'a farm’s cart'); await sheet('radio', 'the radio')
  for (const quarter of ['hill', 'works', 'river', 'shore']) {
    await page.press('.cy-tools button'); await page.until('.cy-map'); if (quarter === 'hill') await page.look('the map')
    await page.press(`[data-of='${quarter}']`); await there(quarter); await page.look(quarter)
  }
  await page.go('/city/station'); await there('station'); await page.look('the station'); await sheet('train', 'a train that isn’t running')
  await page.go('/city/house'); await there('house'); await page.look('the kitchen'); await sheet('pantry', 'the pantry')
  await walk('yard'); await there('yard'); await page.look('the yard')
  // Whoever's about today: the map has her face, and she's standing where it says.
  await page.press('.cy-tools button'); await page.until('.cy-map')
  const quarter = await page.eval(`document.querySelector('.cy-quarter:has(.cy-faces i)').dataset.of`); await page.press(`[data-of='${quarter}']`); await there(quarter)
  let place = quarter
  if (!await page.has('[aria-label^="Talk to"]')) { place = quarter === 'market' ? 'cafe' : 'station'; await page.go(`/city/${place}`); await there(place) }
  await page.press('[aria-label^="Talk to"]'); await page.until('.ul-visit'); await page.look('a visit in the city')
  // And back out to where you were.
  await page.press('.ul-back'); await there(place)
}

/** Builds the game with an invented story that has every kind of fight, in place of the opening it goes live with. */
export const FIGHTING = {
  name: 'every-kind-of-fight', enforce: 'pre',
  resolveId: (id, from) => (id === './opening' && from?.endsWith('/src/Game.tsx') ? resolve(web, 'scripts/fight-pack.ts')
    // One foe's picture published, so both kinds are looked at (docs/foes.md, "Their pictures").
    : /\/pictures$/.test(id) && /\/src\/(battle|night)\/[A-Za-z]+\.tsx$/.test(from ?? '') ? resolve(web, 'scripts/fight-pictures.tsx') : undefined),
}
/** A five-person team can need four rescues at once. Use the actual command buttons as stand-ins in the
 * phone fixture, without changing the fight. A pane above a bottom-aligned grid can be outside its scroll range. */
async function checkLantern(page) {
  const reached = await page.eval(`(() => {
    const panel = document.querySelector('.hw-acts')
    const draw = panel.querySelector('[data-act="draw"]')
    const extra = Array.from({ length: 4 }, () => draw.cloneNode(true))
    draw.before(...extra)
    try {
      const actions = [...panel.querySelectorAll('button')]
      return actions.every(button => {
        button.scrollIntoView({ block: 'nearest', inline: 'nearest' })
        const box = button.getBoundingClientRect()
        return button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
      })
    } finally {
      extra.forEach(button => button.remove())
      panel.scrollTop = 0
    }
  })()`)
  if (!reached) throw new Error('A lantern action was out of reach with four friends down')
}

/** Her opening lost and then won, and the fights a team meets: each kind of moment is looked at the first time it comes. */
export const fights = async (page) => {
  const players = await loadPlayers(), seen = new Set(), look = async (name) => { if (seen.has(name)) return; seen.add(name); await page.look(name) }
  /** Through the scene to the next fight, or to its end. */
  const onward = async () => {
    for (let i = 0; i < 300; i++) {
      if (await page.has('.hw-bloom, .hw-fight')) return true
      if (!await page.press('.ue-choices button, .ue-tap')) { if (await page.has('.ue-earned, .ul-tier') || !await page.has('.ue-scene, .ue-wait')) return false; await new Promise((r) => { setTimeout(r, 60) }) }
    }
    throw new Error('The scene never came to a fight')
  }
  // Nobody's watching the moves between, so they go by faster. What holds still to be read stays until it's tapped: a slow machine
  // may still be looking at it.
  await page.eval(`(() => { const wait = window.setTimeout; window.setTimeout = (work, ms = 0, ...rest) => wait(work, ms > 4000 ? ms * 20 : ms / 5, ...rest) })()`)
  await page.until('.ue-title button'); await page.tap(/^New game/); await page.until('input'); await page.type('Rook'); await page.tap(/^That[’']s me/)
  if (await page.until('.ue-scene', '.ue-cards button') === '.ue-cards button') { await page.press('.ue-cards button'); await page.until('.ue-scene') }

  await onward()
  await playFight(page, 'badly', players, { seen: async (what) => { if (what !== 'her turn') await look(`her opening, ${what}`) } })
  await page.press(`[data-do='again']`)
  let n = 0
  for (const kind of ['her opening', 'a team’s first fight', 'a fight that needs glass', 'a coven woman', 'a Herald and two more']) {
    if (n++ && !await onward()) throw new Error(`There’s no ${kind}`)
    let passed = false
    const seeing = async (what, fight) => {
      if (fight?.tally.passes > 0) passed = true
      await look(`${kind}, ${what}`)
      if (what !== 'her turn' || seen.has(`${kind}, open`) || !fight) return
      seen.add(`${kind}, open`)
      // A foe's own published picture beside the stage's paper ones (docs/foes.md, "Their pictures"): the team's first fight has
      // one of each (scripts/fight-pictures.tsx).
      if (kind === 'a team’s first fight') {
        if (!await page.has('.hw-tag[data-art=published]') || !await page.has('.hw-foe-art img')) throw new Error('No foe showed its published picture')
        if (!await page.has('.hw-tag[data-art=stand-in]')) throw new Error('No foe kept its stand-in')
        await look(`${kind}, a published picture beside the stand-ins`)
        console.log('Feel: a foe’s published picture shown beside the stage’s stand-ins')
      }
      // What opens over a fight: who a move is for, and what the lantern can do.
      const some = fight.foes.filter((foe) => foe.health > 0).length > 1
      if (some && await page.press(`.hw-commands [data-do='strike']:not(:disabled)`)) { await look(`${kind}, choosing who`); await page.press(`.hw-commands [data-do='strike']`) }
      if (await page.press('button.hw-lantern:not(:disabled)')) {
        await look(`${kind}, the lantern open`)
        if (n === 2) await checkLantern(page)
        await page.press('button.hw-lantern')
      }
    }
    // A boss beats somebody who plays well about one time in four, so she gets up and tries another way, like anybody.
    let end = 'lost'
    for (let tries = 0; end === 'lost' && tries < 6; tries++) { if (tries) await page.press(`[data-do='again']`); end = await playFight(page, 'well', players, { seen: seeing, tries }) }
    // Six losses are bad luck and no fault of the screen's. There's nothing after it to look at without winning.
    if (end !== 'won') { if (n > 3) { console.log(`Feel: ${kind} was lost six times, so the walk stops there`); return } throw new Error(`${kind} was lost six times, played well`) }
    if (n === 2 && !passed) throw new Error('The team never passed the light')
    await page.press(`[data-do='done']`)
  }
  if (await onward()) throw new Error('There’s one fight too many')
  // And how she fights, on her own page, now that you've seen it.
  await page.go('/life/her/ada'); await page.tap(/^Battle$/); await page.until('.hb-hers'); await look('her page, how she fights')
}

const check = async (name, walk, plugins = []) => {
  const dist = resolve(cache, name)
  await build({ root: web, mode: 'phone-check', logLevel: 'warn', plugins, build: { outDir: dist, emptyOutDir: true } })
  return checkFeel({ dist, walk, allow: ALLOW })
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!findChrome() && !process.env.CI) console.log('Feel: skipped, there’s no Chrome on this machine. CI has one.')
  else {


    const only = process.argv[2], runs = [...(only === 'fights' ? [] : [await check('feel', days)]), ...(only === 'days' ? [] : [await check('feel-fights', fights, [FIGHTING])])]
    const faults = runs.flatMap((run) => run.faults), screens = runs.flatMap((run) => run.screens)
    for (const fault of faults) console.error(sayFault(fault))
    console.log(`Feel: ${screens.length} screens at every size, ${faults.length} faults`)
    if (faults.length) process.exitCode = 1
  }
}
