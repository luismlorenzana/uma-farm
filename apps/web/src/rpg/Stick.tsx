import { useEffect, useRef, useState, type RefObject } from 'react'
import { useHost } from './host'
import { WORDS } from './words'

/** Eats the click that follows a touch we've already acted on. Otherwise it lands on whatever has just opened under the finger. */
function swallow(pointer: number) {
  const eat = (event: MouseEvent) => { if (event.detail) { event.stopPropagation(); event.preventDefault(); stop() } }
  const up = (event: PointerEvent) => { if (event.pointerId === pointer) setTimeout(stop, 80) }
  const stop = () => { window.removeEventListener('click', eat, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true) }
  window.addEventListener('click', eat, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true)
}
/** A button for the right thumb while the left one's still pushing. A phone sends no click for a second finger, so it acts the
 * moment it's touched; a keyboard or a screen reader still clicks it. */
export const thumb = (act: () => void) => ({
  onPointerDown: (event: React.PointerEvent) => { if (event.button === 0) { event.stopPropagation(); swallow(event.pointerId); act() } },
  onClick: (event: React.MouseEvent) => { if (event.detail === 0) act() },
})
/** The left thumb: put it down anywhere on the left and push. Arrow keys and WASD do the same on a computer. Writes where
 * it's pushing into `push`, so nothing redraws while you walk. */
export function Stick({ push, onKey, hint = true }: { push: RefObject<{ x: number; y: number }>; onKey?: (key: string) => void; hint?: boolean }) {
  const { turned } = useHost(), [stick, setStick] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null), [moved, setMoved] = useState(false)
  const touch = useRef<number | null>(null), pressed = useRef(onKey)
  pressed.current = onKey
  useEffect(() => {
    const held = new Set<string>(), read = () => {
      const x = Number(held.has('ArrowRight') || held.has('d')) - Number(held.has('ArrowLeft') || held.has('a')), y = Number(held.has('ArrowDown') || held.has('s')) - Number(held.has('ArrowUp') || held.has('w'))
      push.current = { x, y }; if (x || y) setMoved(true)
    }
    const down = (event: KeyboardEvent) => { if (event.repeat) return; held.add(event.key); if (/^(Arrow|[wasd]$)/.test(event.key)) read(); else pressed.current?.(event.key) }
    const up = (event: KeyboardEvent) => { if (held.delete(event.key)) read() }
    const away = () => { held.clear(); push.current = { x: 0, y: 0 } }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', away)
    return () => { away(); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', away) }
  }, [push])
  const local = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    return turned ? { x: event.clientY - box.top, y: box.right - event.clientX } : { x: event.clientX - box.left, y: event.clientY - box.top }
  }
  const release = (event: React.PointerEvent) => { if (event.pointerId === touch.current) { touch.current = null; push.current = { x: 0, y: 0 }; setStick(null) } }
  return <div className="hw-pad" onPointerDown={event => { if (touch.current !== null) return; touch.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); setStick({ ...local(event), dx: 0, dy: 0 }) }}
    onPointerMove={event => {
      if (event.pointerId !== touch.current || !stick) return
      const at = local(event), dx = at.x - stick.x, dy = at.y - stick.y, size = Math.max(1, Math.hypot(dx, dy) / 44)
      push.current = { x: dx / size / 44, y: dy / size / 44 }; setStick({ ...stick, dx: dx / size, dy: dy / size }); setMoved(true)
    }} onPointerUp={release} onPointerCancel={release}>
    {stick ? <span className="hw-stick" style={{ left: stick.x, top: stick.y }}><i style={{ transform: `translate(${stick.dx}px,${stick.dy}px)` }} /></span>
      : <span className="hw-stick hw-stick-rest"><i />{hint && !moved && <b>{WORDS.walk.move}</b>}</span>}
  </div>
}
