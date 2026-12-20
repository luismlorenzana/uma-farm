import { lanternwellBookPath } from '../../packages/domain/src/lanternwell/release.ts'

export const FARM_ORIGIN = 'https://uma-farm.web.app'

export async function verifyLanternwellOperatorRuntime({ expectedBuild, release, request = fetch }) {
  if (typeof expectedBuild !== 'string' || !/^[a-f0-9]{40}$/.test(expectedBuild)) {
    throw new Error('Supply the exact deployed Farm build for Lanternwell selection.')
  }
  const get = path => request(new URL(path, FARM_ORIGIN), {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15000),
  })
  const response = await get('/api/ready')
  if (!response.ok) throw new Error('Farm production readiness returned HTTP ' + response.status)
  const ready = await response.json()
  if (!ready?.ok || ready.build !== expectedBuild || ready.regional !== true) {
    throw new Error('Farm production readiness does not match the expected deployed regional build.')
  }
  const paths = ['release.json', 'rehearsal.json', lanternwellBookPath(release)]
  const guards = await Promise.all(paths.map(async path => {
    const response = await get('/api/lanternwell/' + path)
    const status = response.status
    await response.arrayBuffer()
    if (status !== 401) throw new Error('Farm Lanternwell owner guard returned HTTP ' + status + ' for ' + path)
    return [path, status]
  }))
  return { build: ready.build, unsignedOwnerRoutes: Object.fromEntries(guards) }
}
