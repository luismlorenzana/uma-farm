import assert from 'node:assert/strict'
import { test } from 'node:test'
import { domain } from './domain.mjs'
import { inspectSaveImpact } from './impact.mjs'
import { makeRosterSnapshot, readRosterSnapshot } from './snapshot.mjs'

const { newSave, newLove, newRosterUma, REGION_IDS } = await domain('save/v4')
const { duoKey, duoNightSceneId } = await domain('save/long-game')
const baseline = Array.from({ length: 50 }, (_, i) => String(9900001 + i))
baseline[0] = 's' + baseline[7]
const retired = baseline.slice(0, 7)
const entering = Array.from({ length: 7 }, (_, i) => String(9900100 + i))
const current = [...entering, ...baseline.slice(7).reverse()]
const tierOf = index => 'T' + (Math.floor(index / 10) + 1)
const publishedAt = '2026-11-20T12:00:00.000Z'
const hashes = { canon: 'a'.repeat(64), plan: 'b'.repeat(64) }
const canon = { kind: 'ranker-canon', revision: 1, publishedAt, state: { slots: { uma: Object.fromEntries(
  current.map((_, i) => [tierOf(i) + ':' + (i % 10 + 1), String(9800000 + i)]),
) } } }
const plan = { kind: 'tier-plan', rankerCanon: { revision: 1, publishedAt }, identities: [
  ...current.map((id, i) => ({ id, tier: tierOf(i), outfits: [{ outfitId: String(9800000 + i) }] })),
  ...retired.map(id => ({ id, tier: null })),
] }
const annex = {
  sources: { rankerCanon: { revision: 1, sha256: hashes.canon }, plan: { sha256: hashes.plan }, farmBuild: 'c'.repeat(40) },
  entries: current.map((id, i) => ({ id, tier: tierOf(i), slot: i % 10 + 1 })),
  retired: retired.map(id => ({ id })),
  entrantIds: entering,
}
const snapshot = makeRosterSnapshot({ canon, plan, annex, hashes }, baseline)

function farm(spouses, day = 222) {
  const save = newSave('synthetic-owner', publishedAt)
  save.farmer.name = 'Fake Farmer'
  save.calendar.day = day
  const weddings = baseline.slice(0, spouses)
  for (const [i, id] of weddings.entries()) {
    save.roster[id] = newRosterUma(1)
    save.love[id] = { ...newLove(), stage: 'spouse', ring: 3, wed: i + 2 }
  }
  if (spouses) save.longGame = { weddings, celebrations: {}, love: {} }
  return save
}

test('the snapshot pins exact shelf order, departures and additions', () => {
  assert.deepEqual(snapshot.tiers.flatMap(tier => tier.ids), current)
  assert.deepEqual(snapshot.tiers.map(tier => tier.ids.length), [10, 10, 10, 10, 10])
  assert.deepEqual(snapshot.retiredIds, retired)
  assert.deepEqual(snapshot.enteringIds, entering)
  assert.deepEqual(readRosterSnapshot(JSON.parse(JSON.stringify(snapshot))), snapshot)
  assert.throws(() => makeRosterSnapshot({ canon, plan, annex, hashes: { ...hashes, plan: '0'.repeat(64) } }, baseline), /must agree/)
  const wrongPlan = structuredClone(plan)
  wrongPlan.identities[0].id = wrongPlan.identities[1].id
  assert.throws(() => makeRosterSnapshot({ canon, plan: wrongPlan, annex, hashes }, baseline), /more than one shelf/)
  const changed = structuredClone(snapshot)
  changed.tiers[0].ids.reverse()
  changed.enteringIds.reverse()
  assert.throws(() => readRosterSnapshot(changed), /fingerprint/)
  changed.tiers[0].ids = '1234567890'
  assert.throws(() => readRosterSnapshot(changed), /five ordered tiers/)
})

test('a fresh save reports no migration impact and accepts a v5 envelope', () => {
  const save = farm(0, 1)
  save.version = 5
  const report = inspectSaveImpact({ revision: 1, save: JSON.stringify(save) }, snapshot)
  assert.equal(report.inputVersion, 5)
  assert.equal(report.calendarTurn, 1)
  assert.equal(report.affected.identitiesWithReferences, 0)
  assert.deepEqual(report.references, [])
  assert.deepEqual(report.weddingMilestones.preserved, [])
  assert.deepEqual(report.weddingMilestones.future[0], { threshold: 5, activeSpousesNeeded: 5 })
  assert.throws(() => inspectSaveImpact({ ...save, version: 7 }, snapshot))
})

test('an earned fifth wedding is preserved on its original date even if the spouse retires', () => {
  const save = farm(5, 6)
  assert.equal(save.love[retired[4]].wed, 6)
  const { weddingMilestones } = inspectSaveImpact(save, snapshot)
  assert.equal(weddingMilestones.activeAfter, 0)
  assert.deepEqual(weddingMilestones.preserved.map(row => [row.id, row.status, row.scheduledTurn]), [['cohort:5', 'unlocked', 7]])
  assert.deepEqual(weddingMilestones.future[0], { threshold: 10, activeSpousesNeeded: 10 })
})

test('an unearned threshold uses the active spouse count after the roster change', () => {
  const { weddingMilestones } = inspectSaveImpact(farm(49), snapshot)
  assert.equal(weddingMilestones.activeBefore, 49)
  assert.equal(weddingMilestones.activeAfter, 42)
  assert.equal(weddingMilestones.retiredSpouses, 7)
  assert.equal(weddingMilestones.preserved.at(-1).id, 'cohort:45')
  assert.deepEqual(weddingMilestones.future, [{ threshold: 50, activeSpousesNeeded: 8 }])
  assert.equal(weddingMilestones.greaterFestival, null)
})

test('the unlocked fiftieth celebration and Greater Festival keep their dates', () => {
  const save = farm(50)
  save.love[baseline.at(-1)].wed = 222
  const { weddingMilestones: result } = inspectSaveImpact(save, snapshot)
  assert.equal(result.activeAfter, 43)
  assert.equal(result.preserved.at(-1).scheduledTurn, 222)
  assert.equal(result.preserved.at(-1).status, 'unlocked')
  assert.equal(result.greaterFestival.scheduledTurn, 342)
  assert.equal(result.greaterFestival.status, 'unlocked')
  assert.deepEqual(result.future, [])

  save.calendar.day = 350
  save.homestead.married = 20
  save.homestead.finale = 21
  save.diary.read = ['cohort:50', 'greater-festival', 'finale']
  save.longGame.celebrations = { 'cohort:50': 223, 'greater-festival': 348 }
  save.longGame.ending = { discoveries: 3, milestones: 2, workers: 0 }
  save.longGame.gifts = [{ day: 222, key: 'carrot@1', crew: [retired[0]] }]
  const { weddingMilestones: held } = inspectSaveImpact(save, snapshot)
  assert.equal(held.preserved.at(-1).heldTurn, 223)
  assert.equal(held.preserved.at(-1).status, 'held')
  assert.equal(held.greaterFestival.scheduledTurn, 342)
  assert.equal(held.greaterFestival.heldTurn, 348)
  assert.equal(held.greaterFestival.status, 'held')
  assert.equal(held.endingRecorded, true)
  assert.equal(held.greaterFestivalGiftsRecorded, 1)
  assert.ok(held.legacy.some(row => row.id === 'finale' && row.status === 'held' && row.recordedTurn === 21))
})

test('undated legacy spouse records count but do not fabricate a milestone date', () => {
  const save = farm(5)
  delete save.longGame
  delete save.love[retired[4]].wed
  const { weddingMilestones: result } = inspectSaveImpact(save, snapshot)
  assert.equal(result.activeBefore, 5)
  assert.equal(result.undatedSpouses, 1)
  assert.deepEqual(result.preserved[0], {
    id: 'cohort:5', status: 'undated', scheduledTurn: null, scheduledDate: null, heldTurn: null,
  })
})

test('counts affected records in active and historical state without changing or exposing the save', () => {
  const save = farm(0)
  const [worker, fiancé, proposal, partner] = retired
  const survivor = baseline[7]
  for (const id of [worker, fiancé, proposal, partner, survivor]) {
    save.roster[id] = newRosterUma(1)
    save.love[id] = newLove()
  }
  save.roster[worker].farmhand = 2
  save.love[fiancé] = { ...newLove(), stage: 'wedding', level: 10, ring: 3, weddingDay: 225 }
  save.love[proposal] = { ...newLove(), stage: 'proposal', level: 10 }
  const trip = { region: REGION_IDS[0], left: 221, back: 224, supplies: [] }
  save.expeditions = [{ ...trip, party: [survivor, worker] }, { ...trip, party: [fiancé, proposal] }]
  const [a, b] = duoKey([partner, survivor]).split(':')
  const receipt = `shared:pair:${a}-${b}:1`
  save.bonds[duoKey([partner, survivor])] = 12
  save.gallery[survivor] = [duoNightSceneId(partner, 'crawl-kiss')]
  save.library = { [survivor]: { first: { [receipt]: 1 }, totals: { [receipt]: [1, 1, 1, null] }, recent: [[1, receipt, null]] } }
  save.dorm.swaps = [{ out: partner, in: survivor }]
  const original = structuredClone(save)
  const result = inspectSaveImpact(save, snapshot)
  assert.deepEqual(save, original)
  assert.deepEqual(result.affected, {
    identitiesWithReferences: 4, rosterEntries: 4, farmhands: 1, reservedRooms: 0,
    engagements: 1, pendingWeddings: 1, pendingProposals: 1, mixedExpeditions: 1,
    fullyRetiredExpeditions: 1, customDuoEdges: 0,
  })
  const references = Object.fromEntries(result.references.map(row => [row.area, row.records]))
  for (const area of ['bonds.*', 'gallery.*.*', 'library.*.first.*', 'library.*.totals.*', 'library.*.recent.*', 'dorm.swaps.*']) {
    assert.equal(references[area], 1, area)
  }
  assert.equal(references['library.*'], undefined)
  assert.doesNotMatch(JSON.stringify(result), /synthetic-owner|Fake Farmer|99000/)
})
