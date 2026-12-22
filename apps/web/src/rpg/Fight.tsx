import { rpg } from '@farm/domain'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { fighterOf } from './cast'
import { useHost } from './host'
import { Half, Mark, Said } from './parts'
import type { SoundName } from './sound'
import type { Arena } from './stage/arena'
import { GLASS } from './theme'
import { WORDS } from './words'

const W = WORDS.fight
const THEIRS = new Set<rpg.FightEvent['is']>(['round', 'nip', 'swing', 'blow', 'rise', 'open'])
type Kind = 'plain' | 'weak' | 'dull' | 'loss' | 'word'
interface Pop { id: number; at: string; text: string; kind: Kind }

/** What the screen should show once one event has landed. The rules are already ahead; the picture catches up. */
function reflect(view: rpg.Fight, event: rpg.FightEvent, now: rpg.Fight): rpg.Fight {
  const foe = (id: string, change: Partial<rpg.Foe>) => ({ ...view, foes: view.foes.map(one => (one.id === id ? { ...one, ...change } : one)) })
  switch (event.is) {
    case 'hit': return { ...foe(event.at, { health: event.left }), heroes: view.heroes.map(one => ({ ...one, breath: now.heroes.find(hero => hero.id === one.id)!.breath })) }
    case 'dazzled': return foe(event.who, { dazzled: true, swinging: false })
    case 'rise': return foe(event.who, { dazzled: false, wary: true })
    case 'open': return foe(event.who, { wary: false })
    case 'swing': return foe(event.by, { swinging: true })
    case 'blow': return { ...foe(event.by, { swinging: false }), light: { ...view.light, now: event.left } }
    case 'nip': return event.at === 'lantern' ? { ...view, light: { ...view.light, now: event.left } } : { ...view, heroes: view.heroes.map(one => (one.id === event.at ? { ...one, health: event.left } : one)) }
    default: return view
  }
}

export function Fight({ arena, onDone }: { arena: Arena; onDone: (report: rpg.BattleReport) => void }) {
  const host = useHost(), { sound, send } = host, saved = host.state.fight!
  const [view, setView] = useState(saved.now), [busy, setBusy] = useState(true), [over, setOver] = useState<rpg.Fight['over']>(null)
  const [pick, setPick] = useState<rpg.Move['do'] | null>(null), [pops, setPops] = useState<Pop[]>([]), [line, setLine] = useState<string | null>(null), [about, setAbout] = useState<string | null>(null), [focus, setFocus] = useState<string | null>(null)
  const layer = useRef<HTMLDivElement>(null), said = useRef(new Set<string>()), chain = useRef(0), count = useRef(0), live = useRef(true)
  const hero = view.heroes[0]!, who = fighterOf(hero.id), standing = view.foes.filter(foe => foe.health > 0)

  const pop = useCallback((at: string, text: string, kind: Kind) => setPops(list => [...list.slice(-5), { id: ++count.current, at, text, kind }]), [])
  const say = useCallback((key: keyof typeof WORDS.says) => { if (said.current.has(key)) return; said.current.add(key); setLine(WORDS.says[key]) }, [])
  useEffect(() => { if (!line) return; const timer = setTimeout(() => setLine(null), 2600); return () => clearTimeout(timer) }, [line])

  /** Plays everything the last step did, one event at a time. */
  const show = useCallback(async (now: rpg.Fight, from: rpg.Fight) => {
    setBusy(true)
    let seen = from, back = false
    for (const event of now.events) {
      if (!live.current) return
      // Her turn's over: she steps back before anybody else moves.
      if (!back && THEIRS.has(event.is)) { back = true; await arena.settle() }
      setFocus('at' in event ? event.at : 'by' in event ? event.by : 'who' in event ? event.who : null)
      await arena.play(event, () => {
        if (!live.current) return
        seen = reflect(seen, event, now); setView(seen)
        const hear = (name: SoundName) => sound.play(name)
        switch (event.is) {
          case 'turn': chain.current = 0; sound.layers(2); hear('turn.hers'); if (now.round === 1) say('first'); if (seen.light.now <= seen.light.most * 0.4) say('low'); break
          case 'hit':
            if (event.how === 'colour') hear('cast')
            hear(event.weak ? 'hit.weak' : event.how === 'colour' ? 'hit.dull' : 'hit.blade'); pop(event.at, String(event.amount), event.weak ? 'weak' : 'plain')
            if (event.weak && seen.foes.find(foe => foe.id === event.at)?.wary) say('wary')
            break
          case 'dazzled': chain.current++; hear(`dazzle.${Math.min(5, chain.current)}` as SoundName); sound.layers(Math.min(4, 2 + chain.current)); pop(event.who, W.dazzled, 'word'); if (event.stopped) pop('lantern', W.stopped, 'word'); break
          case 'again': hear('kindle'); pop('hero', W.again, 'word'); say('again'); break
          case 'rise': hear('foe.shut'); break
          case 'swing': hear('foe.windup'); say('swing'); break
          case 'blow': hear('foe.blow'); hear('lantern.hit'); pop('lantern', '−' + event.amount, 'loss'); say('blow'); break
          case 'nip': hear('foe.small'); hear(event.at === 'lantern' ? 'lantern.hit' : 'hurt'); pop(event.at === 'lantern' ? 'lantern' : 'hero', '−' + event.amount, 'loss'); break
          case 'home': hear('foe.home'); break
          case 'guttered': hear('guttered'); break
        }
      })
    }
    if (!live.current) return
    if (now.over) await arena.settle()
    arena.hurry = false
    setView(now)
    if (now.over === 'won') { sound.music('music.win'); sound.layers(2); sound.play('won'); sound.play('city.returns'); await arena.won() }
    if (now.over === 'lost') { sound.music(null); sound.play('lantern.out'); await arena.lost(); sound.play('lost') }
    if (!live.current) return
    setFocus(null); setOver(now.over); setBusy(false)
  }, [arena, pop, say, sound])

  // Opening: a new fight plays its first moves; one you closed half-way is just as you left it.
  const begin = useCallback((fight: rpg.Fight, fresh: boolean) => {
    arena.hang(); arena.shine(3.4); void arena.flood(0, 1)
    if (!fresh) { arena.set(who, fight.foes, false); setView(fight); arena.jump('choose'); setOver(fight.over); setBusy(false); sound.music(fight.over ? null : 'music.fight'); return }
    const start = rpg.prepare(saved.order)
    const before: rpg.Fight = { ...start, light: { ...start.light, now: start.light.most }, heroes: start.heroes.map(one => ({ ...one, health: one.most.health })) }
    arena.set(who, before.foes, false); setView(before); arena.jump('wide'); sound.music('music.fight'); sound.layers(1)
    void arena.wait(420).then(() => show(start, before))
  }, [arena, saved.order, show, sound, who])
  useEffect(() => { live.current = true; begin(saved.now, saved.moves.length === 0); return () => { live.current = false } },
    // Only when it opens: after that, moves drive it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [arena])

  // Tags, numbers and the arrow follow the figures, every frame, without asking React.
  useEffect(() => {
    arena.onFrame = () => {
      for (const one of layer.current?.querySelectorAll<HTMLElement>('[data-at]') ?? []) { const at = arena.where(one.dataset['at']!); one.style.translate = `${at.x.toFixed(1)}px ${at.top.toFixed(1)}px`; one.style.setProperty('--tall', `${(at.y - at.top).toFixed(0)}px`) }
      const arrow = layer.current?.querySelector<SVGPathElement>('[data-arrow]')
      if (arrow) { const a = arena.where(arrow.dataset['arrow']!), b = arena.where('lantern'); arrow.setAttribute('d', `M${a.x - 20} ${a.top + 10}Q${(a.x + b.x) / 2} ${Math.max(26, Math.min(a.top, b.top) - 78)} ${b.x + 12} ${b.top - 4}`) }
    }
    return () => { arena.onFrame = null }
  }, [arena])

  const act = async (move: rpg.Move) => {
    if (busy) return
    const before = view, reply = send({ type: 'rpg/move', move })
    if (!reply.ok) { sound.play('turn.no'); setLine(reply.why); return }
    setPick(null); setLine(null); sound.play('turn.confirm')
    return show(reply.state.fight!.now, before)
  }
  const choose = (how: rpg.Move['do']) => {
    if (busy) return
    if (how === 'colour' && hero.breath < rpg.NUMBERS.colourCost) { sound.play('turn.no'); setLine('Out of Breath. A Strike gets some back.'); return }
    // With one foe left there's nobody to choose, so one tap is enough.
    if (standing.length === 1) return void act({ do: how, at: standing[0]!.id })
    setPick(pick === how ? null : how); sound.play('turn.pick')
  }
  const again = () => { const reply = send({ type: 'rpg/again' }); if (reply.ok) { setOver(null); setBusy(true); chain.current = 0; sound.play('again'); begin(reply.state.fight!.now, true) } }
  const leave = () => { const report = rpg.result(saved.now)!; send({ type: 'rpg/leave' }); onDone(report) }

  // Hold a finger on anything to hear what it is.
  const press = useRef<{ timer: number; shown: boolean }>({ timer: 0, shown: false })
  const hold = (event: React.PointerEvent) => {
    const text = (event.target as HTMLElement).closest<HTMLElement>('[data-about]')?.dataset['about']
    press.current.shown = false; clearTimeout(press.current.timer)
    if (text) press.current.timer = window.setTimeout(() => { press.current.shown = true; setAbout(text) }, 420)
  }
  const letGo = () => { clearTimeout(press.current.timer); setAbout(null) }
  const colour = GLASS[hero.element], swinging = standing.find(foe => foe.swinging), low = view.light.now <= view.light.most * 0.4

  return <div ref={layer} className="hw-layer hw-fight" style={{ '--hers': colour.hue } as CSSProperties} data-busy={busy || undefined} data-pick={pick ?? undefined}
    onPointerDown={event => { hold(event); if (busy && !over) arena.hurry = true }} onPointerUp={letGo} onPointerCancel={letGo} onPointerLeave={letGo}
    onClickCapture={event => { if (press.current.shown) { event.stopPropagation(); press.current.shown = false } }}>
    {swinging && !over && <svg className="hw-arrow" aria-hidden="true"><defs><marker id="hw-tip" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c2255a" /></marker></defs><path data-arrow={swinging.id} markerEnd="url(#hw-tip)" /></svg>}

    <ol className="hw-line" data-about={WORDS.about.line} aria-label={W.next}>{!over && rpg.nextUp(view, 6).map((id, i) => {
      const foe = view.foes.find(one => one.id === id)
      return <li key={i} data-foe={foe ? '' : undefined} data-down={foe?.dazzled || undefined} style={{ '--hue': GLASS[(foe ?? hero).element].hue } as CSSProperties}>{foe ? <Thing thing={foe.thing} /> : <Mark element={hero.element} />}<span className="hw-sr">{foe ? WORDS.thing[foe.thing] : who.name}</span></li>
    })}</ol>

    {standing.map(foe => <div key={foe.id} data-at={foe.id} className="hw-tag" data-shut={foe.wary || undefined} data-down={foe.dazzled || undefined} data-swing={foe.swinging || undefined} data-aside={(focus !== null && focus !== foe.id) || undefined}>
      <button type="button" disabled={busy || !pick} onClick={() => void act({ do: pick!, at: foe.id })} data-about={foe.wary ? WORDS.about.shut : WORDS.about.foe(GLASS[foe.element].name)} aria-label={`${WORDS.thing[foe.thing]}, ${GLASS[foe.element].name}, ${foe.health} of ${foe.most}${foe.dazzled ? ', ' + W.dazzled : ''}${foe.swinging ? ', ' + W.goingFor : ''}`}>
        <Half element={foe.element} side="right" shut={foe.wary} /><meter value={foe.health} max={foe.most} />
      </button>
    </div>)}
    {swinging && !over && <p className="hw-warning"><Said text={W.goingFor} /></p>}
    {pops.map(one => <span key={one.id} data-at={one.at} className={'hw-pop hw-pop-' + one.kind} onAnimationEnd={event => { if (event.target === event.currentTarget.firstChild) setPops(list => list.filter(other => other.id !== one.id)) }}><b>{one.text}</b></span>)}
    {line && !over && <p data-at="hero" className="hw-say" key={line}><span>{line}</span></p>}

    {!over && <div className="hw-lantern" data-low={low || undefined} data-about={WORDS.about.light}><Lantern /><b>{view.light.now}</b><meter aria-label={W.light} value={view.light.now} max={view.light.most} /></div>}
    {!over && <div className="hw-her" data-about={WORDS.about.her}><Mark element={hero.element} /><b>{who.name}</b><meter aria-label="Health" value={hero.health} max={hero.most.health} /><meter className="hw-breath" aria-label={W.breath} value={hero.breath} max={hero.most.breath} /></div>}
    {!over && <div className="hw-commands" aria-label="Commands">
      <button type="button" className="hw-command hw-colour" aria-pressed={pick === 'colour'} disabled={busy} data-spent={hero.breath < rpg.NUMBERS.colourCost || undefined} onClick={() => choose('colour')} data-about={WORDS.about.colour(colour.name, rpg.NUMBERS.colourCost)}><Half element={hero.element} side="left" /><span>{who.skill}</span><small>{rpg.NUMBERS.colourCost}</small></button>
      <button type="button" className="hw-command" aria-pressed={pick === 'strike'} disabled={busy} onClick={() => choose('strike')} data-about={WORDS.about.strike}><span>{W.strike}</span><small>+{rpg.NUMBERS.strikeBreath}</small></button>
      {pick && <p className="hw-who">{W.chooseFoe}</p>}
    </div>}
    {about && <p className="hw-about" role="status">{about}</p>}

    {over === 'won' && <section className="hw-card hw-card-won"><h2>{WORDS.won.title}</h2><p><Mark element={view.foes[0]!.element} /> {WORDS.won.pane(GLASS[view.foes[0]!.element].name)}</p><button type="button" className="hw-command hw-on" onClick={leave}>{WORDS.won.button}</button></section>}
    {over === 'lost' && <section className="hw-card hw-card-lost"><h2>{WORDS.lost.out}</h2><p>“<Said text={WORDS.lost.hint[rpg.whatHappened(saved.now)]} />”</p><button type="button" className="hw-command hw-on" onClick={again}>{WORDS.lost.button}</button></section>}
  </div>
}
const Thing = ({ thing }: { thing: rpg.FoeSpec['thing'] }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d={thing === 'umbrella' ? 'M12 1C6 2 2 6 2 12c2-2 4-2 5 0 1-2 3-2 4 0v7a1.5 1.5 0 0 1-3 0H6a3.5 3.5 0 0 0 7 0v-7c1-2 3-2 4 0 1-2 3-2 5 0 0-6-4-10-10-11z' : 'M8 2h8v4h5v15H3V6h5zm2 2v2h4V4zM3 12l3 2 3-2 3 2 3-2 3 2 3-2v3l-3 2-3-2-3 2-3-2-3 2-3-2z'} fillRule="evenodd" /></svg>
const Lantern = () => <svg viewBox="0 0 80 96" aria-hidden="true"><path d="M28 3h24v9H28zM31 85h18v8H31z" fill="#17161a" /><path d="M24 11h32q16 15 16 37T56 86H24Q8 70 8 48t16-37z" fill="#ffd98f" stroke="#17161a" strokeWidth="4" /><path d="M10 33h60M10 64h60M26 12v74M54 12v74" stroke="#17161a" strokeWidth="3" /></svg>
