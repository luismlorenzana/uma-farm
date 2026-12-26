import * as rpg from '@farm/rules/battle'
import { useState, type CSSProperties } from 'react'
import { CAST } from './cast'
import { useFighter, useHost } from './host'
import { Face } from './Hud'
import { Glass } from './Glass'
import { Mark } from './parts'
import { GLASS } from './theme'
import { WORDS } from './words'

const W = WORDS.page
/** Her page: who she is in a fight, her one rule, and two petals you can turn over. */
export function Page({ onDone }: { onDone: () => void }) {
  const { state, send } = useHost(), fighterOf = useFighter(), [id, setId] = useState(CAST[0]!.id)
  const her = fighterOf(id), sides = state.petals?.[id] ?? [0, 0], glass = GLASS[her.element], flourish = WORDS.flourish[her.flourish]
  const petal = (n: 0 | 1, on: rpg.Style | rpg.Part, skill: string) => <fieldset className="hw-petal"><legend>{W.on(skill)}</legend>
    {rpg.PETALS[on].map((one, side) => <button type="button" key={one} aria-pressed={sides[n] === side} onClick={() => { const next: [0 | 1, 0 | 1] = [...sides]; next[n] = side as 0 | 1; send({ type: 'rpg/petal', who: id, petals: next }) }}><b>{WORDS.petal[one][0]}</b><span>{WORDS.petal[one][1]}</span></button>)}
  </fieldset>
  return <div className="hw-page" style={{ '--hue': glass.hue } as CSSProperties}>
    <div className="hw-portrait" key={id}><Glass who={her} hues={[her.look.dress, her.look.trim, her.look.dressDark, her.look.dress]} title={her.name} fast /></div>
    <nav aria-label={W.title}>{CAST.map(one => { const who = fighterOf(one.id); return <button type="button" key={one.id} aria-pressed={one.id === id} aria-label={who.name} style={{ '--hue': GLASS[who.element].hue } as CSSProperties} onClick={() => setId(one.id)}><Face who={who} /></button> })}<button type="button" className="hw-command" onClick={onDone}>{W.back}</button></nav>
    <section><p className="hw-kind"><Mark element={her.element} />{glass.name}<i />{W.style[her.style]}<i />{W.part[her.part]}</p>
      <p className="hw-hers"><b>{flourish.name}</b><span>{flourish.does}</span></p>
      {petal(0, her.style, her.skill)}{petal(1, her.part, her.gift)}
    </section>
  </div>
}
