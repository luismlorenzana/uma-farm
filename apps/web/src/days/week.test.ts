// docs/life.md. Play a week through the shipped Life command handlers with an invented cast.
import type { World } from '@luismlorenzana/uma-engine'
import { calendarOf, DATE_KINDS, datesWith, festivalOn, keepCalendar, MAPS, placeOf, STRANGER, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { farmLife, matterFor, streetSign, WORKS } from './projects'

const world = { game: 'farm', random: () => () => .32, read: () => undefined } as unknown as World
const ids = ['one', 'two', 'three', 'four']
const dates = DATE_KINDS.map((kind, i) => ({ n: i + 1, kind }))
const start = (): LifeState => ({
  ...farmLife.start(world),
  cast: Object.fromEntries(ids.map((id) => [id, { party: 1, area: MAPS.farm.areas[0]!.id, dates }])),
  bonds: Object.fromEntries(ids.map((id) => [id, { ...STRANGER, tier: 'dating' as const }])),
})
const play = (state: LifeState, ...commands: LifeCommand[]) => commands.reduce((s, command) => farmLife.apply(s, command, world).state, state)
const turn = { type: 'life/turn' } as const
const stayUp: LifeCommand = { type: 'life/evening', as: 'early', with: [] }
const talk = (id: string): LifeCommand => ({ type: 'life/visit', with: [id], as: 'talk' })

describe('the Farm week', () => {
  it('keeps the office, the street and the bonds separate through seven days, supper and a fair', () => {
    let state = start()
    const plain = calendarOf('farm')
    keepCalendar('farm', { ...plain, festivals: [{ id: 'paper', name: 'Paper day', season: 0, day: 6 }] })
    try {
      for (let day = 1; day <= 7; day++) {
        expect(state.day).toBe(day)
        const matter = matterFor(state), choice = day % 2 as 0 | 1
        const before = state.bonds
        state = play(state, { type: 'life/desk', matter, choice })
        const [quarter, , a, b] = WORKS[matter]!
        expect(state.bonds).toEqual(before)
        expect(streetSign(state, quarter)).toBe(choice ? b : a)
        expect(() => play(state, { type: 'life/desk', matter, choice })).toThrow()
        if (festivalOn('farm', day)) {
          expect(day).toBe(6)
          state = play(state, { type: 'life/festival', with: ['one'] }, { type: 'life/stop', stall: 3 })
          expect(state.visitsLeft).toBe(0)
          expect(() => play(state, turn)).toThrow()
          state = play(state, { type: 'life/dusk' })
          expect(state.evening?.as).toBe('festival')
        } else {
          const allowed = placeOf(state, 'farm', 'one')
          state = play(state, talk('one'))
          expect(state.at).toBe(allowed.area)
          expect(() => play(state, talk('one'))).toThrow()
          state = play(state, turn)
          if (day === 4) {
            state = play(state, { type: 'life/evening', with: ['two'], as: 'date', date: 1, early: true },
              { type: 'life/played' }, { type: 'life/played' }, { type: 'life/answer', answer: 'stay' })
            expect(state.bonds.two?.night).toBe(day)
          } else {
            state = play(state, turn, day === 2 ? { type: 'life/evening', with: ids, as: 'supper' } : stayUp)
            if (day === 2) expect(state.evening?.with).toEqual(ids)
          }
        }
        state = play(state, turn)
        if (state.morning) state = play(state, { type: 'life/morning-done' })
        expect(streetSign(state, quarter)).toBe(choice ? b : a)
      }
      expect(state.day).toBe(8)
    } finally { keepCalendar('farm', plain) }
  })
  it('offers each kind in season and honours either answer', () => {
    const day = play(start(), turn)
    expect(datesWith(day, 'farm', 'one', 7).map((date) => date.kind).sort()).toEqual([...DATE_KINDS].sort())
    for (const date of dates) {
      const ready = play(day, { type: 'life/evening', as: 'date', with: ['one'], date: date.n, early: true }, { type: 'life/played' }, { type: 'life/played' })
      expect(ready.evening?.stage).toBe('invite')
      for (const answer of ['stay', 'not-tonight'] as const) {
        const later = play(ready, { type: 'life/answer', answer })
        expect(later.bonds.one?.dates).toBe(1)
        expect(later.bonds.one?.night).toBe(answer === 'stay' ? day.day : undefined)
      }
    }
  })
})
