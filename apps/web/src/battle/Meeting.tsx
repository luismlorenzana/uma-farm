// One fight, from the street going grey to its end. Her opening has her first Bloom before it: the scene has just lit the lantern.
import * as rpg from '@farm/rules/battle'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Fight } from './Fight'
import { Glass } from './Glass'
import { useTable } from './host'
import './hollow.css'
import { VARIABLES } from './theme'
import { useStage } from './useStage'

/** How long her first Bloom holds, and how much longer for each letter of what she says. A tap goes on. */
const BLOOM = 4600, LETTER = 55
/** `begin` asks the save for the fight, if it isn't on already. `more` says there's another after it. `region` is the part of the
 * Hollow it's in, when that isn't the home crossing's: a city's op is fought in its own mirror. */
export function Meeting({ begin, more, onDone, region }: { begin: () => void; more: boolean; onDone: (report: rpg.BattleReport) => void; region?: rpg.RegionId | undefined }) {
  const { state, sound } = useTable(), { canvas, stage, ready, paper } = useStage(), began = useRef(false)
  useEffect(() => { if (stage && ready && region) stage.dress?.(region) }, [stage, ready, region])
  // A fight you closed in the middle opens where it was, with no way in.
  const [part, setPart] = useState<'opening' | 'bloom' | 'fight'>(() => (state.fight?.moves.length || state.fight?.now.over ? 'fight' : 'opening'))
  useEffect(() => { if (!began.current) { began.current = true; begin() } }, [begin])
  const on = !!state.fight, alone = state.fight?.order.encounter === 'first'
  useEffect(() => {
    if (!stage || !ready || !on || part !== 'opening') return
    let live = true
    void stage.flood(1, 1).then(() => stage.wait(alone ? 200 : 350)).then(() => { sound.play('turn.hers'); return stage.flood(0, alone ? 700 : 1100) }).then(() => { if (live) setPart(alone ? 'bloom' : 'fight') })
    return () => { live = false }
  }, [stage, ready, on, part, alone, sound])

  return <div className="hw" data-hollow data-alone={alone || undefined} style={VARIABLES as CSSProperties} data-ready={ready || undefined}>
    <canvas key={paper ? 'paper' : 'street'} ref={canvas} className="hw-stage" aria-hidden="true" />
    {part === 'bloom' && <Bloom id={state.fight!.order.heroes[0]!.id} onDone={() => setPart('fight')} />}
    {stage && ready && on && part === 'fight' && <Fight stage={stage} more={more} onDone={onDone} />}
    <div className="hw-cover" aria-hidden="true" />
  </div>
}

/** Her first Bloom. It happens once in her life, so she gets the whole screen. */
function Bloom({ id, onDone }: { id: string; onDone: () => void }) {
  const { sound, cast, lines } = useTable(), done = useRef(onDone), who = cast.fighter(id), { dress, dressDark, trim } = who.look, line = lines.first(id, 'first-bloom')
  done.current = onDone
  useEffect(() => { sound.music('bloom'); const timer = setTimeout(() => done.current(), BLOOM + (line?.length ?? 0) * LETTER); return () => clearTimeout(timer) }, [sound, line])
  return <button type="button" className="hw-bloom" aria-label={`${who.name}${line ? `. ${line}` : ''}`} onClick={onDone}><Glass who={who} hues={[dress, trim, dressDark, dress]} title={who.name} />{line && <span className="hw-bloom-line">{line}</span>}</button>
}
