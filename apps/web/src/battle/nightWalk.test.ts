// docs/night.md. A lamp returns the same street and the same fight. Use real rules for both attempts.
import { expect, it } from 'vitest'
import { applyRpg, fighterOf, startRpg, tonightHere, type RpgState } from '@farm/rules/battle'
import { FIVE, PANES } from '../../../../packages/rules/sim/five'
import * as players from '../../../../packages/rules/sim/players'
import { play } from '../../../../packages/rules/sim/run'
import { nightApproach, winOnPaper } from '../../scripts/fight'

it('wins on the second approach after waking one street back', async () => {
  const heroes = [...FIVE]
  const order = { party: heroes.map(h => h.id), bonds: [], seed: 119, panes: [...PANES], difficulty: 'stroll' as const, heroes }
  let state: RpgState = applyRpg(startRpg(), { type: 'rpg/night', order })
  const fight = (foe: string, tries: number) => {
    state = applyRpg(state, { type: 'rpg/meet', foe, how: 'met', at: [12, 0] })
    const now = play(nightApproach(players, tries), state.fight!.order)
    state = applyRpg({ ...state, fight: { ...state.fight!, now } }, { type: 'rpg/leave' })
    return now.over!
  }
  for (let at = 0; at < 3; at++) {
    for (const foe of tonightHere(state.night!).out) expect(fight(foe.id, 0)).toBe('won')
    state = applyRpg(state, { type: 'rpg/lamp', at: [43, 0] })
    state = applyRpg(state, { type: 'rpg/cross' })
  }
  // With this seed, spending every part loses the final fight every time.
  const square = state
  for (let replay = 0; replay < 6; replay++) {
    expect(fight('herald', 0)).toBe('lost')
    expect(state.night?.street).toBe(2)
    state = applyRpg(state, { type: 'rpg/cross' })
  }
  state = square
  const page = {
    until: async (what: string) => what,
    has: async (what: string) => what === '[data-paper=lamp]' ? state.night!.street === 2 : state.night!.street === 3,
    touch: async (what: string) => {
      if (what === '[data-do=onward]') state = applyRpg(state, { type: 'rpg/cross' })
    },
  }
  const attempts: number[] = []
  await winOnPaper(page, 'square', async (_, attempt) => {
    attempts.push(attempt)
    return fight('herald', attempt)
  }, 6, 'No win')
  expect(attempts).toEqual([0, 1])
  expect(state.night?.over).toBe('freed')
})

it('fails the walk when every available attempt loses', async () => {
  const attempts: number[] = []
  const page = { until: async (what: string) => what, has: async () => false, touch: async () => {} }
  await expect(winOnPaper(page, 'street', async (_, i) => {
    attempts.push(i)
    return 'lost'
  }, 6, 'No win')).rejects.toThrow('No win')
  expect(attempts).toEqual([0, 1, 2, 3, 4, 5])
})

it('covers the lantern after three attacks fail at the last lamp', () => {
  const heroes = FIVE.map(({ id }) => fighterOf(id, { element: 'radiance', style: 'blade', part: 'striker', habit: 'held', flourish: 'finisher' }))
  const carried = Object.fromEntries(heroes.map(({ id }, index) => [id, { health: index < 2 ? 26 : 52, breath: 26, ring: 0 }]))
  const results = Array.from({ length: 4 }, (_, attempt) => play(nightApproach(players, attempt), {
    encounter: 'masks', party: heroes.map(h => h.id), heroes, carried, bonds: [], seed: 1, rank: 2, difficulty: 'stroll', light: { now: 45, most: 100 },
  }))
  expect(results.map(fight => fight.over)).toEqual(['lost', 'lost', 'lost', 'won'])
})
