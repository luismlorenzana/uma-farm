import { describe, expect, it } from 'vitest'
import { growCrops, payTheBin, runNight, turnCalendar } from '../night/end-day'
import { newSave, type FarmSave } from '../save/v4'
import { addGoods } from '../save/warehouse'
import { storyTown, townSector } from './tier'
import {
  finishRegionalPhase, parseRegionalTurn, REGION_TOWNS, regionalActionsLeft, regionalPhaseKey,
  spendRegionalActions, startRegionalTurn, townInPlay, type RegionalDayRules,
} from './turn'

const rules: RegionalDayRules<string[]> = {
  finishMorning: (state, town) => [...state, 'morning ' + town],
  settleFarm: (state, town) => [...state, 'settle ' + town],
  advanceDate: (state, date) => [...state, 'date ' + date],
}
const franchiseOrder = ['town-1', 'town-2', 'town-5', 'town-4', 'town-3'] as const

describe('the regional day', () => {
  it('runs each crew once, has one night, and settles every farm before the next date', () => {
    let current = { state: [] as string[], turn: startRegionalTurn(30, REGION_TOWNS) }
    function finish() {
      const phase = regionalPhaseKey(current.turn)
      current = finishRegionalPhase(current.state, current.turn, phase, rules)
      expect(() => finishRegionalPhase(current.state, current.turn, phase, rules)).toThrow('already ended')
    }
    expect(current.turn.towns.map(storyTown)).toEqual(['willowmere', 'rookhaven', 'heronsford', 'emberwick', 'larkcliff'])
    expect(townSector('heronsford')).toBe('town-5')
    expect(townSector('larkcliff')).toBe('town-3')
    for (const town of franchiseOrder) {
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
      ...franchiseOrder.map(town => 'morning ' + town),
      ...franchiseOrder.map(town => 'settle ' + town),
      'date 31',
    ])
  })

  it('finishes a saved day in its original order and switches the next morning', () => {
    const saved = parseRegionalTurn({
      day: 16, towns: REGION_TOWNS, index: 2, phase: 'afternoon', spent: 2, budget: 'five',
    })
    expect(townInPlay(saved)).toBe('town-3')
    expect(regionalActionsLeft(saved)).toBe(1)
    let current = { state: [] as string[], turn: saved }
    const finish = () => { current = finishRegionalPhase(current.state, current.turn, regionalPhaseKey(current.turn), rules) }
    for (const town of ['town-4', 'town-5']) {
      finish()
      expect(current.turn).toMatchObject({ day: 16, phase: 'morning', spent: 0 })
      expect(townInPlay(current.turn)).toBe(town)
      finish()
    }
    finish()
    expect(current.turn.phase).toBe('night')
    finish()
    expect(current.state).toEqual([
      'morning town-4', 'morning town-5', ...REGION_TOWNS.map(town => 'settle ' + town), 'date 17',
    ])
    expect(current.turn).toMatchObject({ day: 17, phase: 'morning', index: 0, spent: 0, towns: franchiseOrder })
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
