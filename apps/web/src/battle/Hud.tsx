// What's on the screen all through a fight: who moves next, each foe's mark, the five, the lantern and her commands. They only show
// what they're given; Fight.tsx decides what happens. Every button says what it does aloud, and a finger held on it says more.
import * as rpg from '@farm/rules/battle'
import type { CSSProperties, ReactNode } from 'react'
import { useTable } from './host'
import { Bolt, Half, hue, Lantern, LanternMark, Mark, Shield, States, StyleMark, Thing, Unknown } from './parts'
import type { Button } from './teach'
import { GLASS } from './theme'
import { WORDS } from './words'

const W = WORDS.fight, PERKS = ['friend', 'trusted', 'dating', 'trueLove'] as const
/** What you've picked and still need somebody for. */
export type Pick = 'strike' | rpg.Skill | 'duo' | 'guard'

/** What a foe's called: her name, or the thing it was. */
export function useNames() {
  const { cast, lines } = useTable()
  return {
    // A lost thing of a kind goes by the pack's name for its kind (docs/foes.md, "The kinds"), or by what it was.
    foe: (foe: rpg.Foe, all: readonly rpg.Foe[] = []) => (foe.plan === 'root' ? WORDS.root : cast.rival(foe.slot ?? all.find((one) => one.id === foe.id.split('~')[0])?.slot)?.name ?? (foe.kind && lines.named(foe.kind)) ?? WORDS.thing[foe.thing]),
    her: (id: string) => cast.fighter(id).name,
  }
}
export const paneName = (pane: rpg.Pane) => [WORDS.cut[rpg.cutOf(pane)], GLASS[rpg.elementOf(pane)].name].filter(Boolean).join(' ')

/** The next eight in the turn line, in every fight (the battle spec, "What you see"). */
export function TurnLine({ view }: { view: rpg.Fight }) {
  const names = useNames(), { line } = rpg.unsure(view), next = rpg.nextUp(view, 8)
  return <ol className="hw-line" data-about={WORDS.about.line} aria-label={W.next} data-ebb={view.ebb || undefined}>{(line ? next.slice(0, 5) : next).map((id, i) => {
    const foe = view.foes.find((one) => one.id === id), hero = view.heroes.find((one) => one.id === id)
    if (line && i) return <li key={i} data-foe=""><Unknown /></li>
    const element = (foe ? rpg.looksLike(view, foe) : hero)?.element ?? 'steel'
    return <li key={i} style={hue(element)} data-foe={foe ? '' : undefined} data-down={foe?.dazzled || hero?.frozen || undefined}>{foe ? <Thing foe={foe} /> : <Mark element={element} />}<span className="hw-sr">{foe ? names.foe(foe, view.foes) : names.her(id)}</span></li>
  })}</ol>
}

/** Over a foe: her half of a pane, her health, who she's looking at, and anything that's on her. */
export function FoeTag({ foe, aside, target, view, onTap, published = false }: { foe: rpg.Foe; aside: boolean; target: boolean; view: rpg.Fight; onTap: () => void; published?: boolean }) {
  const names = useNames(), hidden = rpg.unsure(view), like = rpg.looksLike(view, foe), not = foe.plan === 'double' && !hidden.which, name = names.foe(foe, view.foes), glass = GLASS[like.element]
  const prey = view.heroes.find((hero) => hero.id === like.aim), bolt = like.masks?.[like.mask]?.rule === 'storm' && like.bolt, opens = like.trouble ? rpg.TROUBLES[like.trouble].opens : null, root = foe.plan === 'root'
  const looking = root || like.dazzled || not ? null : hidden.aim ? W.unseen : bolt ? WORDS.coven.bolt : `${W.aimed} ${prey ? names.her(prey.id) : W.lantern.toLowerCase()}`
  return <div data-at={foe.id} className="hw-tag" data-art={published ? 'published' : 'stand-in'} data-shut={like.wary || undefined} data-down={like.dazzled || undefined} data-swing={like.swinging || undefined} data-aside={aside || undefined} data-boss={like.masks ? '' : undefined} data-root={root || undefined} data-not={not || undefined} data-heat={like.heat || undefined}>
    <button type="button" disabled={!target} onClick={onTap} data-foe={foe.id} data-about={[like.wary ? WORDS.about.shut : WORDS.about.foe, like.kind && WORDS.habits[like.kind], like.trouble && `${WORDS.trouble[like.trouble][1]} ${WORDS.opens[opens!]}`, looking && `${looking}.`].filter(Boolean).join(' ')}
      aria-label={[name, glass.name, !hidden.health && `${like.health} of ${like.most}`, like.dazzled && W.dazzled, like.swinging && W.going, looking].filter(Boolean).join(', ')}>
      {like.masks && like.masks.length > 1 && !hidden.which && !not && <b className="hw-name">{name}</b>}
      {!not && <Half element={like.element} side="right" shut={like.wary} />}
      {hidden.health || not ? <span className="hw-bar-hidden" /> : <meter value={like.health} max={like.most} aria-hidden="true" />}
      {looking && view.heroes.length > 1 && <span className="hw-eyes" data-what={hidden.aim ? 'hidden' : prey ? 'her' : 'lantern'} style={hidden.aim ? undefined : bolt ? hue('storm') : prey ? hue(prey.element) : undefined}>{hidden.aim ? <Unknown /> : bolt ? <Bolt /> : prey ? <Mark element={prey.element} /> : <LanternMark />}</span>}
      {like.masks && <span className="hw-masks" role="img" aria-label={`${like.masks.length - like.mask} of ${like.masks.length}`}>{like.masks.map((mask, i) => <i key={i} data-gone={i < like.mask || undefined} style={hue(i <= like.mask ? mask.element : 'steel')} data-next={i > like.mask || undefined} />)}</span>}
      {opens && <span className="hw-trouble"><StyleMark style={opens} /></span>}
      <span className="hw-states"><States states={like.states} />{like.heat > 0 && <span className="hw-heat" role="img" aria-label={`${W.heat} ${like.heat}`}>{Array.from({ length: like.heat }, (_, i) => <Mark key={i} element="flame" />)}</span>}</span>
    </button>
  </div>
}

/** The five along the bottom: her picture in her Colour's ring, her health, her Breath, and her lit perks. When she can go again,
 * tapping a friend passes her the light. */
export function Party({ view, pick, busy, helpers, onTap }: { view: rpg.Fight; pick: 'friend' | 'pass' | null; busy: boolean; helpers: readonly string[]; onTap: (id: string) => void }) {
  const { face } = useTable(), names = useNames(), storm = view.foes.some((foe) => foe.health > 0 && foe.bolt && !foe.dazzled && foe.masks?.[foe.mask]?.rule === 'storm'), hers = rpg.holder(view)
  return <div className="hw-party" data-five={view.heroes.length}>{view.heroes.map((hero) => {
    const out = hero.health <= 0, name = names.her(hero.id), pass = pick === 'pass' && rpg.whyNot(view, { do: 'pass', at: hero.id }) === null, healed = out && pick === 'friend' && hers !== undefined && rpg.whyNot(view, { do: 'part', at: hero.id }) === null, can = !busy && (pick === 'friend' ? !out || healed : pass)
    const doing = [out ? WORDS.lost.alone : `${hero.health} of ${hero.most.health}`, hero.dazzled && W.floored, hero.frozen && W.frozen, view.locked.includes(hero.id) && W.locked, can && pick === 'pass' && W.pass].filter(Boolean)
    const flourish = hero.flourish ? ` ${WORDS.flourish[hero.flourish][0]}: ${WORDS.flourish[hero.flourish][1]}` : ''
    return <button type="button" key={hero.id} data-hero={hero.id} className="hw-her" style={hue(hero.element)} disabled={!can} data-turn={view.turn === hero.id || undefined} data-out={out || undefined} data-floored={hero.dazzled || undefined} data-frozen={hero.frozen || undefined}
      data-can={can || undefined} data-helper={(can && helpers.includes(hero.id)) || undefined} data-lit={view.spot === hero.id || undefined} data-about={`${WORDS.about.ring}${flourish}`} onClick={() => onTap(hero.id)} aria-label={[name, ...doing].join(', ')}>
      <i className="hw-ring" data-full={hero.ring >= 100 || undefined} style={{ '--ring': `${hero.ring}%` } as CSSProperties}><span className="hw-face">{face(hero.id, out || hero.dazzled)}</span></i>
      <b>{name}</b><Mark element={hero.element} className="hw-own" />
      {PERKS.some((perk) => hero.perks[perk]) && <span className="hw-perks" data-about={WORDS.about.perks} aria-hidden="true">{PERKS.map((perk) => <i key={perk} data-lit={hero.perks[perk] || undefined} />)}</span>}
      {storm && view.marked === hero.id && !out && <span className="hw-marked" role="img" aria-label={WORDS.coven.bolt} data-about={WORDS.about.bolt}><Bolt /></span>}
      <meter value={hero.health} max={hero.most.health} aria-hidden="true" /><meter className="hw-breath" value={hero.breath} max={hero.most.breath} aria-hidden="true" />
      <span className="hw-badges">{hero.guards.length > 0 && <span className="hw-state" role="img" aria-label={W.guard}><Shield /></span>}<States states={hero.states} />{view.locked.includes(hero.id) && <span className="hw-state" data-drop role="img" aria-label={W.locked}><Mark element="steel" /></span>}{hero.frozen && <span className="hw-state" data-drop role="img" aria-label={W.frozen}><Mark element="frost" /></span>}</span>
      {can && pick === 'pass' && <span className="hw-pass">{W.pass}</span>}
    </button>
  })}</div>
}
/** A Heroine alone, in her opening: the same picture and bars, and nobody to pass to. */
export function Alone({ hero }: { hero: rpg.Hero }) {
  const { face } = useTable(), names = useNames()
  return <div className="hw-alone" style={hue(hero.element)} data-about={WORDS.about.ring} data-floored={hero.dazzled || undefined}>
    <i className="hw-ring" style={{ '--ring': `${hero.ring}%` } as CSSProperties}><span className="hw-face">{face(hero.id, hero.health <= 0 || hero.dazzled)}</span></i>
    <b>{names.her(hero.id)}</b><meter aria-label={W.health} value={hero.health} max={hero.most.health} /><meter className="hw-breath" aria-label={W.breath} value={hero.breath} max={hero.most.breath} />
  </div>
}

/** The lantern. In a team fight it does one thing a round: a pane, a rescue, a colour bought back, or drawn in. */
export function LanternPanel({ view, open, usable, hint, target, onToggle, onMove }: { view: rpg.Fight; open: boolean; usable: boolean; hint: boolean; target: boolean; onToggle: () => void; onMove: (move: rpg.Move) => void }) {
  const names = useNames(), low = view.light.now <= view.light.most * 0.35, out = view.heroes.filter((hero) => hero.health <= 0), drawn = view.lantern.drawn, up = view.wash ?? view.ward
  const inner = <><Lantern /><b>{view.light.now}</b><meter aria-hidden="true" value={view.light.now} max={view.light.most} />{up && <i className="hw-up" style={hue(up)} data-ward={view.ward ? '' : undefined}><Mark element={up} /></i>}</>
  if (view.heroes.length === 1) return <div className="hw-lantern" data-at-lantern="" data-low={low || undefined} data-about={WORDS.about.light} role="img" aria-label={`${W.lantern}, ${view.light.now} of ${view.light.most}`}>{inner}</div>
  const act = (move: rpg.Move, key: string, about: string, label: string, children: ReactNode, pane?: rpg.Pane) => <button type="button" key={key} data-act={key} className={pane ? 'hw-glass' : 'hw-command hw-act'} style={pane && hue(rpg.elementOf(pane))} data-cut={pane && rpg.cutOf(pane)} disabled={rpg.whyNot(view, move) !== null} aria-label={label} data-about={about} onClick={() => onMove(move)}>{children}</button>
  return <>
    <button type="button" className="hw-lantern" disabled={!usable && !target} aria-label={target ? W.lantern : `${W.lantern}, ${view.light.now} of ${view.light.most}`} aria-expanded={open} data-low={low || undefined} data-usable={usable || undefined} data-hint={hint || undefined} data-target={target || undefined} data-drawn={drawn || undefined} data-about={WORDS.about.light} onClick={onToggle}>{inner}</button>
    {open && <div className="hw-acts">
      {view.panes.length > 0 && <div>{view.panes.map((pane) => { const cost = rpg.priceOf(view, pane); return act({ do: 'shine', pane }, pane, `${paneName(pane)}. ${WORDS.about.pane[rpg.cutOf(pane)]} ${cost} ${W.light}.`, `${paneName(pane)}, ${cost} ${W.light}`, <><Mark element={rpg.elementOf(pane)} /><b>{GLASS[rpg.elementOf(pane)].name}</b>{rpg.cutOf(pane) !== 'clear' && <i>{WORDS.cut[rpg.cutOf(pane)]}</i>}<small>{cost || W.free}</small></>, pane) })}</div>}
      {out.map((hero) => act({ do: 'rekindle', at: hero.id }, `rekindle-${hero.id}`, WORDS.about.light, `${W.back}: ${names.her(hero.id)}`, <><span>{names.her(hero.id)}</span><small>{rpg.NUMBERS.rekindle}</small></>))}
      {view.locked.map((id) => act({ do: 'buy', at: id }, `buy-${id}`, WORDS.about.light, `${W.buy}: ${names.her(id)}`, <><span>{W.buy}</span><small>{rpg.LEADS.steel.price}</small></>))}
      {act({ do: 'draw' }, 'draw', WORDS.about.draw, W.draw, <><span>{W.draw}</span><small>{W.free}</small></>)}
    </div>}
  </>
}

/** What each of her skills is called and does. */
export function skillWords(hero: rpg.Hero, how: rpg.Skill, element: rpg.Element): { name: string; about: string; reach: string | null } {
  const { name } = GLASS[element], all = rpg.aimOf(hero, how) === 'all' && !(hero.part === 'trickster' && how === 'second')
  /** What the petal you've turned up does to it. */
  const petal = (on: rpg.Style | rpg.Part) => { const one = hero.petals?.find((petal) => (rpg.PETALS[on] as readonly rpg.Petal[]).includes(petal)); return one ? ` ${WORDS.petal[one][1]}` : '' }
  if (how === 'colour') return { name: `${name} ${WORDS.skill.colour[hero.style]}`, about: `${WORDS.about.colour[hero.style]} ${WORDS.about.opposite}${petal(hero.style)}`, reach: all ? W.all : hero.style === 'shot' ? W.twice : null }
  if (how === 'other') return { name: `${name} ${WORDS.skill.other[hero.style]}`, about: WORDS.about.other[hero.style], reach: all ? W.all : null }
  return how === 'part' ? { name: WORDS.skill.part[hero.part], about: `${WORDS.about.part[hero.part]}${petal(hero.part)}`, reach: all ? W.all : null } : { name: WORDS.skill.second[hero.part], about: WORDS.about.second[hero.part], reach: all ? W.all : null }
}
/** What she can do, under the right thumb: her skills one over the other, and Strike and Guard beside each other at the bottom. */
export function Commands({ view, hero, on, pick, busy, onPick }: { view: rpg.Fight; hero: rpg.Hero; on: ReadonlySet<Button>; pick: Pick | null; busy: boolean; onPick: (pick: Pick) => void }) {
  const element = rpg.colourNow(view, hero), full = rpg.inFullColour(hero)
  const row = (how: Pick, about: string, children: ReactNode, cost: ReactNode, more: { className?: string; spent?: boolean; label: string }) =>
    <button type="button" key={how} data-do={how} className={`hw-command ${more.className ?? ''}`} aria-pressed={pick === how} aria-label={more.label} disabled={busy} data-spent={more.spent || undefined} onClick={() => onPick(how)} data-about={about}>{children}<small>{cost}</small></button>
  const skill = (how: rpg.Skill) => {
    const { name, about, reach } = skillWords(hero, how, element), cost = rpg.costOf(view, how), sold = how === 'colour' && view.locked.includes(hero.id)
    return row(how, about, <>{how === 'colour' && <Half element={element} side="left" />}<span>{name}</span>{sold ? <i>{W.locked}</i> : reach && <i>{reach}</i>}</>, cost || W.free, { className: how === 'colour' ? 'hw-colour' : '', spent: sold || cost > hero.breath, label: `${name}, ${cost ? `${cost} ${W.breath}` : W.free}` })
  }
  return <div className="hw-commands" role="group" aria-label={`${W.who}`} data-full={full || undefined} style={{ '--hers': GLASS[element].hue } as CSSProperties}>
    {on.has('duo') && row('duo', WORDS.about.duo, <span>{W.duo}</span>, null, { className: 'hw-duo', label: W.duo })}
    {(['colour', 'part', 'second', 'other'] as const).filter((how) => on.has(how)).map(skill)}
    <div className="hw-plain">
      {row('strike', WORDS.about.strike, <span>{W.strike}</span>, `+${rpg.NUMBERS.strikeBreath}`, { label: W.strike })}
      {on.has('guard') && row('guard', WORDS.about.guard, <span>{W.guard}</span>, `+${rpg.NUMBERS.guardBreath}`, { label: W.guard })}
    </div>
  </div>
}
