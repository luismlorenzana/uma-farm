import { idToken } from '@luismlorenzana/uma-kit/auth'
import { LANTERNWELL_FILE, parseLanternwellCatalog, type LanternwellCatalog } from '@farm/domain'
import { FIREBASE } from '../app/firebase-config'

let request: Promise<LanternwellCatalog | null> | undefined

async function read() {
  const token = await idToken(FIREBASE)
  const response = await fetch('/api/lanternwell/' + LANTERNWELL_FILE, {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    cache: 'no-store',
    signal: AbortSignal.timeout?.(12_000),
  })
  if (response.status === 404) return null
  if (!response.ok) throw new Error('Lanternwell could not load.')
  const catalog = parseLanternwellCatalog(await response.json())
  return import.meta.env.PROD && catalog.source !== 'accepted' ? null : catalog
}

export function loadLanternwell() {
  if (!request) {
    request = read().finally(() => { request = undefined })
  }
  return request
}
