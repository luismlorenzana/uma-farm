// docs/city.md, "Facilities", in the real game's modules from a new save: the desk opens a public work, a Friend near it says yes and a
// woman who isn't yet doesn't, she starts the next morning and rests every fourth day, the grid pays its power at the day's end before
// the dial settles, and the effect follows who keeps it.
import { createRules, story } from '@luismlorenzana/uma-engine'
import { MAPS, STRANGER, type StoresState } from '@luismlorenzana/uma-life'
import { rpg } from '@farm/rules/battle'
import { activeOf, darkOf, effectOf, FACILITY, levels, QUARTERS, stepOf, UPKEEP, type Project } from '@farm/rules/world'
import { describe, expect, it } from 'vitest'
import { cityOf, farmLife, type Town } from './projects'
import { upkeep } from './upkeep'

const rules = createRules('farm', [story, farmLife, upkeep, rpg])
function game() {
  let save = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0477', seed: 3, at: 0 })
  const send = (command: unknown) => { save = rules.send(save, command as never, 1) }
  const life = () => save.state['life'] as Town, stores = () => save.state['stores'] as StoresState
  const patch = (id: 'life' | 'stores', change: object) => { save = { ...save, state: { ...save.state, [id]: { ...save.state[id] as object, ...change } } } }
  /** A day as somebody plays it: the desk's first answer, any ribbon cut, then on to the next morning. */
  const day = () => {
    if (life().desk?.day !== life().day) send({ type: 'life/desk', matter: 0, choice: 0 })
    for (const one of cityOf(life()).projects) if (stepOf(one, life().day) === 'ribbon') send({ type: 'life/ribbon', project: one.id })
    for (const command of [{ type: 'life/turn' }, { type: 'life/turn' }, { type: 'life/evening', as: 'early', with: [] }, { type: 'life/turn' }]) send(command)
    if (life().morning) send({ type: 'life/morning-done' })
  }
  return { send, life, stores, patch, day }
}
/** Play the desk from a new save until a public work's open; then two women in its quarter, one a Friend and one not yet. */
function opened() {
  const it = game()
  for (let n = 0; n < 30 && !cityOf(it.life()).projects.some((one) => one.rank && one.step === 'open'); n++) it.day()
  const work = cityOf(it.life()).projects.find((one) => one.rank && one.step === 'open') as Project
  const area = MAPS.farm.areas[QUARTERS.indexOf(work.quarter)]!.id
  it.patch('life', { cast: { ...it.life().cast, ana: { party: 1, area }, bea: { party: 1, area } }, bonds: { ...it.life().bonds, ana: { ...STRANGER, tier: 'friend' }, bea: { ...STRANGER } } })
  return { ...it, work }
}

describe('a facility kept from a new save', () => {
  it('opens a public work at the desk that nobody keeps, and gives nothing until somebody does', () => {
    const { life, work } = opened()
    expect(work.step).toBe('open'); expect(cityOf(life()).posts ?? {}).toEqual({})
    expect(levels(cityOf(life()), life().day)[effectOf(work)!]).toBe(0)
  })
  it('hears a yes from the Friend near it, and a not yet from the woman who isn\'t', () => {
    const { send, life, work } = opened()
    expect(() => send({ type: 'life/look-after', facility: work.id, her: 'bea' })).toThrow(/friends/)
    send({ type: 'life/look-after', facility: work.id, her: 'ana' })
    expect(cityOf(life()).posts?.[work.id]).toEqual({ her: 'ana', since: life().day + 1 })
    expect(() => send({ type: 'life/look-after', facility: work.id, her: 'bea' })).toThrow(/already/)
  })
  it('draws its power at the day\'s end before the dial settles, and gives its effect while she keeps it', () => {
    const { send, life, stores, day, work } = opened()
    send({ type: 'life/look-after', facility: work.id, her: 'ana' })
    const before = stores().have.power!
    day()
    expect(stores().have.power).toBe(before - FACILITY.draw + UPKEEP.orders.steady.power); expect(stores().last?.changed).toEqual(UPKEEP.orders.steady)
    expect(activeOf(cityOf(life()), life().day).map((one) => one.id)).toContain(work.id)
    expect(levels(cityOf(life()), life().day)[effectOf(work)!]).toBeGreaterThan(0)
  })
  it('rests every fourth day, drawing nothing and giving nothing that day', () => {
    const { send, life, stores, day, work } = opened()
    send({ type: 'life/look-after', facility: work.id, her: 'ana' })
    for (let n = 0; n < FACILITY.on; n++) day()
    const before = stores().have.power!
    day()
    expect(activeOf(cityOf(life()), life().day).map((one) => one.id)).not.toContain(work.id)
    expect(stores().have.power).toBe(before + UPKEEP.orders.steady.power)
    day()
    expect(activeOf(cityOf(life()), life().day).map((one) => one.id)).toContain(work.id)
  })
  it('goes dark when the grid can\'t pay it, the desk says so, and it lights again once power\'s back; never a bond', () => {
    const { send, life, patch, day, work } = opened()
    send({ type: 'life/look-after', facility: work.id, her: 'ana' })
    const bond = life().bonds.ana
    patch('stores', { have: { power: 0, fuel: 12, budget: 30 } })
    day()
    expect(darkOf(cityOf(life()), life().day, life().seed).map((one) => one.id)).toEqual([work.id])
    expect(levels(cityOf(life()), life().day)[effectOf(work)!]).toBe(0)
    patch('stores', { have: { power: 20, fuel: 12, budget: 30 } })
    day()
    expect(darkOf(cityOf(life()), life().day, life().seed)).toEqual([]); expect(life().bonds.ana).toEqual(bond)
  })
  it('stops at once when you thank her, with nothing more drawn', () => {
    const { send, life, stores, day, work } = opened()
    send({ type: 'life/look-after', facility: work.id, her: 'ana' }); day()
    send({ type: 'life/thank', facility: work.id })
    expect(levels(cityOf(life()), life().day)[effectOf(work)!]).toBe(0)
    const before = stores().have.power!
    day()
    expect(stores().have.power).toBe(before + UPKEEP.orders.steady.power)
  })
})
