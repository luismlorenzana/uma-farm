import { awayOn } from '../expeditions/presence'
import { walkScene } from '../romance/love'
import { SaveRuleError } from '../save/rules'
import { PERSONAL_ENDING, type Route } from '../story/authored'
import type { StoryPack } from '../story/pack'
import type { ValleyEndingRun } from './ending-state'
import { regionalActorActive, type RegionalPlay } from './play'

export function valleyEndingRoute(pack: StoryPack, actor: string, route: Route | null) {
  if (!pack.scripted.get(actor)?.has(PERSONAL_ENDING)) return
  const event = route?.events.find(event => event.id === PERSONAL_ENDING)
  const first = event?.steps[0]
  if (event?.ending && first && 'place' in first) {
    return { ...event.ending, venue: first.place, outfit: event.outfit, steps: event.steps }
  }
}
type EndingRoute = NonNullable<ReturnType<typeof valleyEndingRoute>>

const requiredDate = (state: RegionalPlay, actor: string, plan: EndingRoute) => state.dates?.history.find(row =>
  row.actor === actor && row.route === plan.dateId && row.venue === plan.dateVenue && row.outcome === 'stay')

export function valleyEndingReason(state: RegionalPlay, actor: string, plan: EndingRoute) {
  const love = state.save.love[actor]
  if (state.family !== 'official' || !state.edition || !regionalActorActive(state, actor)) return 'This ending belongs to New Valley.'
  if (state.endings?.open || state.dates?.open) return 'Finish the open scene first.'
  if (!love?.wed || love.stage !== 'spouse' || !state.estate.residents[actor]) return 'Marry and share a home first.'
  if (!state.save.memories[actor]?.includes('s5')) return 'Finish her final relationship scene first.'
  if (!requiredDate(state, actor, plan)) return 'Finish the required date together and choose to stay.'
  if (awayOn(state.save, actor, state.turn.day)) return 'She is on an expedition.'
}

export type ValleyEndingCommand =
  | { kind: 'start'; actor: string; edition: string; venue: string }
  | { kind: 'advance'; actor: string; edition: string; line: number; choice?: number }
  | { kind: 'finish'; actor: string; edition: string; line: number }

const refusal = (message: string) => new SaveRuleError('not-ready', message)
export function valleyEndingCursor(plan: EndingRoute, run: ValleyEndingRun) {
  const scene = walkScene(plan.steps, run.choices, { flags: run.flags })
  let line = run.line
  while (line < scene.steps.length) {
    const step = scene.steps[line]!
    if ('say' in step || 'narrate' in step || 'thought' in step || 'wait' in step || 'choice' in step) break
    line++
  }
  return { ...scene, line, step: scene.steps[line] }
}

export function playValleyEnding(state: RegionalPlay, pack: StoryPack, route: Route | null, command: ValleyEndingCommand): RegionalPlay {
  const { actor, edition } = command
  if (state.family !== 'official' || pack.edition !== edition) throw refusal('Open the recorded New Valley edition.')
  const endings = state.endings ?? { completed: [] }
  const current = endings.open
  const completed = endings.completed.find(row => row.actor === actor)
  if (completed) {
    if (command.kind === 'finish' && completed.edition === edition && completed.line === command.line) return state
    throw refusal('This ending is already complete.')
  }
  const plan = valleyEndingRoute(pack, actor, route)
  if (!plan || route?.characterId !== undefined && route.characterId !== actor) throw refusal('The recorded ending is unavailable.')
  if (command.kind === 'start') {
    if (current?.actor === actor && current.edition === edition && current.venue === command.venue) return state
    if (edition !== state.edition || plan.venue !== command.venue) throw refusal('Open this exact ending in the current edition.')
    const reason = valleyEndingReason(state, actor, plan)
    if (reason) throw refusal(reason)
    const open = { actor, edition, venue: plan.venue, date: requiredDate(state, actor, plan)!.instance,
      day: state.turn.day, phase: state.turn.phase, line: 0, choices: [], flags: [...state.save.love[actor]!.flags] }
    return { ...state, endings: { ...endings, open } }
  }
  const date = current && state.dates?.history[current.date - 1]
  if (!current || current.actor !== actor || current.edition !== edition || current.venue !== plan.venue ||
      current.line !== command.line || date?.route !== plan.dateId || date.venue !== plan.dateVenue) {
    throw refusal('Resume the recorded ending step.')
  }
  const cursor = valleyEndingCursor(plan, current)
  if (command.kind === 'finish') {
    if (cursor.step || !cursor.done) throw refusal('Finish the authored scene first.')
    return { ...state, endings: { completed: [...endings.completed, current] } }
  }
  if (!cursor.step) throw refusal('Close the completed scene.')
  const choice = 'choice' in cursor.step ? cursor.step.choice : undefined
  const pick = command.choice
  if (choice ? pick === undefined || !Number.isInteger(pick) || !choice[pick] : pick !== undefined) {
    throw refusal('Choose an authored reply.')
  }
  return { ...state, endings: { ...endings, open: { ...current, line: cursor.line + 1,
    choices: pick === undefined ? current.choices : [...current.choices, pick] } } }
}
