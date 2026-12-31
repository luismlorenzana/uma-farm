// docs/night.md: an unfinished night brought back on reopening, from the day's page and from a trip's By night; the lantern's colour on
// the street, grey lowered; and a lamp talk they haven't had.
import type { Library } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { colourReach } from '../battle/stage/street'
import { resumeAt } from '../ChapterPages'
import { byNight } from '../road/Road'
import { lampTalk } from './team'

describe('a night you closed the game in (docs/night.md, "Going down")', () => {
  it('sends the day\'s page back into it, wherever it was, before a trip', () => {
    expect(resumeAt({ rpg: { night: { street: 1 } } })).toBe('night')
    expect(resumeAt({ rpg: { night: { street: 1 } }, road: { trip: 'sample-town' } })).toBe('night')
    expect(resumeAt({ road: { trip: 'sample-town' } })).toBe('road/sample-town')
    expect(resumeAt({ rpg: {} })).toBeUndefined()
  })
  it('lets a trip\'s By night carry it on in that mirror, and otherwise waits for tomorrow or goes down', () => {
    expect(byNight({ night: { region: 'storm-steel' } as never, lastNight: 4 }, 'storm-steel', 4)).toBe('carry-on')
    expect(byNight({ lastNight: 4 }, 'storm-steel', 4)).toBe('tomorrow')
    expect(byNight({ night: { region: 'tide-dream' } as never, lastNight: 4 }, 'storm-steel', 5)).toBe('down')
  })
})

describe('the lantern on the street (HR3)', () => {
  it('shows colour only raised: lowered you see in grey, and in Shade\'s half it reaches half as far', () => {
    expect(colourReach(null, false)).toBe(0); expect(colourReach('shade', false)).toBe(0)
    expect(colourReach(null, true)).toBe(6.8); expect(colourReach('shade', true)).toBe(3.4)
  })
})

describe('a lamp talk (docs/night.md, "The night\'s extras")', () => {
  const talk = (n: number) => ({ cast: ['a', 'b'], steps: [{ say: 'a', line: `Talk ${n}, first.` }, { say: 'b', line: `Talk ${n}, second.` }] })
  const library = { list: async () => [1, 2, 3].map((n) => ({ id: `party/1/chat/lamp/${n}`, kind: 'scene' })), find: async (id: string) => ({ data: talk(Number(id.split('/').pop())) }) } as unknown as Library
  it('is one they haven\'t had, and says which, so the save can keep it heard', async () => {
    const first = await lampTalk(library, 1, ['ada', 'bel', 'cass', 'dot', 'eve'], () => false, 0)
    expect(first.scene).toBe('party/1/chat/lamp/1'); expect(first.lines.map((one) => one.line)).toEqual(['Talk 1, first.', 'Talk 1, second.'])
    const next = await lampTalk(library, 1, ['ada', 'bel', 'cass', 'dot', 'eve'], (id) => id === first.scene, 0)
    expect(next.scene).toBe('party/1/chat/lamp/2')
    // Once they've had them all, they come round again.
    expect((await lampTalk(library, 1, ['ada'], () => true, 0)).scene).toBe('party/1/chat/lamp/1')
  })
})
