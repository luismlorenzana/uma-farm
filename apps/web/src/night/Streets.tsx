// A night out, from the first street to home (docs/night.md, "A night out"). The rules say what happens; the stage shows it. On a
// phone that can't draw the street it's the same night as a list of what's on it, and the same fights on paper.
import * as rpg from '@farm/rules/battle'
import type { Good } from '@farm/rules/world'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Fight } from '../battle/Fight'
import { TableProvider, useTable } from '../battle/host'
import { Lantern } from '../battle/parts'
import type { Arena } from '../battle/stage/arena'
import type { FightStage } from '../battle/stage/stage'
import { GLASS } from '../battle/theme'
import { WORDS as BATTLE } from '../battle/words'
import { Camp } from './Camp'
import { Five } from './Five'
import { LostMark } from './marks'
import { Stick, thumb } from './Stick'
import { WORDS as W } from './words'

/** The heart of the region you're in: three streets, then it. */
const heartOf = (night: rpg.Night) => rpg.streetsOf(night).length - 1
const planOf = (night: rpg.Night, street = night.street) => rpg.streetsOf(night)[street]!
/** The pane in this region's wall, as the glass looks. */
const paneOf = (night: rpg.Night) => GLASS[rpg.elementOf(rpg.wallGlass(night))]
/** Somewhere to stand for a command the rules want a spot for, when nobody's walking. */
const SPOT: rpg.Spot = [0, 0]
/** A place's name in the pack, by its id. */
export type Places = (id: string) => { name: string } | undefined
/** The street's name: the pack's for this region's place, or the game's plain one (docs/night.md, "The regions"). */
function placeName(night: rpg.Night, place?: Places): string {
  const heart = night.street === heartOf(night), part = (heart ? 'heart' : `street-${night.street + 1}`) as rpg.RegionPlace
  return place?.(rpg.placeOf(night.region ?? 'well', part))?.name ?? W.places[heart ? 3 : night.street]!
}
export type Talk = (street: number) => Promise<{ who: string; line: string }[]>
/** Who else could come down, and how to bring them in (docs/night.md, "The night's extras"). */
export interface Others { choices: readonly { id: string; name: string }[]; onChange: (party: string[]) => Promise<boolean> }
export interface OutProps { stage: FightStage; night: rpg.Night; goods: readonly Good[]; talk: Talk; onDone: () => void; others?: Others; place?: Places }

/** The spots on a street that have their colour: where you've sent somebody home, its lamp, and a table with its candles lit. */
const pools = (night: rpg.Night): [number, number, number][] => {
  const { out } = rpg.tonightHere(night), { lamp, stop, props } = planOf(night)
  const laid = stop?.kind === 'table' ? props.filter(one => one.kind === 'table').sort((a, b) => Math.hypot(a.at[0] - stop.at[0], a.at[1] - stop.at[1]) - Math.hypot(b.at[0] - stop.at[0], b.at[1] - stop.at[1]))[0] : undefined
  return [...(laid ? [[laid.at[0], laid.at[1], 2.7] as [number, number, number]] : []), ...out.filter(one => night.clear.includes(night.street + ':' + one.id)).map(({ beat }): [number, number, number] => [(beat.from[0] + beat.to[0]) / 2, (beat.from[1] + beat.to[1]) / 2, 4.4]), ...(lamp && night.lamps.includes(night.street) ? [[lamp[0], lamp[1], 5] as [number, number, number]] : [])]
}
/** Who's still out on this street tonight. */
const stillOut = (night: rpg.Night) => rpg.tonightHere(night).out.filter(one => !night.clear.includes(night.street + ':' + one.id))

/** Whether this stage can draw a street to walk: the 3D one can, and paper can't. */
const walks = (stage: FightStage): stage is Arena => 'openStreet' in stage
/** Down there. On a stage that can draw the street, you walk it; on paper, you choose from it. */
export function Out(props: OutProps) {
  return walks(props.stage) ? <Walk {...props} arena={props.stage} /> : <Paper {...props} />
}

type Part = 'walk' | 'cut' | 'fight' | 'back' | 'lamp' | 'table' | 'camp' | 'five' | 'leaving'
/** What both ways of being down there share: the fight when there is one, the lamp, the table, camp, and going home. */
function useNight(night: rpg.Night) {
  const table = useTable(), { state, send } = table
  const [part, setPart] = useState<Part>(() => (state.fight ? 'fight' : 'walk')), [note, setNote] = useState<string | null>(null), [fresh, setFresh] = useState(false)
  // The street calls back long after it was drawn: it needs the night as it is now.
  const latest = useRef(night)
  latest.current = night
  useEffect(() => { if (!note) return; const timer = setTimeout(() => setNote(null), 2600); return () => clearTimeout(timer) }, [note])
  /** A lost fight you'd rather not try again: back to the last lamp, with everything you found. */
  const fighting = useMemo(() => ({ ...table, leave: () => { if (send({ type: 'rpg/leave' }).ok) setPart('back') } }), [table, send])
  const lamp = () => { const now = latest.current, first = !now.lamps.includes(now.street); if (first && !send({ type: 'rpg/lamp', at: planOf(now).lamp ?? SPOT }).ok) return false; setFresh(first); setPart('lamp'); return first }
  const cross = () => { if (send({ type: 'rpg/cross' }).ok) setPart('walk') }
  /** Through the side door and round to the lamp. The night after it, for the stage to catch up with. */
  const door = (): rpg.Night | null => {
    const now = latest.current, first = !now.lamps.includes(now.street), reply = send({ type: 'rpg/door' })
    if (!reply.ok) return null
    setFresh(first); setPart('lamp'); return reply.state.night ?? null
  }
  const eat = () => { if (send({ type: 'rpg/eat' }).ok) setNote(W.ate(rpg.NIGHT.supper.light)) }
  return { table, fighting, part, setPart, note, setNote, fresh, lamp, cross, door, eat, over: night.over !== null }
}
/** The panels over the street, the same on paper as in 3D. */
function Panels({ it, night, goods, talk, onDone, onSit, others, place }: { it: ReturnType<typeof useNight>; night: rpg.Night; goods: readonly Good[]; talk: Talk; onDone: () => void; onSit?: (id: string) => void; others?: Others | undefined; place?: Places | undefined }) {
  const { part, setPart, fresh, cross, over, table } = it
  return <>
    {part === 'lamp' && <Lamp night={night} fresh={fresh} talk={talk} onCross={cross} onStay={() => setPart('walk')} onHome={() => setPart('leaving')} onCamp={() => setPart('camp')} {...(others && others.choices.length > night.order.party.length && { onFive: () => setPart('five') })} />}
    {part === 'camp' && <Camp night={night} goods={goods} onDone={() => setPart('lamp')} title={place?.(rpg.placeOf(night.region ?? 'well', 'camp'))?.name} />}
    {part === 'five' && others && <Five night={night} others={others} onDone={() => setPart('lamp')} />}
    {part === 'table' && <Table night={night} onSit={id => { const ok = table.send({ type: 'rpg/stop', at: planOf(night).stop?.at ?? SPOT, with: id }).ok; if (ok) onSit?.(id); return ok }} onDone={() => setPart('walk')} />}
    {part === 'leaving' && !over && <section className="hw-card hw-ask nw-ask"><h2>{W.homeAsk}</h2><p>{W.homeNote}</p><div><button type="button" className="hw-command hw-on" onClick={() => table.send({ type: 'rpg/home' })}><span>{W.home}</span></button><button type="button" className="hw-command" onClick={() => setPart('walk')}><span>{W.stay}</span></button></div></section>}
    {over && <Home night={night} onDone={onDone} />}
  </>
}
/** The street's name, tonight's list, and the lantern's Light, with supper and the way home beside it. */
/** The lantern's running low: the street's edge goes red, as a fight's does (docs/night.md, "What's on the screen"). */
export const lowLight = (night: Pick<rpg.Night, 'light' | 'over'>): boolean => !night.over && night.light.now <= night.light.most * 0.35
function Top({ night, onHome, onEat, place }: { night: rpg.Night; onHome?: () => void; onEat?: () => void; place?: Places | undefined }) {
  const name = placeName(night, place), half = rpg.halfOf(night)
  return <>
    <header className="nw-place" data-region={night.region ?? 'well'}><h1 key={night.street}>{name}</h1>
      {/* Whose half this street is, in a city's mirror (docs/night.md, "The covens' halves"). */}
      {half && <i className="nw-half" data-coven={half} style={{ '--hue': GLASS[half].hue } as CSSProperties} role="img" aria-label={W.half(GLASS[half].name)} title={W.half(GLASS[half].name)} />}
      <ul aria-label={W.list}>{rpg.LOST.map(one => <li key={one} data-found={night.found.includes(one) || undefined} aria-label={W.lost[one] + (night.found.includes(one) ? ', ' + W.found : '')}><LostMark one={one} /></li>)}</ul></header>
    <div className="nw-purse" data-low={lowLight(night) || undefined}><Lantern /><b>{night.light.now}</b>
      {onEat && !!night.suppers && <button type="button" className="hw-command" data-do="eat" onClick={onEat}><span>{W.supper}</span><small>{night.suppers}</small></button>}
      {onHome && <button type="button" className="hw-command" data-do="home" onClick={onHome}><span>{W.home}</span></button>}</div>
  </>
}

/** Walking it, on a stage that can draw it. The stage says what happened, and the rules say what it means. */
function Walk({ arena, night, goods, talk, onDone, others, place }: OutProps & { arena: Arena }) {
  const it = useNight(night), { table, fighting, part, setPart, note, setNote, lamp, over } = it, { send, cast, face } = table
  /** Round the back to the lamp: the stage puts you there. */
  const round = () => { const after = it.door(); if (after && arena.roam) { arena.roam.resume(after); arena.lightLamp(true) } }
  const goneRound = !!night.doors?.includes(night.street) && !night.lamps.includes(night.street), lit = night.lamps.includes(night.street)
  const [dark, setDark] = useState(true), [raised, setRaised] = useState(false), [flash, setFlash] = useState<string | null>(null), [cut, setCut] = useState<string | null>(null)
  const [ids, setIds] = useState<string[]>([]), [by, setBy] = useState(false), [stop, setStop] = useState<rpg.Stop | null>(null), [line, setLine] = useState<string | null>(null)
  const push = useRef({ x: 0, y: 0 }), latest = useRef(night), here = useRef(part), layer = useRef<HTMLDivElement>(null), live = useRef(true)
  latest.current = night; here.current = part
  const spot = (): rpg.Spot => { const { x, z } = arena.roam!.walker; return [Math.round(x * 100) / 100, Math.round(z * 100) / 100] }
  /** What a coven's half does is said the first time it does it, and never again tonight (HR32). */
  const said = useRef(new Set<rpg.Element>())
  const halfSays = useCallback((coven: rpg.Element) => { if (said.current.has(coven)) return; said.current.add(coven); setLine(W.halves[coven]) }, [])

  /** You and somebody have run into each other. A word on how, and then the fight, right there. */
  const meet = useCallback(async (foe: string, how: rpg.Meeting) => {
    const { roam } = arena
    if (!roam || here.current !== 'walk') return
    // A flash on one of Dream's reflections only shows it up: it's gone, and so is the Light.
    if (how === 'flash' && roam.isReflection(foe)) { roam.flash(); if (send({ type: 'rpg/wasted' }).ok) { roam.vanish(foe); setIds(roam.ids.map(one => one.id)); halfSays('dream') } return }
    roam.paused = true; here.current = 'cut'; setPart('cut'); setFlash(null)
    if (how === 'flash') { roam.flash(); await arena.wait(260) }
    if (!live.current) return
    setCut(how === 'flash' ? W.gotThem : how === 'caught' ? W.gotYou : foe === 'herald' ? W.her : W.met)
    await arena.wait(620)
    if (!live.current) return
    setCut(null)
    if (!send({ type: 'rpg/meet', foe, how, at: spot() }).ok) { here.current = 'walk'; setPart('walk'); roam.paused = false; return }
    arena.stand(); setPart('fight')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arena, send, halfSays])

  // Each street is built as you walk into it, behind a moment of dark.
  useEffect(() => {
    live.current = true; setDark(true)
    let mine = true
    void arena.wait(60).then(() => {
      if (!mine) return
      const now = latest.current, what = rpg.tonightHere(now), lit = now.lamps.includes(now.street)
      setStop(null); setLine(null); setBy(false)
      arena.openStreet(rpg.planTonight(now), { find: what.find && !now.found.includes(what.find.id) ? what.find.at : null, lost: what.find?.id ?? null, glass: now.panes.includes(rpg.wallGlass(now)) ? null : what.glass, hue: paneOf(now).hue, lit, door: what.door, region: now.region ?? 'well' }, now, now.order.party.map(cast.fighter), {
        met: (foe, how) => void meet(foe, how),
        found: what => {
          if (!send({ type: 'rpg/find', what, at: spot(), raised: arena.roam!.input.raised }).ok) return
          setNote(what === 'glass' ? W.glass(paneOf(latest.current).name) : what === 'door' ? W.door.found : W.got[rpg.LOST[latest.current.street]!])
          if (rpg.halfOf(latest.current) === 'steel') halfSays('steel')
        },
        lamp: near => {
          setBy(near)
          if (!near || here.current !== 'walk') return
          if (lamp()) { arena.lightLamp(true); if (rpg.halfOf(latest.current) === 'steel') halfSays('steel') }
        },
        noticed: () => undefined, stop: setStop,
        // A coven's half (docs/night.md, "The covens' halves"): what it did, Storm's lightning, and a root withered.
        half: halfSays,
        struck: () => { send({ type: 'rpg/struck' }) },
        withered: root => {
          const reply = send({ type: 'rpg/wither', root })
          if (reply.ok && reply.state.night) arena.wither(rpg.rootsOf(planOf(latest.current))[root]!, rpg.planTonight(reply.state.night))
        },
        shy: how => {
          if (how !== 'out') { setLine(W.shy[how]); return }
          if (send({ type: 'rpg/stop', at: spot() }).ok) { setLine(null); setNote(W.shyOut(rpg.NIGHT.shy)) }
        },
      })
      setIds(arena.roam!.ids.map(one => one.id)); setRaised(false); void arena.flood(now.over === 'freed' ? 1 : 0, 1); arena.keep(pools(now))
      if (here.current === 'fight') arena.stand()
      setDark(false)
    })
    return () => { mine = false; live.current = false }
    // The street is all it depends on: what happens in it reaches the stage below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arena, night.street])
  // What you've won, lit or found shows on the street at once.
  useEffect(() => { if (!arena.roam) return; arena.roam.know(night); arena.keep(pools(night)) }, [arena, night])
  useEffect(() => { if (arena.roam) arena.roam.paused = part !== 'walk' || dark || over; arena.resting = part === 'lamp' || part === 'table' || part === 'camp' || part === 'leaving' || over }, [arena, part, dark, over])
  useEffect(() => { if (!line) return; const timer = setTimeout(() => setLine(null), 3200); return () => clearTimeout(timer) }, [line])
  // Where you are is worth keeping when the phone goes away, not every step.
  useEffect(() => {
    const keep = () => { if (here.current === 'walk' && arena.roam && !arena.roam.paused) send({ type: 'rpg/at', at: spot() }) }, hide = () => { if (document.visibilityState === 'hidden') keep() }
    const timer = setInterval(keep, 4000); document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', keep)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', keep) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arena, send])
  // Marks over their heads, and whether a flash would work, follow the walk without asking React.
  useEffect(() => {
    if (part === 'fight') return
    let near: string | null = null
    arena.onFrame = () => {
      const { roam } = arena
      if (!roam) return
      roam.input.x = push.current.x; roam.input.y = push.current.y
      // Tide's mark says which way it's running.
      const mark = roam.half === 'tide' ? layer.current?.querySelector<HTMLElement>('.nw-half') : null
      if (mark && mark.dataset['tide'] !== (roam.tide ? 'low' : 'high')) { mark.dataset['tide'] = roam.tide ? 'low' : 'high'; mark.title = W.tide[roam.tide ? 'low' : 'high'] }
      if (!roam.paused && roam.flashable !== near) setFlash(near = roam.flashable)
      for (const { id, mood } of roam.ids) {
        const one = layer.current?.querySelector<HTMLElement>(`[data-mark="${id}"]`), at = one && arena.over(id)
        if (one && at) { one.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`; one.dataset['mood'] = mood }
      }
    }
    return () => { arena.onFrame = null }
  }, [arena, part])

  const lift = (up: boolean) => { if (part !== 'walk' || !arena.roam) return; arena.roam.input.raised = up; setRaised(up); if (up && arena.roam.half === 'shade') halfSays('shade') }
  const key = (name: string) => { if (name === ' ') lift(!raised); if (name === 'f') { if (flash) void meet(flash, 'flash'); else if (stop) pause(); else if (by) lamp() } }
  /** The bell clears the road. The table's for sitting down at. */
  const pause = () => {
    if (stop === 'table') setPart('table')
    else if (stop === 'tram' && send({ type: 'rpg/stop', at: spot() }).ok) { setStop(null); setNote(W.bell); arena.sendTram(rpg.planTonight({ ...night, stops: [...(night.stops ?? []), 'tram'] })) }
  }
  // The fight's put away, and the save has what it did: back on the street, which keeps some colour. Beaten, you wake at the
  // last lamp, and the street is built again if that's another one.
  useEffect(() => {
    if (part !== 'back') return
    const { roam } = arena
    setPart('walk'); setRaised(false)
    if (roam && roam.plan.id === rpg.streetsOf(night)[night.street]?.id) { roam.resume(night); roam.input.raised = false; arena.stroll(); setIds(roam.ids.map(one => one.id)) }
    if (night.over !== 'freed') void arena.flood(0, 900)
  }, [arena, part, night, setPart])
  const health = useMemo(() => new Map(rpg.lineUp({ ...night.order, encounter: 'masks' }).heroes.map(one => [one.id, one.most.health])), [night.order])
  const walking = part === 'walk' && !over

  return <div ref={layer} className="hw-layer nw-out" data-low={lowLight(night) || undefined}>
    {/* A fight you closed in the middle waits for its street to be built first. */}
    {part === 'fight' && table.state.fight ? !dark && <TableProvider value={fighting}><Fight stage={arena} more={false} onDone={() => setPart('back')} /></TableProvider> : <>
      {walking && <Stick push={push} onKey={key} hint={!night.fights && !night.street} />}
      {ids.map(id => <span key={id} data-mark={id} className="nw-mark" aria-hidden="true" />)}
      <Top night={night} place={place} {...(walking && { onHome: () => setPart('leaving'), onEat: it.eat })} />
      {walking && <div className="nw-five" aria-hidden="true">{night.order.party.map(id => { const one = night.team[id]!, who = cast.fighter(id); return <span key={id} style={{ '--hue': GLASS[who.sheet.element].hue } as CSSProperties}><i className="hw-face">{face(id, false)}</i><meter value={one.health} max={health.get(id)} /></span> })}</div>}
      {note && <p className="nw-found" role="status">{note}</p>}
      {line && walking && <p className="nw-aside" role="status">{line}</p>}
      {walking && <>
        {stop && !flash && <button type="button" className="hw-command nw-flash nw-stop" {...thumb(pause)}><span>{stop === 'tram' ? W.ring : W.sit}</span></button>}
        {by && !stop && !flash && <button type="button" className="hw-command nw-flash nw-stop" {...thumb(() => lamp())}><span>{W.atLamp}</span></button>}
        {goneRound && !by && !stop && !flash && <button type="button" className="hw-command nw-flash nw-stop" data-do="door" {...thumb(round)}><span>{W.door.go}</span></button>}
        {/* A street whose lamp is lit, mended by day or lit tonight: you can go on from anywhere in it (docs/night.md, "The night's extras"). */}
        {lit && !by && !stop && !flash && !goneRound && <button type="button" className="hw-command nw-flash nw-stop" data-do="to-lamp" {...thumb(() => lamp())}><span>{W.stillLit}</span></button>}
        {flash && <button type="button" className="hw-command nw-flash hw-on" {...thumb(() => void meet(flash, 'flash'))}><span>{W.flash}<small>{rpg.NIGHT.flash}</small></span></button>}
        <button type="button" className={'hw-command nw-raise' + (raised ? ' hw-on' : '')} aria-pressed={raised} {...thumb(() => lift(!raised))}><span>{raised ? W.walk.lower : W.walk.raise}</span></button>
      </>}
      <Panels it={it} night={night} goods={goods} talk={talk} onDone={onDone} onSit={id => arena.roam?.beckon(id)} others={others} place={place} />
    </>}
    {cut && <div className="nw-cry"><b>{cut}</b></div>}
    <div className="nw-dark" data-on={dark || undefined} />
  </div>
}

/** The same night as a list of what's on the street, for a phone that can't draw it. Nobody catches you from behind on paper. */
function Paper({ stage, night, goods, talk, onDone, others, place }: OutProps) {
  const it = useNight(night), { table, fighting, part, setPart, note, setNote, lamp, over } = it, { send } = table
  const plan = planOf(night), what = rpg.tonightHere(night), heart = night.street === heartOf(night), said = useRef(new Set<rpg.Element>())
  const meet = (foe: string, how: rpg.Meeting) => { const reply = send({ type: 'rpg/meet', foe, how, at: SPOT }); if (reply.ok) setPart(reply.state.fight ? 'fight' : 'walk') }
  const find = (kind: 'lost' | 'glass' | 'door') => {
    // On paper the lantern's raised for you.
    if (!send({ type: 'rpg/find', what: kind, at: (kind === 'lost' ? what.find?.at : kind === 'door' ? what.door : what.glass) ?? SPOT, raised: true }).ok) return
    const found = kind === 'glass' ? W.glass(paneOf(night).name) : kind === 'door' ? W.door.found : W.got[rpg.LOST[night.street]!]
    // In Steel's half everything has a price (docs/night.md, "The covens' halves"): said the first time, never again tonight.
    const steel = rpg.halfOf(night) === 'steel' && !said.current.has('steel')
    if (steel) said.current.add('steel')
    setNote(steel ? `${found} ${W.halves.steel}` : found)
  }
  const found = !!night.doors?.includes(night.street)
  const stopFor = (kind: rpg.Stop) => {
    if (kind === 'table') return setPart('table')
    if (send({ type: 'rpg/stop', at: plan.stop?.at ?? SPOT }).ok) setNote(kind === 'shy' ? W.shyOut(rpg.NIGHT.shy) : W.bell)
  }
  useEffect(() => { if (part === 'back') setPart('walk') }, [part, setPart])
  const done = night.stops ?? [], walking = part === 'walk' && !over
  const row = (label: string, act: () => void, data: string, main = false): ReactNode => <li key={data}><button type="button" className={`hw-command${main ? ' hw-on' : ''}`} data-paper={data} onClick={act}><span>{label}</span></button></li>
  return <div className="hw-layer nw-out nw-paper" data-low={lowLight(night) || undefined}>
    {part === 'fight' && table.state.fight ? <TableProvider value={fighting}><Fight stage={stage} more={false} onDone={() => setPart('back')} /></TableProvider> : <>
      <Top night={night} place={place} {...(walking && { onHome: () => setPart('leaving'), onEat: it.eat })} />
      {note && <p className="nw-found" role="status">{note}</p>}
      {walking && <ol className="nw-list" aria-label={W.paper.out(stillOut(night).length)}>
        {heart ? !night.over && (night.holder === null ? <li key="clear" className="nw-clear">{W.paper.clear}</li> : row(W.paper.square, () => meet('herald', 'met'), 'herald', true)) : <>
          {stillOut(night).flatMap(one => [row(`${W.paper.creep} · ${rpg.NIGHT.flash}`, () => meet(one.id, 'flash'), 'flash-' + one.id), row(W.paper.meet, () => meet(one.id, 'met'), 'meet-' + one.id)])}
          {what.find && !night.found.includes(what.find.id) && row(W.paper.look, () => find('lost'), 'find')}
          {what.glass && !night.panes.includes(rpg.wallGlass(night)) && row(W.paper.look, () => find('glass'), 'glass')}
          {what.door && !found && row(W.door.look, () => find('door'), 'door-find')}
          {found && !night.lamps.includes(night.street) && row(W.door.go, () => { it.door() }, 'door')}
          {plan.stop && !done.includes(plan.stop.kind) && row(plan.stop.kind === 'tram' ? W.ring : plan.stop.kind === 'table' ? W.sit : W.shy.moving, () => stopFor(plan.stop!.kind), 'stop')}
          {plan.lamp && row(night.lamps.includes(night.street) ? W.stillLit : W.atLamp, () => { lamp() }, 'lamp', !stillOut(night).length)}
        </>}
      </ol>}
      <Panels it={it} night={night} goods={goods} talk={talk} onDone={onDone} others={others} place={place} />
    </>}
  </div>
}

/** A lamp you've reached: a breather, two of them talking, camp, and the one real question of the night. */
function Lamp({ night, fresh, talk, onCross, onStay, onHome, onCamp, onFive }: { night: rpg.Night; fresh: boolean; talk: Talk; onCross: () => void; onStay: () => void; onHome: () => void; onCamp: () => void; onFive?: () => void }) {
  const { cast, face, state, send } = useTable(), [lines, setLines] = useState<{ who: string; line: string }[]>([])
  useEffect(() => { let live = true; void talk(night.street).then((found) => { if (live) setLines(found) }, () => undefined); return () => { live = false } }, [talk, night.street])
  const setting = state.setting ?? {}, difficulty = night.order.difficulty ?? 'normal'
  return <section className="nw-rest" aria-label={fresh ? W.lamp : W.stillLit}><h2>{fresh ? W.lamp : W.stillLit}</h2>{fresh && <p className="nw-gave">+{rpg.NIGHT.lamp.light} {BATTLE.fight.light}<span>{W.mended}</span></p>}
    {lines.map(({ who, line }, i) => <p key={i} className="nw-talk"><i className="hw-face">{face(who, false)}</i><span><b>{cast.fighter(who).name}</b>{line}</span></p>)}
    <div className="nw-how" role="group" aria-label={W.well.how}>{(['stroll', 'normal', 'hard'] as const).map(one => <button key={one} type="button" aria-pressed={difficulty === one} onClick={() => send({ type: 'rpg/setting', difficulty: one })}>{W.difficulty[one]}</button>)}
      {/* Rush is offered once you've had a night out (HR32: a button appears the first time it's useful). */}
      {rpg.hadANight(state) && <button type="button" aria-pressed={!!setting.rush} onClick={() => send({ type: 'rpg/setting', rush: !setting.rush })}>{W.well.rush}</button>}</div>
    <div><button type="button" className="hw-command hw-on" data-do="onward" onClick={onCross}><span>{night.street + 1 === heartOf(night) ? W.toHeart : W.onward}</span></button>{rpg.mayCamp(night) && <button type="button" className="hw-command" data-do="camp" onClick={onCamp}><span>{W.camp.make}</span></button>}{onFive && <button type="button" className="hw-command" data-do="five" onClick={onFive}><span>{W.five.change}</span></button>}<button type="button" className="hw-command" onClick={onStay}><span>{W.look}</span></button><button type="button" className="hw-command" data-do="home" onClick={onHome}><span>{W.home}</span></button></div></section>
}

/** A table laid for six, in the middle of all this. Ten minutes with one of them. */
function Table({ night, onSit, onDone }: { night: rpg.Night; onSit: (id: string) => boolean; onDone: () => void }) {
  const { cast, face } = useTable(), [her, setHer] = useState<string | null>(null), who = her ? cast.fighter(her) : null
  return <section className="nw-rest"><h2>{who ? W.sat(who.name) : W.table}</h2>
    {who ? <><p className="nw-talk"><i className="hw-face">{face(who.id, false)}</i><span><b>{who.name}</b>{W.sitting}</span></p><p className="nw-gave">{W.full}</p></>
      : <div className="nw-seats">{night.order.party.map(id => { const one = cast.fighter(id); return <button type="button" key={id} style={{ background: GLASS[one.sheet.element].hue }} onClick={() => { if (onSit(id)) setHer(id) }}><i className="hw-face">{face(id, false)}</i>{one.name}</button> })}</div>}
    <div><button type="button" className={'hw-command' + (who ? ' hw-on' : '')} onClick={onDone}><span>{who ? W.up : W.notNow}</span></button></div></section>
}

/** What you brought back, and who's carrying it home. */
function Home({ night, onDone }: { night: rpg.Night; onDone: () => void }) {
  const { cast, state } = useTable(), pane = rpg.wallGlass(night), glass = night.panes.includes(pane) && !night.order.panes?.includes(pane), count = (kind: string) => night.moments.filter(one => one.kind === kind).length
  // Freed, she leaves a keepsake where she stood (docs/night.md, "The night's extras").
  const left = night.over === 'freed' ? rpg.nextKeepsake(state) : undefined
  return <section className="hw-card hw-card-won nw-homeward"><h2>{night.over === 'freed' ? W.freed : W.homeTitle}</h2>
    <ul>{night.found.map((one, i) => <li key={one}><LostMark one={one} />{W.carried(cast.fighter(night.order.party[i % night.order.party.length]!).name, W.lost[one])}</li>)}{glass && <li><i style={{ background: paneOf(night).hue }} />{W.pane(paneOf(night).name)}</li>}{left && <li data-keepsake={left}>{W.keepsake(BATTLE.keepsakeAbout[left])}</li>}{!night.found.length && !glass && !left && <li>{W.nothing}</li>}</ul>
    <p>{W.sum(night.clear.filter(one => !one.startsWith(heartOf(night) + ':')).length, count('full-bloom'), count('saved-her'))}</p>
    <button type="button" className="hw-command hw-on" data-do="goodnight" onClick={onDone}><span>{W.done}</span></button></section>
}
