import { expect, it } from 'vitest'
import { parseSave } from '../save/save'
import { upgradeRoster } from '../save/upgrade-roster'
import { newLove, newRosterUma, newSave, type SaveV9 } from '../save/v4'
import type { Route } from '../story/authored'
import { noPack } from '../story/placeholders'
import { finishRegionalPlayPhase, skipRegionalDaytime } from './play'
import { encodeRegionalSave, migrateRegionalSave, openRegionalSave } from './snapshot'
import { regionalPhaseKey } from './turn'
import { playValleyDate, valleyDateCursor, valleyDateRoutes } from './valley-dates'

const actor = '9900027'
const edition = 'e'.repeat(64)
const two = ['date-look-spring', 'date-look-garden-party']
const route: Route = { events: two.map((id, index) => ({ id, steps: [
  { place: index ? 'pond-night' : 'overlook' }, { say: actor, line: 'The table is ready.' },
  { choice: [
    { text: 'Stay', answer: 'yes', then: [{ narrate: 'By sunrise the lantern had cooled.' }] },
    { text: 'Go home', answer: 'not-yet', then: [{ say: actor, line: 'I will see you tomorrow.' }] },
  ] }, { narrate: 'The lights fade.' },
] })) }
const pack = { ...noPack(), edition, scripted: new Map([[actor, new Set(two)]]) }

it.each(['morning', 'night'] as const)('round-trips a selected Valley route at %s and settles the exact branch once', (part) => {
  const base = upgradeRoster({ ...newSave('select-a-date', '2026-01-01T00:00:00Z'),
    roster: { [actor]: newRosterUma(1) }, love: { [actor]: { ...newLove(), stage: 'romance', level: 5 } } })
  let state = openRegionalSave(migrateRegionalSave(base, { [actor]: 'town-1' }, edition))
  if (part === 'night') state = skipRegionalDaytime(state, regionalPhaseKey(state.turn), 'night')
  const original = state.turn
  const start = { kind: 'start' as const, instance: 1, edition, actor, route: two[1]!, venue: 'pond-night', phase: regionalPhaseKey(original) }
  expect(valleyDateRoutes(pack, actor, route).map(row => row.id)).toEqual(two)
  expect(() => playValleyDate(state, pack, route, { ...start, venue: 'overlook' })).toThrow(/exact date/)
  state = playValleyDate(state, pack, route, start)
  expect(playValleyDate(state, pack, route, start)).toBe(state)
  expect(state.turn).toEqual(original)
  expect(() => finishRegionalPlayPhase(state, regionalPhaseKey(state.turn))).toThrow(/open date/)
  const step = (choice?: number) => {
    const run = state.dates!.open!
    state = playValleyDate(state, pack, route, { kind: 'advance', instance: run.instance, line: run.line, choice })
  }
  step()
  state = openRegionalSave(parseSave(JSON.parse(JSON.stringify(encodeRegionalSave(state)))) as SaveV9)
  expect(state.dates?.open).toMatchObject({ route: two[1], venue: 'pond-night', choices: [], edition })
  step(part === 'morning' ? 0 : 1)
  expect(valleyDateCursor(valleyDateRoutes(pack, actor, route)[1]!, state.dates!.open!).step).toEqual(part === 'morning' ?
    { narrate: 'By sunrise the lantern had cooled.' } : { say: actor, line: 'I will see you tomorrow.' })
  step()
  step()
  const finish = { kind: 'finish' as const, instance: 1, line: state.dates!.open!.line }
  state = playValleyDate(state, pack, route, finish)
  expect(playValleyDate(state, pack, route, finish)).toBe(state)
  expect(state.turn).toEqual({ ...original, spent: part === 'morning' ? 2 : 1 })
  const saved = parseSave(JSON.parse(JSON.stringify(encodeRegionalSave(state)))) as SaveV9
  expect(saved.region.dates?.history[0]).toMatchObject({ outcome: part === 'morning' ? 'stay' : 'leave', edition })
  if (part === 'night') {
    expect(saved.love[actor]).toEqual(base.love[actor])
    state = playValleyDate(state, pack, route, { ...start, instance: 2, route: two[0]!, venue: 'overlook' })
    expect(state.dates?.open).toMatchObject({ instance: 2, route: two[0], day: original.day })
  } else expect(saved.library?.[actor]?.first['milestone:first-date']).toBe(original.day)
})
