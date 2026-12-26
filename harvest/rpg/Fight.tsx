import * as rpg from '@farm/rules/battle'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Cracking, Glass } from './Glass'
import { useFighter, useHost } from './host'
import { Alone, Commands, Asking, Deal, FoeTag, LanternPanel, Lost, Offer, Party, TurnLine, Won, type Pick } from './Hud'
import type { SoundName } from './sound'
import type { Arena } from './stage/arena'
import { GLASS } from './theme'
import { spread } from './spread'
import { WORDS } from './words'

const W = WORDS.fight
/** Events that aren't part of her turn: she steps back before anybody else moves. */
const THEIRS = new Set<rpg.FightEvent['is']>(['round', 'turn', 'nip', 'swing', 'blow', 'bolt', 'rise', 'open', 'doze', 'crack'])
type Kind = 'plain' | 'weak' | 'loss' | 'word' | 'good'
interface Pop { id: number; at: string; text: string; kind: Kind; row: number }
export type Says = keyof typeof WORDS.says

/** What the screen should show once one event has landed. The rules are already ahead; the picture catches up. */
function reflect(view: rpg.Fight, event: rpg.FightEvent, now: rpg.Fight): rpg.Fight {
  const foe = (id: string, change: Partial<rpg.Foe>) => ({ ...view, foes: view.foes.map(one => (one.id === id ? { ...one, ...change } : one)) })
  const hero = (id: string, change: Partial<rpg.Hero>) => ({ ...view, heroes: view.heroes.map(one => (one.id === id ? { ...one, ...change } : one)) })
  const breath = (state: rpg.Fight) => ({ ...state, heroes: state.heroes.map(one => ({ ...one, breath: now.heroes.find(other => other.id === one.id)!.breath })) })
  switch (event.is) {
    case 'round': return { ...view, round: event.n, lantern: { used: false, drawn: false } }
    case 'turn': return { ...hero(event.who, { dazzled: false, guards: [] }), turn: event.who, again: false, offer: false, tint: null, marked: event.who, chain: { count: 0, held: [event.who] } }
    case 'hit': return { ...breath(foe(event.at, { health: event.left })), tint: null }
    case 'opened': return foe(event.who, { trouble: null })
    case 'trouble': return foe(event.who, { trouble: event.trouble })
    case 'dazzled': return foe(event.who, { dazzled: true, swinging: false })
    case 'full-colour': case 'duo': return hero(event.who, { ring: 0 })
    case 'mask': return foe(event.who, { mask: event.mask, element: event.element, health: event.left, most: now.foes.find(one => one.id === event.who)!.most, dazzled: false, wary: true, trouble: null })
    case 'answered': return { ...now, turn: view.turn, foes: now.foes.map(one => ({ ...one, bolt: view.foes.find(old => old.id === one.id)!.bolt })), deal: null }
    case 'pass': return { ...breath(view), turn: event.to, marked: event.to, again: false, offer: false, tint: null, chain: now.chain }
    case 'guard': return breath(hero(event.who, { guards: event.guards }))
    case 'heal': return breath(hero(event.at, { health: event.left, dazzled: false }))
    case 'bright': return breath(hero(event.at, { bright: rpg.NUMBERS.bright.turns }))
    case 'shine': return { ...view, tint: event.pane, light: { ...view.light, now: event.left }, lantern: { ...view.lantern, used: true } }
    case 'rekindle': return { ...hero(event.who, { health: event.health, dazzled: false }), light: { ...view.light, now: event.left }, lantern: { ...view.lantern, used: true } }
    case 'draw': return { ...view, lantern: { used: true, drawn: true } }
    case 'bloom': return { ...view, offer: false, foes: view.foes.map(one => ({ ...one, health: event.left[one.id] ?? one.health, dazzled: false, trouble: null })) }
    case 'rise': return foe(event.who, { dazzled: false, trouble: null, wary: !event.bare })
    case 'flourish': return breath(view)
    case 'warm': return { ...breath(view), heroes: breath(view).heroes.map(one => ({ ...one, health: event.left[one.id] ?? one.health, dazzled: one.dazzled && now.heroes.find(other => other.id === one.id)!.dazzled })) }
    case 'asked': return { ...view, offer: false }
    case 'spoke': return { ...view, asking: null }
    case 'thanks': return { ...view, asking: null, panes: now.panes, light: { ...view.light, now: event.left } }
    case 'open': return foe(event.who, { wary: false })
    case 'doze': return foe(event.who, { trouble: null })
    case 'crack': return foe(event.who, { health: event.left })
    case 'swing': return foe(event.by, { swinging: true })
    case 'floored': return hero(event.who, { dazzled: true, guards: [] })
    case 'guttered': return hero(event.who, { health: 0, dazzled: false, guards: [] })
    case 'dark': return { ...view, light: { ...view.light, now: event.left } }
    case 'blow': case 'nip': case 'bolt': {
      const next = event.is === 'blow' ? foe(event.by, { swinging: false }) : event.is === 'bolt' ? foe(event.by, { bolt: false }) : view
      return event.on === 'lantern' ? { ...next, light: { ...next.light, now: event.left } } : { ...next, heroes: next.heroes.map(one => (one.id === event.on ? { ...one, health: event.left } : one)) }
    }
    default: return view
  }
}

/** One fight on a stage that's already open. `known` is what's been said tonight, so nobody explains the same thing twice. */
export function Fight({ arena, onDone, known }: { arena: Arena; onDone: (report: rpg.BattleReport) => void; known?: Set<Says> }) {
  const { state, send, sound } = useHost(), fighterOf = useFighter(), saved = state.fight!
  const [view, setView] = useState(saved.now), [busy, setBusy] = useState(true), [over, setOver] = useState<rpg.Fight['over']>(null)
  const [pick, setPick] = useState<Pick | null>(null), [open, setOpen] = useState(false), [asking, setAsking] = useState(false), [pops, setPops] = useState<Pop[]>([]), [line, setLine] = useState<{ who: string; text: string } | null>(null), [about, setAbout] = useState<string | null>(null)
  const [focus, setFocus] = useState<string | null>(null), [cut, setCut] = useState<{ who: string; title: string; mask?: true } | null>(null)
  const layer = useRef<HTMLDivElement>(null), said = useRef(known ?? new Set<Says>()), chain = useRef(0), count = useRef(0), stepped = useRef<string | null>(null), live = useRef(true)
  const many = view.heroes.length > 1, lead = view.heroes[0]!.id, hero = rpg.holder(view) ?? view.heroes.find(one => one.health > 0) ?? view.heroes[0]!, who = fighterOf(hero.id), standing = rpg.standing(view.foes)

  const pop = useCallback((at: string, text: string, kind: Kind) => setPops(list => {
    // Two stamps at once sit one above the other.
    const rows = list.filter(one => one.kind === 'word' && kind === 'word').map(one => one.row)
    return [...list.slice(-9), { id: ++count.current, at, text, kind, row: rows.includes(0) ? (rows.includes(1) ? 0 : 1) : 0 }]
  }), [])
  const say = useCallback((key: Says, speaker: string) => { if (said.current.has(key)) return; said.current.add(key); setLine({ who: speaker, text: WORDS.says[key] }) }, [])
  useEffect(() => { if (!line) return; const timer = setTimeout(() => setLine(null), 2800); return () => clearTimeout(timer) }, [line])

  /** Says and sounds one event, at the moment it lands. */
  const tell = useCallback((event: rpg.FightEvent, seen: rpg.Fight) => {
    const hear = (name: SoundName) => sound.play(name), many = seen.heroes.length > 1, holder = seen.turn ?? seen.heroes[0]!.id
    switch (event.is) {
      case 'turn': chain.current = 0; sound.layers(2); hear('turn.hers'); if (seen.round === 1) { const opening = ({ masks: 'herald', five: 'five', first: 'first' } as const)[seen.encounter]; if (opening) say(opening, event.who) }; if (seen.light.now <= seen.light.most * 0.4) say('low', event.who); break
      case 'hit':
        if (event.how === 'colour' || event.how === 'part') hear('cast')
        hear(event.weak ? 'hit.weak' : event.element ? 'hit.dull' : 'hit.blade'); pop(event.at, String(event.amount), event.weak ? 'weak' : 'plain')
        if (event.weak && seen.foes.find(foe => foe.id === event.at)?.wary) say('wary', event.by)
        break
      case 'opened': hear('opening'); pop(event.who, W.opened, 'word'); break
      case 'trouble': hear('trouble'); break
      case 'dazzled': chain.current++; hear(`dazzle.${Math.min(5, chain.current)}` as SoundName); sound.layers(Math.min(4, 2 + chain.current)); pop(event.who, W.dazzled, 'word'); if (event.stopped) pop('lantern', W.stopped, 'word'); break
      case 'full-colour': pop(event.who, W.inColour, 'word'); say('ring', event.who); break
      case 'saved': stepped.current = event.by; pop(event.by, W.saved, 'word'); break
      case 'answered': {
        const her = seen.foes[0]!.id; setLine({ who: her, text: WORDS.answers[event.how] })
        if (event.how === 'know') pop(her, W.caught, 'word')
        else if (event.how === 'take') for (const one of event.mask === 1 ? ['lantern'] : rpg.standing(seen.heroes).map(one => one.id)) pop(one, '+', 'good')
        break
      }
      case 'flourish': pop(event.whom ?? event.who, WORDS.flourish[event.which].pop, 'word'); break
      case 'warm': hear('heal'); for (const one of rpg.standing(seen.heroes)) pop(one.id, '+', 'good'); break
      case 'spoke': pop(event.who, W.moods[event.mood], event.well ? 'word' : 'loss'); if (!event.well) setLine({ who: event.who, text: WORDS.ask[event.mood].badly }); break
      case 'thanks': if (event.pick === 'light') pop('lantern', '+' + rpg.NUMBERS.ask.light, 'good'); break
      case 'mask': pop(event.who, String(event.amount), 'weak'); break
      case 'again': hear('kindle'); if (!many) { pop(event.who, W.again, 'word'); say('again', event.who) } break
      case 'pass': hear('pass'); sound.layers(Math.min(4, 2 + event.count)); pop(event.to, `${W.chain} +${Math.round(event.count * rpg.NUMBERS.pass.step * 100)}%`, 'word'); break
      case 'shine': hear('lantern.shine'); break
      case 'rekindle': hear('lantern.rekindle'); break
      case 'draw': hear('lantern.draw-in'); break
      case 'guard': hear('guard.up'); break
      case 'heal': hear('heal'); pop(event.at, '+' + event.amount, 'good'); break
      case 'bright': hear('lift'); break
      case 'offer': hear('bloom.ready'); sound.layers(0); break
      case 'bloom': hear('bloom.full'); sound.layers(4); for (const foe of seen.foes) if (seen.foes.length && event.left[foe.id] !== undefined) pop(foe.id, String(event.amount), 'weak'); break
      case 'rise': hear('foe.shut'); break
      case 'swing': hear('foe.windup'); say('swing', holder); break
      case 'blow': case 'nip': case 'bolt': {
        const lantern = event.on === 'lantern', guarded = event.is === 'blow' ? !lantern : event.on !== event.at
        hear(event.is === 'blow' ? 'foe.blow' : 'foe.small'); hear(guarded ? 'guard.hit' : lantern ? 'lantern.hit' : 'hurt'); pop(event.on, '−' + event.amount, 'loss'); if (guarded && stepped.current !== event.on) pop(event.on, W.covered, 'word'); stepped.current = null
        if (event.is === 'blow' && lantern) say('blow', holder)
        if (event.is === 'bolt' && !guarded) say('bolt', event.on)
        break
      }
      case 'floored': hear('hurt.dazzled'); pop(event.who, W.floored, 'word'); say('floored', event.who); break
      case 'crack': hear('hit.dull'); pop(event.who, '−' + event.amount, 'plain'); break
      case 'dark': hear('lantern.hit'); pop('lantern', W.dark, 'word'); break
      case 'home': hear('foe.home'); break
      case 'guttered': hear('guttered'); if (many) say('guttered', seen.heroes.find(one => one.health > 0 && one.id !== event.who)?.id ?? event.who); break
    }
  }, [pop, say, sound])

  /** Plays everything the last step did, one event at a time. */
  const show = useCallback(async (now: rpg.Fight, from: rpg.Fight) => {
    setBusy(true); setOpen(false)
    let seen = from, saver = ''
    for (const event of now.events) {
      if (!live.current) return
      // Whoever's guarding stays out in front, and so does a friend who's just stepped in.
      if (THEIRS.has(event.is)) { arena.pose(seen.foes); await arena.settle([saver, ...seen.heroes.filter(one => one.guards.length && one.id !== ('who' in event ? event.who : '')).map(one => one.id)]) }
      saver = event.is === 'saved' ? event.by : ''
      const window = event.is === 'bloom' ? { who: event.by, title: W.fullBloom } : event.is === 'duo' ? { who: event.who, title: W.duo } : event.is === 'mask' ? { who: now.heroes[0]!.id, title: W.mask, mask: true as const } : null
      if (window) { setCut(window); sound.play('kindle'); await arena.wait(1050); setCut(null) }
      if (!live.current) return
      setFocus('at' in event && event.is === 'hit' ? event.at : 'by' in event && ['nip', 'blow', 'swing', 'bolt'].includes(event.is) ? event.by : null)
      await arena.play(event, () => { if (!live.current) return; seen = reflect(seen, event, now); setView(seen); tell(event, seen) })
    }
    if (!live.current) return
    if (now.over) await arena.settle()
    else arena.pose(now.foes)
    const talking = now.deal !== null ? now.foes[0]!.id : now.asking?.foe
    if (talking && !now.over) arena.lean(talking)
    arena.hurry = false
    setView(now)
    if (now.over === 'won') { sound.music('music.win'); sound.layers(2); sound.play('won'); sound.play('city.returns'); await arena.won() }
    if (now.over === 'lost') { sound.music(null); sound.play('lantern.out'); await arena.lost(); sound.play('lost') }
    if (!live.current) return
    // The moment an idea is first useful, somebody says so.
    const friend = now.again && rpg.helpers(now)[0]
    if (friend && !now.offer && !now.asking) say('pass', friend.id)
    else if (now.turn && now.heroes.length > 1 && !now.offer && !now.asking && rpg.missing(now)) say('glass', now.turn)
    setFocus(null); setOver(now.over); setBusy(false)
  }, [arena, say, sound, tell])

  // Opening: a new fight plays its first moves; one you closed half-way is just as you left it.
  const begin = useCallback((fight: rpg.Fight, fresh: boolean) => {
    arena.hang(); arena.shine(3.4); void arena.flood(0, 1)
    const set = (from: rpg.Fight) => arena.set(from.heroes.map(one => ({ who: fighterOf(one.id), hero: one })), from.foes, false), shot = fight.heroes.length > 1 ? 'team' : 'choose'
    if (!fresh) { set(fight); setView(fight); arena.jump(shot); { const talking = fight.deal !== null ? fight.foes[0]!.id : fight.asking?.foe; if (talking) arena.lean(talking) } setOver(fight.over); setBusy(false); sound.music(fight.over ? null : 'music.fight'); return }
    const start = rpg.prepare(saved.order), places = rpg.lineUp(saved.order)
    const before: rpg.Fight = { ...start, light: places.light, turn: null, heroes: places.heroes, foes: start.foes.map(one => ({ ...one, swinging: false })) }
    set(before); setView(before); arena.jump('wide'); sound.music('music.fight'); sound.layers(1)
    void arena.wait(fight.heroes.length > 1 ? 900 : 420).then(() => show(start, before))
  }, [arena, fighterOf, saved.order, show, sound])
  useEffect(() => { live.current = true; begin(saved.now, saved.moves.length === 0); return () => { live.current = false } },
    // Only when it opens: after that, moves drive it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [arena])

  // Tags, numbers and the arrow follow the figures, every frame, without asking React.
  useEffect(() => {
    arena.onFrame = () => {
      // Tags make room for each other; numbers and lines stay on whoever they belong to.
      const placed = new Map(spread([...layer.current?.querySelectorAll<HTMLElement>('.hw-tag:not([data-aside])') ?? []].map(one => ({ id: one.dataset['at']!, ...arena.where(one.dataset['at']!) }))).map(one => [one.id, one.x]))
      for (const one of layer.current?.querySelectorAll<HTMLElement>('[data-at]') ?? []) { const at = arena.where(one.dataset['at']!); if (one.classList.contains('hw-tag')) at.x = placed.get(one.dataset['at']!) ?? at.x
        const wide = one.className === 'hw-say' ? (one.firstElementChild as HTMLElement).offsetWidth : 0, x = !wide ? at.x : one.dataset['foe'] ? at.x - wide - 34 : Math.max(12, Math.min(at.x - (arena.many ? 110 : 60), layer.current!.clientWidth - 12 - wide))
        one.style.translate = `${x.toFixed(1)}px ${(at.top + (one.dataset['foe'] ? 66 : 0)).toFixed(1)}px`; one.style.setProperty('--tall', `${(at.y - at.top).toFixed(0)}px`) }
      const arrow = layer.current?.querySelector<SVGPathElement>('[data-arrow]')
      if (arrow) { const a = arena.where(arrow.dataset['arrow']!), b = arena.where('lantern'); arrow.setAttribute('d', `M${a.x - 20} ${a.top + 10}Q${(a.x + b.x) / 2} ${Math.max(26, Math.min(a.top, b.top) - 78)} ${b.x + 12} ${b.top - 4}`) }
    }
    return () => { arena.onFrame = null }
  }, [arena])

  const act = async (move: rpg.Move) => {
    if (busy) return
    const before = view, reply = send({ type: 'rpg/move', move })
    if (!reply.ok) { sound.play('turn.no'); setLine({ who: hero.id, text: reply.why }); return }
    setPick(null); setAsking(false); setOpen(false); setLine(null); sound.play('turn.confirm')
    return show(reply.state.fight!.now, before)
  }
  /** Who a command can go to. One answer needs no question. */
  const forFriend = (how: Pick) => how === 'guard' || (how === 'part' && rpg.helps(hero.part))
  const choose = (how: Pick) => {
    if (busy) return
    setOpen(false)
    const why = rpg.whyNot(view, { do: how, at: forFriend(how) ? hero.id : standing[0]!.id })
    if (why) { sound.play('turn.no'); setLine({ who: hero.id, text: why }); return }
    // Her part's skill can be for everybody at once.
    if (how === 'part' && rpg.forAll(hero)) return void act({ do: 'part', at: hero.id })
    if (!forFriend(how) && (standing.length === 1 || (how === 'colour' && hero.style === 'spell'))) return void act({ do: how, at: standing[0]!.id })
    setPick(pick === how ? null : how); sound.play('turn.pick')
  }
  const friend = (id: string) => void act(pick ? { do: pick, at: id } : { do: 'pass', at: id })
  const lantern = () => { if (busy) return; if (pick && forFriend(pick) && (pick === 'guard' || hero.part === 'shield')) return void act({ do: pick, at: 'lantern' }); setPick(null); setOpen(!open); sound.play('turn.pick') }
  const again = (from: 'start' | 'mask') => { const reply = send({ type: 'rpg/again', from }); if (reply.ok) { setOver(null); setBusy(true); chain.current = 0; sound.play('again'); begin(reply.state.fight!.now, !reply.state.fight!.moves.length) } }
  const leave = () => { const report = rpg.result(saved.now)!; send({ type: 'rpg/leave' }); onDone(report) }

  // Hold a finger on anything to hear what it is.
  const press = useRef<{ timer: number; shown: boolean }>({ timer: 0, shown: false })
  const hold = (event: React.PointerEvent) => {
    const text = (event.target as HTMLElement).closest<HTMLElement>('[data-about]')?.dataset['about']
    press.current.shown = false; clearTimeout(press.current.timer)
    if (text) press.current.timer = window.setTimeout(() => { press.current.shown = true; setAbout(text) }, 420)
  }
  const letGo = () => { clearTimeout(press.current.timer); setAbout(null) }
  const swinging = standing.find(foe => foe.swinging), helpers = view.again ? rpg.helpers(view).map(one => one.id) : [], talk = !busy && !over && (view.deal !== null || view.asking !== null), choosing = !busy && !over && !view.offer && !talk
  // Whom to talk to: one of them, unless there's only one.
  const ask = () => { if (standing.length === 1) void act({ do: 'ask', at: standing[0]!.id }); else setAsking(true) }
  const toFoe = (choosing && pick !== null && !forFriend(pick)) || (asking && !busy && view.offer), toFriend = choosing && pick !== null && forFriend(pick)

  return <div ref={layer} className="hw-layer hw-fight" style={{ '--hers': GLASS[hero.element].hue } as CSSProperties} data-busy={busy || undefined} data-many={many || undefined} data-pick={toFoe ? 'foe' : toFriend ? 'friend' : undefined} data-offer={(!busy && ((view.offer && !asking) || talk)) || undefined} data-low={(!over && view.light.now <= view.light.most * 0.3) || undefined}
    onPointerDown={event => { hold(event); if (busy && !over) arena.hurry = true }} onPointerUp={letGo} onPointerCancel={letGo} onPointerLeave={letGo}
    onClickCapture={event => { if (press.current.shown) { event.stopPropagation(); press.current.shown = false } }}>
    {swinging && !over && <svg className="hw-arrow" aria-hidden="true"><defs><marker id="hw-tip" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c2255a" /></marker></defs><path data-arrow={swinging.id} markerEnd="url(#hw-tip)" /></svg>}
    {!over && <TurnLine view={view} />}
    {standing.map(foe => <FoeTag key={foe.id} foe={foe} view={view} aside={(focus !== null && focus !== foe.id) || (talk && view.asking !== null && view.asking.foe !== foe.id)} target={toFoe} onTap={() => void act({ do: asking ? 'ask' : pick!, at: foe.id })} />)}
    {swinging && !over && <p className="hw-warning">{W.goingFor}</p>}
    {pops.map(one => <span key={one.id} data-at={one.at} className={'hw-pop hw-pop-' + one.kind} data-row={one.row || undefined} onAnimationEnd={() => setPops(list => list.filter(other => other.id !== one.id))}><b>{one.text}</b></span>)}
    {line && !over && <p data-at={line.who} data-foe={view.foes.some(foe => foe.id === line.who) || undefined} className="hw-say" key={line.text}><span>{line.text}</span></p>}

    {!over && <LanternPanel view={view} open={open && choosing} usable={choosing && !view.lantern.used} hint={choosing && !view.lantern.used && many && rpg.missing(view) !== undefined && view.tint === null} target={toFriend && (pick === 'guard' || hero.part === 'shield')} onToggle={lantern} onMove={move => void act(move)} />}
    {!over && (many ? <Party view={view} busy={busy} helpers={helpers} pick={toFriend ? 'friend' : choosing && view.again ? 'pass' : null} onTap={friend} /> : <Alone hero={view.heroes.find(one => one.id === lead)!} who={who} />)}
    {!over && !asking && <Commands view={view} hero={hero} who={who} pick={pick} busy={busy || view.offer || talk} onPick={choose} />}
    {!busy && view.deal !== null && <Deal view={view} onMove={move => void act(move)} />}
    {!busy && view.asking && <Asking view={view} onMove={move => void act(move)} />}
    {!busy && view.offer && !asking && <Offer view={view} onMove={move => void act(move)} onAsk={ask} />}
    {!busy && view.offer && asking && <div className="hw-whom"><b>{W.whom}</b><button type="button" className="hw-command" onClick={() => setAsking(false)}>{W.nevermind}</button></div>}
    {cut && <div className={'hw-cut' + (cut.mask ? ' hw-crack' : '')}>{cut.mask ? <Cracking from={GLASS[view.foes[0]!.element].hue} title={cut.title} /> : <Glass who={fighterOf(cut.who)} hues={cut.title === W.duo ? [GLASS[hero.element].hue, '#ffc870', '#f6f3ec'] : view.heroes.map(one => GLASS[one.element].hue)} title={cut.title} fast {...(cut.title === W.fullBloom && many && { team: view.heroes.filter(one => one.health > 0 && one.id !== cut.who).map(one => fighterOf(one.id)) })} />}</div>}
    {about && <p className="hw-about" role="status">{about}</p>}
    {over === 'won' && <Won view={view} onDone={leave} />}
    {over === 'lost' && <Lost view={saved.now} onAgain={again} {...(state.night && { onLamp: leave })} />}
  </div>
}
