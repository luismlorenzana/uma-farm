import { loadAuth } from '@luismlorenzana/uma-kit/auth'
import { CANON_SAVE_FAMILY } from '@farm/domain'
import { FIREBASE } from '../app/firebase-config'
import { FARM_DEVICE_ORIGIN, OFFICIAL_VALLEY_DEVICE_DB, VALLEY_DEVICE_DB } from '../save/device-storage'
import { requireCanonBook, type VerifiedBook } from './book'
import { LEGACY_TRAIL_KEY } from './model'
import { retireArchivedLanternwell } from './profile'

type ValleyDatabase = typeof VALLEY_DEVICE_DB | typeof OFFICIAL_VALLEY_DEVICE_DB
interface ValleyResult { saves: number; safety: number; unclassified: number }
interface DeviceRecord {
  id?: unknown
  uid?: unknown
  revision?: unknown
  dirty?: unknown
  reason?: unknown
  save?: { family?: unknown; account?: { uid?: unknown }; region?: { family?: unknown } }
}

const safetyReasons = new Set(['replaced', 'restore', 'unreadable', 'wiped', 'roster-upgrade'])
export const DEVICE_RETIREMENT_RECEIPT = 'farm.retired-device-progress.v1'

function matchesOwner(row: DeviceRecord, owner: string, database: ValleyDatabase) {
  const innerOwner = row.save?.account?.uid
  const family = row.save?.region?.family
  return row.uid === owner && (innerOwner === undefined || innerOwner === owner) &&
    (family === undefined || (family === 'official' && database === OFFICIAL_VALLEY_DEVICE_DB)) &&
    row.save?.family !== CANON_SAVE_FAMILY && 'save' in row &&
    typeof row.revision === 'number' && Number.isSafeInteger(row.revision) && row.revision >= 0
}

/** Existing version only. An empty origin is left empty and a blocked open never starts a later sweep. */
function retireValley(database: ValleyDatabase, owner: string, signal: AbortSignal, authorized: () => boolean) {
  return new Promise<ValleyResult | undefined>(resolve => {
    if (!authorized()) { resolve(undefined); return }
    let handle: IDBDatabase | undefined
    let transaction: IDBTransaction | undefined
    let absent = false
    let finished = false
    const count: ValleyResult = { saves: 0, safety: 0, unclassified: 0 }
    const finish = (result?: ValleyResult) => {
      if (finished) return
      finished = true
      signal.removeEventListener('abort', stop)
      handle?.close()
      resolve(result)
    }
    function stop() {
      try { transaction?.abort() } catch { /* It may already have settled. */ }
      finish()
    }
    const opened = indexedDB.open(database)
    signal.addEventListener('abort', stop, { once: true })
    opened.onblocked = () => finish()
    opened.onupgradeneeded = () => {
      absent = true
      opened.transaction?.abort()
    }
    opened.onerror = event => {
      event.preventDefault()
      finish(absent ? count : undefined)
    }
    opened.onsuccess = () => {
      handle = opened.result
      if (finished || !authorized()) { handle.close(); finish(); return }
      if (!handle.objectStoreNames.contains('save') || !handle.objectStoreNames.contains('safety')) { finish(); return }
      try {
        const write = handle.transaction(['save', 'safety'], 'readwrite')
        transaction = write
        write.oncomplete = () => finish(count)
        write.onabort = () => finish()
        handle.onversionchange = stop

        const save = write.objectStore('save')
        const safety = write.objectStore('safety')
        if (save.keyPath !== 'id' || safety.keyPath !== 'id' || !safety.indexNames.contains('uid')) {
          write.abort()
          return
        }

        const main = save.get('main')
        main.onsuccess = () => {
          if (!authorized()) { write.abort(); return }
          const row = main.result as DeviceRecord | undefined
          if (row?.uid !== owner) return
          if (row.id !== 'main' || typeof row.dirty !== 'boolean' || !matchesOwner(row, owner, database)) {
            count.unclassified++
            return
          }
          save.delete('main')
          count.saves++
        }

        const copies = safety.index('uid').openCursor(IDBKeyRange.only(owner))
        copies.onsuccess = () => {
          if (!authorized()) { write.abort(); return }
          const cursor = copies.result
          if (!cursor) return
          const row = cursor.value as DeviceRecord
          if (typeof cursor.primaryKey === 'number' && Number.isSafeInteger(cursor.primaryKey) && cursor.primaryKey > 0 &&
              row.id === cursor.primaryKey && typeof row.reason === 'string' && safetyReasons.has(row.reason) &&
              matchesOwner(row, owner, database)) {
            cursor.delete()
            count.safety++
          } else count.unclassified++
          cursor.continue()
        }
      } catch { stop() }
    }
  })
}

export async function retireDeviceProgress(owner: string, book: VerifiedBook, session: AbortSignal) {
  if (window.location.origin !== FARM_DEVICE_ORIGIN || session.aborted || !owner) return
  requireCanonBook(book)
  const auth = await loadAuth(FIREBASE)
  if (auth.currentUser?.uid !== owner || session.aborted) return

  const cleanup = new AbortController()
  const authorized = () => !session.aborted && !cleanup.signal.aborted && auth.currentUser?.uid === owner
  const stop = () => cleanup.abort()
  session.addEventListener('abort', stop, { once: true })
  const deadline = window.setTimeout(stop, 5000)
  const report = { status: 'pending' as 'pending' | 'complete', valley: 0, officialValley: 0,
    profiles: 0, checkpoints: 0, journals: 0, trail: 0, unclassified: 0 }
  const record = () => {
    try { sessionStorage.setItem(DEVICE_RETIREMENT_RECEIPT, JSON.stringify(report)) } catch { /* The sweep remains retryable. */ }
  }

  try {
    record()
    const pause = new Promise<void>(resolve => cleanup.signal.addEventListener('abort', () => resolve(), { once: true }))
    const sweep = Promise.allSettled([
      retireValley(VALLEY_DEVICE_DB, owner, cleanup.signal, authorized).then(result => {
        if (result) { report.valley = result.saves + result.safety; report.unclassified += result.unclassified }
        return !!result
      }),
      retireValley(OFFICIAL_VALLEY_DEVICE_DB, owner, cleanup.signal, authorized).then(result => {
        if (result) { report.officialValley = result.saves + result.safety; report.unclassified += result.unclassified }
        return !!result
      }),
      retireArchivedLanternwell(owner, cleanup.signal, authorized).then(result => {
        report.profiles = result.profiles
        report.checkpoints = result.checkpoints
        report.journals = result.journals
        report.unclassified += result.unclassified
        return true
      }),
    ])
    const completed = await Promise.race([sweep, pause])
    if (auth.currentUser?.uid !== owner || session.aborted) return
    try {
      if (sessionStorage.getItem(LEGACY_TRAIL_KEY) !== null) {
        sessionStorage.removeItem(LEGACY_TRAIL_KEY)
        report.trail = 1
      }
      if (completed?.every(part => part.status === 'fulfilled' && part.value) && !report.unclassified) report.status = 'complete'
    } catch { /* Keep the receipt pending while session storage is unavailable. */ }
    record()
    return report
  } finally {
    window.clearTimeout(deadline)
    session.removeEventListener('abort', stop)
  }
}
