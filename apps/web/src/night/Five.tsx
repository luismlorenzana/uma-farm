// Changing your five at a lamp you've mended (docs/night.md, "The night's extras"): anybody whose party chat you've had, up to five.
// Whoever stays is as she was, and whoever comes in is rested. The rules say so; this only chooses.
import type * as rpg from '@farm/rules/battle'
import { useState } from 'react'
import { useTable } from '../battle/host'
import type { Others } from './Streets'
import { WORDS as W } from './words'

export function Five({ night, others, onDone }: { night: rpg.Night; others: Others; onDone: () => void }) {
  const { face } = useTable(), [picked, setPicked] = useState<string[]>([...night.order.party]), [busy, setBusy] = useState(false)
  const toggle = (id: string) => setPicked(picked.includes(id) ? picked.filter((one) => one !== id) : picked.length < 5 ? [...picked, id] : picked)
  const same = picked.length === night.order.party.length && picked.every((id, i) => id === night.order.party[i])
  const go = async () => {
    if (same) return onDone()
    setBusy(true)
    const ok = await others.onChange(picked)
    setBusy(false)
    if (ok) onDone()
  }
  return <section className="nw-rest nw-camp" aria-label={W.five.title}><h2>{W.five.title}</h2>
    <p className="nw-label">{W.five.pick(picked.length)}</p>
    <div className="nw-seats nw-many">{others.choices.map(({ id, name }) => <button type="button" key={id} aria-pressed={picked.includes(id)} data-who={id} onClick={() => toggle(id)}><i className="hw-face">{face(id, false)}</i>{name}</button>)}</div>
    <div><button type="button" className="hw-command hw-on" data-do="these" disabled={!picked.length || busy} onClick={() => void go()}><span>{busy ? W.five.reading : W.five.these}</span></button>
      <button type="button" className="hw-command" onClick={onDone}><span>{W.notNow}</span></button></div></section>
}
