import { birthdaysOf, dateOf, encodeRegionalSave, illustrationAt, isBirthday, isRegionalSave, openRegionalSave, outfitDate,
  playValleyDate, regionalPhaseKey, touched, valleyDateCursor, valleyDateReason, valleyDateRoutes, YOU,
  type Route, type StoryPack, type ValleyDateCommand, type ValleyDateRoute, type ValleyDateRun } from '@farm/domain'
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { SceneLookProvider } from '../dialogue/Bust'
import { PreloadCalendarSplash, readCalendarArt, useCalendarSplash } from '../dialogue/calendar-presentation'
import { ArtCue } from '../dialogue/Illustration'
import { Line, nextSay } from '../dialogue/Line'
import { Stage } from '../dialogue/Stage'
import { environmentAt } from '../dialogue/scene-context'
import { useMaster } from '../master/master'
import { commit, useGame } from '../save/game'
import { namer } from '../story/people'
import { loadRegionalEdition } from '../story/regional-delivery'
import { currentEdition, useStory } from '../story/story'
import { Frame, placeName, WordingChoice } from './ScenePlayer'

type Opened = { edition: string; actor: string; pack: StoryPack; route: Route | null }

export default function ValleyDates({ onClose }: { onClose(): void }) {
  const [params] = useSearchParams()
  const save = useGame(state => state.save)
  const story = useStory()
  const master = useMaster()
  const [person, setPerson] = useState(params.get('datePartner') ?? params.get('calendarUma') ?? '')
  const [venue, setVenue] = useState('')
  const [playing, setPlaying] = useState(false)
  const [replay, setReplay] = useState<number>()
  const [cursor, setCursor] = useState(0)
  const [loaded, setLoaded] = useState<Opened>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const active = save?.region?.dates?.open
  const history = save?.region?.dates?.history ?? []
  const recorded = history.find(row => row.instance === replay)
  const pin = recorded?.edition ?? save?.region?.edition
  const actor = recorded?.actor ?? active?.actor ?? person
  const hometown = save?.region?.homeTown[actor]
  const installed = currentEdition()
  useEffect(() => {
    if (!pin || !actor) return
    let live = true
    void (async () => {
      const retained = installed?.id === pin ? undefined : await loadRegionalEdition(pin)
      const edition = retained?.edition ?? installed
      try {
        if (edition?.id !== pin) throw new Error('Connect to read this date’s recorded edition.')
        const pack = hometown ? edition.forTown(hometown) : edition.pack
        const route = await pack.route(actor)
        if (live) setLoaded({ edition: pin, actor, pack, route })
      } finally {
        retained?.content.dispose()
      }
    })().catch(() => { if (live) setError('The recorded date could not load.') })
    return () => { live = false }
  }, [actor, pin, hometown, installed])

  if (!save || !isRegionalSave(save) || !save.region.edition || !story) return null
  const view = master.status === 'ready' ? master.view : null
  const nameOf = namer(view, story)
  const state = openRegionalSave(save)
  const ready = loaded && loaded.actor === actor && loaded.edition === pin ? loaded : undefined
  const routes = ready ? valleyDateRoutes(ready.pack, actor, ready.route) : []
  const run = recorded ?? active
  const plan = run && routes.find(item => item.id === run.route && item.venue === run.venue)
  const people = Object.keys(save.region.homeTown).filter(id => save.roster[id] &&
    [...(story.scripted.get(id) ?? [])].some(key => outfitDate(key))).sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
  if (person && save.roster[person] && !people.includes(person)) people.unshift(person)

  async function runCommand(command: ValleyDateCommand) {
    const current = useGame.getState().save
    if (busy.current || !current || !isRegionalSave(current) || !ready) return
    busy.current = true
    setPending(true)
    setError('')
    try {
      const before = openRegionalSave(current)
      const birthday = isBirthday(birthdaysOf(ready.pack, view?.birthdays ?? new Map()), actor, current.calendar.day, current.calendar)
      const request = command.kind === 'start' ? { ...command, visuals: (await readCalendarArt())?.revision ?? 'base' } : command
      if (useGame.getState().save !== current) throw new Error('The farm changed. Open Dates again.')
      const next = playValleyDate(before, ready.pack, ready.route, request, birthday)
      if (next !== before) await commit(touched(encodeRegionalSave(next), new Date().toISOString()))
      if (command.kind === 'start') setPlaying(true)
      if (command.kind === 'finish') setPlaying(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This date step could not be saved.')
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  if (playing && run && plan) return <ValleyDateScene date={recorded ? { ...recorded, line: cursor } : run}
    plan={plan} nameOf={nameOf} farmer={save.farmer.name} pending={pending} error={error} replay={!!recorded}
    onClose={() => { setPlaying(false); setReplay(undefined); setError('') }}
    onAdvance={(line, choice) => {
      if (recorded) setCursor(line + 1)
      else void runCommand({ kind: 'advance', instance: run.instance, line: run.line, choice })
    }}
    onFinish={() => void runCommand({ kind: 'finish', instance: run.instance, line: run.line })} />

  return <Sheet open title="Dates" label="Dates" onClose={onClose}>
    <div className="space-y-3 pb-2">
      {active && <Button onClick={() => setPlaying(true)} disabled={!plan}>Resume date · {nameOf(active.actor)}</Button>}
      <div className="flex flex-wrap gap-3">
        <label>Partner <select aria-label="Partner" value={person} disabled={!!active} onChange={event => {
          setPerson(event.target.value); setVenue(''); setError('')
        }}>
          <option value="">Choose a partner</option>
          {people.map(id => <option key={id} value={id}>{nameOf(id)}</option>)}
        </select></label>
        <label>Venue <select aria-label="Venue" value={venue} onChange={event => setVenue(event.target.value)}>
          <option value="">All venues</option>
          {[...new Set(routes.map(row => row.venue))].map(id => <option key={id} value={id}>{placeName(id)}</option>)}
        </select></label>
      </div>
      {person && ready && !routes.length && <p>No authored dates for this partner.</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {routes.filter(row => !venue || row.venue === venue).map(row => {
          const reason = valleyDateReason(state, actor, row)
          return <section key={row.id} className="grid gap-1 rounded-md border border-hairline p-2" data-valley-date={row.id}>
            <strong>{row.label}</strong>
            <p>{nameOf(actor)} · {placeName(row.venue)}</p>
            <p className="text-sm text-ink-soft">{reason ?? (state.turn.phase === 'night' ? '1 night visit' : '2 actions')}</p>
            <Button disabled={pending || !!reason} onClick={() => void runCommand({
              kind: 'start', edition: save.region.edition!, instance: (state.dates?.serial ?? 0) + 1, actor, route: row.id,
              venue: row.venue, phase: regionalPhaseKey(state.turn),
            })}>Start {row.label}</Button>
          </section>
        })}
      </div>
      {history.length > 0 && <section aria-label="Past dates">
        <h3>Past dates</h3>
        {[...history].reverse().map(item => <Button key={item.instance} variant="secondary" onClick={() => {
          setReplay(item.instance); setCursor(0); setPlaying(true); setError('')
        }}>Replay {outfitDate(item.route)?.label} · {nameOf(item.actor)}</Button>)}
      </section>}
      {error && <p role="alert">{error}</p>}
    </div>
  </Sheet>
}

function ValleyDateScene({ date, plan, nameOf, farmer, pending, error, replay, onClose, onAdvance, onFinish }: {
  date: ValleyDateRun; plan: ValleyDateRoute; nameOf(id: string): string; farmer: string; pending: boolean; error: string;
  replay: boolean; onClose(): void; onAdvance(line: number, choice?: number): void; onFinish(): void;
}) {
  const path = valleyDateCursor(plan, date)
  const { step, line, steps } = path
  const spoken = step && 'say' in step && step.say !== YOU ? { who: step.say, name: nameOf(step.say), emote: step.emote } : null
  const next = nextSay(steps, line + 1)
  const scene = environmentAt(steps, line, { place: plan.venue, phase: date.phase.endsWith(':night') ? 'night' : date.phase.endsWith(':morning') ? 'morning' : 'afternoon', season: dateOf(date.day).season })
  const title = plan.label + ' · ' + nameOf(date.actor)
  const choice = step && 'choice' in step ? step.choice : undefined
  const mediaCue = step ? illustrationAt(steps, line) : null
  const intentionalCue = steps.slice(0, line + 1).findLast(item => 'illustration' in item)
  const cue = intentionalCue && 'illustration' in intentionalCue ? intentionalCue.illustration : date.route
  const scope = { mode: 'valley' as const, release: date.edition, dateId: date.route,
    venueId: date.venue, sceneId: date.route, participantIds: [date.actor] }
  const splash = useCalendarSplash(cue !== 'none' ? { ...scope, cueId: cue } : undefined, date.visuals)
  const upcoming = steps.slice(line + 1).find(item => 'illustration' in item)
  const nextCue = upcoming && 'illustration' in upcoming && upcoming.illustration !== 'none' ? upcoming.illustration : undefined
  const art = !splash && mediaCue ? <ArtCue owner={date.actor} ask={mediaCue} steps={plan.steps} /> : null
  return <Frame title={title} label={title} scene={date.route} onSkip={onClose} skipping={pending}
    closeLabel={replay ? 'Close' : 'Pause date'} onIllustrationSeen={async () => {}} atmosphere={scene}
    standardArt={splash ? { url: splash.url, label: title, cue } : undefined}>
    <SceneLookProvider value={{ day: date.day, own: plan.outfit, leads: [date.actor], resilientPortrait: true, presentationRelease: date.edition, visualRevision: date.visuals }}>
      {art}
      {nextCue && <PreloadCalendarSplash request={{ ...scope, cueId: nextCue }} revision={date.visuals} />}
      {choice && !replay ? <WordingChoice options={choice} farmer={farmer}
        bust={{ who: date.actor, name: nameOf(date.actor), emote: null }} onPick={index => !pending && onAdvance(line, index)} />
        : <Stage bust={spoken} environment={scene} next={next?.who === YOU ? null : next} data={{ 'data-valley-date-scene': date.route }}>
          {choice ? <Button onClick={() => onAdvance(line)}>Continue</Button> : step ?
            <Line key={line} step={step} nameOf={nameOf} farmer={farmer} onNext={() => !pending && onAdvance(line)} beat={line} typed /> :
            <Button onClick={replay ? onClose : onFinish} disabled={pending}>{replay ? 'Close replay' : 'Finish date'}</Button>}
          {error && <p role="alert">{error}</p>}
        </Stage>}
    </SceneLookProvider>
  </Frame>
}
