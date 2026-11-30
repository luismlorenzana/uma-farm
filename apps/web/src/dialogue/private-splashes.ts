import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { fetchPrivateSplash } from '../api/client'

let enabled = false
const listeners = new Set<() => void>()

/** Kept in memory. Closing or reloading Farm always returns to standard art. */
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

export function usePrivateSplash(normalHash: string | null) {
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
    // A cold request or a lost connection may delay fallback briefly, never stall the scene.
    const timeout = setTimeout(() => { finish(null); abort.abort() }, 2_500)
    void fetchPrivateSplash(request.hash, abort.signal).then(async blob => {
      if (abort.signal.aborted) return
      if (!blob) { finish(null); return }
      url = URL.createObjectURL(blob)
      const image = new Image()
      image.src = url
      await image.decode()
      finish(url)
    }).catch(() => finish(null))
    return () => {
      clearTimeout(timeout)
      abort.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [request])
  const current = settled?.request === request ? settled : null
  return { enabled, loading: !!hash && !current, url: current?.url ?? null }
}
