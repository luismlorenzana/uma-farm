import { professionShift, type ProfessionSeats } from '../town/professions'
import { checkOpening, type CastEntry, type RoutineStop } from '../story/authored'
import { packContext, readStoryPack, type PackFiles, type StoryPack } from '../story/pack'
import { awayOn } from '../expeditions/presence'
import { dateOf, turnOnDate } from '../farm/calendar'
import type { FarmSave } from '../save/v4'
import { regionalStaff } from './staff'
import { activeTierMembers, PRIMARY_TOWN, storyTown, TOWN_LANES, townSector, type StoryTown, type TierRoster } from './tier'
import type { RegionTown } from './turn'
import type { ExpansionPlacement } from './roster'
import { onFarmToday, townPresence, type HereBy } from '../town/town'
import { professionCounter } from '../town/districts'
import { DATE_PERIODS, dateSchedule, type DatePeriod } from '../town/date-schedule'
import { activeRegionalSave, type RegionalPlay } from './play'

type Row = Record<string, unknown>
const record = (value: unknown): Row => value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const rows = (value: unknown): Row[] => Array.isArray(value) ? value.map(record) : []
const keyed = (value: unknown, predicate: (key: string) => boolean): Row =>
  Object.fromEntries(Object.entries(record(value)).filter(([key]) => predicate(key)))
const endpoints = (key: string): string[] => key.split(/[:-]/)

function containsId(value: unknown, excluded: ReadonlySet<string>): boolean {
  if (typeof value === 'string' || typeof value === 'number') return excluded.has(String(value))
  if (Array.isArray(value)) return value.some(child => containsId(child, excluded))
  return Object.entries(record(value)).some(([key, child]) => endpoints(key).some(id => excluded.has(id)) || containsId(child, excluded))
}

/** Project graph edges before passing the edition to the game's usual story validator. */
export function projectTierStory(source: PackFiles, roster: TierRoster, nativeBaseline: ReadonlySet<string> = new Set()): PackFiles {
  const active = activeTierMembers(roster)
  const ids = new Set(active.map(member => member.storyId))
  const neighbors = active.filter(member => member.town !== PRIMARY_TOWN).map(member => member.storyId)
  const cast = record(source.cast), ties = record(source.ties), town = record(source.town), house = record(source.household)
  const castById = new Map(rows(cast.umas).map(row => [row.characterId, row]))
  if (castById.size !== rows(cast.umas).length) throw new Error('The story edition lists a character twice.')
  const listed = new Set(roster.members.map(member => member.storyId))
  const people = rows(town.people).filter(person => typeof person.characterId === 'string' && !listed.has(person.characterId))
  const shared = new Set(people.map(person => person.characterId))
  const excluded = new Set([...listed, ...castById.keys()].filter((id): id is string =>
    typeof id === 'string' && !ids.has(id) && !shared.has(id)))
  const pairAllowed = (key: string): boolean => {
    const pair = endpoints(key)
    return pair.length === 2 && pair.every(id => ids.has(id))
  }
  const seats = (value: unknown): ProfessionSeats => {
    if (!Array.isArray(value) || value.length !== 2) throw new Error('An office needs an early and late seat.')
    const available = (id: unknown) => typeof id === 'string' && ids.has(id) ? id : null
    return [available(value[0]), available(value[1])]
  }
  const umas = active.map((member): Row & { town: StoryTown } => {
    const entry = castById.get(member.storyId)
    if (!entry || (entry.town ?? PRIMARY_TOWN) !== member.town || (!nativeBaseline.has(member.storyId) && (!source.umas[member.storyId] || !source.routes[member.storyId]))) {
      throw new Error(`Missing or misplaced Tier story for ${member.storyId}.`)
    }
    return { ...entry, town: member.town, routine: rows(entry.routine).filter(stop => stop.host === undefined || ids.has(String(stop.host))) }
  })
  const homes = new Map<string, Set<string>>()
  for (const entry of umas) if (typeof entry.home === 'string') {
    const towns = homes.get(entry.home) ?? new Set()
    towns.add(entry.town)
    homes.set(entry.home, towns)
  }
  const locations = rows(town.locations).flatMap(place => {
    if (place.kind !== 'home') return [place]
    const used = homes.get(String(place.id))
    if (!used) return []
    if (place.towns === undefined && used.size === 1 && used.has(PRIMARY_TOWN)) return [place]
    const branches = keyed(place.towns, key => used.has(key))
    if (Object.keys(branches).length !== used.size) throw new Error(`Missing active branches for home ${String(place.id)}.`)
    return [{ ...place, towns: branches }]
  })
  const professions = rows(town.professions).map(job => ({
    ...job,
    partners: seats(job.partners),
    partnersByTown: Object.fromEntries(TOWN_LANES.slice(1).map(([place]) =>
      [place, seats(record(job.partnersByTown)[place] ?? [null, null])])),
  }))
  const scene = (value: unknown) => {
    const source = record(value)
    return source.each === undefined ? source : { ...source, each: keyed(source.each, id => ids.has(id)) }
  }
  const output: PackFiles = {
    cast: { version: 1, umas },
    ties: { version: 1, ties: rows(ties.ties).filter(edge => [edge.a, edge.b].every(id => ids.has(String(id)) || shared.has(id))) },
    umas: keyed(source.umas, id => ids.has(id)),
    routes: keyed(source.routes, id => ids.has(id)),
    pairs: keyed(source.pairs, pairAllowed),
    town: { ...town, people, locations, professions },
    world: { ...record(source.world), expansionCast: neighbors },
    opening: source.opening,
    household: {
      ...house,
      ...(house.scenes === undefined ? {} : { scenes: rows(house.scenes).map(scene) }),
      ...(house.finale === undefined ? {} : { finale: scene(house.finale) }),
      ...(house.celebrations === undefined ? {} : { celebrations: Object.fromEntries(
        Object.entries(record(house.celebrations)).map(([key, value]) => [key, scene(value)]),
      ) }),
      houseLines: keyed(house.houseLines, id => ids.has(id)),
      duos: (Array.isArray(house.duos) ? house.duos as unknown[] : []).filter(pair =>
        Array.isArray(pair) && pair.length === 2 && pair.every(id => ids.has(String(id)))),
      duoLines: keyed(house.duoLines, pairAllowed),
    },
  }
  for (const [area, value] of Object.entries(output)) {
    if (containsId(value, excluded)) throw new Error(`${area} refers to an inactive actor. Supply the reviewed script for this tier.`)
  }
  return output
}

export function checkTierStory(files: PackFiles, roster: TierRoster) {
  const read = readStoryPack(files)
  const { pack } = read
  const members = activeTierMembers(roster)
  const errors = [...read.errors, ...read.notes.filter(note => note.includes('isn’t one who speaks here'))]
  if (pack.cast.umas.length !== members.length || members.some(member =>
    !pack.bibles.has(member.storyId) || !pack.scripted.get(member.storyId)?.has('arrival')
    || pack.cast.umas.find(entry => entry.characterId === member.storyId)?.town !== member.town)) {
    errors.push('Every active actor needs a verified cast entry, bible and arrival route.')
  }
  if (pack.town?.professions?.length !== 25) errors.push('The release needs all 25 office definitions.')
  const expectedNew = members.filter(member => member.town !== PRIMARY_TOWN).map(member => member.storyId)
  if (pack.world?.expansionCast?.length !== expectedNew.length || expectedNew.some(id => !pack.world?.expansionCast?.includes(id))) {
    errors.push('The expansion cast needs exactly the active newcomer IDs.')
  }
  if (!pack.opening?.steps.length || !pack.world?.names?.town || !pack.world?.names?.farm) errors.push('The original town needs its names and opening.')
  for (const [town] of TOWN_LANES.slice(1)) {
    const world = pack.world?.towns?.[town], opening = pack.opening?.towns?.[town]
    if (!world?.names?.town || !world.names.farm) errors.push(`${town} needs local town and farm names.`)
    const checked = checkOpening(opening, packContext(pack))
    if (!checked.value?.steps.length || checked.errors.length) {
      errors.push(`${town} needs a valid first-morning opening.`)
    }
  }
  try { tierStories(pack, roster) } catch (error) { errors.push((error as Error).message) }
  return { ...read, errors }
}

/** View the same authored pack in a local sector. Cast and pair lookup remain valley-wide. */
export function tierStories(pack: StoryPack, roster: TierRoster) {
  const members = activeTierMembers(roster)
  const placement = new Map(members.map(member => [member.storyId, member.town]))
  const expected = new Set<string>(placement.keys())
  const assigned: ExpansionPlacement[] = []
  for (const office of pack.town?.professions ?? []) for (const [town] of TOWN_LANES) {
    const seats = town === PRIMARY_TOWN ? office.partners : office.partnersByTown?.[town] ?? [null, null]
    seats.forEach((actor, index) => {
      if (actor === null) return
      if (placement.get(actor) !== town || !expected.delete(actor)) throw new Error('A worker must keep one seat in her own town.')
      assigned.push({ actor, town: townSector(town), seat: index as 0 | 1, class: '', profession: office.id })
    })
  }
  if (expected.size) throw new Error('Every active resident needs an authored profession seat.')
  const staff = regionalStaff(pack, assigned)
  const forTown = (sector: RegionTown): StoryPack => {
    const authored = storyTown(sector)
    const local = pack.world?.towns?.[authored]
    return { ...pack, town: staff.town[sector], opening: pack.opening?.towns?.[authored] ?? pack.opening,
      world: pack.world && local ? { ...pack.world, ...local, names: { ...pack.world.names, ...local.names } } : pack.world }
  }
  return { staff, forTown }
}

/** The shared pair can play when both actors actually occupy the same local place. */
export function regionalPairPresent(a: string, b: string, presence: ReadonlyMap<string, { town: RegionTown; place: string }>): boolean {
  const first = presence.get(a), second = presence.get(b)
  return a !== b && !!first && first.town === second?.town && first.place === second.place
}

function scheduledRegionalVisit(
  entry: CastEntry, save: FarmSave, home: RegionTown, homeTowns: Readonly<Record<string, RegionTown>>,
  storyFor: (town: RegionTown) => StoryPack, period: DatePeriod,
): RoutineStop | undefined {
  const { day, season } = dateOf(save.calendar.day, save.calendar)
  const available = (id: string, town: RegionTown) => {
    const pack = storyFor(town)
    return !onFarmToday(save, pack, id) && dateSchedule(save, pack, id)[period].activity === 'free'
  }
  if (!available(entry.characterId, home)) return undefined
  return entry.routine?.find(stop => {
    const host = stop.host, destination = host ? homeTowns[host] : undefined
    if (!host || !destination || destination === home || stop.town !== storyTown(destination)
      || !stop.days?.includes(day) || !stop.seasons?.includes(season) || !available(host, destination)) return false
    const hostEntry = storyFor(destination).cast.umas.find(actor => actor.characterId === host)
    return !!hostEntry && [hostEntry.job, ...(hostEntry.routine ?? []).filter(row => !row.host)].some(row =>
      row?.at === stop.at && (row.days?.includes(day) ?? true) && (row.seasons?.includes(season) ?? true))
  })
}

export function regionalVisit(
  entry: CastEntry, save: FarmSave, home: RegionTown, homeTowns: Readonly<Record<string, RegionTown>>,
  storyFor: (town: RegionTown) => StoryPack, period: DatePeriod,
): RoutineStop | undefined {
  const visit = scheduledRegionalVisit(entry, save, home, homeTowns, storyFor, period)
  const destination = visit?.host ? homeTowns[visit.host] : undefined
  if (!destination) return undefined
  const host = storyFor(destination).cast.umas.find(actor => actor.characterId === visit?.host)
  return host && !scheduledRegionalVisit(host, save, destination, homeTowns, storyFor, period) ? visit : undefined
}

function movedOuting(
  actor: CastEntry, save: FarmSave, town: RegionTown, homeTowns: Readonly<Record<string, RegionTown>>,
  storyFor: (town: RegionTown) => StoryPack,
): boolean {
  const date = dateOf(save.calendar.day, save.calendar)
  return (actor.routine ?? []).some(stop => {
    const day = stop.days?.[0]
    if (day === undefined || day === date.day || stop.replaces !== date.day || !stop.seasons?.includes(date.season)) return false
    const visitDay = turnOnDate({ ...date, day }, save.calendar)
    if (visitDay === null) return false
    const future = { ...save, calendar: { ...save.calendar, day: visitDay } }
    return DATE_PERIODS.some(period => regionalVisit(actor, future, town, homeTowns, storyFor, period) === stop)
  })
}

export function regionalPresence(state: RegionalPlay, storyFor: (town: RegionTown) => StoryPack, day = state.turn.day) {
  const save = activeRegionalSave(state)
  const current = day === state.turn.day ? save : { ...save, calendar: { ...save.calendar, day } }
  const meetings = new Map<string, { town: RegionTown; place: string; by: HereBy }>()
  const presence = new Map<string, { town: RegionTown; place: string; by: HereBy }>()
  for (const [id, home] of Object.entries(state.homeTown)) {
    const pack = storyFor(home)
    const actor = pack.cast.umas.find(entry => entry.characterId === id)
    if (!actor || awayOn(current, id, day) || onFarmToday(current, pack, id, day)) continue
    const visit = state.turn.phase === 'night' ? undefined : regionalVisit(actor, current, home, state.homeTown, storyFor, state.turn.phase)
    const destination = visit?.host && state.homeTown[visit.host]
    const reserved = visit?.host ? meetings.get(visit.host) : undefined
    if (visit?.host && destination && (!reserved || reserved.town === destination && reserved.place === visit.at)) {
      const meeting = { town: destination, place: visit.at, by: 'routine' as const }
      meetings.set(id, meeting)
      meetings.set(visit.host, meeting)
      continue
    }
    const shift = professionShift(pack, id, day)
    const local = { ...pack, cast: { ...pack.cast, umas: pack.cast.umas.map(entry =>
      entry === actor ? { ...entry, routine: entry.routine?.filter(stop => !stop.host) } : entry) } }
    const schedule = dateSchedule(current, local, id, day)
    const job = shift === 'town' && state.turn.phase !== 'night' && schedule[state.turn.phase].activity === 'town'
      ? local.town?.professions?.find(job => job.partners.includes(id)) : undefined
    const counter = job ? professionCounter(job) : undefined
    const placed = counter ? { at: counter, by: 'job' as const }
      : movedOuting(actor, current, home, state.homeTown, storyFor) ? { at: actor.home ?? null, by: 'home' as const } : undefined
    const { at, by } = townPresence(current, local, id, day, placed)
    if (at && by) presence.set(id, { town: home, place: at, by })
  }
  // A free host follows the authored appointment rather than the ordinary stop for her day off.
  for (const [id, meeting] of meetings) presence.set(id, meeting)
  return presence
}

/** Recover the compiler inputs from a verified released story index. */
export function tierStoryParts(index: import('../story/release').StoryIndex, read: (name: string) => unknown): PackFiles {
  const family = (prefix: string) => Object.fromEntries(Object.keys(index.files).filter(name => name.startsWith(prefix))
    .map(name => [name.slice(prefix.length), read(name)]))
  return { cast: read('cast'), ties: read('ties'), town: read('town'), world: read('world'),
    opening: read('opening'), household: read('household'), umas: family('uma-'), routes: family('route-'), pairs: family('pair-') }
}
