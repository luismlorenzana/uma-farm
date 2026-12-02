import { describe, expect, it } from 'vitest'
import { growCrops, payTheBin, runNight, turnCalendar } from '../night/end-day'
import { newSave, type FarmSave } from '../save/v4'
import { addGoods } from '../save/warehouse'
import {
  finishRegionalPhase, parseRegionalTurn, REGION_TOWNS, regionalActionsLeft, regionalPhaseKey,
  spendRegionalActions, startRegionalTurn, townInPlay, type RegionalDayRules,
} from './turn'

const rules: RegionalDayRules<string[]> = {
  finishMorning: (state, town) => [...state, 'morning ' + town],
  settleFarm: (state, town) => [...state, 'settle ' + town],
  advanceDate: (state, date) => [...state, 'date ' + date],
}

describe('the regional day', () => {
  it('runs each crew once, has one night, and settles every farm before the next date', () => {
    let current = { state: [] as string[], turn: startRegionalTurn(30, REGION_TOWNS) }
    function finish() {
      const phase = regionalPhaseKey(current.turn)
      current = finishRegionalPhase(current.state, current.turn, phase, rules)
      expect(() => finishRegionalPhase(current.state, current.turn, phase, rules)).toThrow('already ended')
    }
    for (const town of REGION_TOWNS) {
      expect(current.turn.day).toBe(30)
      expect(townInPlay(current.turn)).toBe(town)
      expect(regionalActionsLeft(current.turn)).toBe(2)
      finish()
      expect(regionalActionsLeft(current.turn)).toBe(3)
      finish()
    }
    expect(townInPlay(current.turn)).toBeNull()
    expect(current.turn.day).toBe(30)
    const night = regionalPhaseKey(current.turn)
    current.turn = spendRegionalActions(current.turn, night, 10)
    expect(() => spendRegionalActions(current.turn, night, 1)).toThrow('aren’t enough')
    expect(parseRegionalTurn(JSON.parse(JSON.stringify(current.turn)))).toEqual(current.turn)
    finish()
    expect(current.turn.day).toBe(31)
    expect(current.state).toEqual([
      ...REGION_TOWNS.map(town => 'morning ' + town),
      ...REGION_TOWNS.map(town => 'settle ' + town),
      'date 31',
    ])
  })

  it('validates saves and accepts the alternate budget in the two-town pilot', () => {
    const turn = startRegionalTurn(12, REGION_TOWNS.slice(0, 2), 'ten')
    const afternoon = finishRegionalPhase([], turn, regionalPhaseKey(turn), rules).turn
    expect(regionalActionsLeft(afternoon)).toBe(5)
    expect(() => parseRegionalTurn({ ...turn, phase: 'night' })).toThrow('every town')
    expect(() => parseRegionalTurn({ ...turn, spent: 6 })).toThrow('expected 0–5')
    expect(() => parseRegionalTurn({ ...turn, towns: ['town-1', 'town-1'] })).toThrow('unique towns')
  })

  it('settles real shipping bins separately across four seasons with one shared date', () => {
    const first: Record<string, FarmSave> = Object.fromEntries(REGION_TOWNS.map(town =>
      [town, newSave(town, '2026-12-02T12:00:00.000Z')]))
    const farmRules: RegionalDayRules<typeof first> = {
      finishMorning: (state, town) => town === 'town-2'
        ? { ...state, [town]: { ...state[town]!, bin: addGoods(state[town]!.bin, 'carrot', 1, 1) } }
        : state,
      settleFarm: (state, town) => ({ ...state, [town]: runNight(state[town]!, {}, [{ run: payTheBin }, { run: growCrops }]) }),
      advanceDate: (state, expected) => Object.fromEntries(Object.entries(state).map(([town, farm]) => {
        const advanced = runNight(farm, {}, [{ run: turnCalendar }])
        expect(advanced.calendar.day).toBe(expected)
        return [town, advanced]
      })),
    }
    let current = { state: first, turn: startRegionalTurn(1, REGION_TOWNS) }
    for (let phase = 0; phase < 120 * 11; phase++) {
      current = finishRegionalPhase(current.state, current.turn, regionalPhaseKey(current.turn), farmRules)
    }
    expect(current.turn.day).toBe(121)
    expect(current.state['town-2']!.diary.shipped.carrot).toBe(120)
    expect(current.state['town-2']!.gold).toBeGreaterThan(first['town-2']!.gold)
    expect(current.state['town-1']!.gold).toBe(first['town-1']!.gold)
    expect(current.state['town-1']!.diary.shipped).toEqual({})
  })
})
