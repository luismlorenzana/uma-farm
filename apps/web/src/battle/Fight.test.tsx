// Her opening on the screen: two taps a turn, a warning you can see, a loss that says why, and a fight closed in the middle.
import * as rpg from '@farm/rules/battle'
import { act } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { NO_LINES } from './lines'
import { table } from './testing'
import { RESTART } from './Moments'

let at: ReturnType<typeof table>
afterEach(async () => { vi.useRealTimers(); await at.clear() })

it('takes two taps a turn, and knocking somebody down keeps it her turn', async () => {
  at = table('first', {}, { met: [], lines: { ...NO_LINES, first: (_id, which) => (which === 'first-again' ? 'And I’m still going!' : undefined) } }); await at.draw()
  expect(at.says()).toBe('My colour hits their weakness. Watch them fall!')
  expect(at.foe('big').disabled).toBe(true); expect(at.all('.hw-commands button')).toHaveLength(2)
  await at.click(at.command('colour')); expect(at.box.querySelector('[data-pick=foe]')).not.toBeNull()
  await at.click(at.foe('big'))
  expect(at.foe('big').getAttribute('aria-label')).toContain('Dazzled'); expect(at.played).toEqual(expect.arrayContaining(['cast.gale', 'hit.weak', 'dazzle.1', 'kindle']))
  // What she says about it is hers, from the pack.
  expect(at.says()).toBe('And I’m still going!')
  expect(at.state().met).toContain('again')
  await at.does('colour', 'small'); expect(at.played).toContain('dazzle.2')
  expect(at.state().met?.filter(word => word === 'again')).toHaveLength(1)
})

it('warns before the blow lands, and says what went wrong after a loss', async () => {
  at = table('first', {}, { met: [] }); await at.draw()
  await at.does('strike', 'small')
  expect(at.box.querySelector('.hw-warning')!.textContent).toBe('Going for your lantern'); expect(at.says()).toContain('going for your lantern'); expect(at.has('[data-arrow=big]')).toBe(true)
  for (let i = 0; i < 9 && !at.has('.hw-card'); i++) await at.does('strike', 'small')
  expect(at.box.querySelector('.hw-card')!.textContent).toContain('my colour')
  await at.click(at.find('[data-do=again]'))
  expect(at.state().fight).toMatchObject({ tries: 2, moves: [] }); expect(at.has('.hw-card')).toBe(false); expect(at.command('colour').disabled).toBe(false)
  // It was explained the first time, so nobody explains it again.
  expect(at.state().met).toEqual(expect.arrayContaining(['swing', 'blow'])); await at.does('strike', 'small'); expect(at.says()).toBeNull()
})

it('starts her first fight again by itself two seconds after a loss (the battle spec, "Her opening")', async () => {
  vi.useFakeTimers()
  try {
    at = table('first'); at.moment('ada', (fight) => { fight.over = 'lost'; fight.light.now = 0 }); await at.draw()
    expect(at.has('.hw-card-lost')).toBe(true)
    await act(async () => { vi.advanceTimersByTime(RESTART - 1) }); expect(at.state().fight!.tries).toBe(1)
    await act(async () => { vi.advanceTimersByTime(1) }); expect(at.state().fight).toMatchObject({ tries: 2, moves: [] })
  } finally { vi.useRealTimers() }
})

const lostToHer = (fight: rpg.Fight) => { fight.over = 'lost'; for (const one of fight.heroes.slice(1)) one.health = 0 }
it('says only try again on the first loss to a coven woman (HR32)', async () => {
  at = table('masks', {}, { losses: { 'storm:3': 1 } }); at.moment('ada', lostToHer); await at.draw()
  expect(at.has('.hw-card-lost')).toBe(true); expect(at.has('.hw-hint')).toBe(false)
})
it('gives a hint on the second loss to the same coven woman, said by one of the five still standing (HR32)', async () => {
  at = table('masks', {}, { losses: { 'storm:3': 2 } }); at.moment('ada', lostToHer); await at.draw()
  expect(at.box.querySelector('.hw-hint')!.textContent).toMatch(/“.+”/); expect(at.box.querySelector('.hw-said-by')!.textContent).toBe('Ada')
})

it('says only try again after losing an ordinary fight, with no hint', async () => {
  at = table('five'); at.moment('ada', (fight) => { fight.over = 'lost' }); await at.draw()
  expect(at.has('.hw-card-lost')).toBe(true); expect(at.has('.hw-hint')).toBe(false); expect(at.has('[data-do=again]')).toBe(true)
})

it('shows the next eight in the turn line, in a fight for one too', async () => {
  at = table('first'); at.moment('ada'); await at.draw()
  expect(at.box.querySelectorAll('.hw-line li')).toHaveLength(8)
})

it('lets you leave a lost fight for later', async () => {
  at = table('first'); at.moment('ada', (fight) => { fight.over = 'lost'; fight.light.now = 0 }); await at.draw()
  await at.click(at.find('[data-do=later]')); expect(at.left()).toBe(1); expect(at.reports).toEqual([]); expect(at.state().fight!.now.over).toBe('lost')
})

it('opens a fight you closed in the middle just as you left it', async () => {
  at = table('first'); const play = vi.spyOn(at.stage, 'play'); at.moment('ada', (fight) => { fight.foes[1]!.dazzled = true }); await at.draw()
  expect(play).not.toHaveBeenCalled(); expect(at.foe('big').getAttribute('aria-label')).toContain('Dazzled'); expect(at.command('strike').disabled).toBe(false)
})

it('hands back its report when the fight is won, with the glass that’s new', async () => {
  at = table('first'); await at.draw()
  for (let i = 0; i < 20 && !at.has('.hw-card'); i++) {
    const now = at.now(), up = rpg.standing(now.foes), open = up.filter((foe) => rpg.wouldDazzle(now, now.heroes[0]!, foe))
    await at.does(now.heroes[0]!.breath >= rpg.NUMBERS.cost.colour ? 'colour' : 'strike', (open.find((foe) => foe.plan === 'swing') ?? open[0] ?? up[0]!).id)
  }
  expect(at.box.querySelector('.hw-card')!.textContent).toContain('Your first pane of glass: Thorn')
  await at.click(at.find('[data-do=done]'))
  expect(at.reports).toEqual([expect.objectContaining({ encounter: 'first', won: true })]); expect(at.state().fight).toBeUndefined()
})

it('says what a thing is while you hold a finger on it, and doesn’t press it', async () => {
  at = table('first'); at.moment('ada'); await at.draw(); vi.useFakeTimers()
  const button = at.command('colour'), press = (type: string) => act(async () => { button.dispatchEvent(new MouseEvent(type, { bubbles: true })) })
  await press('pointerdown'); await act(async () => { vi.advanceTimersByTime(500) })
  expect(at.box.querySelector('.hw-about')!.textContent).toContain('Its opposite can’t stand it')
  await press('pointerup'); await at.click(button); expect(at.has('.hw-about')).toBe(false); expect(at.has('[data-pick]')).toBe(false)
  await at.click(button); expect(at.has('[data-pick=foe]')).toBe(true)
})
