import { describe, expect, it } from 'vitest'
import { REFRESHED_CAST } from '../story/roster-revision'
import type { StoryPack } from '../story/pack'
import { noPack } from '../story/placeholders'
import { REGION_TOWNS } from './turn'
import { expansionReadiness } from './roster'

describe('regional activation', () => {
  it('accepts base-only art, and refuses an incomplete or misassigned build', () => {
    const newcomers = Array.from({ length: 200 }, (_, index) => String(9920001 + index))
    const actors = [...REFRESHED_CAST, ...newcomers]
    const jobs = Array.from({ length: 25 }, (_, id) => 'job-' + id)
    const placements = actors.map((actor, index) => ({
      actor, town: REGION_TOWNS[Math.floor(index / 50)]!, class: String(index % 50), profession: jobs[Math.floor(index % 50 / 2)]!,
    }))
    const pack: StoryPack = {
      ...noPack(),
      cast: { umas: actors.map(characterId => ({ characterId, name: 'Stand-in' })) },
      world: { expansionCast: newcomers },
      bibles: new Map(actors.map(characterId => [characterId, { characterId }])),
      scripted: new Map(actors.map(id => [id, new Set(Array.from({ length: 78 }, (_, i) => String(i)))])),
      town: { professions: jobs.map(id => ({ id, name: 'Office', at: 'plaza', partners: [actors[0]!, actors[1]!], off: 'monday' })) },
    }
    expect(expansionReadiness(pack, placements, new Set(newcomers))).toMatchObject({ ready: true, completeClasses: 50 })
    expect(expansionReadiness(pack, placements, new Set(newcomers.slice(1)))).toMatchObject({ ready: false, missingBaseArt: 1 })
    expect(expansionReadiness(pack, [...placements.slice(1), placements[1]!], new Set(newcomers)).ready).toBe(false)
  })
})
