import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { accountPreferencesApi } from '../api/client'
import { changePrivatePreference, openPrivatePreference, usePrivatePreference } from './private-preference'
import { usePrivateSplashMode } from './private-splashes'

it('restores the saved preference and ignores a late response after sign-out', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const load = vi.spyOn(accountPreferencesApi, 'load').mockResolvedValue({ privateSplashes: false, revision: 0 })
  const save = vi.spyOn(accountPreferencesApi, 'save').mockResolvedValue({ privateSplashes: true, revision: 1 })
  const host = document.createElement('div')
  const root = createRoot(host)
  function Probe() { return <span>{`${usePrivateSplashMode()}:${usePrivatePreference().value?.revision ?? '-'}`}</span> }
  try {
    await act(async () => root.render(<Probe />))
    await act(async () => { openPrivatePreference('owner') })
    expect(host.textContent).toBe('false:0')
    await act(async () => changePrivatePreference(true))
    expect(host.textContent).toBe('true:1')
    expect(save).toHaveBeenCalledWith({ privateSplashes: true, revision: 0 })
    load.mockResolvedValueOnce({ privateSplashes: true, revision: 1 })
    await act(async () => { openPrivatePreference('owner') })
    expect(host.textContent).toBe('true:1')
    load.mockResolvedValueOnce({ privateSplashes: false, revision: 2 })
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    await act(async () => document.dispatchEvent(new Event('visibilitychange')))
    expect(host.textContent).toBe('false:2')
    load.mockResolvedValueOnce({ privateSplashes: true, revision: 1 })
    await act(async () => { openPrivatePreference('owner'); openPrivatePreference(null) })
    expect(host.textContent).toBe('false:-')
  } finally {
    await act(async () => { openPrivatePreference(null); root.unmount() })
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  }
})
