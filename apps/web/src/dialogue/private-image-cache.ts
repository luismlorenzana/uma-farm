import type { Dexie, Table } from 'dexie'

const DEVICE_BYTES = 192 * 1024 * 1024

export interface PrivateImage {
  blob: Blob
  tag: string
}

export interface PrivateCacheScope { uid: string; revision: number }
interface Lease extends PrivateCacheScope { id: 'current'; key: string; bytes: number }
interface Picture extends PrivateImage { id: string; used: number }

let opening: Promise<Dexie> | undefined
function database() {
  opening ??= import('dexie').then(({ default: Database }) => {
    const db = new Database('uma-farm-owner-art')
    db.version(1).stores({ lease: 'id', pictures: 'id,used' })
    return db
  }).catch(error => { opening = undefined; throw error })
  return opening
}

async function transact<T>(run: (lease: Table<Lease, string>, pictures: Table<Picture, string>) => Promise<T>) {
  const db = await database()
  const lease = db.table<Lease, string>('lease')
  const pictures = db.table<Picture, string>('pictures')
  return db.transaction('rw', lease, pictures, () => run(lease, pictures))
}

/** A revoked lease fences requests that finish in a different tab after the copies were cleared. */
export async function openPrivateImageCache(scope: PrivateCacheScope, active: () => boolean) {
  const key = await transact(async (leases, pictures) => {
    const prior = await leases.get('current')
    if (!active()) return null
    if (prior?.uid === scope.uid && prior.revision === scope.revision) return prior.key
    await pictures.clear()
    const key = crypto.randomUUID()
    await leases.put({ ...scope, id: 'current', key, bytes: 0 })
    return key
  })
  if (key === null) return null
  return {
    get: (id: string) => transact(async (leases, pictures): Promise<PrivateImage | undefined> => {
      if ((await leases.get('current'))?.key !== key || !active()) return
      const picture = await pictures.get(id)
      if (picture) await pictures.update(id, { used: Date.now() })
      return picture
    }),
    put: (id: string, image: PrivateImage) => transact(async (leases, pictures) => {
      const lease = await leases.get('current')
      if (lease?.key !== key || !active() || image.blob.size > DEVICE_BYTES) return
      const before = await pictures.get(id)
      let bytes = lease.bytes - (before?.blob.size ?? 0) + image.blob.size
      await pictures.put({ ...image, id, used: Date.now() })
      while (bytes > DEVICE_BYTES) {
        const oldest = await pictures.orderBy('used').first()
        if (!oldest) break
        await pictures.delete(oldest.id)
        bytes -= oldest.blob.size
      }
      await leases.put({ ...lease, bytes })
    }),
    remove: (id: string) => transact(async (leases, pictures) => {
      const lease = await leases.get('current')
      if (lease?.key !== key || !active()) return
      const before = await pictures.get(id)
      if (!before) return
      await pictures.delete(id)
      await leases.put({ ...lease, bytes: lease.bytes - before.blob.size })
    }),
  }
}

export async function clearPrivateImageCache(uid?: string) {
  await transact(async (leases, pictures) => {
    if (uid && (await leases.get('current'))?.uid !== uid) return
    await pictures.clear()
    await leases.clear()
  })
}
