import { useState, type CSSProperties } from 'react'
import { CAST } from './cast'
import { useHost } from './host'
import './rpg.css'
import { Page } from './Page'
import StoryBattle from './StoryBattle'
import Streets from './Streets'
import { GLASS, VARIABLES } from './theme'
import { WORDS } from './words'

/** `/next/rpg`: a night out in the streets, and the slice's three fights by themselves, to play as often as you like.
 * Whatever you closed in the middle opens by itself. */
export default function Hollow() {
  const { state, sound } = useHost(), [turn, setTurn] = useState(0), [which, setWhich] = useState<string | null>(() => (state.night ? 'night' : state.fight?.order.encounter ?? null)), [seed] = useState(() => 1 + Math.floor(Math.random() * 2 ** 30))
  const go = (encounter: string) => { sound.play('turn.confirm'); setWhich(encounter) }
  if (which === 'page') return <div className="hw" style={VARIABLES as CSSProperties} data-ready><Page onDone={() => setWhich(null)} /></div>
  if (which === 'night') return <Streets key={turn} seed={seed + turn} onDone={() => { setTurn(turn + 1); setWhich(null) }} />
  if (which) return <StoryBattle key={which + turn} encounter={which} heroine={CAST[turn % CAST.length]!.id} onDone={() => { if (which === 'first') setTurn(turn + 1); sound.music(null); setWhich(null) }} />
  return <div className="hw hw-menu" style={VARIABLES as CSSProperties} data-ready>
    <h1>{WORDS.pick.title}</h1>
    <button type="button" className="hw-big" onClick={() => go('night')}><span className="hw-stripes">{CAST.map(one => <i key={one.id} style={{ background: GLASS[one.element].hue }} />)}</span><b>{WORDS.night.title}</b><small>{WORDS.night.note}</small></button>
    {([['first', WORDS.pick.first, WORDS.pick.firstNote, [CAST[turn % CAST.length]!]], ['five', WORDS.pick.five, WORDS.pick.fiveNote, CAST], ['masks', WORDS.pick.masks, WORDS.pick.masksNote, CAST]] as const).map(([id, title, note, who]) =>
      <button type="button" key={id} onClick={() => go(id)}><span className="hw-stripes">{who.map(one => <i key={one.id} style={{ background: GLASS[one.element].hue }} />)}</span><b>{title}</b><small>{note}</small></button>)}
    <button type="button" className="hw-yours" onClick={() => go('page')}>{WORDS.page.title}</button>
  </div>
}
