import { useEffect, useRef, useState } from 'react'
import { useHost } from './host'
import type { Arena } from './stage/arena'
import { WORDS } from './words'

const LOWERED = 2.4, RAISED = 5.6, SPEED = 4.4
/** The grey street before the first fight: one thumb moves, the other raises the lantern. Ends when the lantern finds her. */
export function Walk({ arena, onFound }: { arena: Arena; onFound: () => void }) {
  const { sound, turned } = useHost()
  const [raised, setRaised] = useState(false), [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null), [moved, setMoved] = useState(false)
  const push = useRef({ x: 0, y: 0 }), keys = useRef(new Set<string>()), touch = useRef<number | null>(null), found = useRef(onFound)
  found.current = onFound
  const lift = (up: boolean) => { setRaised(up); arena.shine(up ? RAISED : LOWERED); sound.play(up ? 'lantern.raise' : 'lantern.lower'); sound.layers(up ? 2 : 1) }

  useEffect(() => {
    arena.walking = true; arena.shine(LOWERED); arena.walk(0, 0); sound.music('music.street'); sound.layers(1)
    let last = performance.now(), stride = 0, raf = requestAnimationFrame(function step(now) {
      const dt = Math.min(0.05, (now - last) / 1000), held = keys.current; last = now
      const kx = Number(held.has('ArrowRight') || held.has('d')) - Number(held.has('ArrowLeft') || held.has('a')), ky = Number(held.has('ArrowDown') || held.has('s')) - Number(held.has('ArrowUp') || held.has('w'))
      const x = push.current.x || kx, y = push.current.y || ky, size = Math.hypot(x, y)
      if (size > 0.12) {
        const much = Math.min(1, size) * SPEED * dt / size
        arena.walk(x * much, y * much * 0.8); setMoved(true)
        if ((stride += SPEED * dt) > 1.25) { stride = 0; sound.play('map.step') }
      }
      if (arena.walker.x > -8.2) { found.current(); return }
      raf = requestAnimationFrame(step)
    })
    const down = (event: KeyboardEvent) => { keys.current.add(event.key); if (event.key === ' ' && !event.repeat) document.getElementById('hw-raise')?.click() }
    const up = (event: KeyboardEvent) => keys.current.delete(event.key)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [arena, sound])

  const local = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    return turned ? { x: event.clientY - box.top, y: box.right - event.clientX } : { x: event.clientX - box.left, y: event.clientY - box.top }
  }
  const release = (event: React.PointerEvent) => { if (event.pointerId === touch.current) { touch.current = null; push.current = { x: 0, y: 0 }; setStick(null) } }
  return <div className="hw-layer">
    <div className="hw-pad" onPointerDown={event => { if (touch.current !== null) return; touch.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); setStick({ ...local(event), dx: 0, dy: 0 }) }}
      onPointerMove={event => {
        if (event.pointerId !== touch.current || !stick) return
        const at = local(event), dx = at.x - stick.x, dy = at.y - stick.y, size = Math.max(1, Math.hypot(dx, dy) / 44)
        push.current = { x: dx / size / 44, y: dy / size / 44 }; setStick({ ...stick, dx: dx / size, dy: dy / size })
      }} onPointerUp={release} onPointerCancel={release}>
      {stick ? <span className="hw-stick" style={{ left: stick.x, top: stick.y }}><i style={{ transform: `translate(${stick.dx}px,${stick.dy}px)` }} /></span>
        : <span className="hw-stick hw-stick-rest"><i />{!moved && <b>{WORDS.walk.move}</b>}</span>}
    </div>
    <p className="hw-goal"><b>{WORDS.walk.goal}</b>{raised && <span>{WORDS.walk.trail}</span>}</p>
    <button id="hw-raise" type="button" className={'hw-command hw-raise' + (raised ? ' hw-on' : moved ? ' hw-nudge' : '')} aria-pressed={raised} onClick={() => lift(!raised)}>{raised ? WORDS.walk.lower : WORDS.walk.raise}</button>
  </div>
}
