import { describe, expect, it } from 'vitest'
import { createRules, story, type Earned, type World } from '@luismlorenzana/uma-engine'
import { life, STRANGER, STEPS, nextWith, datesWith, type LifeState } from '@luismlorenzana/uma-life'
import { rpg } from '@farm/rules/battle'
import { farmLife } from './days/projects'
const world = { game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World

it('restores a fresh invitation in farm and counts each explicit decision once', () => {
  const her = 'one'
  const state: LifeState = {
    ...life.start(world), part: 'evening',
    cast: { [her]: { dates: [{ n: 1, kind: 'quiet', anyDay: true }] } },
    bonds: { [her]: { ...STRANGER, tier: 'dating', steps: 6, aboard: true } },
  }
  const begin = life.apply(state, { type: 'life/evening', as: 'date', with: [her], date: 1 }, world).state
  const played = (s: LifeState) => life.apply(s, { type: 'life/played' }, world).state
  const answer = (s: LifeState, reply: 'stay' | 'not-tonight') => life.apply(s, { type: 'life/answer', answer: reply }, world).state
  expect(() => answer(begin, 'stay')).toThrow()
  const active = played(begin)
  expect(() => answer(active, 'stay')).toThrow()
  const checkpoint = JSON.stringify(played(active))
  for (const reply of ['stay', 'not-tonight'] as const) {
    const branch = answer(JSON.parse(checkpoint) as LifeState, reply)
    expect(() => answer(branch, reply)).toThrow()
    const resume = JSON.parse(JSON.stringify(branch)) as LifeState
    expect(resume.bonds[her]?.dates).toBe(1)
    const dawn = life.apply(resume, { type: 'life/turn' }, world).state
    expect(dawn.morning).toEqual(reply === 'stay' ? { heroine: her, date: 1 } : undefined)
    expect(dawn.day).toBe(state.day + 1)
  }
})

it('opens only the ending that earned its condition and keeps ordinary company available', () => {
  const pair = ['one', 'two'], card = { n: 1, kind: 'quiet' as const, anyDay: true as const }
  const state: LifeState = {
    ...life.start(world),
    cast: Object.fromEntries(pair.map(id => [id, { dates: [card], ...(id === 'one' ? { endingAfter: 'event/one' } : {}) }])),
    bonds: Object.fromEntries(pair.map(id => [id, { ...STRANGER, tier: 'true-love' as const, aboard: true as const, steps: 7 }])),
  }
  const resume = JSON.parse(JSON.stringify(state)) as LifeState
  expect(nextWith(resume, 'farm', 'one')).toBeUndefined()
  expect(nextWith(resume, 'farm', 'two')?.step).toBe('ending')
  expect(datesWith(resume, 'farm', 'one').map(d => d.n)).toEqual([1])
  const beat = (before: LifeState, id: string) => life.hear!(before, {
    type: 'story/done', scene: 'world/event', source: 'stand-in', earned: [`fact/${id}`], again: false,
  }, world)
  const other = beat(resume, 'event/other')
  expect(nextWith(other, 'farm', 'one')).toBeUndefined()
  const home = beat(other, 'event/one')
  expect(nextWith(home, 'farm', 'one')?.step).toBe('ending')
  expect(beat(home, 'event/one')).toEqual(home)
  expect(home.bonds).toEqual(state.bonds)
  expect(home.day).toEqual(state.day)
  expect(home.part).toBe(state.part)
  for (const n of [1, 2, 3]) {
    const visit = life.hear!(home, {
      type: 'story/done', scene: `heroine/one/after/${n}`, heroine: 'one', source: 'stand-in', earned: [], again: false,
    }, world)
    expect(visit.bonds).toEqual(home.bonds)
    expect(visit.plans).toEqual(home.plans)
  }
})

// One road to Trusted (uma-canon pages/bonds.md, uma-platform #425): only her trust scene grants it, in the Farm as everywhere.
describe('one road to Trusted', () => {
  const her = 'one', card = { n: 1, kind: 'quiet' as const, anyDay: true as const }
  const done = (state: LifeState, part: string, earned: Earned[] = []) => farmLife.hear!(state, { type: 'story/done', scene: `heroine/${her}/${part}`, heroine: her, source: 'stand-in', earned, again: false }, world)
  const at = (tier: LifeState['bonds'][string]['tier'], steps: number): LifeState => ({ ...life.start(world), cast: { [her]: { dates: [card] } }, bonds: { [her]: { ...STRANGER, tier, steps } } })

  it('no longer makes her Trusted at her third friendship scene, only at her trust scene', () => {
    const third = done(at('friend', STEPS.indexOf('friend-3')), 'friend-3', ['tier/trusted'])
    expect(third.bonds[her]).toMatchObject({ tier: 'friend', steps: STEPS.indexOf('friend-3') + 1 })
    expect(done(third, 'trusted', ['tier/trusted']).bonds[her]).toMatchObject({ tier: 'trusted', steps: STEPS.indexOf('trusted') + 1 })
  })
  it('opens a save from before with the tiers it has, and her trust scene still plays and counts', async () => {
    // Before, the Farm made her Trusted at her third friendship scene, with her trust scene still to come.
    const rules = createRules('farm', [story, farmLife, rpg])
    const fresh = rules.begin({ owner: 'me', player: { name: 'Rook' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0001', seed: 1, at: 0 })
    const before = { ...fresh, state: { ...fresh.state, life: at('trusted', STEPS.indexOf('friend-3') + 1) } }
    const opened = rules.open(JSON.parse(JSON.stringify(before)))
    const kept = opened.save.state['life'] as LifeState
    expect(kept.bonds[her]).toEqual(before.state.life.bonds[her])
    expect(nextWith(kept, 'farm', her)?.step).toBe('trusted')
    const trust = done(kept, 'trusted', ['tier/trusted'])
    expect(trust.bonds[her]).toMatchObject({ tier: 'trusted', steps: STEPS.indexOf('trusted') + 1 })
    expect(nextWith(trust, 'farm', her)?.step).toBe('courtship')
  })
})
