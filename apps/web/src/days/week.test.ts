// docs/life.md. Play a week through the shipped Life command handlers with an invented cast.
import { artKey, DATE_LOOKS, type Art, type World } from '@luismlorenzana/uma-engine'
import { dateGroup, dateLook, datePicture, seasonalLook, calendarOf, dateOf, DATE_KINDS, datesWith, festivalOn, keepCalendar, MAPS, placeOf, STRANGER, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { describe, expect, it } from 'vitest'
import { homePart } from '@farm/rules/world'
import { CITY } from '@farm/rules/world'
import { earlyDates } from './early'
import { cityOf, deskMatter, farmLife, streetSign, WORKS, type Town } from './projects'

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
  it('books separate days, keeps both plans through a change of date', () => {
    const state = start()
    const book = (her: string, day: number) => ({ type: 'life/book', her, when: { day, answer: 'yes', choice: 'question', at: 1 } } as const)
    expect(() => farmLife.apply(state, book('one', 2), world)).toThrow()
    const ready = { ...state, bonds: Object.fromEntries(ids.map(id => [id, { ...STRANGER, tier: 'dating' as const, steps: 6, dates: 5 }])) }
    const first = farmLife.apply(ready, book('one', 2), world).state
    expect(() => farmLife.apply(first, book('two', 2), world)).toThrow()
    const both = farmLife.apply(first, book('two', 3), world).state
    expect(both.bonds).toEqual(ready.bonds)
    const later = farmLife.apply(both, book('one', 4), world).state
    expect(later.weddings?.one?.day).toBe(4)
    expect(later.weddings?.two?.day).toBe(3)
    const rejected = farmLife.apply(ready, { type: 'life/plan', plan: { day: 4, heroine: 'three', as: 'date' } }, world).state
    expect(() => farmLife.apply(rejected, book('one', 4), world)).toThrow()
    const resumed = JSON.parse(JSON.stringify(later)) as LifeState
    expect(resumed.promises?.one).toMatchObject({ agreed: 1, day: 4 })
    expect(resumed.promises?.two).toMatchObject({ agreed: 1, day: 3 })
    expect(resumed.bonds['one']!.tier).toBe('dating')
    expect(() => play(resumed, { type: 'life/plan', plan: { day: 4, heroine: 'two', as: 'date' } })).toThrow()
    expect(() => farmLife.apply(later, book('one', 3), world)).toThrow()
    expect(later.bonds).toEqual(ready.bonds)
    const wedding = (before: LifeState, her: string) => farmLife.hear!(before, {
      type: 'story/done', scene: `heroine/${her}/true-love`, heroine: her, source: 'stand-in', earned: ['tier/true-love'], again: false,
    }, world)
    expect(wedding(later, 'one').bonds.one?.tier).toBe('dating')
    const firstDay = play(later, { type: 'life/quiet-day' }, { type: 'life/quiet-day' })
    const married = wedding(firstDay, 'two')
    expect(married.bonds.two?.tier).toBe('true-love')
    expect(married.bonds.one?.tier).toBe('dating')
    expect(married.promises?.two?.married).toBe(3)
    const last = wedding(play(married, { type: 'life/quiet-day' }), 'one')
    expect(last.promises?.one?.married).toBe(4)
    expect(last.bonds.two).toEqual(married.bonds.two)
    expect(() => farmLife.apply(both, book('one', 0), world)).toThrow()
  })

  it('keeps the office, the street and the bonds separate through seven days, supper and a fair', () => {
    let state = start()
    const plain = calendarOf('farm')
    keepCalendar('farm', { ...plain, festivals: [{ id: 'paper', name: 'Paper day', season: 0, day: 6 }] })
    try {
      for (let day = 1; day <= 7; day++) {
        expect(state.day).toBe(day)
        const matter = deskMatter(state as Town), choice = day % 2 as 0 | 1
        const before = state.bonds
        state = play(state, { type: 'life/desk', matter: 0, choice })
        expect(state.bonds).toEqual(before)
        if (matter.kind === 'door') expect(cityOf(state as Town).projects.find(one => one.id === matter.project.id)).toMatchObject({ step: 'vote', choice })
        expect(() => play(state, { type: 'life/desk', matter: 0, choice })).toThrow()
        expect(deskMatter(state as Town)).toEqual(matter)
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
      }
      expect(state.day).toBe(8)
      // The council sits on day 8: by itself at the day's end if you never open it, or when you hear its vote.
      const unheard = play(state, turn, turn, stayUp, turn)
      expect(cityOf(unheard as Town).projects.find(one => one.id === 'works/market/1')).toMatchObject({ step: 'build', since: 8 })
      expect(cityOf(state as Town).projects.find(one => one.id === 'works/market/1')!.step).toBe('vote')
      state = play(state, { type: 'life/council' } as never)
      expect(() => play(state, { type: 'life/council' } as never)).toThrow()
      const first = cityOf(state as Town).projects.find(one => one.id === 'works/market/1')!
      expect(first).toMatchObject({ step: 'build', since: 8 })
      expect(() => play(state, { type: 'life/ribbon', project: first.id } as never)).toThrow()
      for (const _ of [1, 2]) { state = play(state, turn, turn, stayUp, turn); if (state.morning) state = play(state, { type: 'life/morning-done' }) }
      expect(state.day).toBe(10)
      const bonds = state.bonds, standing = cityOf(state as Town).standing.market
      state = play(state, { type: 'life/ribbon', project: first.id } as never)
      expect(state.bonds).toEqual(bonds); expect(streetSign(state as Town, 'market')).toBe(WORKS.market[0]![1 + first.choice!])
      expect(cityOf(state as Town).standing.market).toBe(standing + CITY.standing.open)
    } finally { keepCalendar('farm', plain) }
  })
  it('keeps distinct early activities across reload and refuses stale choices', () => {
    const day = play(start(), turn)
    expect(earlyDates(start(), 'one')).toEqual([])
    expect(earlyDates({ ...day, bonds: { ...day.bonds, one: STRANGER } }, 'one')).toEqual([])
    const available = DATE_LOOKS.map((dateLook, i) => ({ n: 12 - i, kind: 'walk' as const, dateLook }))
    const offers = [
      ...available,
      { n: 4, kind: 'walk' as const, seasons: [(dateOf('farm', day.day).season + 1) % 4] },
    ]
    const life = { ...day, cast: { ...day.cast, one: { ...day.cast.one!, dates: offers } } }
    expect(earlyDates(life, 'one').map(d => d.n).sort((a, b) => b - a)).toEqual(available.map(d => d.n))
    expect(earlyDates({ ...life, visited: ['one'] }, 'one')).toEqual([])
    expect(earlyDates({ ...life, plans: [{ day: day.day, heroine: 'two', as: 'date' }] }, 'one')).toEqual([])
    expect(earlyDates({ ...life, visitsLeft: 0 }, 'one')).toEqual([])
    const command = (date: number): LifeCommand => ({ type: 'life/evening', as: 'date', with: ['one'], date, early: true })
    const pristine = JSON.stringify(life)
    expect(() => play(life, command(4))).toThrow()
    expect(JSON.stringify(life)).toBe(pristine)
    expect(() => play(day, command(9))).toThrow()
    const prior = play(day, command(1))
    const legacy: LifeState = JSON.parse(JSON.stringify(prior))
    expect(legacy.evening?.date).toBe(1)
    expect(legacy.evening?.dateLook).toBeUndefined()
    expect(seasonalLook(legacy, 'one')).toBe(dateLook(dates[0]))
    for (const offer of available) {
      const saved: LifeState = JSON.parse(JSON.stringify(play(life, command(offer.n))))
      expect(saved.evening).toMatchObject({ date: offer.n, dateLook: offer.dateLook, early: true })
      expect(saved.cast.one?.dates?.find(d => d.n === saved.evening?.date)).toMatchObject({ dateLook: offer.dateLook })
      const normal = play(play(life, turn), { type: 'life/evening', as: 'date', with: ['one'], date: offer.n })
      expect(normal.evening).toMatchObject({ date: offer.n, dateLook: offer.dateLook, with: ['one'] })
      expect(normal.evening?.early).toBeUndefined()
      expect(normal.bonds.one?.dates).toBe(0)
      const invitation = play(saved, { type: 'life/played' }, { type: 'life/played' })
      expect(invitation.evening?.stage).toBe('invite')
      expect(invitation.bonds.one?.dates).toBe(0)
      expect(() => play(invitation, turn)).toThrow()
      const skipped = play(invitation, { type: 'life/no-invite' }, turn)
      expect(skipped.bonds.one?.dates).toBe(0)
      expect(skipped.morning).toBeUndefined()
      const mutual = play(invitation, { type: 'life/answer', answer: 'stay' })
      expect(mutual.bonds.one?.dates).toBe(1)
      expect(play(mutual, turn).morning).toEqual({ heroine: 'one', date: offer.n })
      expect(() => play(mutual, { type: 'life/answer', answer: 'stay' })).toThrow()
      const declined = play(invitation, { type: 'life/answer', answer: 'not-tonight' })
      expect(declined.bonds.one?.night).toBeUndefined()
      expect(declined.bonds.one?.dates).toBe(1)
      expect(play(declined, turn).morning).toBeUndefined()
      const preview = dateLook(offer)
      expect(seasonalLook(saved, 'one')).toBe(preview)
      expect(seasonalLook(saved, 'two')).toBe(seasonalLook(day, 'two'))
      const stale = { ...saved, cast: day.cast }
      expect(seasonalLook(stale, 'one')).toBe(preview)
      expect(earlyDates(saved, 'one')).toEqual([])
    }
  })
  it('uses an exact approved splash or the shared portrait fallback', () => {
    const group = DATE_LOOKS[0]
    const slot = { kind: 'splash', subject: 'one', look: group } as const
    const art = { key: artKey(slot), source: 'authored' as const, width: 1, height: 1, url: 'test' }
    const preview = (image: Art) => datePicture({ resolve: () => image, wanted: () => [] }, 'one', group, 'outing')
    expect(preview(art)).toEqual(slot)
    expect(preview({ ...art, key: 'missing' }).kind).toBe('portrait')
    expect(preview({ ...art, source: 'stand-in' }).kind).toBe('portrait')
    expect(preview({ ...art, hold: true }).kind).toBe('portrait')
    expect(dateGroup({ n: 4, kind: 'walk' })).toBeUndefined()
  })
  it('has her bring her project to the desk once she\'s a Friend, and never pays a bond for it', () => {
    const friend = { ...start(), bonds: { ...start().bonds, one: { ...STRANGER, tier: 'friend' as const, bar: 30 }, two: { ...STRANGER }, three: { ...STRANGER }, four: { ...STRANGER } } }
    let state = play(friend, turn, turn, stayUp, turn)
    if (state.morning) state = play(state, { type: 'life/morning-done' })
    const matter = deskMatter(state as Town)
    expect(matter).toMatchObject({ kind: 'hers', her: 'one', quarter: 'market' })
    const before = state.bonds
    state = play(state, { type: 'life/desk', matter: 0, choice: 0 })
    expect(state.bonds).toEqual(before)
    expect(cityOf(state as Town).projects.find(one => one.her === 'one')).toMatchObject({ step: 'vote', quarter: 'market' })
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

describe('what the night brings home (docs/city.md)', () => {
  it('colours a cleared street\'s place, gladdens its quarter, and touches no bond', () => {
    const state = start() as Town, report = { encounter: 'night', won: true, fought: [], barSpent: {}, moments: [], cleared: [0, 1] }
    const heard = farmLife.hear!(state, { type: 'battle/done', report } as never, world) as Town
    expect(cityOf(heard).colour).toEqual({ market: state.day, river: state.day })
    expect(cityOf(heard).standing.market).toBe(cityOf(state).standing.market + 1)
    expect(heard.bonds).toEqual(state.bonds)
    const plain = farmLife.hear!(state, { type: 'battle/done', report: { ...report, cleared: [] } } as never, world) as Town
    expect(plain.city).toEqual(state.city)
  })
})

describe('your house: a room for each who moves in (docs/city.md)', () => {
  it('lets a married woman choose her room, and her side of the day is when she\'s in it', () => {
    const state = start() as Town
    expect(() => farmLife.apply(state, { type: 'life/room', her: 'one', side: 'early' } as never, world)).toThrow('moves in')
    const married = { ...state, bonds: { ...state.bonds, one: { ...state.bonds.one!, tier: 'true-love' as const } } }
    const chose = farmLife.apply(married, { type: 'life/room', her: 'one', side: 'quiet' } as never, world).state as Town
    expect(chose.rooms).toEqual({ one: 'quiet' }); expect(chose.bonds).toEqual(married.bonds)
    expect((farmLife.apply(chose, { type: 'life/room', her: 'one', side: 'early' } as never, world).state as Town).rooms).toEqual({ one: 'early' })
    expect(() => farmLife.apply(married, { type: 'life/room', her: 'one', side: 'attic' } as never, world)).toThrow()
    expect([homePart('early'), homePart('quiet')]).toEqual(['first', 'second'])
  })
})
