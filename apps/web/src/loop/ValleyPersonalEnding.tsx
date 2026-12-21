import { dateOf, encodeRegionalSave, isRegionalSave, openRegionalSave, playValleyEnding, touched, valleyEndingCursor,
  valleyEndingReason, valleyEndingRoute, YOU, type Route, type StoryPack, type ValleyEndingCommand } from '@farm/domain'
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { SceneLookProvider } from '../dialogue/Bust'
import { Line, nextSay } from '../dialogue/Line'
import { Stage } from '../dialogue/Stage'
import { environmentAt } from '../dialogue/scene-context'
import { useMaster } from '../master/master'
import { commit, useGame } from '../save/game'
import { namer } from '../story/people'
import { loadRegionalReplayStory } from '../story/regional-delivery'
import { currentEdition, useStory } from '../story/story'
import { Frame, placeName, WordingChoice } from './ScenePlayer'

type Opened = { pin: string; actor: string; pack: StoryPack; route: Route | null }

export default function ValleyPersonalEnding({ onClose }: { onClose(): void }) {
  const [params] = useSearchParams()
  const actor = params.get('endingActor') ?? ''
  const save = useGame(state => state.save)
  const story = useStory()
  const master = useMaster()
  const installed = currentEdition()
  const region = save?.region
  const replay = region?.endings?.completed.find(row => row.actor === actor)
  const open = region?.endings?.open?.actor === actor ? region.endings.open : undefined
  const pin = replay?.edition ?? open?.edition ?? region?.edition
  const town = region?.homeTown[actor]
  const [loaded, setLoaded] = useState<Opened>()
  const [failed, setFailed] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [replayAt, setReplayAt] = useState(0)
  const busy = useRef(false)

  useEffect(() => {
    if (!actor || !pin || !town || region?.family !== 'official') return
    let active = true
    void (async () => {
      const pack = installed?.id === pin ? installed.forTown(town) : await loadRegionalReplayStory(pin)
      const route = await pack.route(actor)
      if (active) setLoaded({ pin, actor, pack, route })
    })().catch(() => { if (active) setFailed(pin + '/' + actor) })
    return () => { active = false }
  }, [pin, actor, installed, town, region?.family])

  if (!save || !isRegionalSave(save) || region?.family !== 'official' || !story) return null
  const ready = loaded && loaded.pin === pin && loaded.actor === actor ? loaded : undefined
  const run = open ?? (replay && { ...replay, line: replayAt })
  const plan = ready && valleyEndingRoute(ready.pack, actor, ready.route)
  const nameOf = namer(master.status === 'ready' ? master.view : null, story)
  const title = 'Personal ending · ' + nameOf(actor)

  async function send(command: ValleyEndingCommand) {
    const current = useGame.getState().save
    if (busy.current || !current || !isRegionalSave(current) || !ready) return
    busy.current = true
    setPending(true)
    setError('')
    try {
      const before = openRegionalSave(current)
      const next = playValleyEnding(before, ready.pack, ready.route, command)
      if (next !== before) await commit(touched(encodeRegionalSave(next), new Date().toISOString()))
      if (command.kind === 'finish') onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This step could not be saved.')
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  if (!run || !plan || run.venue !== plan.venue) {
    const reason = plan ? valleyEndingReason(openRegionalSave(save), actor, plan) : undefined
    return <Sheet open label={title} title={title} onClose={onClose}>
      {plan && !run ? <>
        <p>{placeName(plan.venue)}</p>
        {reason && <p>{reason}</p>}
        <Button disabled={!!reason || pending} onClick={() => pin && void send({ kind: 'start', actor, edition: pin, venue: plan.venue })}>Start ending</Button>
      </> : <p>{ready || !town || failed === pin + '/' + actor ? 'This ending is unavailable.' : 'Opening the recorded edition…'}</p>}
      {error && <p role="alert">{error}</p>}
    </Sheet>
  }

  const { step, line, steps } = valleyEndingCursor(plan, run)
  const scene = environmentAt(steps, line, { place: run.venue, phase: run.phase, season: dateOf(run.day, save.calendar).season })
  const spoken = step && 'say' in step && step.say !== YOU ? { who: step.say, name: nameOf(step.say), emote: step.emote } : null
  const next = nextSay(steps, line + 1)
  const choice = step && 'choice' in step ? step.choice : undefined
  const advance = (choice?: number) => {
    if (pending) return
    if (replay) setReplayAt(line + 1)
    else void send({ kind: 'advance', actor, edition: run.edition, line: run.line, choice })
  }

  return <Frame title={title} label={title} scene="personal-ending" onSkip={onClose} skipping={pending}
    closeLabel={replay ? 'Close replay' : 'Pause ending'} atmosphere={scene} onIllustrationSeen={async () => {}}>
    <SceneLookProvider value={{ day: run.day, own: plan.outfit, leads: [actor], resilientPortrait: true, presentationRelease: run.edition }}>
      {choice && !replay ? <WordingChoice options={choice} farmer={save.farmer.name}
        bust={{ who: actor, name: nameOf(actor), emote: null }} onPick={advance} /> :
        <Stage bust={spoken} environment={scene} next={next?.who === YOU ? null : next} data={{ 'data-valley-personal-ending': actor }}>
          {choice ? <Button onClick={() => advance()}>Continue</Button> : step ?
            <Line key={line} step={step} nameOf={nameOf} farmer={save.farmer.name} onNext={() => advance()} beat={line} typed /> :
            <Button onClick={replay ? onClose : () => void send({ kind: 'finish', actor, edition: run.edition, line: run.line })}
              disabled={pending}>{replay ? 'Close replay' : 'Finish ending'}</Button>}
        </Stage>}
      {error && <p role="alert">{error}</p>}
    </SceneLookProvider>
  </Frame>
}
