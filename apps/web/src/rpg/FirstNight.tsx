import { rpg } from '@farm/domain'
import { useEffect, useState } from 'react'
import { Bloom } from './Bloom'
import { heroSpec, type Fighter } from './cast'
import { Fight } from './Fight'
import { useHost } from './host'
import './rpg.css'
import { VARIABLES } from './theme'
import { useArena } from './useArena'
import { Walk } from './Walk'
import { WORDS } from './words'

/** Her opening's fight, from the street going grey to the win: the walk, the corner, her first Bloom and the fight. */
export default function FirstNight({ who, seed, difficulty, onDone }: { who: Fighter; seed: number; difficulty?: rpg.Difficulty; onDone: (report: rpg.BattleReport) => void }) {
  const { state, send, sound, muted, mute } = useHost(), { canvas, arena, ready, failed } = useArena()
  // A fight you closed in the middle opens where it was.
  const [part, setPart] = useState<'walk' | 'cornered' | 'bloom' | 'fight'>(() => (state.fight ? 'fight' : 'walk'))
  const [walking, setWalking] = useState(false)
  const order: rpg.Order = { party: [who.id], bonds: [], encounter: 'first', seed, heroes: [heroSpec(who)], ...(difficulty && { difficulty }) }

  useEffect(() => {
    if (!arena || !ready || part !== 'walk') return
    arena.set(who, rpg.prepare(order).foes, true); arena.trail(who.look.dress); void arena.flood(1, 1).then(() => arena.wait(350)).then(() => { sound.play('city.fades'); return arena.flood(0, 1500) }).then(() => arena.wait(500)).then(() => setWalking(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arena, ready])
  const corner = () => { setPart('cornered'); arena!.corner(); sound.play('map.noticed'); sound.music(null) }
  const lift = () => { sound.play('lantern.raise'); setPart('bloom') }
  const fight = () => { const reply = send({ type: 'rpg/begin', order }); if (reply.ok) setPart('fight') }

  return <div className="hw" style={VARIABLES as React.CSSProperties} data-ready={ready || undefined}>
    <canvas ref={canvas} className="hw-stage" />
    {failed && <p className="hw-failed">{WORDS.failed}</p>}
    {arena && walking && part === 'walk' && <Walk arena={arena} onFound={corner} />}
    {part === 'cornered' && <div className="hw-layer hw-cornered"><p><b>{who.name}</b>{WORDS.cornered.line}</p><button type="button" className="hw-command hw-raise hw-nudge" onClick={lift}>{WORDS.cornered.button}</button></div>}
    {part === 'bloom' && <Bloom who={who} onDone={fight} />}
    {arena && ready && part === 'fight' && state.fight && <Fight arena={arena} onDone={onDone} />}
    <div className="hw-cover" />
    <button type="button" className="hw-mute" aria-pressed={muted} aria-label={muted ? 'Sound on' : 'Sound off'} onClick={() => mute(!muted)}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9h4l6-5v16l-6-5H3z" />{muted ? <path d="M16 9l5 6m0-6l-5 6" stroke="currentColor" strokeWidth="2.2" /> : <path d="M16 8q3 4 0 8m3-11q5 7 0 14" stroke="currentColor" strokeWidth="2.2" fill="none" />}</svg></button>
  </div>
}
