import { expect, it } from 'vitest'
import { beginHollow, canFullBloom, hollowStep, type HollowInput } from './hollow'

it('dazzles opposing elements, passes an action to a companion and opens a team Bloom', () => {
  const input: HollowInput = {
    fighters: [
      { id: 'reed', element: 'flame', style: 'blade', hp: 14, power: 3, guard: 0 },
      { id: 'ivy', element: 'frost', style: 'spell', hp: 14, power: 3, guard: 0 },
      { id: 'fern', element: 'tide', style: 'shot', hp: 14, power: 3, guard: 0 },
    ],
    enemies: [
      { id: 'mist', element: 'frost', weak: 'shot', name: 'Mist', hp: 8, shield: 2, power: 3 },
      { id: 'cinder', element: 'flame', weak: 'shot', name: 'Cinder', hp: 8, shield: 2, power: 3 },
    ],
    lantern: 15, focus: 2, ration: false, preparation: { spark: {}, gear: {} },
  }
  let fight = hollowStep(beginHollow(input), { kind: 'light' })
  fight = hollowStep(fight, { kind: 'guard', actor: 'fern', target: 'lantern' })
  fight = hollowStep(fight, { kind: 'strike', actor: 'reed', target: 'mist' })
  expect(fight.enemies[0]).toMatchObject({ dazzled: true, health: 5 })
  expect(fight.relay).toBe('reed')
  fight = hollowStep(fight, { kind: 'pass-light', actor: 'reed', target: 'fern' })
  expect(fight.fighters[2]?.acted).toBe(false)
  expect(fight.relay).toBeNull()
  fight = hollowStep(fight, { kind: 'strike', actor: 'ivy', target: 'cinder' })
  expect(canFullBloom(fight)).toBe(true)
  expect(hollowStep(fight, { kind: 'full-bloom', actor: 'fern' }).result).toBe('victory')
})

it('rekindles a Guttered fighter and spends a prepared Duo Bloom only once', () => {
  const input: HollowInput = {
    fighters: [
      { id: 'reed', style: 'blade', hp: 2, power: 3, guard: 0 },
      { id: 'ivy', style: 'spell', hp: 14, power: 3, guard: 0, duo: true },
    ],
    enemies: [{ id: 'mist', weak: 'shot', name: 'Mist', hp: 30, shield: 2, power: 6 }],
    lantern: 15, focus: 2, ration: false, preparation: { spark: { ivy: 25 }, gear: {} },
  }
  let fight = hollowStep(beginHollow(input), { kind: 'light' })
  for (let round = 0; round < 2; round++) {
    fight = hollowStep(fight, { kind: 'guard', actor: 'reed', target: 'lantern' })
    fight = hollowStep(fight, { kind: 'guard', actor: 'ivy', target: 'lantern' })
  }
  expect(fight.fighters[0]?.health).toBe(0)
  fight = hollowStep(fight, { kind: 'rekindle', actor: 'ivy', target: 'reed' })
  expect(fight.fighters[0]?.health).toBe(1)
  fight = hollowStep(fight, { kind: 'duo-bloom', actor: 'ivy', target: 'mist' })
  expect(fight.enemies[0]?.health).toBe(21)
  expect(fight.fighters[1]?.duoUsed).toBe(true)
  expect(() => hollowStep(fight, { kind: 'duo-bloom', actor: 'ivy', target: 'mist' })).toThrow()
})
