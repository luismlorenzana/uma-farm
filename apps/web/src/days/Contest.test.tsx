// The festival contest's screen (docs/contests.md): the five seated by knack, a swap, the city's cheer on its buttons, and Start,
// which shows the board the save kept. The game is the real Life handler under a stand-in shell; the five are invented.
import { PARTS, rpg, startRpg, type Part, type RpgState } from '@farm/rules/battle'
import { CONTEST } from '@farm/rules/contest'
import type { GameEvent, World } from '@luismlorenzana/uma-engine'
import { calendarOf, keepCalendar, MAPS, STRANGER } from '@luismlorenzana/uma-life'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Contest, { cheerOn, dayRead, KNACK, W } from './Contest'
import { cityOf, contestToday, farmLife, type Town } from './projects'

const five = ['a', 'b', 'c', 'd', 'e'], PART: Record<string, Part> = Object.fromEntries(five.map((id, i) => [id, PARTS[i]!]))
const story = { played: [{ scene: 'party/4/chat/scene' }] }
let stores: unknown, sent: unknown[] = [], rpgState: RpgState = startRpg()
const world = (): World => ({ game: 'farm', random: () => () => .32, read: (id: string) => (id === 'story' ? story : id === 'stores' ? stores : undefined) }) as unknown as World
const game = { state: (id: string) => (id === 'story' ? story : id === 'stores' ? stores : id === 'rpg' ? rpgState : undefined), library: { find: async () => undefined }, place: () => undefined,
  session: { view: () => ({ save: undefined }) }, config: { words: { office: 'Mayor' } }, send: (_: unknown) => ({ ok: false }) }
vi.mock('@luismlorenzana/uma-engine/react', () => ({ useGame: () => game }))
vi.mock('../battle/cast', () => ({ readCast: async () => ({ fighter: (id: string) => ({ name: id.toUpperCase(), sheet: { part: PART[id] } }) }) }))

/** The five at a festival, the city's cheer at its third level. */
function festival(): Town {
  const projects = [0, 1, 2].map(n => ({ id: `cheer-${n}`, quarter: 'market' as const, kind: 'show' as const, step: 'open' as const, since: 1 }))
  const town = { ...farmLife.start(world()), cast: Object.fromEntries(five.map(id => [id, { party: 4, area: MAPS.farm.areas[0]!.id }])), bonds: Object.fromEntries(five.map(id => [id, { ...STRANGER, tier: 'friend' as const }])), city: { ...cityOf({ day: 1 }), projects } } as Town
  return farmLife.apply(town, { type: 'life/festival', with: five } as never, world()).state as Town
}
/** The screen with the save behind it: what it sends is applied by the real handler, and the rpg module hears the prize. */
function Shell({ from }: { from: Town }) {
  const [life, setLife] = useState(from)
  game.send = (command: unknown) => {
    sent.push(command)
    const applied = farmLife.apply(life, command as never, world())
    for (const event of applied.events ?? []) rpgState = rpg.hear!(rpgState, event as GameEvent, world()) as RpgState
    setLife(applied.state as Town); return { ok: true }
  }
  return <Contest life={life} onDone={() => undefined} />
}

let root: Root | undefined
const settle = async () => { for (let i = 0; i < 4; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)) }) }
const mount = async (life: Town) => { document.body.innerHTML = '<div id="root"></div>'; root = createRoot(document.getElementById('root')!); await act(async () => root!.render(<Shell from={life} />)); await settle() }
const events = () => [...document.querySelectorAll('.fm-events li')]
const seated = () => events().map(li => li.querySelectorAll('button')[0]!.textContent!.slice(0, 1).toLowerCase())
const cheers = () => events().map(li => li.querySelector<HTMLButtonElement>('[data-do=cheer]')?.textContent)
const click = async (el: Element) => { await act(async () => (el as HTMLElement).click()); await settle() }

describe('the contest screen', () => {
  const plain = calendarOf('farm')
  beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); keepCalendar('farm', { ...plain, festivals: [{ id: 'spring-fair', name: 'Spring', season: 0, day: 1 }] }); stores = undefined; sent = []; rpgState = startRpg() })
  afterEach(async () => { await act(async () => root?.unmount()); keepCalendar('farm', plain); vi.unstubAllGlobals() })

  it('seats each event\'s knack where it can, and swaps one of the five with an event', async () => {
    const life = festival(), contest = contestToday(life, story as never)!
    await mount(life)
    // Each event's knack matched where somebody has it: the knack leaning twice gets its match once.
    const first = seated()
    contest.leans.forEach((lean, i) => { if (contest.leans.indexOf(lean) === i) expect(PART[first[i]!], `event ${i}`).toBe(lean) })
    expect(new Set(first).size).toBe(5)
    await click(events()[0]!.querySelectorAll('button')[0]!); await click(events()[4]!.querySelectorAll('button')[0]!)
    expect(seated()).toEqual([first[4], first[1], first[2], first[3], first[0]])
    expect(events()[0]!.querySelector('.fm-event small')!.textContent).toMatch(new RegExp(`^${W.forecast} \\d+$`))
    expect(events().map(li => li.querySelector('.fm-event b')!.textContent)).toEqual(contest.leans.map(lean => KNACK[lean]))
  })
  it('shows the city\'s cheer on its buttons: 4 for the loud one, then 1 for the second, and 2 with the budget short', async () => {
    await mount(festival())
    expect(cheers()).toEqual(Array(5).fill(W.cheer(4)))
    await click(events()[1]!.querySelector('[data-do=cheer]')!)
    expect(cheers()).toEqual([W.cheer(1), W.cheer(4), W.cheer(1), W.cheer(1), W.cheer(1)])
    await act(async () => root?.unmount())
    stores = { have: { budget: 0 }, short: { budget: 3 } }
    await mount(festival())
    expect(cheers()).toEqual(Array(5).fill(W.cheer(2)))
  })
  it('starts it, and shows the board the save kept, with the prize made at once on a win', async () => {
    await mount(festival())
    const seats = seated()
    await click(events()[0]!.querySelector('[data-do=cheer]')!); await click(document.querySelector('[data-do=start]')!)
    expect(sent).toEqual([{ type: 'life/contest', seats: seats.map(who => ({ who, part: PART[who] })), cheer: [0] }])
    expect(document.querySelector('[data-do=start]')).toBeNull(); expect(document.querySelector('[data-do=cheer]')).toBeNull()
    expect(events().every(li => li.querySelector('.fm-score'))).toBe(true)
    const status = document.querySelector('[role=status]')!.textContent!, won = events().filter(li => li.getAttribute('data-won') === 'true').length
    expect(status).toBe(`${won >= CONTEST.wins ? W.won : W.lost} · ${won} of ${CONTEST.events}`)
    if (won >= CONTEST.wins) { expect(rpgState.keepsakes).toHaveLength(1); expect(document.body.textContent).toContain(W.made) } else expect(rpgState.keepsakes ?? []).toEqual([])
    expect(document.body.textContent).not.toContain('Take the prize')
  })
})

describe('her day, read plainer the better you know her (docs/contests.md, "An event")', () => {
  it('names her mood to a Friend or closer, and only bright or tired to anybody else', () => {
    expect(dayRead('restless', 'friend')).toBe('Restless today'); expect(dayRead('worn-out', 'true-love')).toBe('Worn out today')
    expect(dayRead('fired-up', 'met')).toBe(W.bright); expect(dayRead('worn-out', null)).toBe(W.tired)
    expect(dayRead('sunny', 'met')).toBe(''); expect(dayRead('restless', 'met')).toBe('')
  })
  it('says what each cheer would add', () => {
    expect(cheerOn(2, [], 0)).toBe(2); expect(cheerOn(2, [], 2)).toBe(4); expect(cheerOn(2, [0], 2)).toBe(4)
    expect(cheerOn(2, [0], 3)).toBe(CONTEST.second); expect(cheerOn(0, [0, 2], 3)).toBe(4); expect(cheerOn(2, [0, 2], 3)).toBe(CONTEST.second)
  })
})
