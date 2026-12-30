// Running the city (docs/city.md): what has to stay true of standing, the four steps and what a finished project changes.
import { describe, expect, it } from 'vitest'
import { answer, boonsOf, CITY, cut, dealKind, effectOf, isCouncilDay, KINDS, levels, matterOn, refill, signIn, sitting, startCity, stepOf, whoBrings, type City } from './city'
import { QUARTERS } from './index'

const fresh = (day = 1) => refill(startCity(), day)

describe('standing', () => {
  it('starts at 3 in every quarter, and an answer at the desk pleases the quarter it serves', () => {
    expect(Object.values(startCity().standing)).toEqual([3, 3, 3, 3, 3])
    const small = matterOn(fresh(), 1, 0)
    if (small.kind !== 'door') throw new Error('the first matter is a public work')
    expect(answer(fresh(), small, 0, 1).standing[small.project.quarter]).toBe(4)
  })
  it('never goes past 10', () => {
    let city: City = { ...startCity(), standing: { ...startCity().standing, market: 10 } }
    city = answer(city, { kind: 'small', quarters: ['market', 'hill'] }, 0, 1)
    expect(city.standing.market).toBe(10)
  })
})

describe('the projects in hand', () => {
  it('holds three public works that aren\'t open, the lowest standing first and then in order', () => {
    expect(fresh().projects.map(one => one.id)).toEqual(['works/market/1', 'works/hill/1', 'works/river/1'])
    const leaning = refill({ ...startCity(), standing: { market: 5, hill: 5, river: 5, works: 1, shore: 2 } }, 1)
    expect(leaning.projects.map(one => one.quarter)).toEqual(['works', 'shore', 'market'])
  })
  it('brings a quarter\'s next rank only once the last is open', () => {
    const city = { ...startCity(), projects: [{ id: 'works/market/1', quarter: 'market' as const, rank: 1 as const, step: 'build' as const, since: 1 }] }
    expect(refill(city, 1).projects.filter(one => one.quarter === 'market')).toHaveLength(1)
  })
})

describe('the four steps', () => {
  it('opens a door at the desk, passes a vote on the council\'s day, works its days, and waits for its ribbon', () => {
    let city = fresh(), matter = matterOn(city, 1, 0)
    if (matter.kind !== 'door') throw new Error('a door first')
    city = answer(city, matter, 1, 1)
    const id = matter.project.id, project = () => city.projects.find(one => one.id === id)!
    expect(project()).toMatchObject({ step: 'vote', choice: 1 })
    expect(sitting(city, 7)).toBe(city)
    city = sitting(city, 8); expect(project()).toMatchObject({ step: 'build', since: 8 })
    expect(stepOf(project(), 9)).toBe('build'); expect(stepOf(project(), 10)).toBe('ribbon')
    expect(cut(city, id, 9)).toBe('There\'s no ribbon to cut.')
    const open = cut(city, id, 10) as City
    expect(open.projects.find(one => one.id === id)!.step).toBe('open'); expect(open.standing.market).toBe(3 + CITY.standing.desk + CITY.standing.open)
    expect(signIn(open, 'market')?.id).toBe(id); expect(effectOf(open.projects.find(one => one.id === id)!)).toBe('camp')
  })
  it('sits on the first day of each week from the second, and never votes a line sent the same day', () => {
    expect([1, 7, 8, 14, 15, 22].map(isCouncilDay)).toEqual([false, false, true, false, true, true])
    let city = fresh(); const matter = matterOn(city, 8, 0)
    city = answer(city, matter, 0, 8)
    expect(sitting(city, 8).projects.some(one => one.step === 'build')).toBe(false)
  })
  it('lets the council say no, and a line that fails waits for the next sitting', () => {
    let city = fresh(); city = answer(city, matterOn(city, 1, 0), 0, 1)
    expect(sitting(city, 8, () => false).projects.some(one => one.step === 'vote')).toBe(true)
  })
  it('has a small matter between two different quarters when nothing waits for a door', () => {
    for (let day = 1; day < 40; day++) {
      const matter = matterOn(startCity(), day, day * 13)
      expect(matter.kind).toBe('small')
      if (matter.kind === 'small') expect(matter.quarters[0]).not.toBe(matter.quarters[1])
    }
  })
})

describe('her project', () => {
  const bonds = { a: { tier: 'friend', bar: 40 }, b: { tier: 'trusted', bar: 10 }, c: { tier: 'met', bar: 90 }, d: { tier: 'trusted', bar: 60 } }
  it('comes from whoever\'s closest, once she\'s a Friend, one at a time, and never twice', () => {
    expect(whoBrings(startCity(), bonds)).toBe('d')
    const matter = matterOn(fresh(), 1, 0, { her: 'd', quarter: 'shore' })
    expect(matter).toMatchObject({ kind: 'hers', her: 'd', quarter: 'shore' })
    const city = answer(fresh(), matter, 0, 1)
    expect(city.projects.find(one => one.her === 'd')).toMatchObject({ step: 'vote', quarter: 'shore', kind: dealKind('d') })
    expect(whoBrings(city, bonds)).toBeUndefined()
    const done = { ...city, projects: city.projects.map(one => (one.her ? { ...one, step: 'open' as const } : one)) }
    expect(whoBrings(done, bonds)).toBe('b')
    expect(whoBrings(startCity(), { c: bonds.c })).toBeUndefined()
  })
  it('stands in her quarter, and pleases hers or the lowest, as you answer', () => {
    const city = { ...fresh(), standing: { ...fresh().standing, works: 1 } }, matter = matterOn(city, 1, 0, { her: 'd', quarter: 'shore' })
    expect(answer(city, matter, 0, 1).standing.shore).toBe(4); expect(answer(city, matter, 1, 1).standing.works).toBe(2)
    expect(answer(city, matter, 1, 1).projects.find(one => one.her)!.quarter).toBe('shore')
  })
  it('keeps the pack\'s kind when it sends one, and deals one from her id when it doesn\'t', () => {
    const matter = matterOn(fresh(), 1, 0, { her: 'd', quarter: 'shore' })
    expect(answer(fresh(), matter, 0, 1, 'clinic').projects.find(one => one.her)!.kind).toBe('clinic')
    expect(KINDS).toContain(dealKind('anyone')); expect(dealKind('anyone')).toBe(dealKind('anyone'))
  })
})

describe('what a finished project changes', () => {
  it('counts a level for each open project that gives an effect, up to three, and says what that does', () => {
    const open = (id: string, quarter: (typeof QUARTERS)[number], kind: (typeof KINDS)[number]) => ({ id, quarter, her: id, kind, step: 'open' as const, since: 1 })
    const city: City = { ...startCity(), projects: ['a', 'b', 'c', 'd'].map(id => open(id, 'market', 'kitchen')) }
    expect(levels(city).suppers).toBe(3); expect(levels(city, ['lamps']).lamps).toBe(1)
    expect(boonsOf(levels(city))).toMatchObject({ suppers: 3, lampLight: 0, camps: 1, bench: 0 })
    expect(boonsOf({ suppers: 0, lamps: 3, ways: 2, bench: 1, camp: 3, cheer: 2 })).toEqual({ suppers: 0, lampLight: 12, ways: 2, bench: 1, camps: 3, campLight: 10, cheer: 2 })
  })
})

describe('a season at the desk', () => {
  /** Somebody who answers every day, cuts every ribbon the day it's ready, and lets the council pass everything. */
  function season(days: number, choose: (day: number) => 0 | 1 = () => 0) {
    let city = fresh()
    for (let day = 1; day <= days; day++) {
      city = sitting(city, day)
      for (const one of city.projects) if (stepOf(one, day) === 'ribbon') city = cut(city, one.id, day) as City
      city = answer(city, matterOn(city, day, 5), choose(day), day)
    }
    return city
  }
  it('opens every quarter\'s first public work within a season, and the third ranks come later', () => {
    const city = season(30), open = city.projects.filter(one => one.step === 'open')
    expect(open.filter(one => one.rank === 1)).toHaveLength(5)
    expect(open.some(one => one.rank === 3)).toBe(false)
    expect(open.length).toBeGreaterThanOrEqual(8)
  })
})
