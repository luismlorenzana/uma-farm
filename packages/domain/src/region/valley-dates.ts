import { awayOn } from '../expeditions/presence'
import { spend } from '../farm/actions'
import { recordLibrary } from '../library/receipts'
import { DATE_FROM, eveningCost, eveningRole, eveningPoints, eveningFactors, kindOpens } from '../romance/evening'
import { addLove, walkScene } from '../romance/love'
import { SaveRuleError } from '../save/rules'
import type { Route, Step } from '../story/authored'
import { illustrateOutfitDate } from '../story/illustrations'
import { outfitDate } from '../story/outfit-dates'
import type { StoryPack } from '../story/pack'
import { playRegionalFarmAction, playRegionalNightAction, regionalActionView, regionalActorActive, type RegionalPlay } from './play'
import { regionalActionsLeft, regionalPhaseKey, spendRegionalActions, townInPlay } from './turn'
import type { ValleyDateRun } from './date-state'

function hasInvitation(steps: readonly Step[]): boolean {
  return steps.some(step => 'choice' in step
    ? step.choice.some(choice => choice.answer === 'yes' && choice.then?.length) &&
      step.choice.some(choice => choice.answer === 'not-yet' && choice.then?.length)
    : 'when' in step && hasInvitation(step.then) && hasInvitation(step.else ?? []))
}

export function valleyDateRoutes(pack: StoryPack, actor: string, route: Route | null) {
  const authored = pack.scripted.get(actor)
  return route?.events.flatMap(event => {
    const date = outfitDate(event.id, event.outing)
    const steps = event.directDate ?? event.steps
    const venue = steps.find(step => 'place' in step)?.place
    if (!authored?.has(event.id) || !date || !venue || !steps.length) return []
    return [{ ...date, venue, ready: hasInvitation(steps), steps: illustrateOutfitDate(event.id, steps) }]
  }) ?? []
}
export type ValleyDateRoute = ReturnType<typeof valleyDateRoutes>[number]

export function valleyDateReason(state: RegionalPlay, actor: string, route: ValleyDateRoute) {
  const love = Object.hasOwn(state.save.love, actor) ? state.save.love[actor] : undefined
  const level = love?.stage === 'romance' ? love.level : love?.stage === 'confession' ? 0 : love ? 10 : 0
  if (!route.ready) return 'This date awaits its authored invitation and outcomes.'
  if (!state.edition || !regionalActorActive(state, actor) || !love ||
      (eveningRole(love) !== 'date' && eveningRole(love) !== 'spouse') || level < DATE_FROM ||
      route.spousesOnly && love.stage !== 'spouse') return 'Build the relationship to open this date.'
  if (!kindOpens(love, route.activity)) return 'This date needs a higher relationship level.'
  const { workshops } = regionalActionView(state)
  if (state.dates?.open || workshops.current || workshops.festival?.active) return 'Finish the open activity first.'
  if (awayOn(state.save, actor, state.turn.day)) return 'She is on an expedition.'
  if (regionalActionsLeft(state.turn) < (state.turn.phase === 'night' ? 1 : eveningCost())) return 'There is not enough time in this pass.'
}

export type ValleyDateCommand =
  | { kind: 'start'; instance: number; edition: string; actor: string; route: string; venue: string; phase: string; visuals?: string }
  | { kind: 'advance'; instance: number; line: number; choice?: number }
  | { kind: 'finish'; instance: number; line: number }

const silent = (step: Step) => 'place' in step || 'flag' in step || 'illustration' in step
const refusal = (message: string) => new SaveRuleError('not-ready', message)
export function valleyDateCursor(route: ValleyDateRoute, run: ValleyDateRun) {
  const scene = walkScene(route.steps, run.choices)
  let line = run.line
  while (line < scene.steps.length && silent(scene.steps[line]!)) line++
  return { ...scene, line, step: scene.steps[line] }
}

export function playValleyDate(state: RegionalPlay, pack: StoryPack, route: Route | null, command: ValleyDateCommand,
  birthday = false): RegionalPlay {
  const dates = state.dates ?? { serial: 0, history: [] }
  if (!state.edition || pack.edition !== state.edition) throw refusal('Open the date’s recorded Valley edition.')
  const current = dates.open
  if (command.kind === 'start') {
    if (current?.instance === command.instance && current.actor === command.actor && current.route === command.route &&
        current.venue === command.venue && current.phase === command.phase && current.edition === command.edition && current.visuals === command.visuals) return state
    const { instance, edition, actor, route: id, venue, phase, visuals } = command
    if (visuals !== undefined && !/^(?:base|[a-f0-9]{64})$/.test(visuals)) throw refusal('Invalid date presentation pin.')
    const plan = valleyDateRoutes(pack, actor, route).find(row => row.id === id && row.venue === venue)
    if (!plan || edition !== state.edition || phase !== regionalPhaseKey(state.turn) || instance !== dates.serial + 1) {
      throw refusal('This exact date request is unavailable.')
    }
    const reason = valleyDateReason(state, actor, plan)
    if (reason) throw refusal(reason)
    return { ...state, dates: { ...dates, serial: instance,
      open: { instance, edition, actor, route: id, venue, day: state.turn.day, phase, line: 0, choices: [], ...(visuals !== undefined && { visuals }) } } }
  }
  if (command.kind === 'finish' && dates.history.some(row => row.instance === command.instance)) return state
  if (!current || current.instance !== command.instance || current.edition !== state.edition ||
      current.phase !== regionalPhaseKey(state.turn) || current.line !== command.line) throw refusal('Resume the current date step.')
  const plan = valleyDateRoutes(pack, current.actor, route).find(row => row.id === current.route && row.venue === current.venue)
  if (!plan) throw refusal('The recorded date route is unavailable.')
  const cursor = valleyDateCursor(plan, current)
  if (command.kind === 'advance') {
    if (!cursor.step || 'play' in cursor.step) throw refusal('This date step is unavailable.')
    const needChoice = 'choice' in cursor.step && !cursor.done
    const option = needChoice && 'choice' in cursor.step && Number.isSafeInteger(command.choice)
      ? cursor.step.choice[command.choice!] : undefined
    if (needChoice !== !!option || (!needChoice && command.choice !== undefined)) throw refusal('Choose an authored reply.')
    const outcome = option?.answer === 'yes' ? 'stay' : option?.answer === 'not-yet' ? 'leave' : current.outcome
    return { ...state, dates: { ...dates, open: { ...current, line: cursor.line + 1, outcome,
      choices: option ? [...current.choices, command.choice!] : current.choices } } }
  }
  if (cursor.step || !cursor.done || !current.outcome) throw refusal('Finish the authored date first.')
  const { actor, outcome } = current
  const closed = { ...state, dates: { serial: dates.serial, history: [...dates.history, { ...current, outcome }] } }
  const pay = (save: RegionalPlay['save']) => {
    if (outcome === 'leave') return save
    const factor = eveningFactors(save, pack, actor, plan.activity, birthday)
    const points = eveningPoints('great', factor)
    const rewarded = addLove(save, actor, points, 'evening').save
    return recordLibrary(recordLibrary(rewarded, actor, 'milestone:first-date'), actor, 'life:selected-date:' + plan.id)
  }
  const town = townInPlay(state.turn)
  if (town) return playRegionalFarmAction(closed, current.phase, town, farm => pay(spend(farm, 'hangout')))
  const turn = spendRegionalActions(state.turn, current.phase, 1)
  return { ...playRegionalNightAction(closed, pay(regionalActionView(closed))), turn, stay: undefined }
}
