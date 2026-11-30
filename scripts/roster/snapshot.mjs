import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { realpathSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { domain } from './domain.mjs'

const TIERS = ['T1', 'T2', 'T3', 'T4', 'T5']
const SLOTS = 10
const identity = /^s?[1-9]\d{0,11}$/
const digest = /^[a-f0-9]{64}$/
const sha256 = value => createHash('sha256').update(value).digest('hex')
const fingerprint = snapshot => sha256(JSON.stringify(snapshot))
const validIds = ids => Array.isArray(ids) && ids.every(id => typeof id === 'string' && identity.test(id)) && new Set(ids).size === ids.length
const sameIds = (a, b) => b.length === a.length && a.every((id, i) => b[i] === id)
const parseJson = bytes => JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))

export function makeRosterSnapshot({ canon, plan, annex, hashes }, baselineIds) {
  if (!validIds(baselineIds) || baselineIds.length !== TIERS.length * SLOTS) throw Error('Expected 50 unique baseline IDs')
  if (canon.kind !== 'ranker-canon' || plan.kind !== 'tier-plan' || canon.revision !== plan.rankerCanon?.revision ||
      canon.publishedAt !== plan.rankerCanon?.publishedAt || canon.revision !== annex.sources?.rankerCanon?.revision ||
      hashes.canon !== annex.sources.rankerCanon.sha256 || hashes.plan !== annex.sources.plan.sha256) {
    throw Error('The Canon, generated plan, and pinned transition annex must agree')
  }
  const ranked = new Map(plan.identities.filter(row => TIERS.includes(row.tier)).map(row => [String(row.outfits?.[0]?.outfitId), row]))
  if (ranked.size !== TIERS.length * SLOTS) throw Error('Expected 50 ranked outfits mapped to Farm identities')
  const tiers = TIERS.map(tier => ({
    tier,
    ids: Array.from({ length: SLOTS }, (_, index) => {
      const slot = index + 1
      const row = ranked.get(canon.state?.slots?.uma?.[`${tier}:${slot}`])
      if (row?.tier !== tier) throw Error(`Canon and plan disagree at ${tier} slot ${slot}`)
      return row.id
    }),
  }))
  const ids = tiers.flatMap(tier => tier.ids)
  if (!validIds(ids)) throw Error('An identity appears on more than one shelf or has an invalid ID')
  const reviewed = tiers.flatMap(({ tier }) => annex.entries.filter(row => row.tier === tier).slice().sort((a, b) => a.slot - b.slot).map(row => row.id))
  if (!sameIds(ids, reviewed)) throw Error('The shelf order differs from the reviewed transition annex')

  const retiredIds = baselineIds.filter(id => !ids.includes(id))
  const enteringIds = ids.filter(id => !baselineIds.includes(id))
  const unranked = new Set(plan.identities.filter(row => row.tier === null).map(row => row.id))
  if (!sameIds(retiredIds, annex.retired.map(row => row.id)) || !retiredIds.every(id => unranked.has(id)) ||
      !sameIds(enteringIds, annex.entrantIds)) throw Error('The entering and retired identities differ from the approved transition')
  return sealRosterSnapshot({
    schemaVersion: 1,
    provenance: {
      canonRevision: canon.revision,
      canonSha256: hashes.canon,
      planSha256: hashes.plan,
      previousBuild: annex.sources.farmBuild,
    },
    tiers, baselineIds, retiredIds, enteringIds,
  })
}

function sealRosterSnapshot({ schemaVersion, provenance, tiers, baselineIds, retiredIds, enteringIds }) {
  if (schemaVersion !== 1 || !Number.isSafeInteger(provenance?.canonRevision) || provenance.canonRevision < 1 ||
      !digest.test(provenance.canonSha256) || !digest.test(provenance.planSha256) || !/^[a-f0-9]{40}$/.test(provenance.previousBuild)) {
    throw Error('Invalid roster snapshot version or provenance')
  }
  if (!Array.isArray(tiers) || tiers.length !== TIERS.length || !tiers.every((row, i) =>
    row?.tier === TIERS[i] && Array.isArray(row.ids) && row.ids.length === SLOTS)) {
    throw Error('Expected five ordered tiers of ten slots')
  }
  const active = tiers.flatMap(row => row.ids)
  if (!validIds(active) || !validIds(baselineIds) || baselineIds.length !== active.length ||
      !validIds(retiredIds) || !validIds(enteringIds) ||
      !sameIds(baselineIds.filter(id => !active.includes(id)), retiredIds) ||
      !sameIds(active.filter(id => !baselineIds.includes(id)), enteringIds)) throw Error('Invalid roster snapshot identity sets')
  const body = { schemaVersion, provenance, tiers, baselineIds, retiredIds, enteringIds }
  return { ...body, fingerprint: fingerprint(body) }
}

export function readRosterSnapshot(value) {
  if (!value || typeof value !== 'object') throw Error('Expected a roster snapshot object')
  const sealed = sealRosterSnapshot(value)
  if (sealed.fingerprint !== value.fingerprint) throw Error('Roster snapshot fingerprint mismatch')
  return sealed
}

async function main([folder, ...rest]) {
  if (!folder || rest.length) throw Error('Use node scripts/roster/snapshot.mjs <transition folder>')
  const [canon, plan, annex] = await Promise.all([
    readFile(join(folder, 'source', 'canon.json')),
    readFile(join(folder, 'source', 'plan.json')),
    readFile(join(folder, 'cast-transition.json')),
  ])
  const { LAUNCH_CAST } = await domain('story/launch')
  const snapshot = makeRosterSnapshot({
    canon: parseJson(canon), plan: parseJson(plan), annex: parseJson(annex),
    hashes: { canon: sha256(canon), plan: sha256(plan) },
  }, LAUNCH_CAST)
  console.log(JSON.stringify(snapshot, null, 2))
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message)
    process.exitCode = 1
  })
}
