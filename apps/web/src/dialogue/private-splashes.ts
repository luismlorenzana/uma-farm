import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { fetchPrivateSplash } from '../api/client'

let enabled = false
const listeners = new Set<() => void>()

/** Only the authenticated account preference can enable this in a production session. */
export function setPrivateSplashMode(next: boolean): void {
  if (next === enabled) return
  enabled = next
  listeners.forEach(listener => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
export const usePrivateSplashMode = () => useSyncExternalStore(subscribe, () => enabled, () => false)

let previews = 0
const waiting = new Set<() => void>()

function previewSlot(signal: AbortSignal): Promise<(() => void) | null> {
  if (signal.aborted) return Promise.resolve(null)
  return new Promise(resolve => {
    function cancel() { waiting.delete(grant); resolve(null) }
    function grant() {
      waiting.delete(grant)
      signal.removeEventListener('abort', cancel)
      previews++
      resolve(() => { previews--; waiting.values().next().value?.() })
    }
    if (previews < 2) grant()
    else { waiting.add(grant); signal.addEventListener('abort', cancel, { once: true }) }
  })
}

export function usePrivateSplash(normalHash: string | null, preview = false) {
  const enabled = usePrivateSplashMode()
  const hash = enabled && normalHash && /^[a-f0-9]{64}$/.test(normalHash) ? normalHash : null
  const request = useMemo(() => ({ hash }), [hash])
  const [settled, setSettled] = useState<{ request: typeof request; url: string | null } | null>(null)
  useEffect(() => {
    if (!request.hash) return
    const abort = new AbortController()
    let url: string | null = null
    const finish = (picture: string | null) => {
      if (abort.signal.aborted) return
      clearTimeout(timeout)
      if (!picture && url) { URL.revokeObjectURL(url); url = null }
      setSettled({ request, url: picture })
    }
    let timeout: ReturnType<typeof setTimeout> | undefined
    const hash = request.hash
    void (async () => {
      const release = preview ? await previewSlot(abort.signal) : () => undefined
      if (!release) return
      let freed = false
      const free = () => { if (!freed) { freed = true; release() } }
      try {
        if (abort.signal.aborted) return
        abort.signal.addEventListener('abort', free, { once: true })
        timeout = setTimeout(() => { finish(null); abort.abort() }, 7_000)
        let blob: Blob | null
        try {
          const small = preview ? await fetchPrivateSplash(hash, abort.signal, true) : null
          blob = small ?? await fetchPrivateSplash(hash, abort.signal)
        }
        catch (error) {
          if (abort.signal.aborted || preview) throw error
          blob = await fetchPrivateSplash(hash, abort.signal)
        }
        if (abort.signal.aborted) return
        if (!blob) { finish(null); return }
        url = URL.createObjectURL(blob)
        const image = new Image()
        image.src = url
        await image.decode()
        finish(url)
      } catch { finish(null) }
      finally { abort.signal.removeEventListener('abort', free); free() }
    })()
    return () => {
      clearTimeout(timeout)
      abort.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [request, preview])
  const current = settled?.request === request ? settled : null
  return { enabled, loading: !!hash && !current, url: current?.url ?? null }
}

/** Earned cards fetch owner variants only while visible. Full-size views have priority over this queue. */
export function usePrivateSplashPreview(normalHash: string | null) {
  const ref = useRef<HTMLSpanElement>(null)
  const enabled = usePrivateSplashMode()
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!enabled || !normalHash || !element) return
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return }
    const observer = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting))
    observer.observe(element)
    return () => { observer.disconnect(); setVisible(false) }
  }, [enabled, normalHash])
  const { url } = usePrivateSplash(visible ? normalHash : null, true)
  return { ref, url }
}
