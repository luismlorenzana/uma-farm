// The night (docs/night.md): the well, a night out, and the next day's giving back. A night is in the save, so whatever closes the
// game, the well brings you back to the street you were on.
import * as rpg from '@farm/rules/battle'
import type { RoadState } from '@farm/rules/road'
import { givenOn, goodsOn, type City, type Good } from '@farm/rules/world'
import { fill, hasPlayed, type StoryState } from '@luismlorenzana/uma-engine'
import { Picture, useGame } from '@luismlorenzana/uma-engine/react'
import type { LifeState } from '@luismlorenzana/uma-life'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { readCast, type Cast } from '../battle/cast'
import { TableProvider, type Table } from '../battle/host'
import { usePictures } from '../battle/pictures'
import '../battle/hollow.css'
import { readLines, type Lines } from '../battle/lines'
import { hollowSound } from '../battle/sound'
import { VARIABLES } from '../battle/theme'
import { useStage } from '../battle/useStage'
import { WORDS as BATTLE } from '../battle/words'
import './night.css'
import { Out, type Others, type Talk } from './Streets'
import { lampTalk, teamsReady } from './team'

const Well = lazy(() => import('./Well')), Back = lazy(() => import('./Back'))

export default function Night() {
  const { path, state } = useGame(), mine = state<rpg.RpgState>('rpg')
  return <Suspense fallback={<div className="ue-wait" role="status"><i /></div>}>
    {path.startsWith('night/back') ? <Back /> : mine?.night ? <Down night={mine.night} /> : <Well />}
  </Suspense>
}

/** Who's down there, read once: their names, sheets and looks, and what they say. */
function Down({ night }: { night: rpg.Night }) {
  const { library, session, state, settings, send, sound, config, go, person } = useGame(), pictures = usePictures(), mine = state<rpg.RpgState>('rpg') ?? rpg.startRpg(), life = state<LifeState>('life'), story = state<StoryState>('story')
  const five = night.order.party, key = five.join()
  const [read, setRead] = useState<{ cast: Cast; lines: Lines; party: number | undefined }>(), [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    // A new five is read before the street opens again round them.
    setRead(undefined)
    const player = session.view().save?.player, say = (line: string) => (player ? fill(line, player, { title: config.words.office }) : line)
    void Promise.all([readCast(library, five), readLines(library, five, [], say), library.person(five[0]!)]).then(([cast, lines, first]) => { if (live) setRead({ cast, lines, party: first?.party }) }, (error: unknown) => { console.warn('Reading the night:', error); if (live) setFailed(true) })
    return () => { live = false }
  }, [library, session, config, key])  // eslint-disable-line react-hooks/exhaustive-deps -- the five, not the array
  const table = useMemo<Table | null>(() => !read ? null : {
    state: mine, still: settings.still, sound: hollowSound(sound), cast: read.cast, lines: read.lines,
    leave: () => go('home'),
    face: (id, down) => <Picture slot={{ kind: 'expression', subject: id, look: 'combat', mood: down ? 'sad' : 'determined' }} />,
    ...pictures,
    send(command) {
      const reply = send(command)
      return reply.ok ? { ok: true, state: session.view().save!.state.rpg as rpg.RpgState } : { ok: false, why: reply.reason }
    },
  }, [read, mine, settings.still, sound, send, session, go, pictures])
  // A lamp's talk is one they haven't had (docs/night.md, "The night's extras"): each heard is kept in the save, once a lamp tonight.
  const heardTalks = useRef(mine.talked ?? []), talks = useRef(new Map<number, Promise<{ who: string; line: string }[]>>())
  heardTalks.current = mine.talked ?? []
  const talk = useCallback<Talk>((street) => {
    if (read?.party === undefined) return Promise.resolve([])
    const asked = talks.current.get(street)
    if (asked) return asked
    const told = lampTalk(library, read.party, five, (id) => hasPlayed(story, id) || heardTalks.current.includes(id), street).then(({ scene, lines }) => {
      const heard: rpg.RpgCommand = { type: 'rpg/talked', scene: scene ?? '' }
      if (scene && lines.length) send(heard)
      return lines
    })
    talks.current.set(street, told)
    return told
  }, [library, read, story, key])  // eslint-disable-line react-hooks/exhaustive-deps -- the five, not the array
  // This morning's carts, with a second good from each farm whose crew was given what they asked (docs/city.md).
  const given = life ? givenOn((life as LifeState & { city?: City }).city, life.day).join() : ''
  const goods = useMemo(() => (life ? goodsOn(life.seed, life.day, givenOn((life as LifeState & { city?: City }).city, life.day)) : []), [life?.seed, life?.day, given])  // eslint-disable-line react-hooks/exhaustive-deps -- today's carts
  // Everybody whose party chat you've had could come down instead (docs/night.md, "The night's extras").
  const [choices, setChoices] = useState<{ id: string; name: string }[]>([])
  useEffect(() => {
    let live = true
    void teamsReady(library, story).then((teams) => { if (live) setChoices(teams.flatMap((team) => team.members.slice(0, 5)).map((id) => ({ id, name: person(id)?.short ?? person(id)?.name.split(' ')[0] ?? '' }))) }, () => undefined)
    return () => { live = false }
  }, [library, story?.played.length, person])  // eslint-disable-line react-hooks/exhaustive-deps -- only a scene that ended changes who's ready
  const others = useMemo<Others>(() => ({
    choices,
    async onChange(party) {
      try {
        const cast = await readCast(library, party), command: rpg.RpgCommand = { type: 'rpg/five', party, heroes: party.map((id) => rpg.readyFor(mine, id, cast.fighter(id).sheet)) }
        return send(command).ok
      } catch { return false }
    },
  }), [choices, library, mine, send])
  if (failed) return <div className="hw" data-hollow data-ready style={VARIABLES as CSSProperties}><section className="hw-card hw-card-lost"><h2>{BATTLE.failed}</h2><div><button type="button" className="hw-command hw-on" onClick={() => go('home')}><span>{BATTLE.lost.later}</span></button></div></section></div>
  if (!table) return <div className="hw" data-hollow><div className="hw-cover" /></div>
  // A night in a city's mirror ends back on the trip, and the well's at home (docs/night.md, "The regions").
  const trip = state<RoadState>('road')?.trip, back = night.region && night.region !== 'well' && trip ? `road/${trip}` : 'home'
  return <TableProvider value={table}><Street key={key} night={night} goods={goods} talk={talk} others={others} onDone={() => { if (send({ type: 'rpg/leave' }).ok) go(back) }} /></TableProvider>
}

/** The street on its stage: in 3D where the phone can, and on paper where it can't. */
function Street({ night, goods, talk, others, onDone }: { night: rpg.Night; goods: readonly Good[]; talk: Talk; others: Others; onDone: () => void }) {
  const { canvas, stage, ready, paper } = useStage(), { place } = useGame()
  return <div className="hw nw" data-hollow style={VARIABLES as CSSProperties} data-ready={ready || undefined}>
    <canvas key={paper ? 'paper' : 'street'} ref={canvas} className="hw-stage" aria-hidden="true" />
    {stage && ready && <Out stage={stage} night={night} goods={goods} talk={talk} others={others} onDone={onDone} place={place} />}
    <div className="hw-cover" aria-hidden="true" />
  </div>
}
