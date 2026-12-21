import { canonicalLanternwell, parseCanonEnvelope } from '@farm/domain'
import { ApiError, canonSaveApi } from '../api/client'
import { readCanonArchive } from './delivery'
import { acknowledgeCanonCloud, canonLocal, openCanonCloud, type CanonLocal, type ProfileView } from './profile'

export type CanonSync = { kind: 'synced'; view?: ProfileView } | { kind: 'conflict'; cloudRevision: number }

async function reconcile(owner: string, local: CanonLocal | undefined, input: unknown): Promise<CanonSync> {
  const cloud = parseCanonEnvelope(input, owner)
  if (local && cloud.revision < local.cloudRevision) return { kind: 'conflict', cloudRevision: cloud.revision }
  if (local && cloud.save && canonicalLanternwell(local.save) === canonicalLanternwell(cloud.save)) {
    await acknowledgeCanonCloud(owner, local, cloud.revision)
    return { kind: 'synced' }
  }
  if (cloud.revision !== (local?.cloudRevision ?? 0)) {
    if (!cloud.save || (local && local.epoch !== local.syncedEpoch)) return { kind: 'conflict', cloudRevision: cloud.revision }
    const view = await openCanonCloud(owner, cloud, local, readCanonArchive)
    return { kind: 'synced', view }
  }
  if (!local || local.epoch === local.syncedEpoch) return { kind: 'synced' }
  try {
    const written = parseCanonEnvelope(await canonSaveApi.put(local.cloudRevision, local.save), owner)
    if (canonicalLanternwell(written.save) !== canonicalLanternwell(local.save)) {
      throw new Error('Lanternwell returned a different cloud save.')
    }
    await acknowledgeCanonCloud(owner, local, written.revision)
    return { kind: 'synced' }
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      const current = (error.body as { current?: unknown } | null)?.current
      const conflict = parseCanonEnvelope(current, owner)
      if (canonicalLanternwell(conflict.save) === canonicalLanternwell(local.save)) {
        await acknowledgeCanonCloud(owner, local, conflict.revision)
        return { kind: 'synced' }
      }
      return { kind: 'conflict', cloudRevision: conflict.revision }
    }
    throw error
  }
}

export async function syncCanonSave(owner: string) {
  const [local, cloud] = await Promise.all([canonLocal(owner), canonSaveApi.load()])
  return reconcile(owner, local, cloud)
}

export async function useCanonCloudSave(owner: string, revision: number) {
  const [local, fetched] = await Promise.all([canonLocal(owner), canonSaveApi.load()])
  const cloud = parseCanonEnvelope(fetched, owner)
  if (cloud.revision !== revision) throw new Error('The other device saved again. Check for updates first.')
  return openCanonCloud(owner, cloud, local, readCanonArchive, true)
}
