// Camp, at a lamp you've mended (docs/night.md, "Camp"): one of this morning's goods, worked into one of the five's charms. She has
// its rule until you're home.
import * as rpg from '@farm/rules/battle'
import { GOODS, type Good } from '@farm/rules/world'
import { useState, type CSSProperties } from 'react'
import { useTable } from '../battle/host'
import { GLASS } from '../battle/theme'
import { WORDS as BATTLE } from '../battle/words'
import { WORDS as W } from './words'

/** `title` is the pack's name for this region's camp (`place/hollow-<region>/camp`), when it has one (docs/night.md, "The regions"). */
export function Camp({ night, goods, onDone, title = W.camp.title }: { night: rpg.Night; goods: readonly Good[]; onDone: () => void; title?: string | undefined }) {
  const { cast, face, send } = useTable(), [who, setWho] = useState<string | null>(null), [good, setGood] = useState<Good | null>(null), [why, setWhy] = useState<string | null>(null)
  const her = who ? cast.fighter(who) : null, has = (id: string, one: Good) => !!night.order.heroes.find((hero) => hero.id === id)?.keepsakes?.includes(rpg.campKeepsake(one))
  const work = () => {
    if (!who || !good) return
    const reply = send({ type: 'rpg/camp', who, good })
    if (reply.ok) onDone(); else setWhy(reply.why)
  }
  // A camp made at this lamp, or tonight's last one when there's no more to make (docs/city.md, "Camp").
  const made = rpg.campsOf(night).find((one) => one.street === night.street) ?? (!rpg.mayCamp(night) ? night.camp : undefined)
  if (made) return <section className="nw-rest"><h2>{title}</h2><p className="nw-gave">{W.camp.made(W.goods[made.good], cast.fighter(made.who).name)}<span>{W.camp.tonight}</span></p>
    <div><button type="button" className="hw-command hw-on" onClick={onDone}><span>{W.up}</span></button></div></section>
  return <section className="nw-rest nw-camp" aria-label={title}><h2>{title}</h2>
    <p className="nw-label">{W.camp.who}</p>
    <div className="nw-seats">{night.order.party.map((id) => { const one = cast.fighter(id); return <button type="button" key={id} aria-pressed={who === id} style={{ background: GLASS[one.sheet.element].hue } as CSSProperties} onClick={() => setWho(id)}><i className="hw-face">{face(id, false)}</i>{one.name}</button> })}</div>
    <p className="nw-label">{W.camp.what}</p>
    <ul className="nw-goods">{goods.map((one) => {
      const already = !!who && has(who, one), keepsake = rpg.campKeepsake(one)
      return <li key={one}><button type="button" aria-pressed={good === one} data-good={one} onClick={() => setGood(one)}>
        <b>{W.goods[one]}</b><small>{already ? W.camp.has : W.charm[GOODS[one]]}</small><span className="hw-sr">{BATTLE.keepsake[keepsake]}</span></button></li>
    })}</ul>
    {why && <p role="alert">{why}</p>}
    <div><button type="button" className="hw-command hw-on" data-do="work" disabled={!who || !good} onClick={work}><span>{her && good ? W.camp.made(W.goods[good], her.name) : W.camp.work}</span></button>
      <button type="button" className="hw-command" onClick={onDone}><span>{W.notNow}</span></button></div></section>
}
