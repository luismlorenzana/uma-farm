// docs/life.md. A second walk in a separate profile. Only this test build sees the invented week.
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import { findChrome, openGame } from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/week')
const fixture = {
  name: 'a-week', enforce: 'pre',
  resolveId: (id, from) => id === './opening' && from?.endsWith('/src/Game.tsx') ? resolve(web, 'scripts/week-pack.ts') : undefined,
}
export async function week() {
  if (!findChrome() && !process.env.CI) throw new Error('The week needs Chrome')
  Object.assign(process.env, { VITE_FIREBASE_API_KEY: 'check', VITE_FIREBASE_AUTH_DOMAIN: 'check.invalid', VITE_FIREBASE_PROJECT_ID: 'check', VITE_FIREBASE_APP_ID: 'check' })
  await build({ root: web, logLevel: 'warn', plugins: [fixture], build: { outDir: dist, emptyOutDir: true } })
  const game = await openGame({ dist, threeD: false, still: true }), p = game.page
  const press = async (what) => {
    await p.until(what)
    if (!await p.press(what)) throw new Error('Missed ' + what)
    await sleep(180)
  }
  const read = async (until) => {
    for (let n = 0; n < 110; n++) {
      if (await p.has(until)) return
      if (!await p.press('.ue-choices button, .ue-tap, .ue-earned, .ul-tier, .ul-after, .ul-done, .ul-door, .ul-main[data-go], .ul-turn')) await sleep(150)
    }
    throw new Error('Never got to ' + until)
  }
  try {
    await game.size('small')
    await p.go('/')
    await p.tap(/^New game/)
    await p.until('input')
    await p.type('Pip')
    await p.tap(/^That[’']s me/)
    if (await p.until('.ue-scene', '.ue-cards button') === '.ue-cards button') await press('.ue-cards button')
    await read('.ul-page')
    await p.tap(/^Close$/)
    for (let day = 1; day <= 7; day++) {
      if (day === 5) await p.go('/home')
      await read('.ul-day, .ul-fair')
      const fair = await p.has('.ul-fair')
      if (fair !== (day === 6)) throw new Error('Festival on the wrong day')
      if (!fair) {
        if (day === 1) await press('.cy-tools button:last-child')
        else await p.tap(/^Desk/)
      } else await p.go('/life/desk')
      await press('.fm-desk article button:nth-of-type(1)')
      await p.until('.fm-desk [role=status]')
      await press('.fm-desk header button')
      if (fair) {
        await press('.ul-ask .ul-main')
        for (let i = 0; i < 3; i++) await press('.fm-pegs button[data-main]')
        await press('.fm-throw article > button')
        await press('.ul-booths button:not(:disabled)')
        await press('.ul-told-here button')
        await press('.ul-picks button')
        await press('.ul-at-dusk .ul-main')
      } else {
        if (day === 1 || day === 5) {
          await press('.cy-flat .cy-her')
          await press('.ul-ways button')
          await read('.ul-day:not(:has(.ul-visit))')
        }
        await press('.ul-day[data-part=first] .ul-ticket')
        await press('.ul-day[data-part=second] .ul-ticket')
        if (day === 2) await press('.ul-many .ul-main')
        else if (day === 4) {
          await press('.ul-kinds button')
          await press('.ul-card:not(.ul-many) .ul-main')
          await read('.ul-play')
          await p.tap('Watch it instead')
          await read('.ul-door, .ul-day')
        } else await press('.ul-early')
      }
      await read('.ul-day, .ul-fair')
      if (day === 4) {
        await p.go('/journal')
        await p.until('.ue-journal button b')
        for (let n = 0; n < 25 && !await p.eval("document.querySelector('.ue-journal button b').innerText === 'Good morning'"); n++) await sleep(100)
        if (!await p.eval("document.querySelector('.ue-journal button b').innerText === 'Good morning'")) throw new Error('Lost the morning scene')
      }
      console.log('Day', day, 'finished')
    }
    if (game.trouble.length) throw new Error('The week raised ' + game.trouble.length + ' browser errors')
  } catch (e) {
    console.error(await p.eval("Array.from(document.querySelectorAll('button')).map(b => b.className).slice(0,24)"))
    throw e
  } finally { await game.close() }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await week()
