import { describe, expect, it } from 'vitest'
import { order } from '../sim/five'
import { careful, colours, strikes } from '../sim/players'
import { rate } from '../sim/run'
import { prepare } from './battle'
import { meetingsOf, type Named } from './meetings'

const named = (slot: string, rank: Named['rank'], coven: Named['coven'] = 'storm'): Named => ({ slot, rank, coven, ...(rank === 'queen' && { other: 'steel' as const }) })

it('knows her opening, and teaches a team one thing a chapter', () => {
  expect(meetingsOf('opening')).toEqual([{ encounter: 'first' }])
  expect(['strike/road', 'strike/objective', 'lost/road'].map(id => meetingsOf(`party/3/${id}`)[0]!.encounter)).toEqual(['chain', 'five', 'quick'])
  // Anywhere else it's one of the streets', and the same one every time.
  const [one] = meetingsOf('home/somewhere/street-1/road')
  expect(['chain', 'glass', 'hunt', 'quick']).toContain(one!.encounter)
  expect(meetingsOf('home/somewhere/street-1/road')).toEqual([one])
})

it('puts whoever is below the first beside her, and meets two of a rank one after the other', () => {
  const free = meetingsOf('pair/1/free/objective', [named('a.l-1', 'lieutenant'), named('b.l-1', 'lieutenant', 'steel'), named('a.h-1', 'herald')])
  expect(free).toHaveLength(1)
  expect(free[0]!.leads!.map(one => [one.slot, !!one.back])).toEqual([['a.h-1', false], ['a.l-1', true], ['b.l-1', true]])
  const node = meetingsOf('home/x/node/objective', [named('a.q', 'queen'), named('b.q', 'queen', 'steel')])
  expect(node.map(one => one.leads!.map(lead => lead.slot))).toEqual([['a.q'], ['b.q']])
  for (const { encounter, leads } of [...free, ...node]) expect(prepare(order(encounter, { leads: leads! })).foes.filter(foe => foe.masks)).toHaveLength(leads!.length)
})

it('can be lost alone, and is won by using their colours', () => {
  for (const id of ['strike/road', 'strike/objective', 'lost/objective', 'lieutenant/road']) {
    const { encounter, light } = meetingsOf(`party/1/${id}`)[0]!, more = light ? { light: { now: light, most: light } } : {}
    expect(rate(strikes, encounter, 100, more).won, id).toBeLessThan(0.1)
    expect(rate(careful({ parts: true }), encounter, 100, more).won, id).toBe(1)
    expect(rate(colours({ cover: true }), encounter, 100, more).won, id).toBe(1)
  }
})

describe('one new idea a fight, in the order HR32 teaches them (#454)', () => {
  it('plays passing on a team\'s road, glass in that chapter\'s fight, then guarding in the team\'s next', () => {
    expect(['strike/road', 'strike/objective', 'lost/objective'].map(id => meetingsOf(`party/1/${id}`)[0]!.encounter)).toEqual(['chain', 'five', 'hunt'])
  })
})
