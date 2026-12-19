import { idToken } from '@luismlorenzana/uma-kit/auth'
import { createContentClient } from '@luismlorenzana/uma-kit/content'
import { isLanternwellWebp, lanternwellAssetPath, type LanternwellAsset } from '@farm/domain'
import { FIREBASE } from '../app/firebase-config'
import { openContentCache } from '../content/cache'

const standard = createContentClient({
  token: () => idToken(FIREBASE),
  cache: openContentCache(),
  fetch: (url, init) => {
    const path = new URL(url)
    path.pathname = path.pathname.replace(/^\/api\/content\//, '/api/lanternwell/')
    return fetch(path, { ...init, cache: 'no-store', signal: AbortSignal.timeout?.(12_000) })
  },
})

export async function readLanternwellAsset(asset: LanternwellAsset) {
  const path = lanternwellAssetPath(asset.sha256)
  const data = await standard.pack(path, { path, ...asset })
  if (!isLanternwellWebp(data)) throw new Error('Lanternwell standard image is damaged.')
  return data
}
