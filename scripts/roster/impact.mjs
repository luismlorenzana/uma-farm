import { readFile } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { domain } from './domain.mjs'
import { readRosterSnapshot } from './snapshot.mjs'

const { expandCalendar, isOlderSave, parseStored } = await domain('save/save')
const { COHORTS, celebrationDate } = await domain('save/long-game')
const { weddingOrder } = await domain('romance/long-game')
const { HOUSEHOLD_IDS, householdReached } = await domain('romance/household')
const { dateOf } = await domain('farm/calendar')

function rowsAt(value, path) {
  let rows = [{ value, key: '' }]
  for (const part of path.split('.')) {
    rows = rows.flatMap(row => {
      if (row.value === null || typeof row.value !== 'object') return []
      return part === '*' ? Object.entries(row.value).map(([key, value]) => ({ key, value }))
        : Object.hasOwn(row.value, part) ? [{ key: part, value: row.value[part] }] : []
    })
  }
  return rows
}

const recordId = row => [row.key]
const valueId = row => [row.value]
const fields = (...names) => row => names.flatMap(name => [row.value?.[name]].flat())
const pairIds = key => /^(s?\d+):(s?\d+)$/.exec(key)?.slice(1) ?? []
const artIds = key => /^duo-(s?\d+)-(?:couch|recline|kiss|kneel|crawl-kiss)$/.exec(key)?.slice(1) ?? []
const receiptIds = key => /^(?:shared:(?:skipped:)?)?pair:(s?\d+)-(s?\d+):[1-5]$/.exec(key)?.slice(1)
  ?? artIds(typeof key === 'string' && key.startsWith('art:') ? key.slice(4) : key)

// Read known identity fields only. An arbitrary string or number can be a date, stock key, score, or player text.
const checks = [
  ['roster.*', 'archive', recordId],
  ['love.*', 'archive', recordId],
  ['town.*', 'archive', recordId],
  ['memories.*', 'archive', recordId],
  ['gallery.*', 'archive', recordId],
  ['gallery.*.*', 'archive', row => artIds(row.value)],
  ['library.*', 'archive', recordId],
  ['library.*.first.*', 'archive', row => receiptIds(row.key)],
  ['library.*.totals.*', 'archive', row => receiptIds(row.key)],
  ['library.*.recent.*', 'archive', row => receiptIds(row.value?.[1])],
  ['arrivals.*', 'archive', valueId],
  ['bonds.*', 'archive', row => pairIds(row.key)],
  ['diary.read.*', 'archive', row => receiptIds(row.value)],
  ['dorm.home.*', 'clear-legacy', valueId],
  ['dorm.swaps.*', 'clear-legacy', fields('out', 'in')],
  ['homestead', 'clear-assignment', fields('alone', 'companion')],
  ['today', 'review-today', fields('assistant', 'cook', 'server')],
  ['today.forgeHelper', 'review-today', fields('id')],
  ['today.invites.*', 'review-today', fields('id')],
  ['today.evenings.*', 'review-today', fields('with')],
  ...['chats', 'gifts', 'praise', 'praised', 'events', 'asked', 'fed', 'eventFunding.birthdays'].map(path =>
    [`today.${path}.*`, 'review-today', valueId]),
  ['today.occasions.*', 'review-today', row => [String(row.value).split(':')[0]]],
  ['today.bonds.*', 'review-today', row => pairIds(row.key)],
  ...['lines', 'jobs'].map(path => [`today.crew.${path}.*`, 'preserve-output', fields('id')]),
  ...['worked', 'tended', 'made', 'aptitudes'].map(path => [`today.crew.${path}.*`, 'preserve-output', fields('outfitId')]),
  ['workshops.current', 'review-in-flight', fields('assistant')],
  ['workshops.festival.active', 'review-in-flight', fields('handler', 'caretaker')],
  ['workshops.festival.active.casters.*', 'review-in-flight', fields('by')],
  ['workshops.festival.active.catches.*', 'preserve-credit-totals', fields('by')],
  ['workshops.festival.mark', 'preserve-credit-totals', fields('water')],
  ['workshops.festival.mark.dates.*', 'preserve-credit-totals', fields('hands')],
  ['workshops.festival.box.dates.*', 'preserve-credit-totals', fields('hands')],
  ['workshops.festival.care.*.*', 'preserve-credit-totals', fields('by')],
  ['workshops.festival.worked.*', 'preserve-credit-totals', recordId],
  ['workshops.festival.last.*', 'preserve-credit-totals', fields('staff', 'credit', 'presenters')],
  ['workshops.festival.last.*.catches.*', 'preserve-credit-totals', fields('by')],
  ['eventJournal.results.*', 'preserve-credit-totals', fields('staff', 'credit')],
  ['eventJournal.birthdays.*', 'archive', recordId],
  ['expeditions.*', 'review-in-flight', fields('party')],
  ['expeditionLog.*', 'preserve-output', fields('party')],
  ['board.*', 'review-request', row => [row.value?.from, row.value?.extra?.kind === 'recruit' ? row.value.extra.id : undefined]],
  ['farm.requests.slots.*', 'review-request', fields('worker')],
  ['forge.tool', 'review-in-flight', fields('assistant')],
  ['forge.installed.*', 'preserve-equipment', fields('assistant')],
  ['forge.rack.*', 'preserve-equipment', fields('assistant')],
  ['forge.legacyLooks.*', 'archive', recordId],
  ['forge.heirlooms.*', 'review-heirloom', fields('recipient', 'assistant')],
  ['forge.tracked', 'clear-assignment', fields('recipient')],
  ['longGame.weddings.*', 'archive', valueId],
  ['longGame.love.*', 'archive', recordId],
  ['longGame.love.*.memories.*', 'archive', fields('who')],
  ['longGame.night.visits.*', 'review-today', fields('who')],
  ['longGame.morning', 'archive', fields('who')],
  ['longGame.duos.*', 'prune-custom-edge', row => row.value],
  ['longGame.outings.*', 'archive', fields('who')],
  ['longGame.gifts.*', 'preserve-credit-totals', fields('crew')],
  ['summary.hearts.*', 'preserve-output', fields('id', 'umas', 'a', 'b')],
  ['summary.work.*', 'preserve-output', fields('id', 'party')],
  ['summary.ranks.*', 'preserve-output', fields('outfitId')],
]

function weddingImpact(save, isRetired, activeIds) {
  const weddings = [...weddingOrder(save), ...Object.keys(save.love).filter(id => save.love[id]?.stage === 'spouse' && save.love[id]?.wed === undefined)]
  const after = weddings.filter(id => activeIds.has(id)).length
  const retiredSpouses = weddings.filter(isRetired).length
  const undatedSpouses = weddings.filter(id => save.love[id].wed === undefined).length
  // Boot currently fills the order for earlier saves from their valid spouse records.
  // If a date is missing, only the saved sequence can establish which spouse qualified an earned milestone.
  const datedOrder = undatedSpouses ? save.longGame?.weddings ?? [] : weddings
  const oldCalendar = { ...save, longGame: { ...save.longGame, weddings: datedOrder } }
  const held = save.longGame?.celebrations ?? {}
  const occurrence = id => {
    const threshold = id === 'greater-festival' ? COHORTS.at(-1) : Number(id.slice(7))
    if (threshold > weddings.length) return null
    if (threshold > datedOrder.length) {
      return { id, status: 'undated', scheduledTurn: null, scheduledDate: null, heldTurn: null }
    }
    const scheduledTurn = celebrationDate(oldCalendar, id)
    return scheduledTurn === null ? null : {
      id, status: held[id] !== undefined ? 'held' : 'unlocked',
      scheduledTurn, scheduledDate: dateOf(scheduledTurn, save.calendar), heldTurn: held[id] ?? null,
    }
  }
  const preserved = COHORTS.flatMap(count => occurrence(`cohort:${count}`) ?? [])
  const future = COHORTS.filter(count => count > weddings.length).map(threshold =>
    ({ threshold, activeSpousesNeeded: Math.max(0, threshold - after) }))
  const legacy = HOUSEHOLD_IDS.filter(id => id === 'finale' || id.startsWith('household:')).flatMap(id => {
    const read = save.diary.read.includes(id)
    if (!read && !householdReached(save, id)) return []
    return { id, status: read ? 'held' : 'unlocked', recordedTurn: id === 'finale' ? save.homestead.finale || null : null }
  })
  return {
    activeBefore: weddings.length, activeAfter: after, retiredSpouses,
    unrecognizedSpouses: weddings.length - after - retiredSpouses,
    undatedSpouses,
    preserved, future, legacy,
    greaterFestival: occurrence('greater-festival'),
    endingRecorded: save.longGame?.ending !== undefined,
    greaterFestivalGiftsRecorded: save.longGame?.gifts?.length ?? 0,
    greaterFestivalPledgeOpen: save.longGame?.pledge !== undefined,
  }
}

/** Validate a supplied local save using the same parser as Farm. Produce a summary without changing the input. */
export function inspectSaveImpact(input, snapshot) {
  const roster = readRosterSnapshot(snapshot)
  const supplied = input && typeof input === 'object' && Object.hasOwn(input, 'save') ? input.save : input
  const raw = typeof supplied === 'string' ? JSON.parse(supplied) : supplied
  const stored = parseStored(raw)
  if (isOlderSave(stored) || stored.version === 7) throw Error('The impact report requires a full v5 or v6 farm save')
  const save = stored.version === 5 ? expandCalendar(stored) : stored
  const retired = new Set(roster.retiredIds)
  const active = new Set(roster.tiers.flatMap(tier => tier.ids))
  const isRetired = id => typeof id === 'string' && retired.has(id)
  const matched = new Set()
  const references = checks.flatMap(([area, treatment, select]) => {
    // The parser clears legacy Dorm records before gameplay, but a dry run can flag those stored references.
    const source = area.startsWith('dorm.') ? raw : save
    let records = 0, links = 0
    for (const row of rowsAt(source, area)) {
      const ids = new Set(select(row).filter(isRetired))
      if (!ids.size) continue
      records++
      links += ids.size
      for (const id of ids) matched.add(id)
    }
    return records ? [{ area, treatment, records, links }] : []
  })
  const departingRoster = Object.entries(save.roster).filter(([id]) => isRetired(id))
  const departingLove = Object.entries(save.love).filter(([id]) => isRetired(id)).map(([, value]) => value)
  const parties = save.expeditions.filter(trip => trip.party.some(isRetired))
  return {
    readOnly: true,
    snapshot: roster.fingerprint,
    inputVersion: stored.version,
    calendarTurn: save.calendar.day,
    affected: {
      identitiesWithReferences: matched.size,
      rosterEntries: departingRoster.length,
      farmhands: departingRoster.filter(([, uma]) => uma.farmhand !== undefined).length,
      reservedRooms: departingLove.filter(love => love.house !== undefined).length,
      engagements: departingLove.filter(love => love.stage === 'wedding').length,
      pendingWeddings: departingLove.filter(love => love.weddingDay !== undefined && love.stage !== 'spouse').length,
      pendingProposals: departingLove.filter(love => love.stage === 'proposal').length,
      mixedExpeditions: parties.filter(trip => !trip.party.every(isRetired)).length,
      fullyRetiredExpeditions: parties.filter(trip => trip.party.every(isRetired)).length,
      customDuoEdges: save.longGame?.duos?.filter(pair => pair.some(isRetired)).length ?? 0,
    },
    weddingMilestones: weddingImpact(save, isRetired, active),
    references,
  }
}

async function main([snapshotPath, savePath, ...rest]) {
  if (!snapshotPath || !savePath || rest.length) throw Error('Use node scripts/roster/impact.mjs <roster snapshot> <local save JSON>')
  const readJson = async file => JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''))
  const [snapshot, input] = await Promise.all([readJson(snapshotPath), readJson(savePath)])
  console.log(JSON.stringify(inspectSaveImpact(input, snapshot), null, 2))
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.name === 'SyntaxError' || error.name === 'SaveParseError'
      ? 'The supplied JSON or save schema is invalid. Check that it is a complete v5 or v6 save.'
      : error.code ? 'A local input file could not be read.' : error.message)
    process.exitCode = 1
  })
}
