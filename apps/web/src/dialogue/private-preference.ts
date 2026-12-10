import { useSyncExternalStore } from 'react'
import { accountPreferencesApi, type AccountPreferences } from '../api/client'
import { setPrivateSplashMode } from './private-splashes'

let account: string | null = null
let generation = 0
let session = 0
let loading: AbortController | undefined
let channel: BroadcastChannel | undefined
type Preference = { value: AccountPreferences | null; busy: boolean; error?: string }
let current: Preference = { value: null, busy: false }
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
const update = (next: Preference) => { current = next; for (const notify of listeners) notify() }
export const usePrivatePreference = () => useSyncExternalStore(subscribe, () => current, () => current)

function clearCopies(uid?: string) {
  return import('./private-image-cache').then(module => module.clearPrivateImageCache(uid)).catch(() => undefined)
}

function applyPreference(uid: string, value: AccountPreferences) {
  setPrivateSplashMode(value.privateSplashes === true, { uid, revision: value.revision })
  if (!value.privateSplashes) void clearCopies(uid)
  update({ value, busy: false })
}

function loadPreference() {
  const uid = account
  if (!uid || current.busy) return
  loading?.abort()
  const abort = new AbortController()
  loading = abort
  const request = ++generation
  update({ value: current.value, busy: true })
  void accountPreferencesApi.load(abort.signal).then(value => {
    if (request !== generation) return
    applyPreference(uid, value)
  }, () => {
    if (request !== generation) return
    setPrivateSplashMode(false)
    update({ value: null, busy: false, error: 'Couldn’t load this setting.' })
  })
}

/** A different authentication session always drops the old account's displayed images immediately. */
export function openPrivatePreference(uid: string | null, knownSignedOut = false) {
  const activeSession = ++session
  generation++
  loading?.abort()
  const prior = account
  if (prior && prior !== uid) {
    channel?.postMessage('clear')
    void clearCopies(prior)
  } else if (knownSignedOut && !uid) void clearCopies()
  channel?.close()
  channel = undefined
  account = uid
  setPrivateSplashMode(false)
  update({ value: null, busy: false })
  const foreground = () => { if (activeSession === session && document.visibilityState === 'visible') loadPreference() }
  if (uid) {
    if (typeof window.BroadcastChannel === 'function') {
      const connected = channel = new BroadcastChannel(`uma-farm-private-mode:${uid}`)
      connected.onmessage = ({ data }) => {
        if ((data !== 'clear' && data !== 'refresh') || activeSession !== session) return
        generation++
        loading?.abort()
        setPrivateSplashMode(false)
        update({ value: null, busy: false })
        if (data === 'refresh') loadPreference()
      }
    }
    loadPreference()
    document.addEventListener('visibilitychange', foreground)
  }
  return () => {
    document.removeEventListener('visibilitychange', foreground)
    if (activeSession !== session) return
    generation++
    loading?.abort()
    setPrivateSplashMode(false)
    channel?.close()
    channel = undefined
    // Keep the last identity until the next auth state tells us it signed out or changed.
  }
}

export function retryPrivatePreference() { loadPreference() }

export async function changePrivatePreference(privateSplashes: boolean) {
  const { value, busy } = current
  const uid = account
  if (!uid || !value || busy) return
  const request = generation
  if (!privateSplashes) {
    setPrivateSplashMode(false)
    void clearCopies(uid)
  }
  update({ value, busy: true })
  try {
    const saved = await accountPreferencesApi.save({ privateSplashes, revision: value.revision })
    if (request !== generation) return
    channel?.postMessage('refresh')
    applyPreference(uid, saved)
  } catch {
    if (request !== generation) return
    update({ value, busy: false, error: 'Couldn’t save this setting. Try again.' })
  }
}
