import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { fetchPrivateSplash } from '../api/client'
import type { PrivateCacheScope } from './private-image-cache'

let session: { enabled: boolean; scope?: PrivateCacheScope } = { enabled: false }
let device: ReturnType<typeof import('./private-image-cache')['openPrivateImageCache']> | undefined
const listeners = new Set<() => void>()
const REUSE_BYTES = 16 * 1024 * 1024
const recent = new Map<string, Blob>()
let bytes = 0

function forget(key: string) {
  const entry = recent.get(key)
  if (entry) bytes -= entry.size
  recent.delete(key)
}

function reuse(key: string): Blob | undefined {
  const entry = recent.get(key)
  if (!entry) return
  recent.delete(key)
  recent.set(key, entry)
  return entry
}

function remember(key: string, blob: Blob) {
  if (blob.size > REUSE_BYTES) return
  forget(key)
  recent.set(key, blob)
  bytes += blob.size
  while (bytes > REUSE_BYTES) forget(recent.keys().next().value!)
}

/** Only the authenticated account preference can enable this in a production session. */
export function setPrivateSplashMode(enabled: boolean, scope?: PrivateCacheScope): void {
  if (!enabled && !session.enabled) return
  const current = session = { enabled, ...(enabled && scope ? { scope } : {}) }
  device = current.scope ? import('./private-image-cache').then(module =>
    module.openPrivateImageCache(current.scope!, () => session === current)).catch(() => null) : undefined
  recent.clear()
  bytes = 0
  listeners.forEach(listener => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
const disabled = { enabled: false }
const usePrivateSession = () => useSyncExternalStore(subscribe, () => session, () => disabled)
export const usePrivateSplashMode = () => usePrivateSession().enabled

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
  const currentSession = usePrivateSession()
  const enabled = currentSession.enabled
  const hash = enabled && normalHash && /^[a-f0-9]{64}$/.test(normalHash) ? normalHash : null
  const request = useMemo(() => ({ hash, currentSession }), [hash, currentSession])
  const [settled, setSettled] = useState<{ request: typeof request; url: string | null } | null>(null)
  useEffect(() => {
    if (!request.hash) return
    const abort = new AbortController()
    const isCurrent = () => !abort.signal.aborted && request.currentSession === session
    let url: string | null = null
    const finish = (picture: string | null) => {
      if (!isCurrent()) return
      clearTimeout(timeout)
      if (!picture && url) { URL.revokeObjectURL(url); url = null }
      setSettled({ request, url: picture })
    }
    let timeout: ReturnType<typeof setTimeout> | undefined
    const hash = request.hash
    const key = `${preview ? 'preview' : 'full'}:${hash}`
    const cache = device
    void (async () => {
      const cached = reuse(key)
      const release = preview && !cached ? await previewSlot(abort.signal) : () => undefined
      if (!release) return
      let freed = false
      const free = () => { if (!freed) { freed = true; release() } }
      try {
        if (!isCurrent()) return
        abort.signal.addEventListener('abort', free, { once: true })
        timeout = setTimeout(() => { finish(null); abort.abort() }, 7_000)
        const storage = await cache
        async function load(small: boolean, readStored = true) {
          const id = `${small ? 'preview' : 'full'}:${hash}`
          const prior = readStored ? await storage?.get(id).catch(() => undefined) : undefined
          if (!isCurrent()) return null
          const result = await fetchPrivateSplash(hash, abort.signal, small, prior?.tag)
          if (result === 'valid' && prior) return { id, image: prior, onDevice: true }
          if (result && result !== 'valid') return { id, image: result, onDevice: false }
          if (prior) void storage?.remove(id).catch(() => undefined)
          return null
        }
        let loaded: Awaited<ReturnType<typeof load>> = null
        try {
          if (!cached) loaded = (preview ? await load(true) : null) ?? await load(false)
        }
        catch (error) {
          if (abort.signal.aborted || preview) throw error
          loaded = await load(false)
        }
        async function decode(blob: Blob) {
          if (!isCurrent()) return null
          url = URL.createObjectURL(blob)
          const image = new Image()
          image.src = url
          await image.decode()
          return url
        }
        let blob = cached ?? loaded?.image.blob
        if (!blob || !isCurrent()) { finish(null); return }
        let decoded: string | null
        try { decoded = await decode(blob) }
        catch (error) {
          if (!loaded?.onDevice || !isCurrent()) throw error
          if (url) URL.revokeObjectURL(url)
          url = null
          await storage?.remove(loaded.id).catch(() => undefined)
          loaded = await load(loaded.id.startsWith('preview:'), false)
          blob = loaded?.image.blob
          decoded = blob ? await decode(blob) : null
        }
        if (decoded && blob && isCurrent()) {
          remember(key, blob)
          if (loaded && !loaded.onDevice && loaded.image.tag) {
            void storage?.put(loaded.id, { blob, tag: loaded.image.tag }).catch(() => undefined)
          }
        }
        finish(decoded)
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
