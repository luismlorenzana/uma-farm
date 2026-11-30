import { describe, expect, it } from 'vitest'
import { LAUNCH_CAST } from '../story/launch'
import { isRetiredUma } from '../story/roster-revision'
import { nightVisitCount } from '../romance/long-game'
import { celebrationDate } from './long-game'
import { parseStored } from './save'
import { upgradeRoster } from './upgrade-roster'
import { marriedCount, newLove, newRosterUma, newSave, REGION_IDS } from './v4'

const now = '2026-11-21T12:00:00.000Z'
const retired = LAUNCH_CAST.filter(isRetiredUma)
const survivor = (i: number) => String(9900000 + i)
const couple = (wed: number) => ({ ...newLove(), stage: 'spouse' as const, wed })

function weddingFarm(count: number) {
  const save = newSave('synthetic-owner', now)
  save.calendar.day = 222
  const weddings = [...retired, ...Array.from({ length: Math.max(0, count - retired.length) }, (_, i) => survivor(i))].slice(0, count)
  save.roster = Object.fromEntries(weddings.map(id => [id, newRosterUma(1)]))
  save.love = Object.fromEntries(weddings.map((id, i) => [id, couple(i === 49 ? 222 : i + 2)]))
  save.longGame = { celebrations: {}, love: {}, weddings }
  save.homestead.married = count
  return save
}

describe('the refreshed roster save', () => {
  it('preserves already earned thresholds and earns future ones from active spouses', () => {
    const old = weddingFarm(49)
    const save = upgradeRoster(old)
    expect(marriedCount(save)).toBe(42)
    expect(celebrationDate(save, 'cohort:45')).toBe(47)
    expect(celebrationDate(save, 'cohort:50')).toBeNull()
    for (let n = 43; n <= 50; n++) {
      const id = survivor(n + 100)
      save.roster[id] = newRosterUma(222)
      save.love[id] = couple(222)
      save.longGame!.weddings.push(id)
      expect(celebrationDate(save, 'cohort:50')).toBe(n === 50 ? 222 : null)
    }
    expect(celebrationDate(save, 'greater-festival')).toBe(342)
    expect(celebrationDate(save, 'cohort:45')).toBe(47)
  })

  it('round-trips the fifty-wedding festival, gifts, and high-water mark without retired spouses', () => {
    const old = weddingFarm(50)
    old.calendar.day = 350
    old.longGame!.celebrations = { 'cohort:50': 224, 'greater-festival': 349 }
    old.longGame!.gifts = [{ day: 225, key: 'carrot@1', crew: [retired[0]!, survivor(2)] }]
    old.longGame!.ending = { discoveries: 3, milestones: 4, workers: 50 }
    old.diary.read = ['cohort:50', 'greater-festival']
    const before = structuredClone(old)
    const save = upgradeRoster(old)
    expect(old).toEqual(before)
    expect(save.account).toEqual(old.account)
    expect(save.items).toEqual(old.items)
    expect(marriedCount(save)).toBe(43)
    expect(celebrationDate(save, 'cohort:50')).toBe(222)
    expect(celebrationDate(save, 'greater-festival')).toBe(342)
    expect(save.longGame!.celebrations).toEqual(old.longGame!.celebrations)
    expect(save.longGame!.ending).toEqual(old.longGame!.ending)
    expect(save.longGame!.gifts?.[0]?.crew).toEqual([survivor(2)])
    expect(parseStored(JSON.parse(JSON.stringify(save)))).toEqual(save)
    expect(upgradeRoster(save)).toBe(save)
  })

  it('prunes shared scene receipts, released reservations and night actors without reopening used visits', () => {
    const old = weddingFarm(0)
    const gone = retired[0]!
    const stay = survivor(1)
    old.roster = { [gone]: newRosterUma(1), [stay]: newRosterUma(1) }
    old.love = { [gone]: couple(2), [stay]: couple(3) }
    const visit = { day: old.calendar.day, kind: 'pajamas' as const, looks: [1], who: [gone] as [string] }
    old.longGame = { celebrations: {}, love: {}, weddings: [gone, stay], duos: [[gone, stay]], night: { day: old.calendar.day, visits: [visit] } }
    old.gallery[stay] = ['kept', `duo-${gone}-couch`]
    const trip = { region: REGION_IDS[0], supplies: [], left: 221, back: 224 }
    old.expeditions = [{ ...trip, party: [gone] }]
    old.today.chats = [gone, stay]
    const save = upgradeRoster(old)
    expect(save.today.chats).toEqual([stay])
    expect(save.longGame!.night).toEqual({ day: 222, visits: [], removed: 1 })
    expect(nightVisitCount(save)).toBe(1)
    expect(save.expeditions).toEqual([])
    expect(save.gallery[stay]).toEqual(['kept'])
    expect(save.longGame!.duos).toEqual([])
    expect(save.love[stay]).toEqual(old.love[stay])
    expect(save.love[gone]).toBeUndefined()
  })
})
