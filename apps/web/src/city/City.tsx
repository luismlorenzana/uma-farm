// The city you walk: the place you're in, whoever's day has put her there, and what its doors open on. The address says which place, so
// going back goes back through the door. Life decides who's where and what a visit is; this only takes you to her.
import { HOME, isPlace, isQuarter, LINES, pageOf, PLACES, quarterOf, standing, type Page, type PlaceId, type Quarter } from '@farm/rules/world'
import { bondOf, calendarOf, knowsHer, plainName, weatherOn, type LifeState } from '@luismlorenzana/uma-life'
import { useGame, type RunningGame } from '@luismlorenzana/uma-engine/react'
import { isDone, type StoryState } from '@luismlorenzana/uma-engine'
import type { PlaceDesign, PlaceDoor } from '@luismlorenzana/uma-stage/formats'
import { PLACE_LIGHTS, PlaceView, type PlaceFigure, type PlaceLight, type PlaceStage, type PlaceViewPerson } from '@luismlorenzana/uma-stage/place'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { canDraw3D } from '../look/draws'
import './city.css'
import { streetFigure } from './streetFigure'
import { cityKit, yourLantern } from './kit'
import { CityMap } from './Map'
import { OnPaper } from './OnPaper'
import { PageSheet } from './Pages'
import { about, farmId, packId } from './who'
import { WORDS } from './words'
import { homeNow, streetSign, type Ribbon, type Shift, type Town } from '../days/projects'
import { projectName } from '../days/Town'
import { cityDayOn, colourBack, GATHER, ribbonCost, stepOf } from '@farm/rules/world'
import { openBases as rpgOpenBases } from '@farm/rules/battle'
import { citiesOf } from '../road/arc'
import { mirrorOf } from '../road/mirror'
import { GLASS } from '../battle/theme'

const YOU = 'you'
/** A wet day isn't a sunny one. */
const LIGHTS: Record<string, PlaceLight> = { grey: { ...PLACE_LIGHTS.day, key: { ...PLACE_LIGHTS.day.key, colour: '#dfe6ee', intensity: 2.1 }, hemi: { sky: '#c3cedd', ground: '#4a4f52', intensity: 1.75 }, fog: { colour: '#b9c2ca', density: 0.014 }, sky: ['#8b98a8', '#b3bec8', '#d3d8d8'], lamps: 0.4 } }
const DULL = { first: 'grey', second: 'grey', evening: 'dusk' }
/** Whoever's only passing through: nobody you'd stop, and never the same two all day. */
const PASSING = ['cook', 'docker', 'constable', 'steward', 'chandler', 'teacher']

/** Everything a page of the city needs: the day, the names, and who's about. */
export function useCity() {
  const game = useGame(), { place, person, state } = game, life = state<LifeState>('life')
  const name = useCallback((id: string) => { const at = packId(id); return place(at)?.name ?? WORDS.places[id] ?? plainName(at) }, [place]), farm = useCallback((quarter: Quarter) => { const at = farmId(quarter); return place(at)?.name ?? plainName(at) }, [place]), her = useCallback((id: string) => { const p = person(id); return p?.short ?? p?.name ?? WORDS.new }, [person])
  const people = useMemo(() => (life ? about(life) : []), [life])
  const cities = useCities(game)
  /** Where a line goes, or its platform until the pack has five cities. */
  const line = useCallback((id: string) => { const i = LINES.findIndex((one) => one === id); return cities[i]?.name ?? WORDS.line(i + 1) }, [cities])
  /** The city a line goes to, by the pack's id, once there is one (docs/night.md, "The road"). */
  const cityOn = useCallback((id: string) => cities[LINES.findIndex((one) => one === id)]?.id, [cities])
  return { ...game, life, name, farm, line, cityOn, her, people }
}
/** The cities the story goes to, from its own chapters: `home/<city>/…`. */
function useCities({ library, place }: Pick<RunningGame, 'library' | 'place'>): readonly { id: string; name: string }[] {
  const [ids, setIds] = useState<readonly string[]>([])
  useEffect(() => { let live = true; void citiesOf(library).then((found) => { if (live) setIds(found) }); return () => { live = false } }, [library])
  return useMemo(() => ids.map((id) => ({ id, name: place(id)?.name ?? plainName(id) })), [ids, place])
}
export type InTheCity = Omit<ReturnType<typeof useCity>, 'life'> & { life: LifeState }

export default function City() {
  const it = useCity(), { life, go, save, view } = it
  useEffect(() => { if (view.ready && !save) go('') }, [view.ready, save, go])
  return life && Object.keys(life.cast).length ? <Walking it={it as InTheCity} /> : <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
}

export function Walking({ it, walk }: { it: InTheCity; walk?: { here: PlaceId; move: (to: PlaceId) => void; visit: (id: string) => void; busy: boolean; find?: { label: string; follow: () => void } } }) {
  const { life, name, farm, line, her, people, path, go, settings, art, files } = it, said = path.split('/')[1] ?? '', at: PlaceId = walk?.here ?? (isPlace(said) ? said : HOME), by = useRef<string>(undefined)
  const [open, setOpen] = useState<{ page: Page; door: string }>(), [stage, setStage] = useState<PlaceStage | null>(null), [why, setWhy] = useState<string>(), [partner, setPartner] = useState<string>()
  const knownTime = calendarOf('farm').parts[life.part]
  const weather = weatherOn({ game: 'farm', seed: life.seed }, life.day), dull = weather === 'rain' || weather === 'snow'
  const design = useMemo((): PlaceDesign => { const it: PlaceDesign = PLACES[at]; return dull && it.around ? { ...it, light: DULL } : it }, [at, dull])

  const { here } = useMemo(() => standing(at, people, life.part), [at, people, life.part])
  const crowd = useMemo((): PlaceViewPerson[] => {
    const known = new Map(people.map((p) => [p.heroine, p]))
    const free = design.spots.filter((s) => s.id.startsWith('about')).map((s, i): PlaceViewPerson => ({ id: `passing/${PASSING[(life.day * 2 + i + at.length + (life.part === 'second' ? 3 : 0)) % PASSING.length]!}`, spot: s.id, name: '', quiet: true }))
    return [...here.map(({ id, spot }): PlaceViewPerson => { const p = known.get(id)!; return { id, spot, name: p.known ? her(id) : WORDS.new, quiet: !p.may, ...(p.wants && { mark: p.known ? '!' : '?' }) } }), ...free]
  }, [here, people, design, life.day, life.part, at, her])

  const figures = useCallback(async (id: string): Promise<PlaceFigure> => {
    if (id === YOU) return yourLantern()
    return streetFigure(id, life.day, art, files)
  }, [art, files, life.day])

  const walkTo = useCallback((place: PlaceId, door?: string) => { by.current = door; setOpen(undefined); if (walk) walk.move(place); else go(`city/${place}`) }, [go, walk])
  const onDoor = (door: PlaceDoor) => {
    const page = pageOf(door)
    if (!page) { if (isPlace(door.to.place)) walkTo(door.to.place, door.to.door); return }
    if (page === 'desk' && life.part !== 'evening') { go('life/desk'); return }
    if (page === 'well') { go('night'); return }
    setOpen({ page, door: door.id })
  }
  const doorName = (door: PlaceDoor): string => {
    const page = pageOf(door)
    return !page ? name(door.to.place) : page === 'trains' ? line(door.id) : page === 'farm' ? farm(quarterOf(at)) : WORDS.doors[page]
  }
  const back = () => setOpen(undefined)
  /** A project here that's finished its work: its ribbon is yours to cut as you walk past (docs/city.md, "The four steps"). */
  const ready = (life as Town).city?.projects.find((one) => one.quarter === quarterOf(at) && stepOf(one, life.day) === 'ribbon')
  /** An evening with nothing planned: a part-time shift in this quarter, for the budget and its standing (docs/city.md, "Gathering"). */
  const shift = life.part === 'evening' && !life.evening && !life.fair && (life as Town).shift !== life.day
  const friends = shift ? Object.keys(life.bonds).filter((id) => life.bonds[id]?.tier && life.cast[id]).sort((a, b) => her(a).localeCompare(her(b))) : []
  // What's on show here today (docs/city.md, "The night and the road come home"): a project's sign, a place whose colour came back
  // after last night, and in the market, a city's day once its base's business is open.
  const visiting = cityDayOn(life.day), visitor = visiting !== undefined ? it.cityOn(LINES[visiting]!) : undefined
  // On her city's day, a coven woman freed in its mirror visits home, at the market (docs/foes.md, "Freed"; HR29).
  const [visitorMirror, setVisitorMirror] = useState<string>(), [visitorFree, setVisitorFree] = useState(false)
  useEffect(() => { let live = true; setVisitorMirror(undefined); if (visitor) void mirrorOf(it.library, visitor).then((region) => { if (live) setVisitorMirror(region) }, () => undefined); return () => { live = false } }, [it.library, visitor])
  // Its node freed, a city's day says it's free (docs/night.md, "A city's arc").
  const story = it.state<StoryState>('story')
  useEffect(() => { let live = true; setVisitorFree(false); if (visitor) void isDone(it.library, story, `home/${visitor}/node`).then((done) => { if (live) setVisitorFree(done) }, () => undefined); return () => { live = false } }, [it.library, visitor, story?.played.length])  // eslint-disable-line react-hooks/exhaustive-deps -- only a scene that ended frees a node
  const home = visitorMirror ? (life as Town).freed?.find((one) => one.region === visitorMirror) : undefined
  const opened = rpgOpenBases(it.state<{ jobs?: Record<string, string[]> }>('road')?.jobs)
  const signs = [streetSign(life, quarterOf(at)), colourBack((life as Town).city, at, life.day) ? WORDS.colour : undefined,
    at === 'market' && homeNow(life as Town) ? WORDS.home : undefined,
    at === 'market' && visitor && visitorFree ? WORDS.cityFree(line(LINES[visiting!]!)) : undefined,
    at === 'market' && home ? WORDS.freedHome(GLASS[home.coven as keyof typeof GLASS]?.name ?? home.coven, home.rank === 'herald') : undefined,
    at === 'market' && visitor && opened.includes(visitor) ? WORDS.cityDay(line(LINES[visiting!]!)) : undefined].filter((one): one is string => !!one)
  const talk = (id: string) => {
    const person = people.find((p) => p.heroine === id)
    if (person?.may && !walk?.busy) {
      if (walk) walk.visit(id)
      else go(`life/visit/${id}`)
    }
  }
  return (
    <section className="cy" data-at={at} data-daywalk={!!walk || undefined} data-calling={walk?.busy || undefined}>
      {!canDraw3D() ? <OnPaper design={design} title={name(at)} people={crowd} life={life} doorName={doorName} busy={!!open || !!walk?.busy} onTalk={talk} onDoor={onDoor} /> : <PlaceView place={design} title={name(at)} part={life.part} walker={YOU} people={crowd} kits={cityKit} figures={figures} lights={LIGHTS} doorName={doorName} {...(by.current && { through: by.current })} still={settings.still} busy={!!open || !!walk?.busy} stage={setStage}
        onTalk={talk} onDoor={onDoor} />}
      <Signs stage={stage} design={design} name={name} hidden={!!open} />
      <header className="cy-where"><b>{name(at)}</b><span>{walk ? knownTime : WORDS.parts[life.part]}, {WORDS.sky[weather]}</span></header>
      {signs.length > 0 && <p className="fm-sign">{signs.join(' · ')}</p>}
      {(ready || shift || why) && !open && !walk?.busy && <div className="fm-street">
        {ready && <button type="button" className="ue-button" data-do="ribbon" onClick={() => { const command: Ribbon = { type: 'life/ribbon', project: ready.id }, reply = it.send(command); setWhy(reply.ok ? undefined : reply.reason) }}>{WORDS.ribbon(projectName(ready, it.place, ready.her && her(ready.her)))}<small> · −{ribbonCost(ready)} {WORDS.stores.budget}</small></button>}
        {shift && friends.length > 0 && <span className="fm-shift-with">
          <select aria-label={WORDS.shiftWith} value={partner ?? friends[0]} onChange={(e) => setPartner(e.target.value)}>{friends.map((id) => <option key={id} value={id}>{her(id)}</option>)}</select>
          <button type="button" className="ue-button" data-do="shift" onClick={() => { const command: Shift = { type: 'life/shift', quarter: quarterOf(at), with: partner ?? friends[0]! }, reply = it.send(command); setWhy(reply.ok ? undefined : reply.reason) }}>{WORDS.shift(name(quarterOf(at)))}<small> · {WORDS.shiftNote(GATHER.shift.budget)}</small></button>
        </span>}
        {why && <p role="alert">{why}</p>}
      </div>}
      {walk && !open && !walk.busy && canDraw3D() && <nav className="fm-near" aria-label="At this spot">
        {here.map(({ id }) => {
          const one = people.find((p) => p.heroine === id)
          if (!one?.may) return null
          const known = knowsHer(life, id)
          return <button key={id} className="cy-her ul-person" type="button" data-wants={known && !bondOf(life, id).tier || undefined}
            data-new={!known || undefined} onClick={() => talk(id)}>{known ? her(id) : WORDS.new}</button>
        })}
      </nav>}
      <nav className="cy-tools">
        {walk?.find && !open && <button type="button" className="fm-to-new" onClick={walk.find.follow}>{walk.find.label}</button>}
        <button type="button" onClick={() => setOpen({ page: 'map', door: 'map' })}>{WORDS.map}</button>
        {walk && life.day === 1 && <button type="button" onClick={() => go('life/desk')}>Desk</button>}{!walk && <button type="button" onClick={() => go('home')}>{WORDS.day}</button>}
      </nav>
      {open?.page === 'map' ? <CityMap it={it} at={at} onGo={(place) => (place === at ? back() : walkTo(place, isQuarter(place) ? 'tram' : undefined))} onClose={back} /> : open && <PageSheet it={it} page={open.page} door={open.door} at={at} onClose={back} />}
    </section>
  )
}

/** What a front is called, once you're near enough to read it. */
function Signs({ stage, design, name, hidden }: { stage: PlaceStage | null; design: PlaceDesign; name: (id: string) => string; hidden: boolean }) {
  const box = useRef<HTMLDivElement>(null), signs = useMemo(() => (design.around ? design.spots.filter((s) => !s.id.startsWith('about') && !s.id.endsWith('-2')).map((s) => ({ id: s.id, x: s.x + 0.5, z: s.z + 0.5 })) : []), [design])
  useEffect(() => {
    if (!stage || hidden) return
    let raf = requestAnimationFrame(function lay() {
      raf = requestAnimationFrame(lay)
      const you = stage.where
      signs.forEach((sign, i) => {
        const el = box.current?.children[i] as HTMLElement | undefined
        if (!el || !you) return
        const p = stage.project(sign, 3.1), near = Math.hypot(sign.x - you.x, sign.z - you.z) < 8
        el.dataset.near = String(near && p.shown)
        el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`
      })
    })
    return () => cancelAnimationFrame(raf)
  }, [stage, signs, hidden])
  return <div className="cy-signs" ref={box} aria-hidden hidden={hidden}>{signs.map((s) => <span key={s.id}>{name(s.id)}</span>)}</div>
}
