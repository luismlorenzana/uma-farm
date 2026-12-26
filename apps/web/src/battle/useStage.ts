import { useEffect, useRef, useState, type RefObject } from 'react'
import { useTable } from './host'
import { Arena } from './stage/arena'
import { Flat } from './stage/flat'
import type { FightStage } from './stage/stage'

/** Asked of a canvas of its own, so the real one is still free to be paper. */
function canDraw3D(): boolean {
  const probe = document.createElement('canvas').getContext('webgl2')
  probe?.getExtension('WEBGL_lose_context')?.loseContext()
  return !!probe
}
/** The stage on its canvas, for as long as the screen's open. It sleeps while the game is hidden. A phone that can't open the
 * street in 3D gets the fight on paper, so a story never stops at one. */
export function useStage(): { canvas: RefObject<HTMLCanvasElement | null>; stage: FightStage | null; ready: boolean; paper: boolean } {
  const canvas = useRef<HTMLCanvasElement>(null), { still } = useTable()
  // A canvas that has been asked for one kind of picture can't give another, so the paper one is a new one.
  const [stage, setStage] = useState<FightStage | null>(null), [ready, setReady] = useState(false), [paper, setPaper] = useState(false)
  useEffect(() => {
    const at = canvas.current
    if (!at) return
    let made: FightStage
    try { made = canDraw3D() && !paper ? new Arena(at) : new Flat(at) } catch (error) { console.warn('The street opens on paper here:', error); setPaper(true); return }
    const size = new ResizeObserver(() => made.resize()); size.observe(at)
    const seen = () => { if (document.visibilityState === 'hidden') made.stop(); else made.start() }
    document.addEventListener('visibilitychange', seen); made.start(); setStage(made)
    // A phone that can't keep up gets the lighter picture, once, after it has settled.
    let frames = 0, since = 0, raf = requestAnimationFrame(function count(now) {
      if (++frames === 3) setReady(true)
      if (frames === 40) since = now
      if (frames === 130) { if ((now - since) / 90 > 27) made.lighter(); return }
      raf = requestAnimationFrame(count)
    })
    return () => { cancelAnimationFrame(raf); size.disconnect(); document.removeEventListener('visibilitychange', seen); made.dispose(); setStage(null) }
  }, [paper])
  useEffect(() => { if (stage) stage.still = still }, [stage, still])
  return { canvas, stage, ready, paper }
}
