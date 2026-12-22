import { useEffect, useRef } from 'react'
import type { Fighter } from './cast'
import { Glass } from './Glass'
import { useHost } from './host'
import { WORDS } from './words'

const LENGTH = 4600
/** Her first Bloom. It happens once in her life, so she gets the whole screen; a tap skips it. */
export function Bloom({ who, onDone }: { who: Fighter; onDone: () => void }) {
  const { sound } = useHost(), done = useRef(onDone), { dress, dressDark, trim } = who.look
  done.current = onDone
  useEffect(() => { sound.music('music.bloom'); const timer = setTimeout(() => done.current(), LENGTH); return () => clearTimeout(timer) }, [sound])
  return <button type="button" className="hw-bloom" aria-label={who.name + '. ' + WORDS.bloom.skip} onClick={onDone}><Glass who={who} hues={[dress, trim, dressDark, dress]} title={who.name} /></button>
}
