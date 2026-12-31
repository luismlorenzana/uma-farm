// docs/life.md. A second walk in a separate profile. Only this test build sees the invented week. With `record`, the married week
// keeps the atlas's picture of a date (`date.webp`), at its splash, beside the playthrough's (check-play.mjs, `ATLAS`).
import { writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import { findChrome, openGame } from '@luismlorenzana/uma-kit/checks'
import { DATE_LOOKS } from '@luismlorenzana/uma-engine'
import { build } from 'vite'

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/week')
const fixture = {
  name: 'a-week', enforce: 'pre',
  resolveId: (id, from) => id === './opening' && from?.endsWith('/src/Game.tsx') ? resolve(web, 'scripts/week-pack.ts') : undefined,
}
const married = {
  ...fixture, name: 'the-house',
  transform(code, id) {
    if (!id.endsWith('/src/settings.ts')) return
    return code.replace("import('./days/projects').then((m) => m.farmLife)", "import('../scripts/week-pack').then((m) => m.household)")
      .replace('art: [createStandIns', "art: [(await import('../scripts/week-pack')).dateLayer, createStandIns")
  },
}
export async function week({ home = false, record = undefined } = {}) {
  if (!findChrome() && !process.env.CI) throw new Error('The week needs Chrome')

  await build({ root: web, mode: 'phone-check', logLevel: 'warn', plugins: [home ? married : fixture], build: { outDir: dist, emptyOutDir: true } })
  const game = await openGame({ dist, threeD: false, still: true }), p = game.page
  const press = async (what) => {
    await p.until(what)
    if (!await p.press(what)) throw new Error('Missed ' + what)
    await sleep(180)
  }
  const read = async (until) => {
    for (let n = 0; n < 110; n++) {
      if (await p.has(until)) return
      if (!await p.press((until.includes('.ue-choices') ? '' : '.ue-choices button, ') + '.ue-tap, .ue-earned, .ul-tier, .ul-after, .ul-done, .ul-door, .ul-main[data-go], .ul-turn')) await sleep(150)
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
      await together(game, p, read, press, record)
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
          await press('.ul-kinds button:enabled')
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

async function together(game, p, read, press, record) {
  // Inspect only this offline profile. The number identifies the scene even when two activities have the same splash.
  const savedDate = async () => p.eval(`new Promise((done, fail) => {
    const open = indexedDB.open('uma-farm-v1')
    open.onerror = () => fail(open.error)
    open.onsuccess = () => {
      const rows = open.result.transaction('saves').objectStore('saves').getAll()
      rows.onerror = () => fail(rows.error)
      rows.onsuccess = () => {
        open.result.close()
        const latest = rows.result.map(row => row.save ?? row).sort((a, b) => b.savedAt - a.savedAt)[0]
        const life = latest.state.life
        const evening = life.evening
        done({ day: life.day, night: life.bonds['sample-heroine'].night, n: evening?.date, look: evening?.dateLook, solo: evening?.with?.length === 1 && evening.with[0] === 'sample-heroine',
          count: life.bonds['sample-heroine'].dates })
      }
    }
  })`)
  const checkLook = async (selector, look) => {
    await p.until(selector + ' img:not([data-old])')
    const shown = await p.eval(`document.querySelector('${selector} img:not([data-old])').src.split('#').pop()`)
    if (shown !== look) throw new Error('The date changed its picture')
  }
  const checkPicker = async (panel) => {
    const group = panel + ' .ul-looks'
    await p.until(group)
    if (await p.eval(`document.querySelectorAll('${group} button').length`) !== DATE_LOOKS.length) throw new Error('Unexpected date offer count')
    for (const size of ['small', 'phone']) {
      await game.size(size)
      for (let i = 1; i <= DATE_LOOKS.length; i++) {
        const option = group + ' button:nth-child(' + i + ')'
        await press(option)
        await p.until(option + '[aria-pressed=true]')
        await checkLook(panel + ' .date-splash', DATE_LOOKS[i - 1])
        if (!await p.eval(`(() => {
          const button = document.querySelector('${option}'), box = button.getBoundingClientRect()
          return box.width >= 44 && box.height >= 44 && button.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
        })()`)) throw new Error('Date option out of reach on ' + size)
      }
    }
    await game.size('small')
  }
  const date = async (day) => {
    await read('.ul-day')
    await press('.ul-day[data-part=first] .ul-ticket')
    await press('.ul-day[data-part=second] .ul-ticket')
    await p.until('.ul-card:not(.ul-many) .ul-main')
    if (day === 3) await checkPicker('.ul-evening')
    else if (await p.has('.ul-kinds button:enabled')) await press('.ul-kinds button:enabled')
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
  await read('.ul-day')
  await press('.ul-day[data-part=first] .ul-ticket')
  await p.go('/life/visit/sample-heroine')
  await press('.fm-shift')
  const group = '.fm-early[open] .ul-looks'
  await checkPicker('.fm-early[open]')
  await press('.fm-early > button')
  await p.until('.ul-visit')
  await press('.fm-shift')
  await press(group + ' button:nth-child(2)')
  const choices = '.fm-early .ul-activities button'
  await p.until(choices + ':nth-child(2)')
  await press(choices + ':nth-child(2)')
  await p.until(choices + ':nth-child(2)[aria-pressed=true]')
  await press(group + ' button:nth-child(2)')
  if (!await p.has(choices + ':nth-child(2)[aria-pressed=true]')) throw new Error('Repeated selection changed the activity')
  const title = await p.eval(`document.querySelector('.fm-early .ul-activities button[aria-pressed=true]').textContent`)
  const selected = Number(/^Activity (\d+)$/.exec(title)?.[1])
  if (!selected || (await savedDate()).count !== 0) throw new Error('Invalid preview or premature credit')
  await press('.fm-early .ul-main')
  await read('.ul-play')
  await checkLook('.ul-play .ul-place', DATE_LOOKS[1])
  // The date as it opens, its splash drawn: the atlas's `date`, at the phone's size the playthrough's pictures are.
  if (record) {
    await game.size('phone'); await sleep(350)
    writeFileSync(join(record, 'date.webp'), Buffer.from(await game.shot('webp'), 'base64'))
    await game.size('small')
  }
  await p.go('/')
  await p.tap(/^Continue/)
  await checkLook('.ul-play .ul-place', DATE_LOOKS[1])
  const resumed = await savedDate()
  if (!resumed.solo || resumed.look !== DATE_LOOKS[1] || resumed.n !== selected || resumed.count !== 0) throw new Error('The saved activity changed')
  await p.tap('Watch it instead')
  await read('.ue-choices button:nth-child(2)')
  if ((await savedDate()).count !== 0) throw new Error('Unanswered invitation counted')
  // Wait for the input guard. Auto-reading here would choose the first reply on a missed press.
  await sleep(500)
  await press('.ue-choices button:nth-child(2)')
  await p.until('.ue-root:not(:has(.ue-choices))')
  await read('.ul-day, .ul-ask')
  const declined = await savedDate()
  if (declined.count !== 1 || declined.day !== resumed.day + 1 || declined.night === resumed.day) throw new Error('Decline changed the night')
  for (let day = 2; day < 6; day++) {
    await date(day)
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
