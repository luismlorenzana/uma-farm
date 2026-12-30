// One fight on a stage that's already open: it plays what the rules did, then waits for you. The rules decide everything, and the
// save has every move, so a fight you closed half-way opens just as you left it.
import * as rpg from '@farm/rules/battle'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { foeSlot, foeSubject, isPublished } from './art'
import { Cracking, Glass } from './Glass'
import { useTable } from './host'
import { Alone, Commands, FoeTag, LanternPanel, Party, TurnLine, type Pick } from './Hud'
import { Asking, Deal, Lost, Offer, Won } from './Moments'
import { reflect } from './reflect'
import { spread } from './spread'
import type { FightStage } from './stage/stage'
import { buttons, worthSaying, type Button } from './teach'
import { nothingSaid, tell, type Stamp, type Teller } from './tell'
import { GLASS } from './theme'
import { WORDS, type Idea } from './words'

const W = WORDS.fight
/** Events that aren't part of her turn: she steps back before anybody else moves. */
const THEIRS = new Set<rpg.FightEvent['is']>(['round', 'turn', 'nip', 'swing', 'blow', 'bolt', 'rise', 'open', 'doze', 'crack', 'shelter', 'mended'])
interface Pop { id: number; at: string; text: string; kind: Stamp; row: number }
interface Cut { who: string; title: string; how: 'bloom' | 'duo' | 'mask' }

export function Fight({ stage, more, onDone }: { stage: FightStage; more: boolean; onDone: (report: rpg.BattleReport) => void }) {
  const table = useTable(), { state, send, sound, cast, lines, still } = table, saved = state.fight!
  const [view, setView] = useState(saved.now), [busy, setBusy] = useState(true), [over, setOver] = useState<rpg.Fight['over']>(null)
  const [pick, setPick] = useState<Pick | null>(null), [open, setOpen] = useState(false), [asking, setAsking] = useState(false), [pops, setPops] = useState<Pop[]>([]), [line, setLine] = useState<{ who: string; text: string } | null>(null), [about, setAbout] = useState<string | null>(null)
  const [focus, setFocus] = useState<string | null>(null), [cut, setCut] = useState<Cut | null>(null)
  const layer = useRef<HTMLDivElement>(null), count = useRef(0), live = useRef(true), said = useRef(nothingSaid())
  // What had been met when this fight began decides which buttons there are, and what's met on the way is only said once.
  const before = useRef(state.met ?? []), met = useRef(new Set(state.met ?? [])), had = useRef(state.glass)
  const many = view.heroes.length > 1, hero = rpg.holder(view) ?? view.heroes.find((one) => one.health > 0) ?? view.heroes[0]!, standing = rpg.standing(view.foes)

  const pop = useCallback((at: string, text: string, kind: Stamp) => setPops((list) => {
    // Two stamps on somebody at once sit one above the other.
    const rows = list.filter((one) => one.at === at && one.kind === 'word' && kind === 'word').map((one) => one.row)
    return [...list.slice(-9), { id: ++count.current, at, text, kind, row: [0, 1, 2].find((row) => !rows.includes(row)) ?? 0 }]
  }), [])
  const speak = useCallback((who: string, text: string | undefined) => { if (text) setLine({ who, text }) }, [])
  const meet = useCallback((ideas: readonly string[]) => { const fresh = ideas.filter((idea) => !met.current.has(idea)); if (!fresh.length) return; for (const idea of fresh) met.current.add(idea); send({ type: 'rpg/met', ideas: [...fresh] }) }, [send])
  const teach = useCallback((idea: Idea, by: string, own?: string) => {
    if (met.current.has(idea)) return false
    meet([idea])
    speak(by, own ?? lines.teaches(by, idea))
    return true
  }, [meet, speak, lines])
  useEffect(() => { if (!line) return; const timer = setTimeout(() => setLine(null), Math.max(2600, line.text.length * 55)); return () => clearTimeout(timer) }, [line])
  // The latest of these, for a step that's still playing.
  const teller = useRef<Teller>(null!)
  teller.current = { lines, sound, pop, teach, speak }

  /** Once it's her turn: the moment an idea is first useful, somebody says so. */
  const settleOn = useCallback((now: rpg.Fight) => {
    const next = worthSaying(now).find(({ idea }) => !met.current.has(idea))
    if (next) teach(next.idea, next.by)
  }, [teach])

  /** Plays everything the last step did, one event at a time. */
  const show = useCallback(async (now: rpg.Fight, from: rpg.Fight) => {
    setBusy(true); setOpen(false)
    let seen = from, saver = ''
    for (const event of now.events) {
      if (!live.current) return
      // Whoever's guarding stays out in front, and so does a friend who's just stepped in.
      if (THEIRS.has(event.is)) { stage.pose(seen); await stage.settle([saver, ...seen.heroes.filter((one) => one.guards.length && one.id !== ('who' in event ? event.who : '')).map((one) => one.id)]) }
      saver = event.is === 'saved' ? event.by : ''
      const window: Cut | null = event.is === 'bloom' ? { who: event.by, title: W.fullBloom, how: 'bloom' } : event.is === 'duo' ? { who: event.who, title: W.duo, how: 'duo' } : event.is === 'mask' ? { who: event.who, title: W.mask, how: 'mask' } : null
      if (window) {
        if (event.is === 'bloom') teller.current.speak(event.by, lines.hers(event.by, 'together'))
        setCut(window); sound.play(window.how === 'duo' ? 'bloom.duo' : window.how === 'mask' ? 'mask.crack' : 'kindle'); await stage.wait(window.how === 'bloom' ? 1500 : 1150); setCut(null)
      }
      if (!live.current) return
      setFocus('at' in event && event.is === 'hit' ? event.at : 'by' in event && ['nip', 'blow', 'swing', 'bolt'].includes(event.is) ? event.by : null)
      await stage.play(event, now, () => { if (!live.current) return; seen = reflect(seen, event, now); setView(seen); tell(event, seen, said.current, teller.current) })
    }
    if (!live.current) return
    if (now.over) await stage.settle()
    else stage.pose(now)
    const talking = now.dealer ?? now.asking?.foe
    if (talking && !now.over) stage.lean(talking)
    stage.hurry = false
    setView(now)
    if (now.over === 'won') { sound.music('win'); sound.play('won'); sound.play('city.returns'); await stage.won() }
    if (now.over === 'lost') { sound.music(null); sound.play('lantern.out'); await stage.lost(); sound.play('lost') }
    if (!live.current) return
    if (!now.over) settleOn(now)
    setFocus(null); setOver(now.over); setBusy(false)
  }, [stage, sound, lines, settleOn])

  // A new fight plays its first moves. One you closed half-way is just as you left it.
  const begin = useCallback((fight: rpg.Fight, fresh: boolean) => {
    stage.hang(3.4); void stage.flood(0, 1)
    const set = (from: rpg.Fight) => stage.set(from.heroes.map((one) => ({ who: cast.fighter(one.id), hero: one })), from, cast.rival), boss = fight.foes.some((foe) => foe.masks)
    if (!fresh) {
      set(fight); setView(fight); stage.pose(fight); stage.jump(fight.heroes.length > 1 ? 'team' : 'choose')
      const talking = fight.dealer ?? fight.asking?.foe
      if (talking) stage.lean(talking)
      if (!fight.over) settleOn(fight)
      setOver(fight.over); setBusy(false); sound.music(fight.over ? null : boss ? 'boss' : 'fight', 2)
      return
    }
    const start = rpg.prepare({ ...saved.order }), places = rpg.lineUp({ ...saved.order })
    set(places); setView(places); stage.jump('wide'); sound.music(boss ? 'boss' : 'fight')
    void stage.wait(fight.heroes.length > 1 ? 900 : 420).then(() => show(start, places))
  }, [stage, cast, saved.order, show, settleOn, sound])
  useEffect(() => { live.current = true; begin(saved.now, saved.moves.length === 0); return () => { live.current = false } },
    // Only as it opens: after that, moves drive it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stage])

  // Tags, numbers and lines follow the figures, every frame, without asking React.
  useEffect(() => {
    stage.onFrame = () => { if (layer.current) follow(layer.current, stage) }
    return () => { stage.onFrame = null }
  }, [stage])
  // Each foe's own published picture, where there is one, stands in her place, and the stage leaves out its paper one (docs/foes.md,
  // "Their pictures"). Who she is doesn't change in a fight, only who's there.
  const { art, picture } = table, who = view.foes.map((one) => one.id).join()
  const published = useMemo(() => new Map(view.foes.flatMap((foe) => { const subject = art ? foeSubject(view, foe) : null; return subject && isPublished(art!(foeSlot(subject))) ? [[foe.id, subject] as const] : [] })),
    [art, who])  // eslint-disable-line react-hooks/exhaustive-deps -- who's there, not every step
  useEffect(() => { stage.unseen?.(new Set(published.keys())) }, [stage, published])

  const act = async (move: rpg.Move) => {
    if (busy) return
    const from = view, reply = send({ type: 'rpg/move', move })
    if (!reply.ok) { sound.play('turn.no'); speak(hero.id, reply.why); return }
    if (move.do === 'pass') meet(['pass']); if (move.do === 'bloom') meet(['bloom'])
    setPick(null); setAsking(false); setOpen(false); setLine(null); sound.play('turn.confirm')
    return show(reply.state.fight!.now, from)
  }
  // Rush (docs/night.md): out on the streets, an easy fight plays its own plain moves, twice as fast, until something needs you.
  // Far below your lantern it does by itself (HR24).
  const rushing = rpg.rushes(state)
  useEffect(() => {
    if (!rushing || busy || over) return
    const move = rpg.rush(view)
    if (!move) return
    const timer = setTimeout(() => { stage.hurry = true; void act(move) }, 160)
    return () => clearTimeout(timer)
  }, [rushing, busy, over, view])  // eslint-disable-line react-hooks/exhaustive-deps -- each time it's your turn again
  /** Who a command is for. One answer needs no question. */
  const aim = (how: Pick) => (how === 'guard' ? 'friend' : how === 'strike' || how === 'duo' ? 'foe' : rpg.aimOf(hero, how))
  const lanternToo = (how: Pick) => how === 'guard' || (how === 'part' && hero.part === 'guard')
  const choose = (how: Pick) => {
    if (busy) return
    setOpen(false)
    const whom = aim(how), why = rpg.whyNot(view, { do: how, at: whom === 'friend' ? hero.id : standing[0]!.id })
    if (why) { sound.play('turn.no'); speak(hero.id, why); return }
    if (whom === 'all' || (whom === 'foe' && standing.length === 1)) return void act({ do: how, at: whom === 'all' && hero.part === 'support' && how === 'part' ? hero.id : standing[0]!.id })
    setPick(pick === how ? null : how); sound.play('turn.pick')
  }
  const friend = (id: string) => void act(pick ? { do: pick, at: id } : { do: 'pass', at: id })
  const lantern = () => { if (busy) return; if (pick && lanternToo(pick)) return void act({ do: pick, at: 'lantern' }); setPick(null); setOpen(!open); sound.play('turn.pick') }
  const again = (from: 'start' | 'mask') => { const reply = send({ type: 'rpg/again', from }); if (reply.ok) { setOver(null); setBusy(true); said.current = nothingSaid(); sound.play('again'); begin(reply.state.fight!.now, !reply.state.fight!.moves.length) } }
  const leave = () => { const report = rpg.result(state.fight!.now)!; if (send({ type: 'rpg/leave' }).ok) onDone(report) }

  // Hold a finger on anything to read what it is.
  const press = useRef<{ timer: number; shown: boolean }>({ timer: 0, shown: false })
  const hold = (event: React.PointerEvent) => {
    const text = (event.target as HTMLElement).closest<HTMLElement>('[data-about]')?.dataset['about']
    press.current.shown = false; clearTimeout(press.current.timer)
    if (text) press.current.timer = window.setTimeout(() => { press.current.shown = true; setAbout(text) }, 420)
  }
  const letGo = () => { clearTimeout(press.current.timer); setAbout(null) }

  const talk = !busy && !over && (view.deal !== null || view.asking !== null), choosing = !busy && !over && !view.offer && !talk, swinging = standing.filter((foe) => foe.swinging)
  const helpers = view.again ? rpg.helpers(view).map((one) => one.id) : [], on = buttons(view, before.current, [...met.current], state.blooms ?? 0), shown = [...on].filter((one) => !['strike', 'colour', 'duo'].includes(one))
  // A button's been met once you've seen it on your turn.
  useEffect(() => { if (choosing) meet(shown.filter((one) => one !== 'ask')) }, [choosing, shown.join()])  // eslint-disable-line react-hooks/exhaustive-deps -- when what's there changes
  useEffect(() => { if (!busy && view.offer && on.has('ask') && !met.current.has('ask')) teach('ask', standing[0]!.id) }, [busy, view.offer])  // eslint-disable-line react-hooks/exhaustive-deps -- as they all fall
  // Whom to talk to: one of them, unless there's only one.
  const ask = () => { if (standing.length === 1) void act({ do: 'ask', at: standing[0]!.id }); else setAsking(true) }
  const toFoe = (choosing && pick !== null && aim(pick) === 'foe') || (asking && !busy && view.offer), toFriend = choosing && pick !== null && aim(pick) === 'friend'
  const low = !over && view.light.now <= view.light.most * 0.35, team = cut?.how === 'bloom' && many ? view.heroes.filter((one) => one.health > 0 && one.id !== cut.who).map((one) => cast.fighter(one.id)) : undefined

  return <div ref={layer} className="hw-layer hw-fight" style={{ '--hers': GLASS[rpg.colourNow(view, hero)].hue } as CSSProperties} data-still={still || undefined} data-busy={busy || undefined} data-many={many || undefined} data-pick={toFoe ? 'foe' : toFriend ? 'friend' : undefined} data-offer={(!busy && ((view.offer && !asking) || talk)) || undefined} data-low={low || undefined} data-over={over ?? undefined} data-turn={!busy && !over ? view.turn ?? undefined : undefined}
    onPointerDown={(event) => { hold(event); if (busy && !over) stage.hurry = true }} onPointerUp={letGo} onPointerCancel={letGo} onPointerLeave={letGo}
    onClickCapture={(event) => { if (press.current.shown) { event.stopPropagation(); press.current.shown = false } }}>
    {!over && !talk && <TurnLine view={view} />}
    {!over && swinging.length > 0 && <svg className="hw-arrows" aria-hidden="true"><defs><marker id="hw-tip" viewBox="0 0 10 10" refX="4" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#e0476a" /></marker></defs>{swinging.map((foe) => <path key={foe.id} data-arrow={foe.id} markerEnd="url(#hw-tip)" />)}</svg>}
    {picture && standing.flatMap((foe) => { const subject = published.get(foe.id); return subject ? [<div key={`art-${foe.id}`} data-at={foe.id} className="hw-foe-art" data-down={foe.dazzled || undefined} aria-hidden="true">{picture(foeSlot(subject))}</div>] : [] })}
    {!over && standing.map((foe) => <FoeTag key={foe.id} foe={foe} view={view} published={published.has(foe.id)} aside={(focus !== null && focus !== foe.id) || (talk && view.asking !== null && view.asking.foe !== foe.id)} target={toFoe} onTap={() => void act({ do: asking ? 'ask' : pick!, at: foe.id })} />)}
    {!over && !talk && !view.offer && swinging.length > 0 && <p className="hw-warning" role="status">{W.going}</p>}
    {pops.map((one) => <span key={one.id} data-at={one.at} className={`hw-pop hw-pop-${one.kind}`} data-row={one.row || undefined} aria-hidden="true" onAnimationEnd={() => setPops((list) => list.filter((other) => other.id !== one.id))}><b>{one.text}</b></span>)}
    {line && !over && !cut && !(view.offer && !busy) && <p data-at={line.who} data-foe={view.foes.some((foe) => foe.id === line.who) || undefined} className="hw-say" key={line.text} role="status"><span>{line.text}</span></p>}

    {!over && <LanternPanel view={view} open={open && choosing} usable={choosing && !view.lantern.used && on.has('lantern')} hint={choosing && !view.lantern.used && on.has('lantern') && many && rpg.missing(view) !== undefined && view.tint === null} target={toFriend && pick !== null && lanternToo(pick)} onToggle={lantern} onMove={(move) => void act(move)} />}
    {!over && (many ? <Party view={view} busy={busy} helpers={helpers} pick={toFriend ? 'friend' : choosing && view.again ? 'pass' : null} onTap={friend} /> : <Alone hero={view.heroes[0]!} />)}
    {!over && !asking && !talk && !view.offer && <Commands view={view} hero={hero} on={on} pick={pick} busy={busy} onPick={choose} />}
    {pick && choosing && <p className="hw-who" role="status">{W.who}</p>}
    {talk && view.deal !== null && <Deal view={view} onMove={(move) => void act(move)} />}
    {talk && view.asking && <Asking view={view} onMove={(move) => void act(move)} />}
    {!busy && view.offer && !asking && <Offer canAsk={on.has('ask')} says={line?.text} onMove={(move) => void act(move)} onAsk={ask} />}
    {!busy && view.offer && asking && <div className="hw-whom"><b>{W.whom}</b><button type="button" className="hw-command" onClick={() => setAsking(false)}><span>{W.nevermind}</span></button></div>}
    {cut && <div className={`hw-cut${cut.how === 'mask' ? ' hw-crack' : ''}`} data-cut={cut.how}>{cut.how === 'mask' ? <Cracking from={GLASS[view.foes.find((foe) => foe.id === cut.who)?.element ?? 'steel'].hue} title={cut.title} /> : <Glass who={cast.fighter(cut.who)} hues={cut.how === 'duo' ? [GLASS[hero.element].hue, '#ffc870', '#f6f3ec'] : view.heroes.map((one) => GLASS[one.element].hue)} title={cut.title} fast {...(team && { team })} />}</div>}
    {about && <p className="hw-about" role="status">{about}</p>}
    {over === 'won' && <Won view={view} won={state.glass.filter((pane) => !had.current.includes(pane))} more={more} onDone={leave} />}
    {over === 'lost' && <Lost view={saved.now} onAgain={again} />}
  </div>
}

/** Keeps everything that belongs to somebody over her, wherever the camera has gone. Tags make room for each other, and a line
 * stays inside the frame and clear of the commands. */
function follow(layer: HTMLElement, stage: FightStage) {
  const w = layer.clientWidth, h = layer.clientHeight, em = parseFloat(getComputedStyle(layer).fontSize) || 16
  const tags = [...layer.querySelectorAll<HTMLElement>('.hw-tag:not([data-aside])')], placed = new Map(spread(tags.map((one) => ({ id: one.dataset['at']!, ...stage.where(one.dataset['at']!) })), em * 5.6, em * 9).map((one) => [one.id, one.x]))
  const commands = layer.querySelector<HTMLElement>('.hw-commands'), right = commands ? commands.offsetLeft : w, first = Math.min(w, ...placed.values()) - em * 3.2
  for (const one of layer.querySelectorAll<HTMLElement>(':scope > [data-at]')) {
    const at = stage.where(one.dataset['at']!), says = one.classList.contains('hw-say'), tag = one.classList.contains('hw-tag')
    let x = tag ? placed.get(one.dataset['at']!) ?? at.x : at.x, y = at.top
    if (tag) { x = Math.max(em * 3, Math.min(x, w - em * 3)); y = Math.max(em * (one.dataset['boss'] === undefined ? 3.4 : 5.2), y) }
    if (says) {
      const span = one.firstElementChild as HTMLElement, wide = span.offsetWidth, tall = span.offsetHeight, edge = Math.max(right - em * 0.6, w * 0.6)
      // A foe's own words stand to the left of all of them, so they cover nobody's marks.
      x = Math.max(em * 0.8, one.dataset['foe'] ? Math.min(at.x - em * 3.2, first) - wide : Math.min(at.x - wide * 0.4, edge - wide)); y = Math.max(tall + em * 2.9, Math.min(y - em * 0.4, h * 0.62))
    }
    one.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; one.style.setProperty('--tall', `${Math.max(em * 3, at.y - y).toFixed(0)}px`)
  }
  for (const arrow of layer.querySelectorAll<SVGPathElement>('[data-arrow]')) {
    const a = stage.where(arrow.dataset['arrow']!), b = stage.where('lantern')
    arrow.setAttribute('d', `M${a.x - em} ${a.top + em * 0.6}Q${(a.x + b.x) / 2} ${Math.max(em * 1.6, Math.min(a.top, b.top) - em * 5)} ${b.x + em * 0.8} ${b.top - em * 0.3}`)
  }
}
export type { Button }
