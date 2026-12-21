import { CONTENT_SHA } from './tier'
import { regionalPhaseKey, type RegionalTurn } from './turn'
import { int, list, object, oneOf, SaveParseError } from '../save/parse'

export interface ValleyDateRun {
  instance: number
  edition: string
  actor: string
  route: string
  venue: string
  day: number
  phase: string
  visuals?: string
  line: number
  choices: number[]
  outcome?: 'stay' | 'leave'
}

export interface ValleyDates {
  serial: number
  open?: ValleyDateRun
  history: (ValleyDateRun & { outcome: 'stay' | 'leave' })[]
}

const validKey = /^[a-z0-9][a-z0-9-]{0,79}$/
const validActor = /^s?[1-9]\d{0,11}$/
export function parseValleyDates(value: unknown, path: string, turn: RegionalTurn, edition: unknown): ValleyDates {
  const row = object(value, path, ['serial', 'open', 'history'])
  const serial = int(row.serial, path + '.serial', 1, Number.MAX_SAFE_INTEGER)
  const parseRun = (raw: unknown, at: string): ValleyDateRun => {
    const item = object(raw, at, ['instance', 'edition', 'actor', 'route', 'venue', 'day', 'phase', 'visuals', 'line', 'choices', 'outcome'])
    const key = (value: unknown, field: string, pattern: RegExp): string => {
      if (typeof value !== 'string' || !pattern.test(value)) throw new SaveParseError(at + '.' + field, 'invalid date identifier')
      return value
    }
    const day = int(item.day, at + '.day', 1, turn.day)
    const phase = key(item.phase, 'phase', /^\d+:(?:five|ten):town-[1-5]:(?:morning|afternoon|night)$/)
    if (!phase.startsWith(day + ':')) throw new SaveParseError(at + '.phase', 'must match the date')
    return { instance: int(item.instance, at + '.instance', 1, serial), edition: key(item.edition, 'edition', CONTENT_SHA),
      actor: key(item.actor, 'actor', validActor), route: key(item.route, 'route', validKey), venue: key(item.venue, 'venue', validKey),
      day, phase, ...(item.visuals === undefined ? {} : { visuals: key(item.visuals, 'visuals', /^(?:base|[a-f0-9]{64})$/) }), line: int(item.line, at + '.line', 0, 4096),
      choices: list(item.choices, at + '.choices', 0, 128).map((pick, index) => int(pick, at + '.choices.' + index, 0, 63)),
      ...(item.outcome === undefined ? {} : { outcome: oneOf(item.outcome, at + '.outcome', ['stay', 'leave'] as const) }) }
  }
  const history: ValleyDates['history'] = list(row.history, path + '.history', 0, serial).map((item, index) => {
    const run = parseRun(item, path + '.history.' + index)
    if (!run.outcome || run.instance !== index + 1) throw new SaveParseError(path + '.history', 'expected ordered completed dates')
    return { ...run, outcome: run.outcome }
  })
  const open = row.open === undefined ? undefined : parseRun(row.open, path + '.open')
  if (serial !== history.length + Number(!!open) ||
      open && (open.instance !== serial || open.edition !== edition || open.phase !== regionalPhaseKey(turn))) {
    throw new SaveParseError(path, 'expected a date of the current edition and turn')
  }
  return { serial, history, ...(open ? { open } : {}) }
}

export const datesSpentTonight = (dates: ValleyDates | undefined, day: number) =>
  dates?.history.filter(date => date.day === day && date.phase.endsWith(':night')).length ?? 0
