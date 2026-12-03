import { count, object, oneOf, record, SaveParseError } from '../save/parse'
import { SaveRuleError } from '../save/rules'
import type { Love } from '../save/v4'
import { bar, costOf, nextRung, ROUTE_RUNGS } from './ladder'

const actorId = /^s?[1-9]\d*$/
const creditHeart = /^[fr](?:[1-9]|10)$/

type Funding = { amount: number; rung: string }

export interface RelationshipCredits {
  granted: number
  available: number
  spent: number
  pending: Record<string, number>
  funding: Record<string, Funding>
}

export const newRelationshipCredits = (granted: number): RelationshipCredits =>
  parseRelationshipCredits({ granted, available: granted, spent: 0, pending: {}, funding: {} })

export function parseRelationshipCredits(value: unknown, path = 'relationshipCredits'): RelationshipCredits {
  const row = object(value, path, ['granted', 'available', 'spent', 'pending', 'funding'])
  const granted = count(row.granted, path + '.granted')
  const available = count(row.available, path + '.available')
  const spent = count(row.spent, path + '.spent')
  const pending: Record<string, number> = {}
  const funding: Record<string, Funding> = {}
  let allocated = 0
  for (const [id, value] of Object.entries(record(row.pending, path + '.pending'))) {
    const amount = count(value, path + '.pending.' + id)
    if (!actorId.test(id) || !amount || amount > costOf('f1')) throw new SaveParseError(path + '.pending', 'invalid first-heart reservation')
    pending[id] = amount
    allocated += amount
  }
  for (const [id, value] of Object.entries(record(row.funding, path + '.funding'))) {
    const at = path + '.funding.' + id
    const data = object(value, at, ['amount', 'rung'])
    const amount = count(data.amount, at + '.amount')
    const rung = oneOf(data.rung, at + '.rung', ROUTE_RUNGS)
    if (!actorId.test(id) || pending[id] || !creditHeart.test(rung) || !amount || amount > costOf(rung)) {
      throw new SaveParseError(at, 'invalid heart funding')
    }
    funding[id] = { amount, rung }
    allocated += amount
  }
  if (available + spent + allocated !== granted || !Number.isSafeInteger(available + spent + allocated)) {
    throw new SaveParseError(path, 'the credit balance doesn’t reconcile')
  }
  return { granted, available, spent, pending, funding }
}

export function relationshipRefund(loves: Readonly<Record<string, Love>>): { friendship: number; allOrdinary: number } {
  let friendship = 0
  let allOrdinary = 0
  for (const love of Object.values(loves)) {
    const rung = nextRung(love)
    const completed = rung === null ? ROUTE_RUNGS : ROUTE_RUNGS.slice(0, ROUTE_RUNGS.indexOf(rung))
    const friendshipHeld = love.stage === 'friendship' || love.stage === 'confession' ? love.points : 0
    friendship += completed.filter(rung => rung.startsWith('f')).reduce((n, rung) => n + costOf(rung), friendshipHeld)
    allOrdinary += completed.reduce((n, rung) => n + costOf(rung), love.points)
  }
  if (!Number.isSafeInteger(friendship) || !Number.isSafeInteger(allOrdinary)) {
    throw new SaveRuleError('bad-count', 'The refund exceeds the supported point balance.')
  }
  return { friendship, allOrdinary }
}

/** Funding is escrowed for the current heart. Natural points are still kept separately. */
export function relationshipFundingGap(ledger: RelationshipCredits, id: string, love?: Love): number {
  if (!love) return Math.max(0, costOf('f1') - (ledger.pending[id] ?? 0))
  const { rung, cost } = bar(love)
  if (!rung || !creditHeart.test(rung)) return 0
  const funding = ledger.funding[id]
  return Math.max(0, cost - love.points - (funding?.rung === rung ? funding.amount : 0))
}

export function allocateRelationshipCredits(
  ledger: RelationshipCredits, roster: ReadonlySet<string>, id: string, amount: number, love?: Love,
): RelationshipCredits {
  if (!actorId.test(id) || !roster.has(id)) throw new SaveRuleError('locked', 'That Uma isn’t in the active cast.')
  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > ledger.available || amount > relationshipFundingGap(ledger, id, love)) {
    throw new SaveRuleError('bad-count', 'Choose an amount within the balance and the next heart’s cost.')
  }
  const available = ledger.available - amount
  if (!love) return { ...ledger, available, pending: { ...ledger.pending, [id]: (ledger.pending[id] ?? 0) + amount } }
  const rung = nextRung(love)!
  const funding = ledger.funding[id]
  if (funding && funding.rung !== rung) throw new SaveRuleError('not-ready', 'That heart was already completed.')
  return { ...ledger, available, funding: { ...ledger.funding, [id]: { rung, amount: (funding?.amount ?? 0) + amount } } }
}

export function cancelRelationshipReservation(ledger: RelationshipCredits, id: string): RelationshipCredits {
  const { [id]: amount, ...pending } = ledger.pending
  return amount === undefined ? ledger : { ...ledger, pending, available: ledger.available + amount }
}

/** The arrival scene can earn natural points before applying an unmet Uma's reservation. */
export function applyRelationshipReservation(ledger: RelationshipCredits, id: string, love: Love): RelationshipCredits {
  const amount = ledger.pending[id]
  if (!amount) return ledger
  const released = cancelRelationshipReservation(ledger, id)
  const use = Math.min(amount, relationshipFundingGap(released, id, love))
  return use ? allocateRelationshipCredits(released, new Set([id]), id, use, love) : released
}

export function relationshipPointsForEvent(ledger: RelationshipCredits | undefined, id: string, love: Love): number {
  const { rung, cost } = bar(love)
  const funding = ledger?.funding[id]
  return funding && funding.rung === rung ? Math.min(funding.amount, Math.max(0, cost - love.points)) : 0
}

export function settleRelationshipFunding(ledger: RelationshipCredits, id: string, love: Love): RelationshipCredits {
  const entry = ledger.funding[id]
  if (!entry || nextRung(love) !== entry.rung) return ledger
  const used = relationshipPointsForEvent(ledger, id, love)
  if (love.points + used < costOf(entry.rung)) throw new SaveRuleError('not-ready', 'The funded heart is still short.')
  const { [id]: _, ...funding } = ledger.funding
  return { ...ledger, funding, spent: ledger.spent + used, available: ledger.available + entry.amount - used }
}
