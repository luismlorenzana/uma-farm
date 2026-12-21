// The device save (copied from uma-rpg at 30a322a): one Dexie row holding the whole save, its last synced
// revision and a dirty flag. Safety copies sit beside it: a save kept on this device before anything replaced it, the
// newest five for each account. Dexie loads only when device I/O starts.
import { officialValley } from '../app/valley-profile'
import { OFFICIAL_VALLEY_DEVICE_DB, VALLEY_DEVICE_DB } from './device-storage'
import type { Dexie, Table } from 'dexie'
import { parseStored, SAVE_VERSION, versionOf, type StoredSave } from '@farm/domain'

export interface SaveRow {
  id: 'main'
  /** Whose save this is; a different signed-in uid never reads it. */
  uid: string
  /** The server revision this save is based on (0: never synced). */
  revision: number
  /** As stored: the farm's v4, or (read as its version and account) an older save that starts over. */
  save: StoredSave
  /** Changed since the last successful sync. */
  dirty: boolean
  /** When the server last held everything here, so "not backed up since" survives a restart. */
  lastSyncedAt?: string | null
}

/** Why a safety copy exists: a newer save replaced unsynced changes, a restore replaced this save, this device's save
 * couldn't be read (kept as it was, for a later build that can), or the farm started over from an older save with
 * unsynced play. */
export type SafetyReason = 'replaced' | 'restore' | 'unreadable' | 'wiped' | 'roster-upgrade'
export interface SafetyCopy {
  id?: number
  uid: string
  reason: SafetyReason
  at: string
  revision: number
  save: unknown
}
/** The safety copies an account keeps on a device. */
export const SAFETY_COPIES = 5

let databasePromise: Promise<Dexie> | null = null
function database(): Promise<Dexie> {
  databasePromise ??= (async () => {
    const { default: DexieDb } = await import('dexie')
    const opened = new DexieDb(officialValley ? OFFICIAL_VALLEY_DEVICE_DB : VALLEY_DEVICE_DB)
    opened.version(1).stores({ save: 'id', safety: '++id, uid' })
    return opened
  })().catch((error: unknown) => { databasePromise = null; throw error })
  return databasePromise
}
const saveTable = async (): Promise<Table<SaveRow, string>> => (await database()).table<SaveRow, string>('save')
const safetyTable = async (): Promise<Table<SafetyCopy, number>> => (await database()).table<SafetyCopy, number>('safety')

export const db = {
  save: {
    get: async (id: string) => (await saveTable()).get(id),
    put: async (row: SaveRow) => (await saveTable()).put(row),
    clear: async () => (await saveTable()).clear(),
  },
  safety: {
    clear: async () => (await safetyTable()).clear(),
  },
}

/** The account's safety copies, newest first. */
export async function safetyCopies(uid: string): Promise<SafetyCopy[]> {
  try {
    return (await (await safetyTable()).where('uid').equals(uid).sortBy('id')).reverse()
  } catch {
    return []
  }
}

/** Keeps a save, dropping the account's oldest past `SAFETY_COPIES`. False when it couldn't be kept: nothing may then
 * replace it. */
export async function addSafetyCopy(copy: Omit<SafetyCopy, 'id'>): Promise<boolean> {
  try {
    const table = await safetyTable()
    await table.add(copy)
    const stale = (await safetyCopies(copy.uid)).filter(c => c.reason !== 'roster-upgrade').slice(SAFETY_COPIES).flatMap((c) => (c.id === undefined ? [] : [c.id]))
    await table.bulkDelete(stale)
    return true
  } catch {
    return false
  }
}

export async function readSafetyCopy(id: number): Promise<SafetyCopy | undefined> {
  return (await safetyTable()).get(id)
}

export async function removeSafetyCopy(id: number): Promise<void> {
  await (await safetyTable()).delete(id)
}

export async function readSaveRow(uid: string): Promise<SaveRow | null> {
  let row: SaveRow | undefined
  try {
    row = await db.save.get('main')
    if (!row || row.uid !== uid) return null
    // An older save reads as its version and account (boot starts it over). An unreadable row is kept as a safety copy,
    // since boot then falls back to the server's save and writes over it.
    return versionOf(row.save) > SAVE_VERSION ? row : { ...row, save: parseStored(row.save) }
  } catch {
    if (row?.uid === uid) await addSafetyCopy({ uid, reason: 'unreadable', at: new Date().toISOString(), revision: row.revision, save: row.save })
    return null
  }
}

/** The account's device save exactly as stored, unparsed (what a safety copy keeps), or null. */
export async function readStoredRow(uid: string): Promise<unknown> {
  try {
    const row = await db.save.get('main')
    return row?.uid === uid ? row.save : null
  } catch {
    return null
  }
}

/** A roster upgrade and its original save land in one transaction. If either write fails, the original stays active. */
export async function writeRosterUpgrade(row: SaveRow, source: StoredSave, fromDevice = false, stillCurrent = () => true): Promise<void> {
  const dexie = await database()
  const main = dexie.table<SaveRow, string>('save')
  const safety = dexie.table<SafetyCopy, number>('safety')
  try {
    await dexie.transaction('rw', main, safety, async () => {
      const current = await main.get('main')
      if (!stillCurrent()) throw new Error('The active save changed')
      if (fromDevice && (!current || current.uid !== row.uid || current.revision !== row.revision
          || JSON.stringify(parseStored(current.save)) !== JSON.stringify(source))) {
        throw new Error('The original save changed')
      }
      if (!fromDevice && current?.uid === row.uid && current.save.version === 7
          && (current.revision > row.revision || current.save.account.updatedAt > row.save.account.updatedAt)) {
        throw new Error('A newer save is already on this device')
      }
      const original = fromDevice ? current!.save : source
      const backups = await safety.where('uid').equals(row.uid).toArray()
      if (!backups.some(copy => copy.reason === 'roster-upgrade' && copy.revision === row.revision
          && JSON.stringify(copy.save) === JSON.stringify(original))) {
        await safety.add({ uid: row.uid, reason: 'roster-upgrade', at: new Date().toISOString(), revision: row.revision, save: original })
      }
      if (!stillCurrent()) throw new Error('The active save changed')
      await main.put(row)
    })
  } catch {
    throw new Error('This device couldn’t keep a verified copy before upgrading this save. Try again.')
  }
}

export async function writeSaveRow(row: SaveRow): Promise<void> {
  try {
    await db.save.put(row)
  } catch {
    // IndexedDB unavailable (private mode): the store still holds the save and sync still backs it up.
  }
}
