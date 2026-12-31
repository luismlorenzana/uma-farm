// The moments a fight stops for: they're all down, somebody wants a word, she makes an offer, and the end, either way.
import * as rpg from '@farm/rules/battle'
import { useEffect, useMemo } from 'react'
import { useTable } from './host'
import { paneName, useNames } from './Hud'
import { hue, Mark, Said } from './parts'
import { GLASS } from './theme'
import { WORDS } from './words'

const W = WORDS.fight
type Go = (move: rpg.Move) => void

export const Offer = ({ canAsk, says, onMove, onAsk }: { canAsk: boolean; says: string | undefined; onMove: Go; onAsk: () => void }) => <section className="hw-offer" aria-label={W.fullBloom}>
  {says && <p role="status">{says}</p>}
  <button type="button" data-do="bloom" onClick={() => onMove({ do: 'bloom' })}><b>{W.fullBloom}</b><span>{W.fullBloomNote}</span></button>
  {canAsk && <button type="button" data-do="ask" className="hw-askher" onClick={onAsk}><b>{W.ask}</b><span>{W.askNote}</span></button>}
  <button type="button" data-do="hold" onClick={() => onMove({ do: 'hold' })}><b>{W.notYet}</b><span>{W.notYetNote}</span></button>
</section>

/** Talking to a lost thing that's on the floor: what it says, three ways to answer, and how it thanks you. If whoever's holding the
 * light is your friend, she nods at the answer she'd try. */
export function Asking({ view, onMove }: { view: rpg.Fight; onMove: Go }) {
  const { lines, face } = useTable(), names = useNames(), foe = view.foes.find((one) => one.id === view.asking!.foe)!, { step } = view.asking!, hint = rpg.whisper(view), thing = foe.thing === 'herald' ? 'umbrella' : foe.thing
  // What it said stays said while you're choosing.
  const says = useMemo(() => lines.asks(foe.mood, thing, foe.kind), [lines, foe.mood, thing, foe.kind]), answers = useMemo(() => lines.answers(foe.mood, foe.kind), [lines, foe.mood, foe.kind]), well = useMemo(() => lines.takes(foe.mood, true, foe.kind), [lines, foe.mood, foe.kind])
  if (step === 'thanks') return <section className="hw-deal hw-thanks"><p><b>{WORDS.thing[foe.thing]}</b>{well}</p>
    {rpg.hasGlass(view) && <button type="button" data-do="glass" onClick={() => onMove({ do: 'thanks', pick: 'glass' })}><b>{paneName(foe.element)}</b><i style={hue(foe.element)}><Mark element={foe.element} /></i></button>}
    <button type="button" data-do="light" onClick={() => onMove({ do: 'thanks', pick: 'light' })}><b>{W.herLight}</b><span>+{rpg.NUMBERS.ask.light} {W.light}</span></button>
  </section>
  return <section className="hw-deal hw-asking"><p><b>{WORDS.thing[foe.thing]}</b>{says}</p>
    {(['kind', 'cheeky', 'plain'] as const).map((how) => <button type="button" key={how} data-do={how} className={hint === how ? 'hw-know' : undefined} onClick={() => onMove({ do: 'answer', how })}><b>{answers[how]}</b>{hint === how && view.turn && <span className="hw-nod"><span className="hw-face">{face(view.turn, false)}</span>{names.her(view.turn)} {W.nods}</span>}</button>)}
  </section>
}

/** She leans in and makes you an offer: your glass for Light, and after that their Breath for their health. */
export function Deal({ view, onMove }: { view: rpg.Fight; onMove: Go }) {
  const { lines } = useTable(), names = useNames(), dealer = view.foes.find((foe) => foe.id === view.dealer), deal = WORDS.deal[view.deal === 1 ? 0 : 1], says = useMemo(() => lines.rival(dealer?.slot, 'offer') ?? deal.says, [lines, dealer?.slot, deal])
  return <section className="hw-deal"><p><b>{dealer ? names.foe(dealer) : ''}</b>{says}</p>
    <button type="button" data-do="take" onClick={() => onMove({ do: 'take' })}><b>{deal.take}</b><span>{deal.note}</span></button>
    <button type="button" data-do="refuse" onClick={() => onMove({ do: 'refuse' })}><b>{deal.refuse}</b></button>
    {view.noticed && <button type="button" data-do="know" className="hw-know" onClick={() => onMove({ do: 'know' })}><b>{WORDS.know.say}</b><span>{WORDS.know.note}</span></button>}
  </section>
}

/** They're going home. `won` is any glass that's new. */
export function Won({ view, won, more, onDone }: { view: rpg.Fight; won: readonly rpg.Pane[]; more: boolean; onDone: () => void }) {
  const boss = view.foes.some((foe) => foe.masks), pane = won[0]
  const note = boss ? WORDS.won.freed : pane ? null : view.heroes.every((hero) => hero.health > 0) ? WORDS.won.five : WORDS.won.some
  return <section className="hw-card hw-card-won"><h2>{boss ? WORDS.won.boss : WORDS.won.title}</h2>
    <p>{pane ? <><i style={hue(rpg.elementOf(pane))}><Mark element={rpg.elementOf(pane)} /></i><span>{boss ? `${WORDS.won.freed}: ${GLASS[rpg.elementOf(pane)].name}` : `${view.heroes.length === 1 ? WORDS.won.first : WORDS.won.pane}: ${paneName(pane)}`}</span></> : note}</p>
    <button type="button" data-do="done" className="hw-command hw-on" onClick={onDone}><span>{more ? WORDS.won.next : WORDS.won.button}</span></button></section>
}
/** The end, and straight back in: from the mask you'd reached, or from the start. Her first fight starts again by itself in two
 * seconds, and a tap starts it sooner. Against a coven woman, the second loss to the same one brings a hint, said by one of the five;
 * any other fight says only to try again (the battle spec, HR32). */
export function Lost({ view, onAgain }: { view: rpg.Fight; onAgain: (from: 'start' | 'mask') => void }) {
  // An op is never replayed to the mask you'd reached: its links changed a front from outside it (docs/op.md, "Losing").
  const { lines, leave, state, cast } = useTable(), alone = view.heroes.length === 1, cracked = !state.op && view.foes.some((foe) => foe.mask > 0), what = rpg.whatHappened(view)
  // On the op's second front, the lantern's carried back unless the whole op's lost: the Light out, as on either front.
  const carry = state.op?.at === 1 && view.light.now > 0, opLost = !!state.op && !carry
  const first = view.encounter === 'first', boss = view.foes.find((foe) => foe.masks), twice = !!boss && (state.losses?.[rpg.bossKey(boss)] ?? 0) >= 2
  // Whoever saw it: her, alone; or the first of the five still standing, else the first of them.
  const who = alone ? view.heroes[0]! : rpg.standing(view.heroes)[0] ?? view.heroes[0]!
  const hint = useMemo(() => (!alone && !twice ? undefined : (alone && what === 'let-it-swing' ? lines.first(view.heroes[0]!.id, 'first-hint') : undefined) ?? lines.hint(what).replace('our colours', alone ? 'my colour' : 'our colours')), [lines, view.heroes, alone, twice, what])
  useEffect(() => { if (!first) return; const timer = setTimeout(() => onAgain('start'), RESTART); return () => clearTimeout(timer) }, [first])  // eslint-disable-line react-hooks/exhaustive-deps -- once, as the card comes up
  return <section className="hw-card hw-card-lost"><h2>{view.light.now <= 0 ? WORDS.lost.out : alone ? WORDS.lost.alone : WORDS.lost.guttered}</h2>
    {hint && <p className="hw-hint">“<Said text={hint} />”{!alone && <small className="hw-said-by">{cast.fighter(who.id).name}</small>}</p>}
    {opLost && <p className="hw-op-lost" role="status">{WORDS.lost.opLost}</p>}
    <div>{cracked && <button type="button" data-do="mask" className="hw-command hw-on" onClick={() => onAgain('mask')}><span>{WORDS.lost.mask}</span></button>}
      <button type="button" data-do="again" className={`hw-command${cracked ? '' : ' hw-on'}`} onClick={() => onAgain('start')}><span>{cracked ? WORDS.lost.start : WORDS.lost.again}</span></button>
      {leave && <button type="button" data-do="later" className="hw-command hw-later" onClick={leave}><span>{carry ? WORDS.lost.carry : state.night ? WORDS.lost.lamp : WORDS.lost.later}</span></button>}</div></section>
}
/** How long her first fight's loss card waits before it starts again by itself, in ms (the battle spec, "Her opening"). */
export const RESTART = 2000
