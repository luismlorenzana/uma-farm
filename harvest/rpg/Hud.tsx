// The fight's pieces of interface. They only show what they're given; Fight.tsx decides what happens.
import * as rpg from '@farm/rules/battle'
import { useEffect, useRef, type CSSProperties } from 'react'
import { drawHeroine, POSES } from './art/paper'
import type { Fighter } from './cast'
import { useFighter } from './host'
import { Half, Mark, Said } from './parts'
import { GLASS } from './theme'
import { WORDS } from './words'

const W = WORDS.fight
export type Pick = 'strike' | 'colour' | 'part' | 'duo' | 'guard'

const THING = {
  umbrella: 'M12 1C6 2 2 6 2 12c2-2 4-2 5 0 1-2 3-2 4 0v7a1.5 1.5 0 0 1-3 0H6a3.5 3.5 0 0 0 7 0v-7c1-2 3-2 4 0 1-2 3-2 5 0 0-6-4-10-10-11z',
  suitcase: 'M8 2h8v4h5v15H3V6h5zm2 2v2h4V4zM3 12l3 2 3-2 3 2 3-2 3 2 3-2v3l-3 2-3-2-3 2-3-2-3 2-3-2z',
  clock: 'M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22zm-1.3 4.5v7.5l5.5 3.2 1.2-2.1-4.2-2.5V5.5z',
  herald: 'M3 5q9-4 18 0q0 13-9 18Q3 18 3 5zm3.5 5q2.5-2.5 4.5 0-2 2.5-4.5 0zm6.5 0q2-2.5 4.5 0-2.5 2.5-4.5 0z',
} as const
const Thing = ({ thing }: { thing: rpg.FoeSpec['thing'] }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d={THING[thing]} /></svg>
const Bolt = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 1L4 14h6l-2 9 11-14h-7z" /></svg>
const LanternMark = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 1h8v3H8zM9 20h6v3H9zM7 5h10q4 3 4 7t-4 7H7q-4-3-4-7t4-7z" /></svg>
const STYLE = { blade: 'M3 21l4-4L19 3l2 0 0 2L8 18l-3 4zM4 14l6 6', shot: 'M5 3Q20 5 21 20M5 3l0 6M5 3h6M4 20L18 6', spell: 'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z' } as const
const StyleMark = ({ style }: { style: rpg.Style }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={STYLE[style]} fill={style === 'spell' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" /></svg>

export function TurnLine({ view }: { view: rpg.Fight }) {
  const fighterOf = useFighter()
  return <ol className="hw-line" data-about={WORDS.about.line} aria-label={W.next}>{rpg.nextUp(view, view.heroes.length > 1 ? 8 : 6).map((id, i) => {
    const foe = view.foes.find(one => one.id === id), hero = view.heroes.find(one => one.id === id), element = (foe ?? hero)!.element
    return <li key={i} data-foe={foe ? '' : undefined} data-down={foe?.dazzled || undefined} style={{ '--hue': GLASS[element].hue } as CSSProperties}>{foe ? <Thing thing={foe.thing} /> : <Mark element={element} />}<span className="hw-sr">{foe ? WORDS.thing[foe.thing] : fighterOf(id).name}</span></li>
  })}</ol>
}

/** Over a foe: her half of a pane, her health, who she's looking at and any trouble she's in. */
export function FoeTag({ foe, aside, target, view, onTap }: { foe: rpg.Foe; aside: boolean; target: boolean; view: rpg.Fight; onTap: () => void }) {
  const prey = view.heroes.find(hero => hero.id === foe.aim), opens = foe.trouble && rpg.TROUBLES[foe.trouble].opens, name = GLASS[foe.element].name, bolt = foe.plan === 'storm' && foe.bolt
  return <div data-at={foe.id} className="hw-tag" data-shut={foe.wary || undefined} data-down={foe.dazzled || undefined} data-swing={foe.swinging || undefined} data-aside={aside || undefined} data-boss={foe.masks ? '' : undefined}>
    <button type="button" disabled={!target} onClick={onTap} data-about={foe.wary ? WORDS.about.shut : WORDS.about.foe(name)} aria-label={`${WORDS.thing[foe.thing]}, ${name}, ${foe.health} of ${foe.most}${foe.dazzled ? ', ' + W.dazzled : ''}${foe.swinging ? ', ' + W.goingFor : ''}`}>
      <Half element={foe.element} side="right" shut={foe.wary} /><meter value={foe.health} max={foe.most} />
      {view.heroes.length > 1 && !foe.dazzled && <span className="hw-eyes" style={{ '--hue': bolt ? GLASS.storm.hue : prey ? GLASS[prey.element].hue : 'var(--amber)' } as CSSProperties}>{bolt ? <Bolt /> : prey ? <Mark element={prey.element} /> : <LanternMark />}</span>}
      {foe.masks && <span className="hw-masks" aria-label={`${foe.masks.length - foe.mask} of ${foe.masks.length}`}>{foe.masks.map((mask, i) => <i key={i} data-gone={i < foe.mask || undefined} style={{ background: GLASS[mask.element].hue }} />)}</span>}
      {opens && <span className="hw-trouble"><StyleMark style={opens === 'any' ? 'spell' : opens} /></span>}
    </button>
  </div>
}

/** Her face, cut from the same drawing that's on the stage. */
export function Face({ who, down = false }: { who: Fighter; down?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g) return
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 96, 96); g.setTransform(1.55, 0, 0, 1.55, -259 * 1.55 + 48, -116 * 1.55 + 52)
    drawHeroine(g, who.look, down ? { ...POSES.ready, eyes: 0 } : POSES.ready)
  }, [who, down])
  return <canvas ref={canvas} width="96" height="96" aria-hidden="true" />
}
/** The five along the bottom. When she can go again, tapping a friend passes her the light. */
export function Party({ view, pick, busy, helpers, onTap }: { view: rpg.Fight; pick: 'friend' | 'pass' | null; busy: boolean; helpers: readonly string[]; onTap: (id: string) => void }) {
  const fighterOf = useFighter(), storm = rpg.standing(view.foes).some(foe => foe.plan === 'storm' && foe.bolt && !foe.dazzled)
  return <div className="hw-party">{view.heroes.map(hero => {
    const who = fighterOf(hero.id), out = hero.health <= 0, can = !busy && (pick === 'friend' ? !out : pick === 'pass' ? rpg.whyNot(view, { do: 'pass', at: hero.id }) === null : false)
    return <button type="button" key={hero.id} className="hw-face" style={{ '--hue': GLASS[hero.element].hue } as CSSProperties} disabled={busy || !pick || out} data-turn={view.turn === hero.id || undefined} data-out={out || undefined} data-floored={hero.dazzled || undefined}
      data-can={can || undefined} data-helper={(can && helpers.includes(hero.id)) || undefined} data-about={WORDS.about.her + (hero.flourish ? ' ' + WORDS.flourish[hero.flourish].does : '')} onClick={() => onTap(hero.id)} aria-label={`${who.name}, ${hero.health} of ${hero.most.health}${hero.dazzled ? ', ' + W.floored : ''}${can && pick === 'pass' ? ', ' + W.pass : ''}`}>
      <i className="hw-ring" data-full={hero.ring >= 100 || undefined} style={{ '--ring': hero.ring + '%' } as CSSProperties} /><Face who={who} down={out || hero.dazzled} /><b>{who.name}</b>
      {hero.perks.friend && <span className="hw-perks" data-about={WORDS.about.perks}>{(['friend', 'trusted', 'dating', 'trueLove'] as const).map(perk => <i key={perk} data-lit={hero.perks[perk] || undefined} />)}</span>}
      {storm && view.marked === hero.id && !out && <span className="hw-marked" data-about={WORDS.about.bolt}><Bolt /></span>}
      <meter value={hero.health} max={hero.most.health} /><meter className="hw-breath" value={hero.breath} max={hero.most.breath} />
      {hero.guards.length > 0 && <span className="hw-badge"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1l9 4v7q0 8-9 11-9-3-9-11V5z" /></svg></span>}
      {hero.bright > 0 && <span className="hw-badge hw-badge-bright"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2l8 10h-5v9H9v-9H4z" /></svg></span>}
      {can && pick === 'pass' && <span className="hw-pass">{W.pass}</span>}
    </button>
  })}</div>
}
/** A Heroine alone: just her bars. */
export const Alone = ({ hero, who }: { hero: rpg.Hero; who: Fighter }) => <div className="hw-her" data-about={WORDS.about.her}><Mark element={hero.element} /><b>{who.name}</b><meter aria-label="Health" value={hero.health} max={hero.most.health} /><meter className="hw-breath" aria-label={W.breath} value={hero.breath} max={hero.most.breath} /></div>

export const Lantern = () => <svg viewBox="0 0 80 96" aria-hidden="true"><path d="M28 3h24v9H28zM31 85h18v8H31z" fill="#17161a" /><path d="M24 11h32q16 15 16 37T56 86H24Q8 70 8 48t16-37z" fill="#ffd98f" stroke="#17161a" strokeWidth="4" /><path d="M10 33h60M10 64h60M26 12v74M54 12v74" stroke="#17161a" strokeWidth="3" /></svg>
/** The lantern. In a team fight it's yours to use once a round: a pane, a rescue, or drawn in. */
export function LanternPanel({ view, open, usable, hint, target, onToggle, onMove }: { view: rpg.Fight; open: boolean; usable: boolean; hint: boolean; target: boolean; onToggle: () => void; onMove: (move: rpg.Move) => void }) {
  const fighterOf = useFighter(), low = view.light.now <= view.light.most * 0.4, out = view.heroes.filter(hero => hero.health <= 0)
  const inner = <><Lantern /><b>{view.light.now}</b><meter aria-label={W.light} value={view.light.now} max={view.light.most} /></>
  if (view.heroes.length === 1) return <div className="hw-lantern" data-low={low || undefined} data-about={WORDS.about.light}>{inner}</div>
  const act = (move: rpg.Move, key: string, about: string, label: string, children: React.ReactNode, hue?: string) => {
    const why = rpg.whyNot(view, move)
    return <button type="button" key={key} className={hue ? 'hw-glass' : 'hw-command hw-act'} style={hue ? { '--hue': hue } as CSSProperties : undefined} disabled={!!why} aria-label={label} data-about={about} onClick={() => onMove(move)}>{children}</button>
  }
  return <>
    <button type="button" className="hw-lantern" aria-label={target ? W.lantern : `${W.lantern}, ${view.light.now}`} aria-expanded={open} data-low={low || undefined} data-usable={usable || undefined} data-hint={hint || undefined} data-target={target || undefined} data-drawn={view.lantern.drawn || undefined} data-about={WORDS.about.light} onClick={onToggle}>{inner}</button>
    {open && <div className="hw-acts">
      <div>{view.panes.map(pane => act({ do: 'shine', pane }, pane, WORDS.about.pane(GLASS[pane].name, rpg.NUMBERS.shine), GLASS[pane].name, <><Mark element={pane} /><b>{GLASS[pane].name}</b><small>{rpg.NUMBERS.shine}</small></>, GLASS[pane].hue))}</div>
      {out.map(hero => act({ do: 'rekindle', at: hero.id }, hero.id, WORDS.about.light, W.back(fighterOf(hero.id).name), <><span>{W.back(fighterOf(hero.id).name)}</span><small>{rpg.NUMBERS.rekindle}</small></>))}
      {act({ do: 'draw' }, 'draw', WORDS.about.draw, W.draw, <><span>{W.draw}</span><small>0</small></>)}
    </div>}
  </>
}

/** What the petal you've turned up does to one of her skills, for when you hold a finger on it. */
const turned = (hero: rpg.Hero, on: rpg.Style | rpg.Part) => { const petal = hero.petals?.find(one => (rpg.PETALS[on] as readonly rpg.Petal[]).includes(one)); return petal ? ' ' + WORDS.petal[petal][1] : '' }
/** What she can do, under the right thumb. Alone she has two; with the others, four. */
export function Commands({ view, hero, who, pick, busy, onPick }: { view: rpg.Fight; hero: rpg.Hero; who: Fighter; pick: Pick | null; busy: boolean; onPick: (pick: Pick) => void }) {
  const element = view.tint ?? hero.element, many = view.heroes.length > 1, reach = hero.style === 'spell' ? W.all : hero.style === 'shot' ? W.twice : null
  const row = (how: Pick, about: string, children: React.ReactNode, cost: number, className = '') => {
    const spent = cost > hero.breath
    return <button type="button" key={how} className={'hw-command ' + className} aria-pressed={pick === how} disabled={busy} data-spent={spent || undefined} onClick={() => onPick(how)} data-about={about}>{children}<small>{cost > 0 ? cost : how === 'strike' ? '+' + rpg.NUMBERS.strikeBreath : how === 'guard' ? '+' + rpg.NUMBERS.guardBreath : how === 'duo' ? '' : W.free}</small></button>
  }
  return <div className="hw-commands" aria-label="Commands" style={{ '--hers': GLASS[element].hue } as CSSProperties}>
    {rpg.canDuo(hero) && row('duo', WORDS.about.duo, <span>{W.duo}</span>, 0, 'hw-duo')}
    {row('colour', WORDS.about.colour(GLASS[element].name, rpg.costOf(view, 'colour'), hero.style) + turned(hero, hero.style), <><Half element={element} side="left" /><span>{who.skill}</span>{many && reach && <i>{reach}</i>}</>, rpg.costOf(view, 'colour'), 'hw-colour')}
    {many && row('part', WORDS.about.part[hero.part] + turned(hero, hero.part), <><span>{who.gift}</span>{rpg.forAll(hero) && <i>{W.all}</i>}</>, rpg.costOf(view, 'part'))}
    {row('strike', WORDS.about.strike, <span>{W.strike}</span>, 0)}
    {many && row('guard', WORDS.about.guard, <span>{W.guard}</span>, 0)}
    {pick && <p className="hw-who">{W.chooseFoe}</p>}
  </div>
}

export const Offer = ({ view, onMove, onAsk }: { view: rpg.Fight; onMove: (move: rpg.Move) => void; onAsk: () => void }) => <section className="hw-offer">
  <button type="button" onClick={() => onMove({ do: 'bloom' })}><b>{W.fullBloom}</b><span>{W.fullBloomNote}</span></button>
  {rpg.canAsk(view) && <button type="button" className="hw-askher" onClick={onAsk}><b>{W.ask}</b><span>{W.askNote}</span></button>}
  <button type="button" onClick={() => onMove({ do: 'hold' })}><b>{W.notYet}</b><span>{W.notYetNote}</span></button>
</section>

/** Talking to a lost thing that's on the floor: what it says, three ways to answer, and how it thanks you. If whoever's
 * holding the light is your friend, she nods at the answer she'd try. */
export function Asking({ view, onMove }: { view: rpg.Fight; onMove: (move: rpg.Move) => void }) {
  const fighterOf = useFighter(), foe = view.foes.find(one => one.id === view.asking!.foe)!, talk = WORDS.ask[foe.mood], hint = rpg.whisper(view), her = hint && view.turn ? fighterOf(view.turn) : null
  const thing = foe.thing as 'umbrella', glass = GLASS[foe.element]
  if (view.asking!.step === 'thanks') return <section className="hw-deal hw-thanks"><p><b>{WORDS.thing[foe.thing]}</b>{talk.well}</p>
    {rpg.hasGlass(view) && <button type="button" onClick={() => onMove({ do: 'thanks', pick: 'glass' })}><b>{W.herGlass(glass.name)}</b><i style={{ color: glass.hue }}><Mark element={foe.element} /></i></button>}
    <button type="button" onClick={() => onMove({ do: 'thanks', pick: 'light' })}><b>{W.herLight}</b><span>+{rpg.NUMBERS.ask.light} {W.light}</span></button>
  </section>
  return <section className="hw-deal hw-asking"><p><b>{WORDS.thing[foe.thing]}</b>{talk[thing]}</p>
    {(['kind', 'cheeky', 'plain'] as const).map(how => <button type="button" key={how} className={hint === how ? 'hw-know' : undefined} onClick={() => onMove({ do: 'answer', how })}><b>{talk[how]}</b>{hint === how && her && <span className="hw-nod"><Face who={her} />{W.nod(her.name)}</span>}</button>)}
  </section>
}

/** She leans in and makes you an offer. */
export function Deal({ view, onMove }: { view: rpg.Fight; onMove: (move: rpg.Move) => void }) {
  const deal = WORDS.deal[view.deal! - 1]!
  return <section className="hw-deal"><p><b>{WORDS.thing.herald}</b>{deal.says}</p>
    <button type="button" onClick={() => onMove({ do: 'take' })}><b>{deal.take}</b><span>{deal.takeNote}</span></button>
    <button type="button" onClick={() => onMove({ do: 'refuse' })}><b>{deal.refuse}</b></button>
    {view.noticed && <button type="button" className="hw-know" onClick={() => onMove({ do: 'know' })}><b>{WORDS.dealKnow}</b><span>{WORDS.dealKnowNote}</span></button>}
  </section>
}

export function Won({ view, onDone }: { view: rpg.Fight; onDone: () => void }) {
  const pane = view.foes[0]!.element, alone = view.heroes.length === 1, boss = !!view.foes[0]!.masks
  return <section className="hw-card hw-card-won"><h2>{boss ? WORDS.won.herald : WORDS.won.title}</h2><p>{alone && <Mark element={pane} />} {alone ? WORDS.won.first(GLASS[pane].name) : boss ? WORDS.won.freed : view.heroes.every(hero => hero.health > 0) ? WORDS.won.five : WORDS.won.some}</p><button type="button" className="hw-command hw-on" onClick={onDone}>{WORDS.won.button}</button></section>
}
/** The end, and straight back in: from the mask you'd reached, or from the start. */
export const Lost = ({ view, onAgain, onLamp }: { view: rpg.Fight; onAgain: (from: 'start' | 'mask') => void; onLamp?: () => void }) => <section className="hw-card hw-card-lost"><h2>{view.light.now > 0 ? WORDS.lost.guttered : WORDS.lost.out}</h2><p>“<Said text={WORDS.lost.hint[rpg.whatHappened(view)].replace('our colours', view.heroes.length > 1 ? 'our colours' : 'my colour')} />”</p><div>{view.foes[0]!.mask > 0 ? <><button type="button" className="hw-command hw-on" onClick={() => onAgain('mask')}>{WORDS.lost.fromMask[view.foes[0]!.mask]}</button><button type="button" className="hw-command" onClick={() => onAgain('start')}>{WORDS.lost.start}</button></> : <button type="button" className="hw-command hw-on" onClick={() => onAgain('start')}>{WORDS.lost.button}</button>}{onLamp && <button type="button" className="hw-command" onClick={onLamp}>{WORDS.lost.lamp}</button>}</div></section>
