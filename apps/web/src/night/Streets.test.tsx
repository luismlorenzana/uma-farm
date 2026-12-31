// A night out on the screen (docs/night.md): walked on a stage that stands in for the street, and listed on paper.
import * as rpg from '@farm/rules/battle'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TableProvider, type Table } from '../battle/host'
import { NO_LINES } from '../battle/lines'
import { SILENT } from '../battle/sound'
import type { Arena } from '../battle/stage/arena'
import { Flat } from '../battle/stage/flat'
import type { RoamEvents } from '../battle/stage/roam'
import type { FightStage } from '../battle/stage/stage'
import { CAST, FIVE } from '../battle/testing'
import { Out, type Others, type Places, type Talk } from './Streets'

const GOODS = ['fruit', 'tea', 'milk', 'thread', 'honey'] as const
const talk: Talk = async () => [{ who: 'ada', line: 'Mind the step.' }, { who: 'bel', line: 'What step?' }]
let root: Root, box: HTMLElement, state: rpg.RpgState, events: RoamEvents, roam: ReturnType<typeof fakeRoam>, done: ReturnType<typeof vi.fn>, stage: FightStage
const fakeRoam = (plan: rpg.StreetPlan, night: rpg.Night) => {
  const list = (now: rpg.Night) => rpg.tonight(now.order.seed, now.street).out.filter(one => !now.clear.includes(now.street + ':' + one.id)).map(one => ({ id: one.id, mood: 'stroll' }))
  const made = { plan, walker: { x: 12, z: 0.5 }, input: { x: 0, y: 0, raised: false }, paused: true, flashable: null, ids: list(night), flash: vi.fn(), beckon: vi.fn(), know: vi.fn(), resume: vi.fn((now: rpg.Night) => { made.ids = list(now) }),
    half: rpg.halfOf(night), tide: false, isReflection: (id: string) => id.includes('~reflection'), vanish: vi.fn() }
  return made
}
/** The street, standing in for the 3D one: everything happens at once, and it tells the test what it was asked. */
const walking = () => Object.assign(new Flat(document.createElement('canvas')), {
  sendTram: vi.fn(), roam: null as unknown, resting: false, stand: vi.fn(), stroll: vi.fn(), keep: vi.fn(), lightLamp: vi.fn(), over: () => null, wither: vi.fn(),
  openStreet: vi.fn((plan: rpg.StreetPlan, _what: unknown, night: rpg.Night, _team: unknown, on: RoamEvents) => { events = on; (stage as unknown as { roam: unknown }).roam = roam = fakeRoam(plan, night) }),
})
const arena = () => stage as unknown as ReturnType<typeof walking>
/** Everybody whose party chat you've had: the five, and one more who could come down instead. */
const others: Others = {
  choices: [...FIVE, 'wren'].map(id => ({ id, name: id[0]!.toUpperCase() + id.slice(1) })),
  onChange: async party => { try { state = rpg.applyRpg(state, { type: 'rpg/five', party, heroes: party.map(id => rpg.fighterOf(id, CAST.fighter(id === 'wren' ? 'ada' : id).sheet)) }); await draw(); return true } catch { return false } },
}
const draw = async () => {
  const render = () => root.render(createElement(TableProvider, { value: { state, still: true, sound: SILENT, cast: CAST, lines: NO_LINES, face: () => null,
    send: command => { try { state = rpg.applyRpg(state, command) } catch (error) { return { ok: false, why: (error as Error).message } } render(); return { ok: true, state } } } satisfies Table },
  state.night ? createElement(Out, { stage, night: state.night, goods: GOODS, talk, onDone: done as () => void, others, ...(places && { place: places }) }) : null))
  await act(async () => render())
}
const says = (text: string) => { const found = [...box.querySelectorAll('button')].find(one => one.textContent!.includes(text)); if (!found) throw new Error('No button says ' + text); return found }
const click = (text: string) => act(async () => { says(text).click() })
const press = (selector: string) => act(async () => { box.querySelector<HTMLButtonElement>(selector)!.click() })
/** Ends the fight as if it had been played, and reopens the game there. */
const finish = async (over: 'won' | 'lost') => {
  const now = structuredClone(state.fight!.now) as rpg.Fight; now.over = over; if (over === 'won') for (const foe of now.foes) foe.health = 0
  state = { ...state, fight: { ...state.fight!, now, moves: [{ do: 'draw' }] } }
  await act(async () => root.unmount()); root = createRoot(box); await draw()
}
/** Walks on to a street, as if the ones before it were done. */
const onto = async (street: number) => { state = { ...state, night: { ...state.night!, street } }; await act(async () => root.unmount()); root = createRoot(box); await draw() }
const start = async (on: FightStage, more: Partial<rpg.RpgState> = {}, region?: rpg.RegionId) => {
  stage = on
  state = rpg.applyRpg({ ...rpg.startRpg(), ...more }, { type: 'rpg/night', ...(region && { region }), order: { party: [...FIVE], bonds: [], seed: 5, heroes: FIVE.map(id => rpg.fighterOf(id, CAST.fighter(id).sheet)), panes: ['thorn'] } })
  await draw()
}
/** The pack's names for places, when a test has some. */
let places: Places | undefined

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  box = document.body.appendChild(document.createElement('div')); root = createRoot(box); done = vi.fn()
})
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.useRealTimers() })

describe('on foot', () => {
  beforeEach(() => start(walking()))
  it('opens the street, and nobody moves until it\'s there', () => {
    expect(box.querySelector('h1')!.textContent).toBe('The first street')
    expect(roam.paused).toBe(false); expect(box.querySelectorAll('[data-mark]')).toHaveLength(2)
  })
  it('raises the lantern', async () => {
    await click('Raise'); expect(roam.input.raised).toBe(true)
    await click('Lower'); expect(roam.input.raised).toBe(false)
  })
  it('fights where you met, and gives you the street back with one fewer on it', async () => {
    const [first] = roam.ids
    await act(async () => { events.met(first!.id, 'caught') })
    expect(arena().stand).toHaveBeenCalled(); expect(state.fight!.order).toMatchObject({ start: 'caught' }); expect(state.night!.light.now).toBe(rpg.NIGHT.light - rpg.NIGHT.caught)
    await finish('won'); await click('Carry on')
    expect(state.fight).toBeUndefined(); expect(roam.resume).toHaveBeenLastCalledWith(state.night)
    expect([...box.querySelectorAll<HTMLElement>('[data-mark]')].map(one => one.dataset['mark'])).not.toContain(first!.id)
    expect(roam.paused).toBe(false)
  })
  it('gets over running into somebody who isn\'t there', async () => {
    await act(async () => { events.met('nobody', 'met') })
    expect(state.fight).toBeUndefined(); expect(box.querySelector('.nw-cry')).toBeNull(); expect(roam.paused).toBe(false)
  })
  it('mends the lamp once, with two of them talking, and leads to the next street', async () => {
    await act(async () => { events.lamp(true) })
    expect(box.textContent).toContain('+12 Light'); expect(arena().lightLamp).toHaveBeenCalledWith(true); expect(roam.paused).toBe(true)
    expect([...box.querySelectorAll('.nw-talk')].map(one => one.textContent)).toEqual(['AdaMind the step.', 'BelWhat step?'])
    await click('Look around'); expect(roam.paused).toBe(false)
    await act(async () => { events.lamp(true) })
    expect(box.textContent).toContain('Still lit'); expect(box.textContent).not.toContain('+12 Light')
    // Standing by it, you can always ask for it again.
    await click('Look around'); await click('The lamp'); expect(box.textContent).toContain('Still lit')
    await click('Carry on'); expect(state.night!.street).toBe(1); expect(box.querySelector('h1')!.textContent).toBe('The second street')
  })
  it('chooses how hard at the lamp, and offers rush only once you\'ve had a night out', async () => {
    await act(async () => { events.lamp(true) })
    await click('Hard'); expect(state.night!.order.difficulty).toBe('hard')
    expect(() => says('Easy fights rush')).toThrow()
    await act(async () => root.unmount()); root = createRoot(box)
    await start(walking(), { downs: { ada: 1 } }); await act(async () => { events.lamp(true) })
    await click('Easy fights rush'); expect(state.setting).toEqual({ rush: true })
  })
  it('opens the lamp from anywhere in a street whose lamp is lit, mended by day', async () => {
    await act(async () => root.unmount()); root = createRoot(box)
    await start(walking(), { mended: [0] })
    expect(state.night!.lamps).toContain(0)
    await press('[data-do=to-lamp]'); expect(box.textContent).toContain('Still lit')
  })
  it('goes red at the edge when the lantern runs low, and not before', async () => {
    expect(box.querySelector('.nw-out')!.hasAttribute('data-low')).toBe(false)
    state = { ...state, night: { ...state.night!, light: { ...state.night!.light, now: Math.floor(state.night!.light.most * 0.3) } } }; await draw()
    expect(box.querySelector('.nw-out')!.hasAttribute('data-low')).toBe(true); expect(box.querySelector('.nw-purse')!.hasAttribute('data-low')).toBe(true)
  })
  it('finds nothing with the lantern lowered: only a raised one does', async () => {
    roam.input.raised = false; await act(async () => { events.found('lost') })
    expect(state.night!.found).toEqual([]); expect(box.querySelector('.nw-found')).toBeNull()
  })
  it('makes camp once, at a lamp, with one of this morning\'s goods in one of their charms', async () => {
    await act(async () => { events.lamp(true) }); await click('Make camp')
    expect(says('Work it in').disabled).toBe(true)
    await click('Cass'); await press('[data-good="honey"]')
    expect(box.textContent).toContain('Once a fight, a blow that would put her out doesn’t')
    await click('Honey, in Cass’s charm')
    expect(state.night!.camp).toEqual({ who: 'cass', good: 'honey' }); expect(box.textContent).not.toContain('Make camp')
    await click('Carry on'); await act(async () => { events.met(roam.ids[0]!.id, 'met') })
    expect(state.fight!.order.heroes.find(one => one.id === 'cass')!.keepsakes).toContain('clings')
  })
  it('wakes you at the last lamp when you\'re beaten and don\'t want to try again', async () => {
    await act(async () => { events.lamp(true) }); await click('Carry on')
    await act(async () => { events.met(roam.ids[0]!.id, 'met') }); await finish('lost')
    await click('Back to the lamp')
    expect(state.night).toMatchObject({ street: 0, over: null }); expect(box.querySelector('h1')!.textContent).toBe('The first street')
  })
  it('goes home from anywhere, with what you found and who\'s carrying it', async () => {
    roam.input.raised = true; await act(async () => { events.found('lost') })
    expect(box.querySelector('.nw-found')!.textContent).toContain('house key')
    await click('Go home'); expect(state.night!.over).toBeNull()
    await click('Go home'); expect(state.night!.over).toBe('home')
    expect(box.querySelector('.nw-homeward')!.textContent).toContain('Ada carries a house key home')
    await click('Goodnight'); expect(done).toHaveBeenCalled()
  })
  it('coaxes the shy one out, and says how', async () => {
    state = { ...state, night: { ...state.night!, light: { now: 60, most: 100 } } }
    await act(async () => { events.shy('bright') }); expect(box.querySelector('.nw-aside')!.textContent).toContain('blinding it')
    await act(async () => { events.shy('out') })
    expect(state.night!.light.now).toBe(60 + rpg.NIGHT.shy); expect(box.querySelector('.nw-found')!.textContent).toContain('+8 Light'); expect(box.querySelector('.nw-aside')).toBeNull()
  })
  it('rings the tram away, and keeps it gone', async () => {
    await onto(1)
    await act(async () => { events.stop('tram') }); await click('Ring the bell')
    expect(arena().sendTram.mock.calls[0]![0].props.some((prop: rpg.Prop) => prop.kind === 'tram')).toBe(false)
    expect([...box.querySelectorAll('button')].some(one => one.textContent === 'Ring the bell')).toBe(false)
    await onto(1); expect(arena().openStreet.mock.lastCall![0].props.some((prop: rpg.Prop) => prop.kind === 'tram')).toBe(false)
  })
  it('sits down with one of them, and gets up again', async () => {
    await onto(2)
    await act(async () => { events.stop('table') }); await click('Sit down'); expect(roam.paused).toBe(true)
    await click('Dot')
    expect(box.textContent).toContain('Ten minutes with Dot'); expect(roam.beckon).toHaveBeenCalledWith('dot'); expect(state.night!.team['dot']!.ring).toBe(100)
    await click('Back to it'); expect(roam.paused).toBe(false)
  })
})

describe('on paper', () => {
  beforeEach(() => start(new Flat(document.createElement('canvas'))))
  it('lists the street, and walks it from the first fight to the square and home', async () => {
    expect(box.querySelector('h1')!.textContent).toBe('The first street')
    const out = rpg.tonight(state.night!.order.seed, 0).out
    expect(box.querySelectorAll('[data-paper^="meet-"]')).toHaveLength(out.length)
    await press('[data-paper="find"]'); expect(state.night!.found).toEqual(['key'])
    await press(`[data-paper="flash-${out[0]!.id}"]`); expect(state.fight!.order.start).toBe('flash')
    await finish('won'); await click('Carry on'); expect(state.fight).toBeUndefined()
    expect(box.querySelector(`[data-paper="meet-${out[0]!.id}"]`)).toBeNull()
    await press('[data-paper="lamp"]'); expect(state.night!.lamps).toEqual([0])
    await click('Carry on'); expect(state.night!.street).toBe(1)
    await onto(3); await press('[data-paper="herald"]'); expect(state.fight!.order.encounter).toBe('masks')
    await finish('won'); await click('Carry on')
    expect(state.night!.over).toBe('freed'); expect(box.querySelector('.nw-homeward h2')!.textContent).toBe('Colour, everywhere')
  })
})

describe('the night\'s extras (docs/night.md)', () => {
  it('eats a supper the café packed, and the lantern burns brighter', async () => {
    await start(new Flat(document.createElement('canvas')), { packed: 0 })
    state = { ...state, night: { ...state.night!, light: { now: 50, most: 100 } } }; await draw()
    await press('[data-do=eat]')
    expect(state.night!.light.now).toBe(50 + rpg.NIGHT.supper.light); expect(state.night!.suppers).toBe(2)
    expect(box.querySelector('[data-do=eat] small')!.textContent).toBe('2')
  })
  it('finds the side door on paper, and goes round to the lamp', async () => {
    await start(new Flat(document.createElement('canvas')))
    expect(box.querySelector('[data-paper=door]')).toBeNull()
    await press('[data-paper=door-find]'); expect(state.night!.doors).toEqual([0])
    await press('[data-paper=door]')
    expect(state.night!.lamps).toEqual([0]); expect(box.textContent).toContain('+12 Light')
  })
  it('goes round by the side door on foot once a raised lantern has found it', async () => {
    await start(walking())
    roam.input.raised = true; await act(async () => { events.found('door') })
    expect(state.night!.doors).toEqual([0]); expect(box.querySelector('.nw-found')!.textContent).toContain('A door in the wall')
    await press('[data-do=door]')
    expect(state.night!.at).toEqual(rpg.REGION[0]!.lamp); expect(arena().lightLamp).toHaveBeenCalledWith(true); expect(roam.resume).toHaveBeenLastCalledWith(state.night)
  })
  it('changes the five at a lamp, from everybody whose party chat you\'ve had', async () => {
    await start(new Flat(document.createElement('canvas')))
    await press('[data-paper=lamp]'); await press('[data-do=five]')
    expect(box.querySelectorAll('.nw-many button')).toHaveLength(6)
    await press('.nw-many [data-who=ada]'); await press('.nw-many [data-who=wren]')
    await press('[data-do=these]')
    expect(state.night!.order.party).toEqual(['bel', 'cass', 'dot', 'eve', 'wren']); expect(box.querySelector('[data-do=onward]')).not.toBeNull()
  })
  it('says what she left behind when she\'s freed', async () => {
    await start(new Flat(document.createElement('canvas')))
    await onto(3); await press('[data-paper=herald]'); await finish('won'); await click('Carry on')
    expect(box.querySelector('.nw-homeward [data-keepsake]')!.textContent).toContain('starts each fight swift')
  })
})

describe('a city\'s mirror (docs/night.md, "The regions")', () => {
  afterEach(() => { places = undefined })
  it('walks a mirror\'s own streets on paper, by the pack\'s names for its places, and finds its own pane', async () => {
    places = id => (id === 'hollow-tide-dream/street-1' ? { name: 'Pier Street' } : undefined)
    await start(new Flat(document.createElement('canvas')), {}, 'tide-dream')
    expect(state.night!.region).toBe('tide-dream'); expect(box.querySelector('h1')!.textContent).toBe('Pier Street')
    const out = rpg.tonight(state.night!.order.seed, 0, 'tide-dream').out
    expect([...box.querySelectorAll('[data-paper^="meet-"]')].map(one => one.getAttribute('data-paper'))).toEqual(out.map(one => 'meet-' + one.id))
    await onto(1); expect(box.querySelector('h1')!.textContent).toBe('The second street')
    await press('[data-paper="glass"]'); expect(state.glass).toEqual([rpg.REGIONS['tide-dream'].glass])
    expect(box.querySelector('.nw-found')!.textContent).toContain('Steel')
  })
  it('meets its own coven woman in its heart, and says so when they\'re all freed', async () => {
    await start(new Flat(document.createElement('canvas')), {}, 'tide-dream'); await onto(3)
    await press('[data-paper="herald"]'); expect(state.fight!.order.leads).toEqual([{ slot: '', coven: 'tide', rank: 'lieutenant' }])
    await start(new Flat(document.createElement('canvas')), { mirrors: { 'tide-dream': 2 } }, 'tide-dream'); await onto(3)
    expect(box.querySelector('[data-paper="herald"]')).toBeNull(); expect(box.querySelector('.nw-clear')!.textContent).toContain('Nobody holds it')
  })
  it('builds each region\'s street on foot, dressed as its region', async () => {
    await start(walking(), {}, 'gale-thorn')
    const [plan, what] = arena().openStreet.mock.calls[0]! as unknown as [rpg.StreetPlan, { region: rpg.RegionId }]
    expect(plan.id).toBe(rpg.REGIONS['gale-thorn'].streets[0]!.id); expect(what.region).toBe('gale-thorn')
  })
})

describe('each coven\'s half of its city\'s mirror (docs/night.md, "The covens\' halves")', () => {
  it('marks whose half a street is, and makes Steel\'s finds cost Light, on paper', async () => {
    await start(new Flat(document.createElement('canvas')), {}, 'storm-steel')
    expect(box.querySelector('.nw-half')!.getAttribute('data-coven')).toBe('storm')
    await onto(1); expect(box.querySelector('.nw-half')!.getAttribute('data-coven')).toBe('steel')
    const before = state.night!.light.now
    await press('[data-paper="find"]'); expect(state.night!.light.now).toBe(before - rpg.HALVES.steel.price)
    expect(box.querySelector('.nw-found')!.textContent).toContain('price')
    // Said the first time, never again tonight: the next find in Steel's half still costs, and says only what it found.
    const next = box.querySelector('[data-paper="glass"]') ? '[data-paper="glass"]' : '[data-paper="door-find"]', light = state.night!.light.now
    await press(next); expect(state.night!.light.now).toBe(light - rpg.HALVES.steel.price); expect(box.querySelector('.nw-found')!.textContent).not.toContain('price')
    await onto(3); expect(box.querySelector('.nw-half')).toBeNull()
  })
  it('closes the side door in Thorn\'s half', async () => {
    await start(new Flat(document.createElement('canvas')), {}, 'gale-thorn'); await onto(1)
    expect(rpg.halfOf(state.night!)).toBe('thorn'); expect(box.querySelector('[data-paper="door-find"]')).toBeNull()
  })
  it('takes what the walk reports: Storm\'s lightning, a root withered, and a flash wasted on a reflection', async () => {
    await start(walking(), {}, 'storm-steel')
    const light = state.night!.light.now
    await act(async () => { events.struck(); events.half('storm') })
    expect(state.night!.light.now).toBe(light - rpg.HALVES.storm.light); expect(box.querySelector('.nw-aside')!.textContent).toContain('Lightning')
    await start(walking(), {}, 'gale-thorn'); await onto(1)
    await act(async () => { events.withered(0) })
    expect(state.night!.withered).toEqual(['1:0']); expect(arena().wither).toHaveBeenCalled()
    await start(walking(), {}, 'tide-dream'); await onto(1)
    const before = state.night!.light.now
    await act(async () => { events.met('a~reflection-1', 'flash') })
    expect(state.night!.light.now).toBe(before - rpg.NIGHT.flash); expect(state.fight).toBeUndefined(); expect(roam.vanish).toHaveBeenCalledWith('a~reflection-1')
  })
})

describe('rush', () => {
  it('plays an easy street fight by itself when it\'s on', async () => {
    await start(new Flat(document.createElement('canvas')), { setting: { rush: true } })
    const out = rpg.tonight(state.night!.order.seed, 0).out
    await press(`[data-paper="flash-${out[0]!.id}"]`)
    await act(async () => { await new Promise(done => setTimeout(done, 900)) })
    expect(state.fight!.moves.length).toBeGreaterThan(0)
    expect(state.fight!.moves.every(move => move.do === 'strike' || move.do === 'colour')).toBe(true)
  })
})
