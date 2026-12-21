// The API client (copied from uma-rpg at 30a322a): same-origin `/api`, proxied by Vite in dev and rewritten to Cloud Run by
// Firebase Hosting in production, with the kit's ID token.
import { CANON_SAVE_PATH, type CanonEnvelope, type CanonSave, type SaveEnvelope, type StoredSave } from '@farm/domain'

import { officialValley } from '../app/valley-profile'

let tokenProvider: () => Promise<string | null> = async () => null
export function setTokenProvider(fn: () => Promise<string | null>): void {
  tokenProvider = fn
}

export class ApiError extends Error {
  readonly path: string
  readonly status: number
  readonly body: unknown
  constructor(path: string, status: number, body: unknown) {
    super(`API ${status} on ${path}`)
    this.name = 'ApiError'
    this.path = path
    this.status = status
    this.body = body
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await tokenProvider()
  const res = await fetch(path, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
  })
  const text = await res.text()
  const body: unknown = text ? JSON.parse(text) : null
  if (!res.ok) throw new ApiError(path, res.status, body)
  return body as T
}

/** The owner cache supplies a validator explicitly. Private PNGs never go through the ordinary HTTP or SW cache. */
export async function fetchPrivateSplash(normalHash: string, signal: AbortSignal, preview = false, known?: string) {
  const token = await tokenProvider()
  if (!token || signal.aborted) return null
  const res = await fetch(`/api/private-splashes/${normalHash}${preview ? '?view=preview' : ''}`, {
    signal, cache: 'no-store', redirect: 'error', headers: { Authorization: `Bearer ${token}`, ...(known ? { 'If-None-Match': known } : {}) },
  })
  if (res.status === 304 && known && res.headers.get('ETag') === known) return 'valid' as const
  if (res.status === 429 || res.status >= 500) throw new Error('Private art temporarily unavailable.')
  if (!res.ok || res.headers.get('content-type') !== 'image/png') return null
  const tag = res.headers.get('ETag')
  return { blob: await res.blob(), tag: tag && /^"[a-f0-9]{64}"$/.test(tag) ? tag : null }
}

export interface AccountPreferences { privateSplashes: boolean; revision: number }
export const accountPreferencesApi = {
  load: (signal?: AbortSignal) => request<AccountPreferences>('/api/account/preferences', { cache: 'no-store', signal }),
  save: (value: AccountPreferences) => request<AccountPreferences>('/api/account/preferences', { method: 'PATCH', cache: 'no-store', body: JSON.stringify(value) }),
}

const savePath = officialValley ? '/api/save/official-valley' : '/api/save'
export const saveApi = {
  load: () => request<SaveEnvelope>(savePath),
  put: (baseRevision: number, save: StoredSave) => request<SaveEnvelope>(savePath, { method: 'PUT', body: JSON.stringify({ baseRevision, save }) }),
}

/** The stored envelope a 409 carries, or null when the error isn't a revision conflict. */
export function conflictEnvelope(error: unknown): SaveEnvelope | null {
  if (!(error instanceof ApiError) || error.status !== 409) return null
  const current = (error.body as { current?: SaveEnvelope } | null)?.current
  return current && typeof current.revision === 'number' ? current : null
}

export const canonSaveApi = {
  load: () => request<CanonEnvelope>(CANON_SAVE_PATH, { cache: 'no-store', signal: AbortSignal.timeout(10_000) }),
  put: (baseRevision: number, save: CanonSave) => request<CanonEnvelope>(CANON_SAVE_PATH, { method: 'PUT',
    cache: 'no-store', signal: AbortSignal.timeout(10_000), body: JSON.stringify({ baseRevision, save }) }),
}
