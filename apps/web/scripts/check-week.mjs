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
const married = {
  ...fixture, name: 'the-house',
  transform(code, id) {
    if (id.endsWith('/src/settings.ts')) return code.replace("import('./days/projects').then((m) => m.farmLife)", "import('../scripts/week-pack').then((m) => m.household)")
  },
}
export async function week({ home = false } = {}) {
  if (!findChrome() && !process.env.CI) throw new Error('The week needs Chrome')
  Object.assign(process.env, { VITE_FIREBASE_API_KEY: 'check', VITE_FIREBASE_AUTH_DOMAIN: 'check.invalid', VITE_FIREBASE_PROJECT_ID: 'check', VITE_FIREBASE_APP_ID: 'check' })
  await build({ root: web, logLevel: 'warn', plugins: [home ? married : fixture], build: { outDir: dist, emptyOutDir: true } })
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
    await read(home ? '.ul-day' : '.ul-page')
    if (!home) {
      await p.tap(/^Close$/)
      await p.until('.ul-week header p span')
      if (await p.eval("document.querySelector('.ul-week header p span').textContent") !== '◇ 320') throw new Error('The first week missed the pack year')
      await press('.ul-back')
      await p.until('.ul-day')
      // A real touch folds the list on pointer-down. The person must still be under it on release.
      await p.until('.ul-today')
      await p.until('.cy-flat .ul-person')
      const [x, y] = await p.eval(`(() => {
        const button = document.querySelector('.cy-flat .ul-person')
        button.scrollIntoView({ block: 'nearest' })
        const { left, top, width, height } = button.getBoundingClientRect()
        return [left + width / 2, top + height / 2]
      })()`)
      await game.touch(x, y)
      await p.until('.ul-visit .ul-ways button')
      await press('.ul-visit .ul-back')
      await p.until('.ul-day:not(:has(.ul-visit))')
    }
    if (home) {
      await together(p, read, press)
      if (game.trouble.length) throw new Error('Browser errors at home')
      return
    }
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
          await press('.ul-ways:not([data-one]) button')
          // Let the new location render without tapping through the result.
          await p.until('.ul-visit[data-done] .ul-after')
          await sleep(500)
          if (!await p.has('.ul-visit[data-done] .ul-after')) throw new Error('Walking closed the visit result')
          await press('.ul-after')
          await p.until('.ul-day:not(:has(.ul-visit))')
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
if (process.argv[1] === fileURLToPath(import.meta.url)) await week({ home: process.argv.includes('--home') })

async function together(p, read, press) {
  const date = async () => {
    await read('.ul-day')
    await press('.ul-day[data-part=first] .ul-ticket')
    await press('.ul-day[data-part=second] .ul-ticket')
    await p.until('.ul-card:not(.ul-many) .ul-main')
    if (await p.has('.ul-kinds button')) await press('.ul-kinds button')
    await press('.ul-card:not(.ul-many) .ul-main')
    await read('.ul-play')
    await p.tap('Watch it instead')
    await read('.ul-day, .ul-ask')
  }
  const marry = async id => {
    await p.go('/house/' + id)
    await read('.fm-plan')
    await press('.fm-pegs button')
    await p.go('/home')
    await p.until('.ul-day')
    await p.go('/house')
    await press('.fm-wed')
    await read('.fm-house')
    await press('.fm-end')
    await read('.ul-day')
  }
  for (let day = 1; day < 6; day++) {
    await date()
    console.log('Date', day)
  }
  await press('.ul-ask .ul-main')
  await press('.fm-throw article > button')
  await press('.ul-booths button:not(:disabled)')
  await press('.ul-told-here button')
  await press('.ul-picks button')
  await press('.ul-at-dusk .ul-main')
  await read('.ul-day')
  await marry('sample-heroine')
  for (let day = 1; day <= 7; day++) {
    await date()
    if (day === 3) await marry('sample-neighbour-1')
    console.log('Married day', day)
  }
  await p.go('/house')
  await p.until('.fm-house article:nth-of-type(2)')
  if (await p.eval("document.querySelectorAll('.fm-end,.fm-wed,.fm-ask').length")) throw new Error('A road reset')
  await press('.fm-house article button')
  await p.until('.ue-scene, .ue-replay')
  console.log('Two keys and a replay')
}
