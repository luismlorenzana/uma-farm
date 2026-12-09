import { useSyncExternalStore } from 'react'
import { accountPreferencesApi, type AccountPreferences } from '../api/client'
import { setPrivateSplashMode } from './private-splashes'

let account: string | null = null
let generation = 0
type Preference = { value: AccountPreferences | null; busy: boolean; error?: string }
let current: Preference = { value: null, busy: false }
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
const update = (next: Preference) => { current = next; for (const notify of listeners) notify() }
export const usePrivatePreference = () => useSyncExternalStore(subscribe, () => current, () => current)

/** A different authentication session always drops the old account's displayed images immediately. */
export function openPrivatePreference(uid: string | null) {
  const abort = new AbortController()
  const request = ++generation
  account = uid
  setPrivateSplashMode(false)
  update({ value: null, busy: !!uid })
  if (uid) void accountPreferencesApi.load(abort.signal).then(value => {
    if (request !== generation) return
    setPrivateSplashMode(value.privateSplashes === true)
    update({ value, busy: false })
  }, () => {
    if (request === generation) update({ value: null, busy: false, error: 'Couldn’t load this setting.' })
  })
  return () => { abort.abort(); if (request === generation) openPrivatePreference(null) }
}

export function retryPrivatePreference() { openPrivatePreference(account) }

export async function changePrivatePreference(privateSplashes: boolean) {
  const { value, busy } = current
  if (!account || !value || busy) return
  const request = generation
  if (!privateSplashes) setPrivateSplashMode(false)
  update({ value, busy: true })
  try {
    const saved = await accountPreferencesApi.save({ privateSplashes, revision: value.revision })
    if (request !== generation) return
    setPrivateSplashMode(saved.privateSplashes)
    update({ value: saved, busy: false })
  } catch {
    if (request !== generation) return
    update({ value, busy: false, error: 'Couldn’t save this setting. Try again.' })
  }
}
