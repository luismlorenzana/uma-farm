import { CAST_REVISION, isRetiredUma } from '../story/roster-revision'
import { CELEBRATIONS, NIGHT_VISITS, celebrationDate, type LongGame, type Visit } from './long-game'
import { celebrationGuests, weddingOrder } from '../romance/long-game'
import { parseSaveV7 } from './parse-v4'
import type { HeartLine, WorkLine } from '../night/summary'
import type { FarmSave, SaveV6, SaveV7, SaveV8, SaveV9 } from './v4'

const active = (id: string) => !isRetiredUma(id)
const nullable = (id: string | null) => id !== null && active(id) ? id : null
const byId = <T>(rows: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(rows).filter(([id]) => active(id)))
const values = <T>(rows: Record<string, T>, change: (row: T) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(rows).map(([id, row]) => [id, change(row)]))
const pairs = <T>(rows: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(rows).filter(([key]) => key.split(':').every(active)))

/** Saved shared scenes live in both books. Remove only keys whose canonical participant is retired. */
function playableReceipt(key: string): boolean {
  const matched = /^(?:shared:(?:skipped:)?)?pair:(s?\d+)-(s?\d+):[1-5]$/.exec(key)
    ?? /^(?:art:)?duo-(s?\d+)-(?:couch|recline|kiss|kneel|crawl-kiss)$/.exec(key)
  return !matched || matched.slice(1).every(active)
}

function clearActors<T extends object, K extends keyof T>(row: T, ...keys: K[]): T {
  const copy = { ...row }
  for (const key of keys) {
    const id = copy[key]
    if (typeof id === 'string' && !active(id)) delete copy[key]
  }
  return copy
}

function migrateLongGame(save: FarmSave): LongGame | undefined {
  const weddings = weddingOrder(save)
  const undated = Object.keys(save.love).filter(id => save.love[id]?.stage === 'spouse' && save.love[id]?.wed === undefined)
  const history = undated.length ? save.longGame?.weddings ?? [] : weddings
  const result: LongGame = { celebrations: {}, love: {}, ...save.longGame, weddings: history }
  const historical = { ...save, longGame: result }
  const earned: NonNullable<LongGame['earned']> = {}
  for (const id of CELEBRATIONS) {
    const turn = celebrationDate(historical, id)
    const threshold = id === 'greater-festival' ? 50 : Number(id.slice(7))
    if (turn !== null || weddings.length + undated.length >= threshold) {
      earned[id] = { turn, guests: celebrationGuests(historical, id).filter(active) }
    }
  }
  if (!save.longGame && !weddings.length && !undated.length && !Object.keys(earned).length) return undefined

  result.weddings = [...undated, ...weddings].filter(active)
  if (Object.keys(earned).length) result.earned = earned
  const keepVisit = (visit: Visit) => visit.who.every(active)
  result.love = values(byId(result.love), heart => ({ ...heart, memories: heart.memories.filter(keepVisit) }))
  if (result.morning && !keepVisit(result.morning)) delete result.morning
  if (result.night) {
    const original = result.night
    const visits = original.visits.filter(keepVisit)
    const removed = original.visits.length - visits.length
    const blockedStay = original.visits.length === NIGHT_VISITS && !keepVisit(original.visits.at(-1)!)
    result.night = { day: original.day, visits, ...(removed ? { removed } : {}),
      ...(blockedStay ? { blockedStay: true } : original.stay ? { stay: true } : {}) }
  }
  if (result.duos) result.duos = result.duos.filter(duo => duo.every(active))
  if (result.outings) result.outings = result.outings.filter(outing => outing.who.every(active))
  if (result.gifts) result.gifts = result.gifts.map(gift => ({ ...gift, crew: gift.crew.filter(active) }))
  return result
}

function migrateToday(today: SaveV6['today']): SaveV6['today'] {
  const { crew, eventFunding, forgeHelper, ...base } = today
  return {
    ...clearActors(base, 'assistant', 'cook', 'server'),
    chats: base.chats.filter(active), gifts: base.gifts.filter(active), praise: base.praise.filter(active),
    praised: base.praised.filter(active), events: base.events.filter(active), asked: base.asked.filter(active),
    ...(base.fed ? { fed: base.fed.filter(active) } : {}),
    ...(base.occasions ? { occasions: base.occasions.filter(value => active(value.split(':')[0]!)) } : {}),
    ...(eventFunding ? { eventFunding: { ...eventFunding,
      ...(eventFunding.birthdays ? { birthdays: eventFunding.birthdays.filter(active) } : {}) } } : {}),
    ...(forgeHelper && active(forgeHelper.id) ? { forgeHelper } : {}),
    invites: base.invites.filter(row => active(row.id)),
    evenings: base.evenings.filter(row => active(row.with)),
    bonds: pairs(base.bonds),
    ...(crew ? { crew: { ...crew, lines: crew.lines.filter(row => active(row.id)),
      worked: crew.worked.filter(row => active(row.outfitId)), tended: crew.tended.filter(row => active(row.outfitId)),
      made: crew.made.filter(row => active(row.outfitId)), jobs: crew.jobs?.filter(row => active(row.id)),
      aptitudes: crew.aptitudes?.filter(row => active(row.outfitId)) } } : {}),
  }
}

type Festival = NonNullable<SaveV6['workshops']['festival']>
function migrateFestival(festival: Festival): Festival {
  const { mark, box, care, worked, active: contest, last } = festival
  const dates = <T extends { dates: { hands: string[]; day: number }[] }>(row: T): T =>
    ({ ...row, dates: row.dates.map(date => ({ ...date, hands: date.hands.filter(active) })) })
  const by = <T extends { by: string | null }>(row: T): T => ({ ...row, by: nullable(row.by) })
  return {
    ...(mark ? { mark: { ...dates(mark), ...(mark.water !== undefined ? { water: nullable(mark.water) } : {}) } } : {}),
    ...(box ? { box: dates(box) } : {}),
    ...(care ? { care: values(care, rows => rows.map(by)) } : {}),
    ...(worked ? { worked: byId(worked) } : {}),
    ...(last ? { last: Object.fromEntries(Object.entries(last).map(([id, card]) => [id, {
      ...card, staff: card.staff.filter(active), credit: card.credit.filter(active),
      ...(card.catches ? { catches: card.catches.map(by) } : {}),
      ...(card.presenters ? { presenters: card.presenters.map(nullable) } : {}),
    }])) } : {}),
    ...(contest ? { active: contest.id === 'fishing-derby'
      ? { ...contest, casters: contest.casters.map(by), catches: contest.catches.map(row => row && by(row)) }
      : { ...contest, handler: nullable(contest.handler), caretaker: nullable(contest.caretaker),
        auto: contest.handler && !active(contest.handler) ? 0 : contest.auto } } : {}),
  }
}

function migrateSummary(summary: NonNullable<SaveV6['summary']>, count: number): NonNullable<SaveV6['summary']> {
  return {
    ...summary,
    work: summary.work.flatMap<WorkLine>(row => {
      if (row.kind === 'farmhand' && !active(row.id)) return []
      if (row.kind === 'expedition') return [{ ...row, party: row.party.filter(active) }]
      return [row]
    }),
    ranks: summary.ranks.filter(row => active(row.outfitId)),
    hearts: summary.hearts.flatMap<HeartLine>(row => {
      if ('id' in row && !active(row.id)) return []
      if (row.kind === 'bond' && (!active(row.a) || !active(row.b))) return []
      if (row.kind === 'house') {
        const umas = row.umas.filter(active)
        return umas.length ? [{ ...row, umas, items: Math.min(umas.length, row.items), breakfast: Math.min(count, row.breakfast) }] : []
      }
      if (row.kind === 'vows' && row.spouses > count) return count ? [{ ...row, spouses: count }] : []
      return [row]
    }),
  }
}

/** Retire the old cast on the device only. Keep stock and completed spending in place.
 * Today's expedition dishes are reservations, so removing an empty departure releases them without minting stock. */
export function upgradeRoster(save: FarmSave): SaveV7 | SaveV8 | SaveV9 {
  if (save.version >= 8) return save as SaveV8 | SaveV9
  if (save.version === 7) {
    if (save.castRevision !== CAST_REVISION) return parseSaveV7(save)
    return save as SaveV7
  }
  const { homestead, workshops, eventJournal, forge, farm, summary } = save
  const roster = byId(save.roster)
  const longGame = migrateLongGame(save)
  const migrated: SaveV7 = {
    ...save,
    version: 7, castRevision: CAST_REVISION,
    ...(!save.longGame && homestead.married >= 5 ? { castLegacyHousehold: homestead.married } : {}),
    roster, love: byId(save.love), town: byId(save.town), memories: byId(save.memories),
    arrivals: save.arrivals.filter(active), bonds: pairs(save.bonds),
    dorm: { ...save.dorm, home: [], swaps: [] },
    today: migrateToday(save.today),
    homestead: { ...clearActors(homestead, 'companion'), alone: nullable(homestead.alone) },
    gallery: values(byId(save.gallery), scenes => scenes.filter(playableReceipt)),
    library: save.library && values(byId(save.library), book => ({
      ...book, recent: book.recent.filter(row => playableReceipt(row[1])),
      first: Object.fromEntries(Object.entries(book.first).filter(([key]) => playableReceipt(key))),
      totals: Object.fromEntries(Object.entries(book.totals).filter(([key]) => playableReceipt(key))),
    })),
    diary: { ...save.diary, read: save.diary.read.filter(playableReceipt) },
    workshops: { ...workshops, current: workshops.current && clearActors(workshops.current, 'assistant'),
      ...(workshops.festival ? { festival: migrateFestival(workshops.festival) } : {}) },
    eventJournal: eventJournal && { ...eventJournal,
      birthdays: eventJournal.birthdays && byId(eventJournal.birthdays),
      results: eventJournal.results?.map(row => ({ ...row, staff: row.staff.filter(active), credit: row.credit.filter(active) })),
    },
    expeditions: save.expeditions.map(trip => ({ ...trip, party: trip.party.filter(active) })).filter(trip => trip.party.length),
    expeditionLog: save.expeditionLog?.map(trip => ({ ...trip, party: trip.party.filter(active) })),
    board: save.board.filter(row => active(row.from) && (row.extra?.kind !== 'recruit' || active(row.extra.id))),
    farm: { ...farm, ...(farm.requests ? { requests: { ...farm.requests, slots: Object.fromEntries(
      Object.entries(farm.requests.slots).map(([slot, row]) => [slot, { ...row, worker: nullable(row.worker) }]),
    ) } } : {}) },
    forge: forge && {
      ...forge,
      legacyLooks: byId(forge.legacyLooks),
      tool: forge.tool && clearActors(forge.tool, 'assistant'),
      installed: forge.installed.map(row => clearActors(row, 'assistant')),
      rack: forge.rack?.map(row => clearActors(row, 'assistant')),
      heirlooms: forge.heirlooms.filter(order => active(order.recipient)).map(order => clearActors(order, 'assistant')),
      tracked: forge.tracked && active(forge.tracked.recipient) ? forge.tracked : undefined,
    },
    longGame,
    summary: summary && migrateSummary(summary, Object.keys(roster).length),
  }
  return parseSaveV7(migrated)
}
