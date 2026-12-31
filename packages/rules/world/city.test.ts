// Running the city (docs/city.md): what has to stay true of standing, the four steps and what a finished project changes.
import { describe, expect, it } from 'vitest'
import { answer, baseEffects, BELT, beltOn, boonsOf, carried, CITY, cityDayOn, cleared, colourBack, contrary, council, cut, dealKind, effectOf, givenOn, interview, isCouncilDay, isRadioDay, KINDS, levels, matterOn, RADIO, radioQuestion, refill, signIn, sitting, startCity, stepOf, votesOn, waiting, whoBrings, type City } from './city'
import { GOODS, goodsOn, QUARTERS } from './index'
import { councilPace, deskPace } from '../sim/place'

const fresh = (day = 1) => refill(startCity(), day)

describe('standing', () => {
  it('starts at 3 in every quarter; a small matter pleases the quarter you side with, and a door pleases nobody until it opens', () => {
    expect(Object.values(startCity().standing)).toEqual([3, 3, 3, 3, 3])
    const door = matterOn(fresh(), 1, 0)
    if (door.kind !== 'door') throw new Error('the first matter is a public work')
    expect(answer(fresh(), door, 0, 1).standing[door.project.quarter]).toBe(3 + CITY.standing.door)
    expect(answer(startCity(), { kind: 'small', quarters: ['works', 'shore'] }, 1, 1).standing.shore).toBe(3 + CITY.standing.desk)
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
    expect(open.projects.find(one => one.id === id)!.step).toBe('open'); expect(open.standing.market).toBe(3 + CITY.standing.door + CITY.standing.open)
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
      if (beltOn(day)) continue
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
    expect(boonsOf({ suppers: 0, lamps: 0, ways: 0, bench: 0, camp: 2, cheer: 0 })).toMatchObject({ camps: CITY.boons.camp.base + 2 * CITY.boons.camp.per, campLight: 0 })
  })
})

describe('the council (docs/city.md, "The council")', () => {
  const line = (quarter: (typeof QUARTERS)[number], rank: 1 | 2 | 3, since = 1) => ({ id: `works/${quarter}/${rank}`, quarter, rank, step: 'vote' as const, since, choice: 0 as const })
  const at = (standing: Partial<City['standing']>, ...projects: ReturnType<typeof line>[]): City => ({ ...startCity(), standing: { ...startCity().standing, ...standing }, projects })
  it('has two contrary seats, the same for a save every time', () => {
    for (let seed = -20; seed < 60; seed++) { const [a, b] = contrary(seed); expect(a).not.toBe(b); expect(contrary(seed)).toEqual([a, b]) }
  })
  it('votes yes by standing against the ask, its own quarter always, and the contrary two need two more', () => {
    const seed = 0, [x, y] = contrary(seed), city = at({ market: 5, hill: 5, river: 5, works: 5, shore: 5 }, line('market', 2))
    const votes = votesOn(city, city.projects[0]!, seed)
    expect(votes.filter(one => one.yes).map(one => one.seat).sort()).toEqual(QUARTERS.filter(one => one === 'market' || (one !== x && one !== y)).sort())
    expect(votesOn(at({ [x]: 7 }, line('works', 2)), line('works', 2), seed).find(one => one.seat === x)!.yes).toBe(true)
  })
  it('passes a line with three yeses, and one that fails waits for the next sitting', () => {
    const low = at({}, line('market', 2))
    expect(council(low, 8, 0).projects[0]!.step).toBe('vote')
    expect(council(at({ market: 5, hill: 5, river: 5, works: 5, shore: 5 }, line('market', 2)), 8, 0).projects[0]).toMatchObject({ step: 'build', since: 8 })
  })
  it('sits once a day, only on its day, and leaves a line sent that day for next week', () => {
    const city = at({}, line('market', 1), line('hill', 1, 8))
    const sat = council(city, 8, 0)
    expect(sat.sat).toBe(8); expect(sat.projects.map(one => one.step)).toEqual(['build', 'vote'])
    expect(council(sat, 8, 0)).toBe(sat); expect(council(city, 9, 0)).toBe(city)
  })
  it('lets you lean on one seat for one line, turning her no into a yes for 2 of her quarter\'s standing', () => {
    const seed = 0, [x] = contrary(seed), others = QUARTERS.filter(one => !contrary(seed).includes(one))
    // Two yeses (its own quarter and one more): one short.
    const quarter = others[0]!, friend = others[1]!, city = at({ ...Object.fromEntries(QUARTERS.map(one => [one, 3])), [friend]: 5 }, line(quarter, 2))
    expect(carried(votesOn(city, city.projects[0]!, seed))).toBe(false)
    const leaned = council(city, 8, seed, { seat: x, project: city.projects[0]!.id })
    expect(leaned.projects[0]!.step).toBe('build'); expect(leaned.standing[x]).toBe(1)
    const wasted = council(city, 8, seed, { seat: quarter, project: city.projects[0]!.id })
    expect(wasted.projects[0]!.step).toBe('vote'); expect(wasted.standing[quarter]).toBe(3)
  })
  it('charges a lean only when the line needed her: one that would have passed anyway costs nothing', () => {
    const seed = 0, against = contrary(seed), seat = against[0]!, quarter = QUARTERS.find(one => !against.includes(one))!
    const city = at(Object.fromEntries(QUARTERS.map(one => [one, 5])), line(quarter, 2))
    expect(carried(votesOn(city, city.projects[0]!, seed))).toBe(true); expect(votesOn(city, city.projects[0]!, seed, seat).find(one => one.seat === seat)!.leaned).toBe(true)
    const sat = council(city, 8, seed, { seat, project: city.projects[0]!.id })
    expect(sat.projects[0]!.step).toBe('build'); expect(sat.standing[seat]).toBe(5)
  })
  it('waits on standing, so spreading the desk\'s answers passes every first rank at its first sitting and a third rank within the year\'s second season', () => {
    let city = fresh(); const firstSitting: Record<string, boolean> = {}
    let third: number | undefined
    for (let day = 1; day <= 60 && third === undefined; day++) {
      const before = waiting(city, day).map(one => one.id)
      city = council(city, day, 3)
      if (isCouncilDay(day)) for (const id of before) if (id.endsWith('/1') && !(id in firstSitting)) firstSitting[id] = city.projects.find(one => one.id === id)!.step === 'build'
      if (city.projects.some(one => one.rank === 3 && one.step === 'build')) third = day
      for (const one of city.projects) if (stepOf(one, day) === 'ribbon') city = cut(city, one.id, day) as City
      const matter = matterOn(city, day, 3)
      const spread: 0 | 1 = matter.kind === 'small' ? (city.standing[matter.quarters[0]] <= city.standing[matter.quarters[1]] ? 0 : 1) : 0
      city = answer(city, matter, spread, day)
    }
    expect(Object.keys(firstSitting)).toHaveLength(5); expect(Object.values(firstSitting).every(Boolean)).toBe(true)
    expect(third).toBeDefined(); expect(third!).toBeLessThanOrEqual(60)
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

describe('the paces the page states (docs/city.md, "The four steps" and "The council\'s pace")', () => {
  it('opens the first three public works on day 10, all five first ranks by day 24, the first third rank on day 33 and all fifteen by day 47, every line passing (seed 5)', () => {
    expect(deskPace(5)).toEqual({ three: 10, firsts: 24, third: 33, fifteen: 47 })
  })
  /** Eight saves: seeds 1 to 4, each played siding with the quarter furthest behind and always taking the first answer. */
  const saves = [1, 2, 3, 4].flatMap(seed => [true, false].map(spread => councilPace(seed, spread)))
  it('passes every first rank at its first sitting, on day 8, 15 or 22', () => {
    for (const save of saves) { expect(save.waited[1]).toBe(0); expect(save.firsts).toHaveLength(5); expect(save.firsts.every(day => [8, 15, 22].includes(day))).toBe(true) }
  })
  it('has a second rank wait a week in two saves of eight', () => {
    expect(saves.filter(save => save.waited[2] > 0)).toHaveLength(2); expect(Math.max(...saves.map(save => save.waited[2]))).toBe(1)
  })
  it('brings the first third rank to a vote on day 22 or 29, and has one wait a week in four saves of eight', () => {
    expect(saves.every(save => save.thirdVote === 22 || save.thirdVote === 29)).toBe(true); expect(saves.filter(save => save.waited[3] > 0)).toHaveLength(4)
  })
  it('opens all fifteen by day 47 or 54', () => {
    expect(saves.every(save => save.fifteen === 47 || save.fifteen === 54)).toBe(true)
  })
})

describe('the green belt\'s agreements (docs/city.md, "The green belt\'s agreements")', () => {
  it('puts one farm\'s agreement on the desk a day, in the quarters\' order, the first five days of each season from the second', () => {
    expect(Array.from({ length: 30 }, (_, i) => beltOn(i + 1)).every((one) => one === undefined)).toBe(true)
    expect([31, 32, 33, 34, 35].map(beltOn)).toEqual([...QUARTERS]); expect(beltOn(36)).toBeUndefined(); expect(beltOn(61)).toBe(QUARTERS[0])
    expect(matterOn(startCity(), 31, 5)).toEqual({ kind: 'belt', quarter: QUARTERS[0] })
  })
  it('changes nothing kept as it stands; given what they ask, gladdens its quarter and brings two from its cart that season only', () => {
    const city = fresh(31), matter = matterOn(city, 31, 5)
    expect(answer(city, matter, 0, 31)).toEqual(city)
    const given = answer(city, matter, 1, 31)
    expect(given.standing[QUARTERS[0]]).toBe(city.standing[QUARTERS[0]] + BELT.standing)
    expect(givenOn(given, 40)).toEqual([QUARTERS[0]]); expect(givenOn(given, 61)).toEqual([])
    const two = goodsOn(5, 40, givenOn(given, 40)), one = goodsOn(5, 40)
    expect(two).toHaveLength(one.length + 1); expect(two.slice(0, one.length)).toEqual(one)
    expect(GOODS[two.at(-1)!]).toBe(QUARTERS[0]); expect(one).not.toContain(two.at(-1))
  })
})

describe('the radio\'s interview (docs/city.md, "The radio\'s interview")', () => {
  it('is the day before the council sits', () => {
    expect(isRadioDay(CITY.council.from - 1)).toBe(true); expect(isRadioDay(CITY.council.from)).toBe(false); expect(isRadioDay(CITY.council.from + CITY.council.every - 1)).toBe(true)
  })
  it('asks about the line with the fewest yeses tomorrow, or with none, the quarter furthest behind', () => {
    const behind = { ...fresh(7), standing: { ...fresh(7).standing, shore: 1 } }
    expect(radioQuestion(behind, 7, 3)).toEqual({ quarter: 'shore' })
    const lines = answer(answer(fresh(1), matterOn(fresh(1), 1, 3), 0, 1), matterOn(answer(fresh(1), matterOn(fresh(1), 1, 3), 0, 1), 2, 3), 0, 2)
    const asked = radioQuestion(lines, 7, 3), yes = (p: (typeof lines.projects)[number]) => votesOn(lines, p, 3).filter(one => one.yes).length
    expect(asked.project).toBeDefined(); expect(Math.min(...waiting(lines, 8).map(yes))).toBe(yes(asked.project!))
  })
  it('makes the case for its quarter, or lifts every quarter at the lowest standing, and remembers which', () => {
    const city = { ...fresh(7), standing: { market: 2, hill: 2, river: 4, works: 5, shore: 3 } }
    const theCase = interview(city, 7, 3, 0), whole = interview(city, 7, 3, 1), about = radioQuestion(city, 7, 3).quarter
    expect(theCase.standing[about]).toBe(city.standing[about] + RADIO.standing); expect(theCase.radio).toEqual({ day: 7, about, choice: 0 })
    expect(whole.standing).toEqual({ ...city.standing, market: 3, hill: 3 })
  })
})

describe('the night and the road come home (docs/city.md)', () => {
  it('colours a cleared street\'s real place the next day, and gladdens its quarter once a week', () => {
    let city = cleared(startCity(), [0, 1, 2], 4)
    expect(city.colour).toEqual({ market: 4, river: 4, cafe: 4 })
    expect(city.standing.market).toBe(4); expect(city.standing.river).toBe(4)
    expect(colourBack(city, 'market', 5)).toBe(true); expect(colourBack(city, 'market', 4)).toBe(false); expect(colourBack(city, 'hill', 5)).toBe(false)
    city = cleared(city, [0], 8); expect(city.standing.market).toBe(4)
    city = cleared(city, [0], 11); expect(city.standing.market).toBe(5)
    expect(cleared(startCity(), [3], 1)).toEqual(startCity())
  })
  it('gives a level of one effect for each base whose business is open, in the order they were first worked on', () => {
    expect(baseEffects(['a', 'b'])).toEqual(['suppers', 'lamps'])
    expect(levels(startCity(), baseEffects(['a', 'b', 'c', 'd', 'e', 'f']))).toMatchObject({ suppers: 1, lamps: 1, ways: 1, bench: 1, camp: 1, cheer: 0 })
  })
  it('has a day a year for each of the five cities, on no festival', () => {
    expect(CITY.days.map(cityDayOn)).toEqual([0, 1, 2, 3, 4]); expect(cityDayOn(130)).toBe(0); expect(cityDayOn(11)).toBeUndefined()
    for (const day of CITY.days) expect([22, 43, 56, 68, 84, 109]).not.toContain(day)
  })
})
