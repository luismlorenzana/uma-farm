import { idToken } from '@luismlorenzana/uma-kit/auth'
import { createRehearsal, LANTERNWELL_FILE, makeLanternwellRules, parseLanternwellEdition, type LanternwellEdition } from '@farm/domain'
import { FIREBASE } from '../app/firebase-config'
import { cachedBook, keepBook, profileId, readProfile } from './profile'

let request: Promise<LanternwellEdition | null> | undefined

class CatalogError extends Error {
  constructor(readonly status: number) { super('Lanternwell could not load.') }
}

async function read() {
  const token = await idToken(FIREBASE)
  const response = await fetch('/api/lanternwell/' + LANTERNWELL_FILE, {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    cache: 'no-store', signal: AbortSignal.timeout?.(12_000),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new CatalogError(response.status)
  const edition = parseLanternwellEdition(await response.json())
  return import.meta.env.PROD && edition.source !== 'accepted' ? null : edition
}

export function loadLanternwell() {
  request ??= read().finally(() => { request = undefined })
  return request
}

export async function loadLanternwellProfile(owner: string) {
  const saved = await cachedBook(owner).catch(() => undefined)
  let cached: LanternwellEdition | undefined
  try { cached = saved ? parseLanternwellEdition(saved) : undefined } catch { /* The current pack can still load. */ }
  let uploaded: LanternwellEdition | null
  try { uploaded = await loadLanternwell() }
  catch (error) {
    if (!cached || (error instanceof CatalogError && (error.status === 401 || error.status === 403))) throw error
    return cached
  }
  if (!uploaded) return null
  if (uploaded.source === 'draft' && !uploaded.campaign) {
    uploaded = { ...uploaded, campaign: { version: 1, scripts: [...createRehearsal(uploaded).values()] } }
  }
  if (cached && cached.source === uploaded.source) {
    const cachedId = await profileId(owner, cached)
    const newId = await profileId(owner, uploaded)
    if (cachedId !== newId) {
      const previous = await readProfile(cachedId, makeLanternwellRules(cached))
      if (previous.revision > 0) return cached
    }
  }
  await keepBook(owner, uploaded).catch(() => undefined)
  return uploaded
}
