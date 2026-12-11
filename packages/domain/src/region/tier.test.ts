import { describe, expect, it } from 'vitest'
import { readPair } from '../farm/bonds'
import { goToTown } from '../farm/actions'
import { tillTile, plantTile, waterTile } from '../fields/fields'
import { seedId } from '../goods/ids'
import { castEntry } from '../story/pack'
import { parseSave, parseSavePut } from '../save/save'
import { upgradeRoster } from '../save/upgrade-roster'
import { newLove, newRosterUma, newSave, type SaveV9 } from '../save/v4'
import { professionShift, professionWorker } from '../town/professions'
import { HARBOUR_INN } from '../town/districts'
import { chatV4 } from '../romance/acts'
import { occasionPlayed } from '../romance/occasions'
import { outingBlock } from '../romance/evening'
import { dateSchedule } from '../town/date-schedule'
import { checkTierAddition, activeTierMembers, parseTierRoster, tierHomeTowns } from './tier'
import { checkTierStory, projectTierStory, regionalPresence, tierStories } from './tier-story'
import { activeRegionalSave, estateVisitOf, finishRegionalPlayPhase, playRegionalFarmAction, regionalActionView, regionalFarm, spendEstateVisit } from './play'
import { activateRegionalTier, encodeRegionalSave, openRegionalSave } from './snapshot'
import { REGION_TOWNS, regionalPhaseKey, type RegionTown } from './turn'
import { BRIDGE_ID, FIRST_ID, FIXTURE_EDITION, FIXTURE_NEXT_EDITION, tierFixture, tierStoryFixture } from './tier.fixture'

const stamp = '2026-12-03T00:00:00Z'
const roundTrip = (save: SaveV9) => parseSavePut(JSON.parse(JSON.stringify({ baseRevision: 26, save }))).save as SaveV9

describe('a five-town Tier 1', () => {
  it('projects exactly 50 residents and defers bridges until both participants have arrived', async () => {
    const source = tierStoryFixture(), tierOne = tierFixture(), tierTwo = tierFixture(['T1', 'T2'])
    const first = projectTierStory(source, tierOne)
    const { pack, errors } = checkTierStory(first, tierOne)
    expect(errors).toEqual([])
    expect(pack.cast.umas).toHaveLength(50)
    expect(pack.world?.expansionCast).toHaveLength(40)
    expect(JSON.stringify(first)).not.toContain(BRIDGE_ID)
    expect(await pack.pair(FIRST_ID, BRIDGE_ID)).toBeNull()
    expect(castEntry(pack, BRIDGE_ID)).toBeUndefined()
    expect(() => checkTierAddition(tierTwo, tierOne)).toThrow('may not remove')
    const next = checkTierStory(projectTierStory(source, tierTwo), tierTwo)
    expect(next.errors).toEqual([])
    expect(await next.pack.pair(FIRST_ID, BRIDGE_ID)).toMatchObject({ a: FIRST_ID, b: BRIDGE_ID })
    expect(next.pack.cast.umas).toHaveLength(100)
  })

  it('rejects a hidden guest and duplicate or changed membership', () => {
    const roster = tierFixture()
    const files = tierStoryFixture()
    const routes = {
      ...files.routes,
      [FIRST_ID]: { events: [{ id: 'arrival', steps: [{ say: BRIDGE_ID, line: 'An unreleased guest.' }] }] },
    }
    expect(() => projectTierStory({ ...files, routes }, roster)).toThrow('inactive actor')
    expect(() => parseTierRoster({ ...roster, members: [...roster.members.slice(0, -1), roster.members[0]] })).toThrow('Duplicate')
    const member = roster.members[0]!
    expect(() => checkTierAddition(roster, { ...roster, members: [{ ...member, storyId: '9980001' }, ...roster.members.slice(1)] }))
      .toThrow('may not remove or remap')
  })

  it('keeps all offices open and never fills an empty seat with another town’s actor', () => {
    const roster = tierFixture()
    const { pack } = checkTierStory(projectTierStory(tierStoryFixture(), roster), roster)
    const { forTown } = tierStories(pack, roster)
    for (const town of REGION_TOWNS) {
      const story = forTown(town), seats = story.town?.professions ?? []
      expect(seats).toHaveLength(25)
      expect(seats[0]!.partners[0]).toBeNull()
      const late = seats[0]!.partners[1]!
      expect(professionShift(story, late, 1)).toBe('farm')
      expect(professionWorker(story, {}, 1, 'desk-0')).toBeNull()
      expect(professionWorker(story, {}, 5, 'desk-0')).toBe(late)
      expect(professionWorker(story, {}, 5, 'desk-24')).toBeNull()
    }
  })

  it('keeps receipts dormant on cutover and restores them when their tier opens', () => {
    const roster = tierFixture()
    const save = upgradeRoster({
      ...newSave('tier-existing', stamp), calendar: { day: 12 }, gold: 28_500,
      roster: { [FIRST_ID]: newRosterUma(1), [BRIDGE_ID]: newRosterUma(1) },
      love: {
        [FIRST_ID]: { ...newLove(), stage: 'spouse', wed: 3, house: 0 },
        [BRIDGE_ID]: { ...newLove(), stage: 'spouse', wed: 6, house: 0 },
      },
      memories: { [BRIDGE_ID]: ['f1'] }, arrivals: [FIRST_ID, BRIDGE_ID],
      longGame: { weddings: [FIRST_ID, BRIDGE_ID], celebrations: {}, love: {} },
    })
    const first = roundTrip(activateRegionalTier(save, roster, FIXTURE_EDITION))
    const visible = activeRegionalSave(openRegionalSave(first))
    expect(first.calendar.day).toBe(12)
    expect(first.gold).toBe(28_500)
    expect(first.items).toEqual(save.items)
    expect(first.memories[BRIDGE_ID]).toEqual(['f1'])
    expect(visible.memories[BRIDGE_ID]).toBeUndefined()
    expect(visible.longGame?.weddings).toEqual([FIRST_ID])
    expect(first.region.estate.residents[BRIDGE_ID]).toBeUndefined()
    expect(activateRegionalTier(first, roster, FIXTURE_EDITION)).toBe(first)
    const second = roundTrip(activateRegionalTier(first, tierFixture(['T1', 'T2']), FIXTURE_NEXT_EDITION))
    expect(activeRegionalSave(openRegionalSave(second)).memories[BRIDGE_ID]).toEqual(['f1'])
    expect(second.region.estate.residents[BRIDGE_ID]).toBeDefined()
    expect(second.region.estate.residents[FIRST_ID]).toEqual(first.region.estate.residents[FIRST_ID])
    expect(Object.keys(second.region.homeTown)).toHaveLength(100)
    expect(() => activateRegionalTier(second, roster, FIXTURE_EDITION)).toThrow('does not include everyone')
  })

  it('round-trips every sector and ten night visits, then runs all five crews for a year', () => {
    const roster = tierFixture()
    const { pack } = checkTierStory(projectTierStory(tierStoryFixture(), roster), roster)
    const { forTown } = tierStories(pack, roster)
    const actors = activeTierMembers(roster)
    const fresh = upgradeRoster({
      ...newSave('tier-five', stamp), gold: 28_500,
      roster: Object.fromEntries(actors.map(actor => [actor.storyId, { ...newRosterUma(1), farmhand: 1, autoWork: true }])),
      love: Object.fromEntries(actors.map(actor => [actor.storyId, actor.storyId === FIRST_ID
        ? { ...newLove(), stage: 'spouse', wed: 1, house: 0 } : newLove()])),
      arrivals: actors.map(actor => actor.storyId),
    })
    let state = openRegionalSave(activateRegionalTier(fresh, roster, FIXTURE_EDITION))
    const next = () => { state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown) }
    const slots = new Map<RegionTown, number>()
    for (const town of state.turn.towns) {
      const tile = regionalFarm(state, town).fields.plots[0]!.tiles.findIndex(item => item.ground === 'clear')
      slots.set(town, tile)
      const place = (rule: Parameters<typeof playRegionalFarmAction>[3]) => {
        state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), town, rule)
      }
      place(save => plantTile(tillTile(goToTown(save), tile), tile, seedId('carrot')))
      expect(state.turn.spent).toBe(2)
      state = openRegionalSave(roundTrip(encodeRegionalSave(state)))
      next()
      expect(state.days[town]?.crew).toBeDefined()
      place(save => save.fields.plots[0]?.tiles[tile]?.watered ? save : waterTile(save, tile))
      next()
    }
    expect(state.turn).toMatchObject({ phase: 'night', day: 1, spent: 0 })
    for (let slot = 0; slot < 10; slot++) {
      const visit = estateVisitOf(state, FIRST_ID, pack)
      expect(visit).not.toBeNull()
      state = spendEstateVisit(state, regionalPhaseKey(state.turn), visit!, slot, pack)
      if (slot === 5) state = openRegionalSave(roundTrip(encodeRegionalSave(state)))
    }
    expect(estateVisitOf(state, FIRST_ID, pack)).toBeNull()
    next()
    const saved = roundTrip(encodeRegionalSave(state))
    expect(saved.calendar.day).toBe(2)
    expect(saved.region.homeTown).toEqual(tierHomeTowns(roster))
    expect(saved.longGame?.love[FIRST_ID]?.points).toBe(10)
    expect(saved.region.visitors).toHaveLength(0)
    for (const [town, tile] of slots) {
      const farm = regionalFarm(openRegionalSave(saved), town)
      expect(farm.fields.plots[0]?.tiles[tile]?.crop).toBe('carrot')
    }
    expect(() => parseSave({ ...saved, version: 7 })).toThrow()
    const workers = new Map(REGION_TOWNS.map(town => [town, new Set<string>()]))
    for (let day = 2; day <= 120; day++) {
      for (const town of state.turn.towns) {
        next()
        for (const worker of state.days[town]?.crew?.lines ?? []) {
          expect(state.homeTown[worker.id]).toBe(town)
          workers.get(town)!.add(worker.id)
        }
        next()
      }
      next()
      expect(state.turn.day).toBe(day + 1)
      if (day % 30 === 0) state = openRegionalSave(roundTrip(encodeRegionalSave(state)))
    }
    expect([...workers.values()].map(set => set.size)).toEqual([10, 10, 10, 10, 10])
    expect(state.save.farm.owed).toBe(0)
    expect(state.save.gold).toBeGreaterThan(fresh.gold)
  }, 30_000)

  it('requires co-presence for a new shared scene and preserves a read receipt', () => {
    const edition = tierFixture(['T1', 'T2'])
    const { pack } = checkTierStory(projectTierStory(tierStoryFixture(), edition), edition)
    const { forTown } = tierStories(pack, edition)
    const save = upgradeRoster({
      ...newSave('tier-bridge', stamp),
      roster: { [FIRST_ID]: newRosterUma(1), [BRIDGE_ID]: newRosterUma(1) },
      love: { [FIRST_ID]: newLove(), [BRIDGE_ID]: newLove() },
      bonds: { [FIRST_ID + ':' + BRIDGE_ID]: 1000 },
    })
    let state = openRegionalSave(activateRegionalTier(save, edition, FIXTURE_NEXT_EDITION))
    const before = regionalActionView(state, forTown)
    expect(() => readPair(before, pack, FIRST_ID, BRIDGE_ID, [1])).toThrow()
    const present = regionalPresence(state, forTown)
    expect(present.get(FIRST_ID)).toEqual({ town: 'town-2', place: 'plaza', by: 'routine' })
    expect(present.get(BRIDGE_ID)).toEqual(present.get(FIRST_ID))
    expect(regionalPresence(state, forTown, 2).get(FIRST_ID)).toEqual({ town: 'town-1', place: HARBOUR_INN, by: 'home' })
    const summerVisit = regionalPresence(state, forTown, 33)
    expect(summerVisit.get(FIRST_ID)).toEqual({ town: 'town-2', place: 'plaza', by: 'routine' })
    expect(summerVisit.get(BRIDGE_ID)).toEqual(summerVisit.get(FIRST_ID))
    const summerShift = regionalPresence({ ...state, turn: { ...state.turn, phase: 'afternoon' } }, forTown, 33)
    expect(summerShift.get(FIRST_ID)?.town).toBe('town-1')
    expect(summerShift.get(BRIDGE_ID)?.town).toBe('town-2')
    state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown)
    state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown)
    const read = readPair(regionalActionView(state, forTown), pack, FIRST_ID, BRIDGE_ID, [1])
    expect(read.diary.read).toContain(`pair:${FIRST_ID}-${BRIDGE_ID}:1`)
    expect(readPair({ ...before, diary: read.diary }, pack, FIRST_ID, BRIDGE_ID, [1]).diary.read).toEqual(read.diary.read)
  })

  it('places on-duty residents at their mapped counters in each town', () => {
    const roster = tierFixture(['T1', 'T2', 'T3', 'T4', 'T5'])
    const source = tierStoryFixture()
    const counters = [
      ['baker', 'store', 'laurel-bakery'], ['tailor', 'market', 'mejiro-salon'], ['innkeeper', 'plaza', HARBOUR_INN],
    ] as const
    const townFixture = source.town as { professions: Record<string, unknown>[] }
    counters.forEach(([id, at], index) => Object.assign(townFixture.professions[index + 3]!, { id, at, off: 'sunday' }))
    const { pack } = checkTierStory(projectTierStory(source, roster), roster)
    const { forTown } = tierStories(pack, roster)
    const state = openRegionalSave(activateRegionalTier(upgradeRoster(newSave('counter-presence', stamp)), roster, FIXTURE_EDITION))
    const present = regionalPresence(state, forTown)
    for (const town of REGION_TOWNS) for (const [id, , place] of counters) {
      const worker = forTown(town).town?.professions?.find(job => job.id === id)?.partners[0]
      expect(worker).toBeTruthy()
      expect(present.get(worker!)).toEqual({ town, place, by: 'job' })
    }
  })

  it('shares daily conversation and occasion receipts across town passes while dating follows her job', () => {
    const roster = tierFixture(['T1', 'T2'])
    const { pack } = checkTierStory(projectTierStory(tierStoryFixture(), roster), roster)
    const { forTown } = tierStories(pack, roster)
    const id = activeTierMembers(roster).find(uma => uma.town === 'rookhaven' && uma.storyId !== BRIDGE_ID
      && professionShift(forTown('town-2'), uma.storyId, 1) === 'town')!.storyId
    const fresh = upgradeRoster({ ...newSave('valley-contact', stamp), roster: { [id]: newRosterUma(1) },
      love: { [id]: { ...newLove(), level: 3 } } })
    let state = openRegionalSave(activateRegionalTier(fresh, roster, FIXTURE_EDITION))
    const before = regionalActionView(state, forTown)
    expect(before.regionalView?.presence(id, 1).at).toBeNull()
    expect(outingBlock(before, pack, id)).toBeTruthy()
    state = playRegionalFarmAction(state, regionalPhaseKey(state.turn), 'town-1', farm => {
      const talked = chatV4(farm, id).save
      return { ...talked, today: { ...talked.today, occasions: [`${id}:birthday`] } }
    })
    state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown)
    state = finishRegionalPlayPhase(state, regionalPhaseKey(state.turn), forTown)
    const otherTown = regionalActionView(openRegionalSave(roundTrip(encodeRegionalSave(state))), forTown)
    expect(otherTown.today.chats).not.toContain(id)
    expect(() => chatV4(otherTown, id)).toThrow('You’ve talked today.')
    expect(occasionPlayed(otherTown, id, 'birthday')).toBe(true)
    const shift = dateSchedule(otherTown, pack, id)
    const period = shift.morning.activity === 'town' ? 'morning' : 'afternoon'
    const duringWork = regionalActionView({ ...state, turn: { ...state.turn, phase: period } }, forTown)
    expect(outingBlock(duringWork, pack, id)).toBe(`She’s working in town this ${period}.`)
  })
})
