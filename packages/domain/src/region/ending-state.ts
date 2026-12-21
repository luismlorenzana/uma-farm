import { int, list, object, oneOf, SaveParseError } from '../save/parse'
import { KEY } from '../save/parse-loop'
import type { ValleyDates } from './date-state'
import { CONTENT_SHA } from './tier'

export interface ValleyEndingRun {
  actor: string
  edition: string
  venue: string
  date: number
  day: number
  phase: 'morning' | 'afternoon' | 'night'
  line: number
  choices: number[]
  flags: string[]
}

export interface ValleyEndings {
  open?: ValleyEndingRun
  completed: ValleyEndingRun[]
}

export function parseValleyEndings(value: unknown, path: string, dates: ValleyDates | undefined, day: number): ValleyEndings {
  const row = object(value, path, ['open', 'completed'])
  const run = (value: unknown, at: string): ValleyEndingRun => {
    const item = object(value, at, ['actor', 'edition', 'venue', 'date', 'day', 'phase', 'line', 'choices', 'flags'])
    const key = (value: unknown, field: string, pattern: RegExp): string => {
      if (typeof value !== 'string' || !pattern.test(value)) throw new SaveParseError(at + '.' + field, 'invalid ending identifier')
      return value
    }
    const actor = key(item.actor, 'actor', /^s?[1-9]\d{0,11}$/)
    const date = int(item.date, at + '.date', 1, Number.MAX_SAFE_INTEGER)
    const started = int(item.day, at + '.day', 1, day)
    const prior = dates?.history[date - 1]
    if (!prior || prior.actor !== actor || prior.outcome !== 'stay' || prior.day > started) {
      throw new SaveParseError(at + '.date', 'expected a completed stay with the same resident')
    }
    return { actor, date, day: started, phase: oneOf(item.phase, at + '.phase', ['morning', 'afternoon', 'night'] as const),
      edition: key(item.edition, 'edition', CONTENT_SHA),
      venue: key(item.venue, 'venue', /^[a-z][a-z0-9-]{0,79}$/), line: int(item.line, at + '.line', 0, 4096),
      choices: list(item.choices, at + '.choices', 0, 128).map((pick, index) => int(pick, at + '.choices.' + index, 0, 63)),
      flags: list(item.flags, at + '.flags', 0, 200).map((flag, index) =>
        key(flag, 'flags.' + index, KEY)) }
  }
  const completed = list(row.completed, path + '.completed', 0, 250).map((item, index) => run(item, path + '.completed.' + index))
  const open = row.open === undefined ? undefined : run(row.open, path + '.open')
  const actors = [...completed, ...(open ? [open] : [])].map(item => item.actor)
  if (new Set(actors).size !== actors.length) throw new SaveParseError(path, 'expected one ending per resident')
  return { completed, ...(open ? { open } : {}) }
}
