import { useEffect, useRef, useState } from 'react'
import { useHost } from './host'
import type { Arena } from './stage/arena'
import { Stick, thumb } from './Stick'
import { WORDS } from './words'

const LOWERED = 2.4, RAISED = 5.6, SPEED = 4.4
/** The grey street before the first fight: one thumb moves, the other raises the lantern. Ends when the lantern finds her. */
export function Walk({ arena, onFound }: { arena: Arena; onFound: () => void }) {
  const { sound } = useHost()
  const [raised, setRaised] = useState(false), [moved, setMoved] = useState(false)
  const push = useRef({ x: 0, y: 0 }), found = useRef(onFound)
  found.current = onFound
  const lift = (up: boolean) => { setRaised(up); arena.shine(up ? RAISED : LOWERED); sound.play(up ? 'lantern.raise' : 'lantern.lower'); sound.layers(up ? 2 : 1) }

  useEffect(() => {
    arena.walking = true; arena.shine(LOWERED); arena.walk(0, 0); sound.music('music.street'); sound.layers(1)
    let last = performance.now(), stride = 0, raf = requestAnimationFrame(function step(now) {
      const dt = Math.min(0.05, (now - last) / 1000), { x, y } = push.current, size = Math.hypot(x, y); last = now
      if (size > 0.12) {
        const much = Math.min(1, size) * SPEED * dt / size
        arena.walk(x * much, y * much * 0.8); setMoved(true)
        if ((stride += SPEED * dt) > 1.25) { stride = 0; sound.play('map.step') }
      }
      if (arena.walker.x > -8.2) { found.current(); return }
      raf = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(raf)
  }, [arena, sound])

  return <div className="hw-layer">
    <Stick push={push} onKey={key => { if (key === ' ') lift(!raised) }} />
    <p className="hw-goal"><b>{WORDS.walk.goal}</b>{raised && <span>{WORDS.walk.trail}</span>}</p>
    <button type="button" className={'hw-command hw-raise' + (raised ? ' hw-on' : moved ? ' hw-nudge' : '')} aria-pressed={raised} {...thumb(() => lift(!raised))}>{raised ? WORDS.walk.lower : WORDS.walk.raise}</button>
  </div>
}
