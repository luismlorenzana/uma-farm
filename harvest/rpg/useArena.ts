import { useEffect, useRef, useState, type RefObject } from 'react'
import { useHost } from './host'
import { Arena } from './stage/arena'

/** The stage on its canvas, for as long as the screen is open. It sleeps while the game is hidden. */
export function useArena(): { canvas: RefObject<HTMLCanvasElement | null>; arena: Arena | null; ready: boolean; failed: boolean } {
  const canvas = useRef<HTMLCanvasElement>(null), { still } = useHost()
  const [arena, setArena] = useState<Arena | null>(null), [ready, setReady] = useState(false), [failed, setFailed] = useState(false)
  useEffect(() => {
    const at = canvas.current
    if (!at) return
    let made: Arena
    try { made = new Arena(at) } catch (error) { console.error('The Hollow could not open its stage:', error); setFailed(true); setReady(true); return }
    const size = new ResizeObserver(() => made.resize()); size.observe(at)
    const seen = () => { if (document.visibilityState === 'hidden') made.stop(); else made.start() }
    document.addEventListener('visibilitychange', seen); made.start(); setArena(made)
    // A phone that can't keep up gets the lighter picture, once, after it has settled.
    let frames = 0, since = 0, raf = requestAnimationFrame(function count(now) {
      if (++frames === 3) setReady(true)
      if (frames === 40) since = now
      if (frames === 130) { if ((now - since) / 90 > 27) made.lighter(); return }
      raf = requestAnimationFrame(count)
    })
    return () => { cancelAnimationFrame(raf); size.disconnect(); document.removeEventListener('visibilitychange', seen); made.dispose(); setArena(null) }
  }, [])
  useEffect(() => { if (arena) arena.still = still }, [arena, still])
  return { canvas, arena, ready, failed }
}
