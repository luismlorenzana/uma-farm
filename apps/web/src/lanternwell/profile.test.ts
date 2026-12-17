import 'fake-indexeddb/auto'
import { webcrypto } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import { makeLanternwellRules, newLanternwellPlay, regionalPhaseKey, type LanternwellEdition } from '@farm/domain'
import { commitProfile, profileId, readProfile, StaleLanternwell } from './profile'

it('commits one revision across competing tabs and rebuilds the Home checkpoint from its own journal', async () => {
  const edition: LanternwellEdition = {
    version: 1, source: 'draft', places: [], people: [], teams: [], chapters: [],
    areas: Array.from({ length: 5 }, (_, i) => ({ id: 'quarter-' + i, name: 'Quarter ' + i, kind: 'quarter' })),
  }
  const rules = makeLanternwellRules(edition)
  const play = newLanternwellPlay(rules)
  const command = { kind: 'home-advance' as const, phase: regionalPhaseKey(play.home.turn) }
  const races = await Promise.allSettled([
    commitProfile('rehearsal-profile', 0, command, play, rules),
    commitProfile('rehearsal-profile', 0, command, play, rules),
  ])
  expect(races.filter(result => result.status === 'fulfilled')).toHaveLength(1)
  const failed = races.find(result => result.status === 'rejected')
  expect(failed?.reason).toBeInstanceOf(StaleLanternwell)
  expect((await readProfile('rehearsal-profile', rules)).play.home.turn.phase).toBe('afternoon')
  expect((await readProfile('other-owner', rules)).play.home.turn.phase).toBe('morning')
})

it('uses one edition ID after cache normalization changes property insertion order', async () => {
  vi.stubGlobal('crypto', webcrypto)
  try {
    const edition: LanternwellEdition = { version: 1, source: 'draft', areas: [], places: [], people: [], teams: [], chapters: [] }
    const reordered: LanternwellEdition = { chapters: [], people: [], places: [], areas: [], teams: [], source: 'draft', version: 1 }
    expect(await profileId('owner', reordered)).toBe(await profileId('owner', edition))
    expect(await profileId('different-owner', reordered)).not.toBe(await profileId('owner', edition))
  } finally { vi.unstubAllGlobals() }
})
