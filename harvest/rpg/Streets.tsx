import * as rpg from '@farm/rules/battle'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { CAST, heroSpec } from './cast'
import { Fight, type Says } from './Fight'
import { NOTHING_YET, useFighter, useHost } from './host'
import { Face, Lantern } from './Hud'
import './rpg.css'
import type { Arena } from './stage/arena'
import { Stick, thumb } from './Stick'
import { GLASS, VARIABLES } from './theme'
import { useArena } from './useArena'
import { WORDS } from './words'

const W = WORDS.night
const HEART = rpg.REGION.length - 1
/** The spots on a street that have their colour: where you've sent somebody home, its lamp, and a table with its candles lit. */
const pools = (night: rpg.Night): [number, number, number][] => {
  const { out } = rpg.tonight(night.order.seed, night.street), { lamp, stop, props } = rpg.REGION[night.street]!
  const laid = stop?.kind === 'table' ? props.filter(one => one.kind === 'table').sort((a, b) => Math.hypot(a.at[0] - stop.at[0], a.at[1] - stop.at[1]) - Math.hypot(b.at[0] - stop.at[0], b.at[1] - stop.at[1]))[0] : undefined
  return [...(laid ? [[laid.at[0], laid.at[1], 2.7] as [number, number, number]] : []), ...out.filter(one => night.clear.includes(night.street + ':' + one.id)).map(({ beat }): [number, number, number] => [(beat.from[0] + beat.to[0]) / 2, (beat.from[1] + beat.to[1]) / 2, 4.4]), ...(lamp && night.lamps.includes(night.street) ? [[lamp[0], lamp[1], 5] as [number, number, number]] : [])]
}

/** A night out, from going down to home: three streets, whoever's on them, a lamp at the end of each, and the heart. */
export default function Streets({ seed, difficulty, onDone }: { seed: number; difficulty?: rpg.Difficulty; onDone: () => void }) {
  const { state, send, tonight: { bonds, noticed } = NOTHING_YET } = useHost(), { canvas, arena, ready, failed } = useArena(), { night } = state
  // A night you closed in the middle opens where you were.
  useEffect(() => {
    if (!night) send({ type: 'rpg/night', order: { party: CAST.map(one => one.id), bonds, noticed, seed, heroes: CAST.map(one => heroSpec(one, false, state.petals?.[one.id])), panes: [...new Set<rpg.Element>(['dream', 'tide', 'thorn', ...state.glass.filter(pane => pane === rpg.WALL_GLASS)])], ...(difficulty && { difficulty }) } })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <div className="hw" style={VARIABLES as CSSProperties} data-ready={ready || undefined}>
    <canvas ref={canvas} className="hw-stage" />
    {failed && <p className="hw-failed">{WORDS.failed}</p>}
    {arena && ready && night && <Out arena={arena} night={night} onDone={() => { send({ type: 'rpg/leave' }); onDone() }} />}
    <div className="hw-cover" />
  </div>
}

/** Down there. It keeps the stage and the save in step: the stage says what happened, the rules say what it means. */
export function Out({ arena, night, onDone }: { arena: Arena; night: rpg.Night; onDone: () => void }) {
  const { state, send } = useHost(), fighterOf = useFighter()
  const [part, setPart] = useState<'walk' | 'cut' | 'fight' | 'back' | 'lamp' | 'table' | 'leaving'>(() => (state.fight ? 'fight' : 'walk')), [dark, setDark] = useState(true)
  const [raised, setRaised] = useState(false), [flash, setFlash] = useState<string | null>(null), [cut, setCut] = useState<string | null>(null), [note, setNote] = useState<string | null>(null), [ids, setIds] = useState<string[]>([]), [lit, setLit] = useState(false), [by, setBy] = useState(false), [stop, setStop] = useState<rpg.Stop | null>(null), [line, setLine] = useState<readonly [string, string] | null>(null)
  const push = useRef({ x: 0, y: 0 }), latest = useRef(night), here = useRef(part), layer = useRef<HTMLDivElement>(null), live = useRef(true), said = useRef(new Set<Says>())
  latest.current = night; here.current = part
  const plan = rpg.REGION[night.street]!, over = night.over !== null
  const spot = (): rpg.Spot => { const { x, z } = arena.roam!.walker; return [Math.round(x * 100) / 100, Math.round(z * 100) / 100] }

  /** You and somebody have run into each other. A word on how, and then the fight, right there. */
  const meet = useCallback(async (foe: string, how: rpg.Meeting) => {
    const { roam } = arena
    if (!roam || here.current !== 'walk') return
    roam.paused = true; here.current = 'cut'; setPart('cut'); setFlash(null)
    if (how === 'flash') { roam.flash(); await arena.wait(260) }
    if (!live.current) return
    setCut(how === 'flash' ? W.gotThem : how === 'caught' ? W.gotYou : foe === 'herald' ? WORDS.thing.herald : W.met)
    await arena.wait(620)
    if (!live.current) return
    setCut(null)
    if (!send({ type: 'rpg/meet', foe, how, at: spot() }).ok) { here.current = 'walk'; setPart('walk'); roam.paused = false; return }
    arena.stand(); setPart('fight')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arena, send])

  // Each street is built as you walk into it, behind a moment of dark.
  useEffect(() => {
    live.current = true; setDark(true)
    let mine = true
    void arena.wait(60).then(() => {
      if (!mine) return
      const now = latest.current, what = rpg.tonight(now.order.seed, now.street), lit = now.lamps.includes(now.street)
      setStop(null); setLine(null); setBy(false)
      arena.openStreet(rpg.planNow(rpg.REGION[now.street]!, now.stops ?? []), { find: what.find && !now.found.includes(what.find.id) ? what.find.at : null, lost: what.find?.id ?? null, glass: now.panes.includes(rpg.WALL_GLASS) ? null : what.glass, hue: GLASS[rpg.WALL_GLASS].hue, lit }, now, now.order.party.map(fighterOf), {
        met: (foe, how) => void meet(foe, how),
        found: what => {
          if (!send({ type: 'rpg/find', what, at: spot() }).ok) return
          setNote(what === 'glass' ? W.glass(GLASS[rpg.WALL_GLASS].name) : W.got[rpg.LOST[latest.current.street]!])
        },
        lamp: near => {
          setBy(near)
          if (!near || here.current !== 'walk') return
          const fresh = !latest.current.lamps.includes(latest.current.street); if (fresh) { send({ type: 'rpg/lamp', at: spot() }); arena.lightLamp(true) } setLit(fresh); setPart('lamp')
        },
        noticed: () => undefined, stop: setStop,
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
  useEffect(() => { if (arena.roam) arena.roam.paused = part !== 'walk' || dark || over; arena.resting = part === 'lamp' || part === 'table' || part === 'leaving' || over }, [arena, part, dark, over])
  useEffect(() => { if (!note) return; const timer = setTimeout(() => setNote(null), 2600); return () => clearTimeout(timer) }, [note])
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
      if (!roam.paused && roam.flashable !== near) setFlash(near = roam.flashable)
      for (const { id, mood } of roam.ids) {
        const one = layer.current?.querySelector<HTMLElement>(`[data-mark="${id}"]`), at = one && arena.over(id)
        if (one && at) { one.style.translate = `${at.x.toFixed(1)}px ${at.y.toFixed(1)}px`; one.dataset['mood'] = mood }
      }
    }
    return () => { arena.onFrame = null }
  }, [arena, part])

  const lift = (up: boolean) => { if (part !== 'walk' || !arena.roam) return; arena.roam.input.raised = up; setRaised(up) }
  const key = (name: string) => { if (name === ' ') lift(!raised); if (name === 'f') { if (flash) void meet(flash, 'flash'); else if (stop) pause(); else if (by) { setLit(false); setPart('lamp') } } }
  /** The bell clears the road. The table's for sitting down at. */
  const pause = () => {
    if (stop === 'table') setPart('table')
    else if (stop === 'tram' && send({ type: 'rpg/stop', at: spot() }).ok) { setStop(null); setNote(W.bell); arena.sendTram(rpg.planNow(plan, ['tram'])) }
  }
  const cross = () => { if (send({ type: 'rpg/cross' }).ok) { setDark(true); setPart('walk') } }
  // The fight's put away, and the save has what it did: back on the street, which keeps some colour. Beaten, you wake at the
  // last lamp, and the street above is built again if that's another one.
  useEffect(() => {
    if (part !== 'back') return
    const { roam } = arena
    setPart('walk'); setRaised(false)
    if (roam && roam.plan.id === rpg.REGION[night.street]?.id) { roam.resume(night); roam.input.raised = false; arena.stroll(); setIds(roam.ids.map(one => one.id)) }
    if (night.over !== 'freed') void arena.flood(0, 900)
  }, [arena, part, night])
  const health = useMemo(() => new Map(rpg.lineUp({ ...night.order, encounter: 'masks' }).heroes.map(one => [one.id, one.most.health])), [night.order])

  return <div ref={layer} className="hw-layer hw-out">
    {/* A fight you closed in the middle waits for its street to be built first. */}
    {part === 'fight' && state.fight ? !dark && <Fight arena={arena} known={said.current} onDone={() => setPart('back')} /> : <>
      {part === 'walk' && !over && <Stick push={push} onKey={key} hint={!night.fights && !night.street} />}
      {ids.map(id => <span key={id} data-mark={id} className="hw-mark" aria-hidden="true" />)}
      <header className="hw-place"><h1 key={night.street}>{W.places[plan.id]}</h1>
        <ul aria-label={W.list}>{rpg.LOST.map(one => <li key={one} data-found={night.found.includes(one) || undefined} aria-label={W.lost[one] + (night.found.includes(one) ? ', ' + W.found : '')}><svg viewBox="0 0 128 128" aria-hidden="true"><path fillRule="evenodd" d={LOST_SHAPE[one]} /></svg></li>)}</ul></header>
      <div className="hw-purse" data-low={night.light.now < 35 || undefined}><Lantern /><b>{night.light.now}</b>{!over && part === 'walk' && <button type="button" className="hw-command" onClick={() => setPart('leaving')}>{W.home}</button>}</div>
      {part === 'walk' && !over && <div className="hw-five" aria-hidden="true">{night.order.party.map(id => { const one = night.team[id]!, who = fighterOf(id); return <span key={id} style={{ '--hue': GLASS[who.element].hue } as CSSProperties}><Face who={who} /><meter value={one.health} max={health.get(id)} /></span> })}</div>}
      {note && <p className="hw-found" role="status">{note}</p>}
      {line && part === 'walk' && <p className="hw-talk hw-aside" role="status"><Face who={fighterOf('stand-in-' + line[0].toLowerCase())} /><span><b>{line[0]}</b>{line[1]}</span></p>}
      {part === 'walk' && !over && <>
        {stop && !flash && <button type="button" className="hw-command hw-flash hw-stop" {...thumb(pause)}>{stop === 'tram' ? W.ring : W.sit}</button>}
        {by && !stop && !flash && <button type="button" className="hw-command hw-flash hw-stop" {...thumb(() => { setLit(false); setPart('lamp') })}>{W.atLamp}</button>}
        {flash && <button type="button" className="hw-command hw-flash hw-on" {...thumb(() => void meet(flash, 'flash'))}>{W.flash}<small>{rpg.NIGHT.flash}</small></button>}
        <button type="button" className={'hw-command hw-raise' + (raised ? ' hw-on' : '')} aria-pressed={raised} {...thumb(() => lift(!raised))}>{raised ? WORDS.walk.lower : WORDS.walk.raise}</button>
      </>}
      {part === 'lamp' && <Lamp night={night} fresh={lit} onCross={cross} onStay={() => setPart('walk')} onHome={() => setPart('leaving')} />}
      {part === 'table' && <Table night={night} onSit={id => { const { ok } = send({ type: 'rpg/stop', at: spot(), with: id }); if (ok) arena.roam!.beckon(id); return ok }} onDone={() => { setStop(null); setPart('walk') }} />}
      {part === 'leaving' && !over && <section className="hw-card hw-ask"><h2>{W.homeAsk}</h2><p>{W.homeNote}</p><div><button type="button" className="hw-command hw-on" onClick={() => send({ type: 'rpg/home' })}>{W.home}</button><button type="button" className="hw-command" onClick={() => setPart('walk')}>{W.stay}</button></div></section>}
      {over && <Home night={night} onDone={onDone} />}
    </>}
    {cut && <div className="hw-cry"><b>{cut}</b></div>}
    <div className="hw-dark" data-on={dark || undefined} />
  </div>
}
/** The same three shapes the street has lying about. */
const LOST_SHAPE: Record<rpg.Lost, string> = {
  key: 'M42 24a22 22 0 1 0 6 42l36 38 14-14-8-8 8-9-10-10-8 8-14-15a22 22 0 0 0-24-32zm-2 14a8 8 0 1 1 0 16 8 8 0 0 1 0-16z',
  watch: 'M54 14h20v12h-20zM64 28a40 40 0 1 1 0 80 40 40 0 0 1 0-80zm0 12a28 28 0 1 0 0 56 28 28 0 0 0 0-56zm-4 8h8v18l12 8-5 7-15-10z', letter: 'M14 34h100v64H14zM24 42l40 28 40-28z',
}

/** A lamp you've reached: a breather, two of them talking, and the one real question of the night. */
function Lamp({ night, fresh, onCross, onStay, onHome }: { night: rpg.Night; fresh: boolean; onCross: () => void; onStay: () => void; onHome: () => void }) {
  const fighterOf = useFighter()
  return <section className="hw-rest"><h2>{fresh ? W.lamp : W.stillLit}</h2>{fresh && <p className="hw-gave">+{rpg.NIGHT.lamp.light} {WORDS.fight.light}<span>{W.mended}</span></p>}
    {W.talk[night.street]!.map(([who, text]) => <p key={who} className="hw-talk"><Face who={fighterOf('stand-in-' + who.toLowerCase())} /><span><b>{who}</b>{text}</span></p>)}
    <div><button type="button" className="hw-command hw-on" onClick={onCross}>{night.street + 1 === HEART ? W.toHeart : W.onward}</button><button type="button" className="hw-command" onClick={onStay}>{W.look}</button><button type="button" className="hw-command" onClick={onHome}>{W.home}</button></div></section>
}

/** A table laid for six, in the middle of all this. Ten minutes with one of them. */
function Table({ night, onSit, onDone }: { night: rpg.Night; onSit: (id: string) => boolean; onDone: () => void }) {
  const fighterOf = useFighter(), [her, setHer] = useState<string | null>(null), who = her ? fighterOf(her) : null
  return <section className="hw-rest"><h2>{who ? W.sat(who.name) : W.table}</h2>
    {who ? <><p className="hw-talk"><Face who={who} /><span><b>{who.name}</b>{W.sitting[CAST.findIndex(one => one.id === her)] ?? W.sitting[0]}</span></p><p className="hw-gave">{W.full}</p></>
      : <div className="hw-seats">{night.order.party.map(id => { const one = fighterOf(id); return <button type="button" key={id} style={{ background: GLASS[one.element].hue }} onClick={() => { if (onSit(id)) setHer(id) }}><Face who={one} />{one.name}</button> })}</div>}
    <div><button type="button" className={'hw-command' + (who ? ' hw-on' : '')} onClick={onDone}>{who ? W.up : W.notNow}</button></div></section>
}

/** What you brought back. */
function Home({ night, onDone }: { night: rpg.Night; onDone: () => void }) {
  const glass = night.panes.includes(rpg.WALL_GLASS) && !night.order.panes?.includes(rpg.WALL_GLASS), count = (kind: string) => night.moments.filter(one => one.kind === kind).length
  // Freed, she leaves you the glass from her last mask.
  const hers = night.over === 'freed' ? rpg.encounter('masks', 'gale').foes[0]!.masks!.at(-1)!.element : null
  return <section className="hw-card hw-card-won hw-homeward"><h2>{night.over === 'freed' ? W.freed : W.homeTitle}</h2>
    <ul>{night.found.map(one => <li key={one}><svg viewBox="0 0 128 128" aria-hidden="true"><path fillRule="evenodd" d={LOST_SHAPE[one]} /></svg>{W.lost[one]}</li>)}{glass && <li><i style={{ background: GLASS[rpg.WALL_GLASS].hue }} />{W.pane(GLASS[rpg.WALL_GLASS].name)}</li>}{hers && <li><i style={{ background: GLASS[hers].hue }} />{W.hers(GLASS[hers].name)}</li>}{!night.found.length && !glass && !hers && <li>{W.nothing}</li>}</ul>
    <p>{W.sum(night.clear.filter(one => !one.startsWith(HEART + ':')).length, count('full-bloom'), count('saved-her'))}</p>
    <button type="button" className="hw-command hw-on" onClick={onDone}>{W.done}</button></section>
}
