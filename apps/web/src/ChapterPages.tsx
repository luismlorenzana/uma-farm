// docs/story.md. Both doors read the same pieces and resume the same save.
import { partyPiece, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { knowsHer, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import { continueOpening, firstStop, nextPart, together } from './chapters'
import { readsReadiness, storyChapters, type Opened } from './road/arc'
import { ReadyNote } from './road/Ready'
import type { StoresView } from '@farm/rules/world'
import './chapters.css'
import { readyFor } from './days/House'
import { Desk, GuestRoom, Throw, LongDate } from './days/Town'
import type { RpgState } from '@farm/rules/battle'
import type { RoadState } from '@farm/rules/road'
import { waiting } from './night/team'
import { isCouncilDay, waiting as lines } from '@farm/rules/world'
import { cityOf, contestToday, type Town } from './days/projects'

/** The festival contest loads only when there's one to play (docs/contests.md). */
const Contest = lazy(() => import('./days/Contest'))
import { WORDS as NIGHT } from './night/words'

type Start = { scene: string; heroine: string }
// Life also opens a page for someone whose contact scenes aren't in this release yet.
const onFile = (life: LifeState, id: string) => knowsHer(life, id) || !!life.cast[id]?.unwritten

function useChapter() {
  const game = useGame(), { session, state, go } = game
  const pending = useRef(false)
  const [busy, setBusy] = useState(false), [error, setError] = useState(false)
  const start = async ({ scene, heroine }: Start) => {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try {
      const result = await session.play(scene, heroine)
      if (result.ok) { go('scene'); return }
    } catch { /* The saved place stays available for another try. */ }
    setError(true)
    pending.current = false
    setBusy(false)
  }
  return { ...game, life: state<LifeState>('life'), story: state<StoryState>('story'), start, busy, error }
}

async function readParties(library: Library) {
  const numbers = await Promise.all(library.heroines().map(async (id) => (await library.person(id))?.party))
  const parties = await Promise.all([...new Set(numbers)].map(async (number) =>
    number === undefined ? undefined : (await library.find(partyPiece(number), 'party'))?.data))
  return parties.filter((p): p is Party => !!p).sort((a, b) => a.number - b.number)
}

/** Where the day's page sends you before anything else (docs/night.md): back into a night you closed the game in, on its street,
 * wherever it was; or, on a trip, to the road until you take the train home. */
export function resumeAt(state: Readonly<Record<string, unknown>>): string | undefined {
  if ((state['rpg'] as { night?: unknown } | undefined)?.night) return 'night'
  const trip = (state['road'] as RoadState | undefined)?.trip
  return trip ? `road/${trip}` : undefined
}

export default function Chapters() {
  const { library, go, person, path, life, story, send, start, busy, error } = useChapter()
  const [parties, setParties] = useState<Party[]>(), [failed, setFailed] = useState(false)
  const [joint, setJoint] = useState<Start & { title?: string }>()
  // The story's own chapters and a pair's, once their `after` is done (docs/story.md, "After a city's base").
  const [onward, setOnward] = useState<(Opened & { ready?: boolean })[]>([]), stores = useGame().state<StoresView>('stores')
  // A pair's stronghold and the finale, fought on two fronts, show the city's readiness before the fight (docs/city.md, "Upkeep").
  useEffect(() => { let live = true; void storyChapters(library, story).then(async (found) => { const ready = await Promise.all(found.map((one) => readsReadiness(library, story, one.id, one.data.cast))); if (live) setOnward(found.map((one, i) => ({ ...one, ...(ready[i] && { ready: true }) }))) }, () => undefined); return () => { live = false } }, [library, story])
  const party = parties?.find((p) => path === `chapters/${p.number}`)
  useEffect(() => {
    let live = true
    void readParties(library).then((rows) => { if (live) setParties(rows) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [library])
  useEffect(() => {
    let live = true
    setJoint(undefined)
    if (party && story) void together(library, story, party).then((step) => { if (live) setJoint(step) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [library, story, party])
  const name = (id: string) => person(id)?.short ?? person(id)?.name ?? 'Someone new'
  const ask = (id: string) => {
    const request: LifeCommand = { type: 'life/ask', heroine: id }
    if (send(request).ok) go('home')
    else go('life/book')
  }
  const title = (p: Party) => p.name ?? `Party ${p.number}`
  return <section className="ue-pick farm-chapters">
    <header><button className="ue-button" onClick={() => go(party ? 'chapters' : 'home')}>Back</button>
      <h1>{party ? title(party) : 'Chapters'}</h1></header>
    {(failed || error) && <p role="alert">Couldn’t read this chapter. Try again.</p>}
    {!parties && !failed && <div className="ue-wait"><i /></div>}
    {parties && !parties.length && <p>No parties yet.</p>}
    {story && life && <div className="farm-rows">
      {!party && onward.map((one) => <button className="ue-button" key={one.id} data-story={one.id} data-main disabled={busy} onClick={() => void start({ scene: one.next, heroine: one.lead })}>
        The story · {one.data.title}{one.ready && <ReadyNote view={stores} />}
      </button>)}
      {!party && parties?.map((p) => <button className="ue-button" key={p.number}
        data-ready={p.members.some((id) => onFile(life, id) && nextPart(story, id)) || undefined} onClick={() => go(`chapters/${p.number}`)}>
        {title(p)} · {p.members.filter((id) => !nextPart(story, id)).length} of {p.members.length}
      </button>)}
      {party?.members.map((id) => {
        const next = nextPart(story, id), known = onFile(life, id)
        const asked = !known && life.asked === id
        return <button className="ue-button" key={id} data-ask={!known || undefined} disabled={busy || asked} data-unread={known && !!next || undefined}
          onClick={() => {
            if (!known) ask(id)
            else if (next) void start({ scene: next, heroine: id })
            else go(`life/her/${id}`)
          }}>
          {name(id)} · {asked ? 'Tomorrow' : !known ? 'Ask around' : next ? 'Her chapter' : 'Her page'}
        </button>
      })}
      {joint && <button className="ue-button" data-main disabled={busy} onClick={() => void start(joint)}>
        {joint.title ?? (joint.scene.endsWith('/gathering') ? 'Gathering' : 'Party chat')}
      </button>}
    </div>}
  </section>
}

/** Keep Life's own calendar, automatic page and day transitions. Finish the opening before mounting the day. */
export function Day({ Home }: { Home: ComponentType }) {
  const { library, path, story, life, session, go, start, busy, error, save, state, person } = useChapter()
  const [checked, setChecked] = useState<StoryState>(), [failed, setFailed] = useState(false), [onward, setOnward] = useState<number>()
  const saved = !!save
  const home = path === 'home' || path === 'life'
  const her = path.startsWith('life/her/') ? path.split('/')[2] : undefined
  const next = her && life && onFile(life, her) && story ? nextPart(story, her) : undefined
  useEffect(() => {
    if (!home || !story || story.run || !saved) return
    let live = true
    // A page opening teaches a word before navigation. Read on entry only, after it closes.
    const day = session.view().save?.state['life'] as LifeState | undefined
    const stop = day && firstStop(story, day.taught)
    if (stop) {
      const notice: LifeCommand = { type: 'life/taught', word: stop.word }
      if (session.send(notice).ok) go(stop.path)
      else setFailed(true)
      return
    }
    void continueOpening(library, story).then(async (step) => {
      if (!live) return
      if (!step) {
        const last = story.played.at(-1)
        if (last?.earned.includes('tier/true-love') && last.heroine && day && !day.taught.includes('house/' + last.heroine)) {
          const notice: LifeCommand = { type: 'life/taught', word: 'house/' + last.heroine }
          if (session.send(notice).ok) { go('house'); return }
        }
        const back = resumeAt(session.view().save?.state ?? {})
        if (back) { go(back); return }
        setChecked(story)
        return
      }
      const result = await session.play(step.scene, step.heroine)
      if (live && result.ok) go('scene')
      else if (live) setFailed(true)
    }).catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [home, story, library, session, go, saved])
  const [available, setAvailable] = useState<string>()
  useEffect(() => {
    let live = true
    if (next) void library.find(next, 'scene').then((piece) => { if (live) setAvailable(piece?.id) }, () => { if (live) setFailed(true) })
    return () => { live = false }
  }, [library, next])
  if (failed) return <div className="ue-center"><button className="ue-button" onClick={() => location.reload()}>Try again</button></div>
  if (home && save && story && !story.run && story !== checked) return <div className="ue-wait" role="status"><i /></div>
  if (life && !story?.run && !life.morning) {
    if (path === 'life/desk' && life.part !== 'evening' && !life.fair) return <Desk life={life} />
    // The contest takes the festival's first stop; its result stays up until you go on to the stalls (docs/contests.md).
    const played = (life as Town).contests?.[life.day]
    if (home && life.fair && ((!life.fair.stops.length && contestToday(life as Town, story)) || (played && onward !== life.day))) return <Suspense fallback={<div className="ue-wait" role="status"><i /></div>}><Contest life={life as Town} onDone={() => setOnward(life.day)} /></Suspense>
    if (home && life.fair && !life.fair.stops.length) return <Throw life={life} />
  }
  // Until the first visit there is nobody to pin. Give the empty week a way into today's walk.
  const meet = path === 'life/calendar' && life?.first && !life.bonds[life.first]?.tier && !life.evening && !life.fair
  const visitor = path.startsWith('life/visit/') && path.split('/')[2]
  // Something a night brought home, to give back today (docs/night.md).
  const given = waiting(state<RpgState>('rpg'), life?.day)[0]
  const question = visitor && life && !story?.run && !life.evening && !life.visited.includes(visitor) && readyFor(life, visitor) && visitor
  return <><Home />
    {meet && <button type="button" className="ue-button ul-main fm-meet" data-main onClick={() => go('home')}>Find her today</button>}
    {question && <button className="ue-button fm-offer" onClick={() => go('house/' + question)}>Her question</button>}
    {visitor && life?.cast[visitor] && !story?.run && !life.evening && <LongDate life={life} her={visitor} />}
    {home && life && !story?.run && !life.evening && !life.fair && isCouncilDay(life.day) && cityOf(life as Town).sat !== life.day && lines(cityOf(life as Town), life.day).length > 0 &&
      <button type="button" className="ue-button fm-sits" data-given={!!given || undefined} onClick={() => go('life/desk')}>The council sits today</button>}
    {home && life?.evening?.as === 'supper' && !story?.run && !given && <GuestRoom life={life} />}
    {home && given && !story?.run && <button type="button" className="ue-button fm-given" onClick={() => go('night/back')}>{NIGHT.back.button(person(given.by)?.short ?? person(given.by)?.name.split(' ')[0] ?? '', NIGHT.lost[given.id])}</button>}
    {her && next && available === next && <button className="ue-button farm-read" data-main disabled={busy}
      onClick={() => void start({ scene: next, heroine: her })}>{error ? 'Try again' : 'Her chapter'}</button>}
  </>
}
