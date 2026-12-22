import { useState, type CSSProperties } from 'react'
import { CAST } from './cast'
import { useHost } from './host'
import './rpg.css'
import StoryBattle from './StoryBattle'
import { GLASS, VARIABLES } from './theme'
import { WORDS } from './words'

/** `/next/rpg`: the slice's three fights, to play as often as you like. A fight you closed in the middle opens by itself. */
export default function Hollow() {
  const { state, sound } = useHost(), [turn, setTurn] = useState(0), [which, setWhich] = useState<string | null>(() => state.fight?.order.encounter ?? null)
  const go = (encounter: string) => { sound.play('turn.confirm'); setWhich(encounter) }
  if (which) return <StoryBattle key={which + turn} encounter={which} heroine={CAST[turn % CAST.length]!.id} onDone={() => { if (which === 'first') setTurn(turn + 1); sound.music(null); setWhich(null) }} />
  return <div className="hw hw-menu" style={VARIABLES as CSSProperties} data-ready>
    <h1>{WORDS.pick.title}</h1>
    {([['first', WORDS.pick.first, WORDS.pick.firstNote, [CAST[turn % CAST.length]!]], ['five', WORDS.pick.five, WORDS.pick.fiveNote, CAST], ['masks', WORDS.pick.masks, WORDS.pick.masksNote, CAST]] as const).map(([id, title, note, who]) =>
      <button type="button" key={id} onClick={() => go(id)}><span className="hw-stripes">{who.map(one => <i key={one.id} style={{ background: GLASS[one.element].hue }} />)}</span><b>{title}</b><small>{note}</small></button>)}
  </div>
}
