import { rpg } from '@farm/domain'
import { useEffect, useState } from 'react'
import { Bloom } from './Bloom'
import { CAST, heroSpec, type Fighter } from './cast'
import { Fight } from './Fight'
import { useHost } from './host'
import './rpg.css'
import { VARIABLES } from './theme'
import { Evening, type Tonight } from './Evening'
import { useArena } from './useArena'
import { Walk } from './Walk'
import { WORDS } from './words'

export type Which = 'first' | 'five' | 'masks'
/** One fight, from the street to its end. Her opening has the walk, the corner and her first Bloom before it; with all five it
 * opens on the street and goes. */
export default function Night({ which, who, seed, difficulty, onDone }: { which: Which; who: Fighter; seed: number; difficulty?: rpg.Difficulty; onDone: (report: rpg.BattleReport) => void }) {
  const { state, send, sound, hasSound, muted, mute } = useHost(), { canvas, arena, ready, failed } = useArena()
  // A fight you closed in the middle opens where it was.
  const [part, setPart] = useState<'evening' | 'walk' | 'cornered' | 'bloom' | 'fight'>(() => (state.fight ? 'fight' : which === 'masks' ? 'evening' : 'walk')), [tonight, setTonight] = useState<Tonight>({ bonds: [], noticed: false }), [walking, setWalking] = useState(false)
  const team = which === 'first' ? [who] : CAST
  const order: rpg.Order = { party: team.map(one => one.id), bonds: tonight.bonds, noticed: tonight.noticed, encounter: which, seed, heroes: team.map(one => heroSpec(one, which === 'first', state.petals?.[one.id])), ...(which !== 'first' && { panes: [...new Set<rpg.Element>(['dream', ...state.glass, 'tide', 'thorn'])].slice(0, 3) }), ...(difficulty && { difficulty }) }
  const fight = () => { const reply = send({ type: 'rpg/begin', order }); if (reply.ok) setPart('fight') }

  useEffect(() => {
    if (!arena || !ready || part !== 'walk') return
    const fades = arena.flood(1, 1).then(() => arena.wait(350)).then(() => { sound.play('city.fades'); return arena.flood(0, 1500) })
    if (which !== 'first') { void fades.then(fight); return }
    arena.set([{ who }], rpg.prepare(order).foes, true); arena.trail(who.look.dress)
    void fades.then(() => arena.wait(500)).then(() => setWalking(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arena, ready, part === 'walk'])
  const corner = () => { setPart('cornered'); arena!.corner(); sound.play('map.noticed'); sound.music(null) }
  const lift = () => { sound.play('lantern.raise'); setPart('bloom') }

  return <div className="hw" style={VARIABLES as React.CSSProperties} data-ready={ready || undefined}>
    <canvas ref={canvas} className="hw-stage" />
    {failed && <p className="hw-failed">{WORDS.failed}</p>}
    {arena && walking && part === 'walk' && <Walk arena={arena} onFound={corner} />}
    {part === 'cornered' && <div className="hw-layer hw-cornered"><p><b>{who.name}</b>{WORDS.cornered.line}</p><button type="button" className="hw-command hw-raise hw-nudge" onClick={lift}>{WORDS.cornered.button}</button></div>}
    {part === 'evening' && <Evening onDone={spent => { setTonight(spent); setPart('walk') }} />}
    {part === 'bloom' && <Bloom who={who} onDone={fight} />}
    {arena && ready && part === 'fight' && state.fight && <Fight arena={arena} onDone={onDone} />}
    <div className="hw-cover" />
    {hasSound && <button type="button" className="hw-mute" aria-pressed={muted} aria-label={muted ? 'Sound on' : 'Sound off'} onClick={() => mute(!muted)}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9h4l6-5v16l-6-5H3z" />{muted ? <path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" strokeWidth="2.2" /> : <path d="M16 8q3 4 0 8m3-11q5 7 0 14" stroke="currentColor" strokeWidth="2.2" fill="none" />}</svg></button>}
  </div>
}
