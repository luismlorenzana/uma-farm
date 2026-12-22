// The Hollow by itself, for building it: http://localhost:5194/src/rpg/dev.html. Never built or shipped. It keeps its save on
// this device under its own name, so it can't touch a real one. When uma-engine's shell lands, /next/rpg replaces it.
import { rpg } from '@farm/domain'
import { lazy, StrictMode, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import { HostProvider, type Host, type Reply } from './host'
import extension from './next'
import { createHollowSound, SILENT, SOUND } from './sound'

const KEY = 'farm.rpg-dev'
const Screen = lazy(extension.screens[0]!.load)
const kept = (): rpg.RpgState => { try { return JSON.parse(localStorage.getItem(KEY) ?? '') as rpg.RpgState } catch { return rpg.startRpg() } }

function Dev() {
  const [state, setState] = useState(kept), now = useRef(state)
  const [muted, setMuted] = useState(false), [size, setSize] = useState({ w: innerWidth, h: innerHeight })
  const sound = useMemo(() => (SOUND ? createHollowSound() : SILENT), [])
  useEffect(() => { const measure = () => setSize({ w: innerWidth, h: innerHeight }); addEventListener('resize', measure); return () => removeEventListener('resize', measure) }, [])
  const send = useCallback((command: rpg.RpgCommand): Reply => {
    try { now.current = rpg.applyRpg(now.current, command) } catch (error) { if (error instanceof rpg.Refusal) return { ok: false, why: error.message }; throw error }
    localStorage.setItem(KEY, JSON.stringify(now.current)); setState(now.current)
    return { ok: true, state: now.current }
  }, [])
  const turned = size.h > size.w
  const host: Host = { state, send, sound, hasSound: SOUND, muted, mute: on => { setMuted(on); sound.mute(on) }, still: matchMedia('(prefers-reduced-motion: reduce)').matches, turned }
  const frame: CSSProperties = { position: 'fixed', left: 0, top: 0, width: turned ? size.h : size.w, height: turned ? size.w : size.h, transformOrigin: '0 0', transform: turned ? `translate(${size.w}px, 0) rotate(90deg)` : undefined }
  return <HostProvider value={host}><div style={frame}><Suspense fallback={null}><Screen /></Suspense></div></HostProvider>
}
document.body.style.cssText = 'margin:0;overflow:hidden;background:#17161a;overscroll-behavior:none'
createRoot(document.getElementById('root')!).render(<StrictMode><Dev /></StrictMode>)
