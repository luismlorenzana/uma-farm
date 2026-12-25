import { int, list, object, oneOf, SaveParseError } from '../save/parse'
import { SaveRuleError } from '../save/rules'

/** Stable ids. The original farm always occupies the first sector. */
export const REGION_TOWNS = ['town-1', 'town-2', 'town-3', 'town-4', 'town-5'] as const
export type RegionTown = typeof REGION_TOWNS[number]

/** Willowmere, Rookhaven, Heronsford, Emberwick, Larkcliff. Sector ids are independent of the itinerary. */
export const REGION_TOWN_ORDER = ['town-1', 'town-2', 'town-5', 'town-4', 'town-3'] as const satisfies readonly RegionTown[]

export type RegionalPhase = 'morning' | 'afternoon' | 'night'

export const REGION_BUDGETS = {
  five: { morning: 2, afternoon: 3, night: 10 },
  ten: { morning: 5, afternoon: 5, night: 10 },
} as const
export type RegionBudget = keyof typeof REGION_BUDGETS

export interface RegionalTurn {
  day: number
  towns: RegionTown[]
  index: number
  phase: RegionalPhase
  spent: number
  budget: RegionBudget
}

export function startRegionalTurn(day: number, towns: readonly RegionTown[], budget: RegionBudget = 'five'): RegionalTurn {
  const turn = parseRegionalTurn({ day, towns, index: 0, phase: 'morning', spent: 0, budget })
  return { ...turn, towns: REGION_TOWN_ORDER.filter(town => turn.towns.includes(town)) }
}

export function parseRegionalTurn(value: unknown, path = 'region.turn'): RegionalTurn {
  const row = object(value, path, ['day', 'towns', 'index', 'phase', 'spent', 'budget'])
  const towns = list(row.towns, path + '.towns', 1, REGION_TOWNS.length)
    .map((town, i) => oneOf(town, path + '.towns.' + i, REGION_TOWNS))
  if (towns[0] !== REGION_TOWNS[0] || new Set(towns).size !== towns.length) {
    throw new SaveParseError(path + '.towns', 'expected the original town first and unique towns')
  }
  const phase = oneOf(row.phase, path + '.phase', ['morning', 'afternoon', 'night'] as const)
  const budget = oneOf(row.budget, path + '.budget', ['five', 'ten'] as const)
  const index = int(row.index, path + '.index', 0, towns.length - 1)
  if (phase === 'night' && index !== towns.length - 1) {
    throw new SaveParseError(path + '.index', 'expected to finish every town before night')
  }
  return {
    day: int(row.day, path + '.day', 1, Number.MAX_SAFE_INTEGER),
    towns, index, phase, budget,
    spent: int(row.spent, path + '.spent', 0, REGION_BUDGETS[budget][phase]),
  }
}

export const townInPlay = (turn: RegionalTurn): RegionTown | null =>
  turn.phase === 'night' ? null : turn.towns[turn.index]!

export const regionalActionsLeft = (turn: RegionalTurn): number => REGION_BUDGETS[turn.budget][turn.phase] - turn.spent

/** Identifies the phase a control was opened in. */
export const regionalPhaseKey = (turn: RegionalTurn): string => [turn.day, turn.budget, turn.towns[turn.index], turn.phase].join(':')

function requirePhase(turn: RegionalTurn, expectedPhase: string): void {
  if (regionalPhaseKey(turn) !== expectedPhase) throw new SaveRuleError('not-ready', 'That part of the day has already ended.')
}

export function spendRegionalActions(turn: RegionalTurn, expectedPhase: string, amount: number): RegionalTurn {
  requirePhase(turn, expectedPhase)
  if (!Number.isSafeInteger(amount) || amount < 0) throw new SaveRuleError('bad-count', 'Actions are whole.')
  if (amount > regionalActionsLeft(turn)) throw new SaveRuleError('no-actions', 'There aren’t enough actions left in this phase.')
  return amount === 0 ? turn : { ...turn, spent: turn.spent + amount }
}

export interface RegionalDayRules<State> {
  finishMorning(state: State, town: RegionTown): State
  settleFarm(state: State, town: RegionTown): State
  advanceDate(state: State, nextDate: number): State
}

/** Commit effects with the cursor. Skipping manual work still runs the town's crew shift. */
export function finishRegionalPhase<State>(
  state: State, turn: RegionalTurn, expectedPhase: string, rules: RegionalDayRules<State>,
): { state: State; turn: RegionalTurn } {
  requirePhase(turn, expectedPhase)
  const town = turn.towns[turn.index]!
  if (turn.phase === 'morning') {
    return { state: rules.finishMorning(state, town), turn: { ...turn, phase: 'afternoon', spent: 0 } }
  }
  if (turn.phase === 'afternoon') {
    if (turn.index + 1 === turn.towns.length) return { state, turn: { ...turn, phase: 'night', spent: 0 } }
    return { state, turn: { ...turn, index: turn.index + 1, phase: 'morning', spent: 0 } }
  }
  const next = startRegionalTurn(turn.day + 1, turn.towns, turn.budget)
  const settled = turn.towns.reduce((current, sector) => rules.settleFarm(current, sector), state)
  return { state: rules.advanceDate(settled, next.day), turn: next }
}
