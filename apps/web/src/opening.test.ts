// The opening the game goes live with, before any story is released to it: it has her first fight, it can be won and lost, and it names
// every place Life would otherwise read the id of.
import * as rpg from '@farm/rules/battle'
import type { Scene } from '@luismlorenzana/uma-engine'
import { MAPS } from '@luismlorenzana/uma-life'
import { expect, it } from 'vitest'
import { careful, strikes } from '../../../packages/rules/sim/players'
import { play } from '../../../packages/rules/sim/run'
import { openingPack, openingPieces } from './opening'

const pieces = openingPieces(), data = <T>(id: string) => pieces.find((one) => one.id === id)?.data as T

it('has one fight, with her friend gone and the meeting after it', async () => {
  const { steps } = data<Scene>('heroine/sample-heroine/opening-2'), at = steps.findIndex((step) => 'battle' in step), said = steps.map((step) => JSON.stringify(step))
  expect(steps.filter((step) => 'battle' in step)).toEqual([{ battle: 'opening' }])
  // Nobody but you sees her light up.
  expect(said.slice(0, at)).toContain('{"move":"sample-friend","to":"away"}'); expect(said.slice(at).join()).not.toContain('"say":"sample-friend"')
  expect(steps.at(-1)).toEqual({ earn: 'tier/met' })
  expect((await openingPack()).files.size).toBeGreaterThan(0)
})
it('is always won by somebody who thinks, and never by somebody who only strikes', () => {
  const sheet = data<rpg.HeroineSheet>('sheet/sample-heroine')
  for (let seed = 1; seed <= 400; seed++) {
    const order: rpg.Order = { party: ['sample-heroine'], bonds: [], encounter: 'first', seed: seed * 7919, heroes: [rpg.aloneOf('sample-heroine', sheet)], panes: [] }
    expect([play(careful({ parts: true }), order).over, play(strikes, order).over]).toEqual(['won', 'lost'])
  }
})
it('names every quarter, every farm, and nobody from the story', () => {
  const names = MAPS.farm.areas.flatMap(({ id }) => [data<{ name: string }>(`place/${id}`)?.name, data<{ name: string }>(`place/${id}-farm`)?.name])
  expect(names.every(Boolean)).toBe(true); expect(new Set(names).size).toBe(10)
  for (const { id } of MAPS.farm.areas) expect(names.join().toLowerCase()).not.toContain(id)
})
