// One signed-in content client for uma-platform's master data release, through the API's proxy (`/api/master`).
import { idToken } from '@luismlorenzana/uma-kit/auth'
import { createContentClient } from '@luismlorenzana/uma-kit/content'
import { FIREBASE } from '../app/firebase-config'
import { openContentCache } from './cache'
import type { ReleaseManifest } from '@luismlorenzana/uma-data'
import type { TierFile } from '@farm/domain'

import { regionApi } from '../app/valley-profile'

const options: Parameters<typeof createContentClient>[0] = {
  token: () => idToken(FIREBASE),
  cache: openContentCache(),
  fetch: (url, init) => {
    const path = new URL(url)
    if (path.pathname.startsWith('/api/content/calendar-art/')) {
      path.pathname = path.pathname.replace('/api/content/calendar-art/', '/api/calendar-art/')
      return fetch(path, { ...init, cache: 'no-store', signal: AbortSignal.timeout?.(12_000) })
    }
    const regional = /^\/api\/content\/regional(-official)?\//.exec(path.pathname)
    if (regional) {
      path.pathname = (regional[1] ? '/api/region-official/' : '/api/region/') + path.pathname.slice(regional[0].length)
      return fetch(path, { ...init, cache: 'no-store', signal: AbortSignal.timeout?.(12_000) })
    }
    return path.pathname.startsWith('/api/master/files/') ? fetch(url, { ...init, cache: 'no-store' }) : fetch(url, init)
  },
}
export type FarmContentClient = ReturnType<typeof createContentClient>
const transport = createContentClient(options)
export const readCalendarPack = (...args: Parameters<typeof transport.pack>) => transport.pack(...args)

let current = transport

export function scopedMaster(manifest: ReleaseManifest, objects: ReadonlyMap<string, TierFile>): FarmContentClient {
  const files = new Map(manifest.files.map(file => {
    const object = objects.get(file.sha256)
    if (!object || object.bytes !== file.bytes) throw new Error('Master file is outside the scoped release.')
    return [file.path, object.path]
  }))
  return createContentClient({
    ...options,
    manifest,
    fetch: (url, init) => {
      const route = new URL(url)
      const prefix = '/api/master/files/'
      if (!route.pathname.startsWith(prefix)) return options.fetch!(url, init)
      const object = files.get(decodeURIComponent(route.pathname.slice(prefix.length)))
      if (!object) return Promise.resolve(new Response(null, { status: 404 }))
      route.pathname = regionApi + object
      return fetch(route, { ...init, cache: 'no-store', signal: AbortSignal.timeout?.(12_000) })
    },
  })
}

export function setScopedMaster(next: FarmContentClient) {
  const previous = current
  current = next
  if (previous !== transport) previous.dispose()
}

export const CONTENT = {
  release: () => current.release(),
  manifest: () => current.manifest(),
  refresh: () => current.refresh(),
  artUrl: (path: string) => current.artUrl(path),
  pack: (...args: Parameters<typeof transport.pack>) => transport.pack(...args),
  packUrl: (path: string) => current.packUrl(path),
  hold: (path: string) => current.hold(path),
  dispose: () => current.dispose(),
}
