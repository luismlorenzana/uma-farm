import { expect, it } from 'vitest'
import { newLove, newRosterUma, newSave } from '../save/v4'
import { noPack } from '../story/placeholders'
import { professionShift, professionWorker, WEEKDAYS, type TownProfession } from '../town/professions'
import { finishRegionalPlayPhase, skipRegionalDaytime, startRegionalPlay } from './play'
import { regionalStaff } from './staff'
import { regionalPhaseKey, REGION_TOWNS } from './turn'

it('scopes 125 offices and their farm shifts to 250 unique residents for every day of the week', () => {
  const professionals = Array.from({ length: 250 }, (_, i) => String(9950001 + i))
  const jobs: TownProfession[] = Array.from({ length: 25 }, (_, index) => ({
    id: 'job-' + index, name: 'Office ' + index, at: 'plaza',
    off: WEEKDAYS[index % WEEKDAYS.length]!,
    partners: [professionals[index * 2]!, professionals[index * 2 + 1]!],
  }))
  const base = { ...noPack(), town: { professions: jobs } }
  const placements = professionals.map((actor, i) => ({
    actor, town: REGION_TOWNS[Math.floor(i / 50)]!, class: String(i % 50), profession: jobs[Math.floor(i % 50 / 2)]!.id,
  }))
  const staff = regionalStaff(base, placements)
  const storyFor = (town: (typeof REGION_TOWNS)[number]) => ({ ...base, town: staff.town[town] })
  const fresh = newSave('region-staff', '2026-12-02T12:00:00Z')
  const save = {
    ...fresh,
    roster: Object.fromEntries(professionals.map(id => [id, { ...newRosterUma(1), farmhand: 1 }])),
    love: Object.fromEntries(professionals.map(id => [id, newLove()])),
  }
  let state = startRegionalPlay(save, staff.homeTown)
  for (const [index, weekday] of WEEKDAYS.entries()) {
    const day = index + 1
    const morning = state
    const todayWorkers = new Set<string>()
    for (const town of morning.turn.towns) {
      const pack = storyFor(town)
      expect(pack.town.professions).toHaveLength(25)
      state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), storyFor)
      const shifted = new Set(state.days[town]?.crew?.lines.map(line => line.id))
      for (const job of pack.town.professions!) {
        const provider = professionWorker(pack, state.save, day, job.id)
        const farmhands = job.partners.filter(id => id !== null && professionShift(pack, id, day) === 'farm')
        if (weekday === job.off) {
          expect(provider).toBeNull()
          expect(farmhands).toHaveLength(0)
        } else {
          expect(staff.homeTown[provider!]).toBe(town)
          expect(farmhands).toHaveLength(1)
          expect(shifted.has(farmhands[0]!)).toBe(true)
        }
        for (const id of job.partners.filter(id => id !== null)) {
          expect(todayWorkers.has(id)).toBe(false)
          todayWorkers.add(id)
          expect(shifted.has(id)).toBe(farmhands.includes(id))
        }
      }
      state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), storyFor)
    }
    expect(todayWorkers.size).toBe(250)
    if (day === 1) {
      const afternoon = finishRegionalPlayPhase(morning, regionalPhaseKey(morning.turn), storyFor)
      const later = skipRegionalDaytime(afternoon, regionalPhaseKey(afternoon.turn), 'town-5', storyFor)
      expect(later.turn).toMatchObject({ day, index: 2, phase: 'morning', spent: 0 })
      expect(later.days['town-1']).toBe(afternoon.days['town-1'])
      expect(later.days['town-2']?.crew?.lines.length).toBeGreaterThan(0)
      expect(later.days['town-5']?.crew).toBeUndefined()
      expect(() => skipRegionalDaytime(later, regionalPhaseKey(afternoon.turn), 'night', storyFor)).toThrow('already ended')
      const skipped = skipRegionalDaytime(later, regionalPhaseKey(later.turn), 'night', storyFor)
      expect(skipped).toEqual(state)
      expect(() => skipRegionalDaytime(skipped, regionalPhaseKey(skipped.turn), 'night', storyFor)).toThrow('during the day')
    }
    state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), storyFor)
    expect(state.turn.day).toBe(day + 1)
  }
  expect(() => regionalStaff(base, [...placements, placements[0]!])).toThrow('Invalid regional profession assignment')
  expect(regionalStaff(base, placements.slice(1)).town['town-1'].professions?.[0]?.partners).toEqual([null, professionals[1]])
})
