import { createRules, Refusal, story } from '@luismlorenzana/uma-engine'
import { expect, it } from 'vitest'
import { hollowRules } from './hollow'

const save = createRules('farm', [story, hollowRules])
const begin = () => save.begin({ owner: 'me', player: { name: 'Rook', pronouns: 'they' }, packs: { standIn: { release: 'r1', sha256: 'a'.repeat(64) } }, id: 'save-0001', seed: 1, at: 0 })

it('keeps the Hollow in the save, and refuses what its rules refuse, in their own words', () => {
  const fresh = begin()
  expect(fresh.state.rpg).toEqual({ won: {}, glass: [] })
  expect(() => save.send(fresh, { type: 'rpg/again' }, 1)).toThrow(Refusal)
  expect(save.replay(fresh)).toEqual(fresh.state)
})
