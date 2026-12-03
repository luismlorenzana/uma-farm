// One signed-in content client for uma-platform's master data release, through the API's proxy (`/api/master`).
import { idToken } from '@luismlorenzana/uma-kit/auth'
import { createContentClient } from '@luismlorenzana/uma-kit/content'
import { FIREBASE } from '../app/firebase-config'
import { openContentCache } from './cache'
import type { ReleaseManifest } from '@luismlorenzana/uma-data'

const options: Parameters<typeof createContentClient>[0] = {
  token: () => idToken(FIREBASE),
  cache: openContentCache(),
  fetch: (url, init) => {
    const path = new URL(url)
    if (path.pathname.startsWith('/api/content/regional/')) {
      path.pathname = path.pathname.replace('/api/content/regional/', '/api/region/')
      return fetch(path, { ...init, cache: 'no-store' })
    }
    return path.pathname.startsWith('/api/master/files/') ? fetch(url, { ...init, cache: 'no-store' }) : fetch(url, init)
  },
}
let current = createContentClient(options)
export function setScopedMaster(manifest: ReleaseManifest) {
  current.dispose()
  current = createContentClient({ ...options, manifest })
}
export const CONTENT = {
  release: () => current.release(),
  manifest: () => current.manifest(),
  refresh: () => current.refresh(),
  artUrl: (path: string) => current.artUrl(path),
  pack: (...args: Parameters<typeof current.pack>) => current.pack(...args),
  packUrl: (path: string) => current.packUrl(path),
  hold: (path: string) => current.hold(path),
  dispose: () => current.dispose(),
}
