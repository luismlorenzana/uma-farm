import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, type DocumentSnapshot } from 'firebase-admin/firestore'
import { canonicalLanternwell, parseCanonEnvelope, type CanonEnvelope, type CanonSave } from '@farm/domain'
import { cloudJsonValue, storedJson } from './document-json'

export const CANON_SAVE_REPOSITORY = Symbol('CANON_SAVE_REPOSITORY')
const EMPTY: CanonEnvelope = { revision: 0, save: null }

export interface CanonSaveRepository {
  load(owner: string): Promise<CanonEnvelope>
  put(owner: string, baseRevision: number, save: CanonSave): Promise<CanonEnvelope>
}

export class CanonRevisionConflict extends Error {
  constructor(readonly current: CanonEnvelope) { super('Lanternwell cloud revision conflict.') }
}

export class CanonCloudSizeError extends Error {}

function nextEnvelope(current: CanonEnvelope, baseRevision: number, save: CanonSave) {
  if (current.save && canonicalLanternwell(current.save) === canonicalLanternwell(save)) return current
  if (current.revision !== baseRevision || (current.save &&
      (save.pin.commands < current.save.pin.commands ||
        canonicalLanternwell(current.save.commands) !== canonicalLanternwell(save.commands.slice(0, current.save.commands.length))))) {
    throw new CanonRevisionConflict(current)
  }
  return { revision: baseRevision + 1, save }
}

export class FirestoreCanonSaves implements CanonSaveRepository {
  constructor(private readonly databaseId: string) {}

  private db() {
    return getFirestore(getApps()[0] ?? initializeApp(), this.databaseId)
  }

  private envelope(snapshot: DocumentSnapshot, owner: string): CanonEnvelope {
    if (!snapshot.exists) return EMPTY
    const data = snapshot.data()!
    return parseCanonEnvelope({ revision: data.revision, save: storedJson(data.save) }, owner)
  }

  async load(owner: string) {
    return this.envelope(await this.db().collection('lanternwellCanonSaves').doc(owner).get(), owner)
  }

  put(owner: string, baseRevision: number, save: CanonSave) {
    const encoded = cloudJsonValue(save)
    if (Buffer.byteLength(encoded) > 950_000) throw new CanonCloudSizeError()
    const db = this.db()
    const ref = db.collection('lanternwellCanonSaves').doc(owner)
    return db.runTransaction(async tx => {
      const current = this.envelope(await tx.get(ref), owner)
      const next = nextEnvelope(current, baseRevision, save)
      if (next !== current) tx.set(ref, { revision: next.revision, save: encoded })
      return next
    })
  }
}

export class LocalCanonSaves implements CanonSaveRepository {
  private queue: Promise<unknown> = Promise.resolve()
  constructor(private readonly file: string) {}

  private async read(): Promise<Record<string, CanonEnvelope>> {
    try { return JSON.parse(await readFile(this.file, 'utf8')) as Record<string, CanonEnvelope> }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      return {}
    }
  }

  private run<T>(action: () => Promise<T>): Promise<T> {
    const result = this.queue.then(action)
    this.queue = result.catch(() => undefined)
    return result
  }

  load(owner: string) {
    return this.run(async () => {
      const rows = await this.read()
      return Object.hasOwn(rows, owner) ? parseCanonEnvelope(rows[owner], owner) : EMPTY
    })
  }

  put(owner: string, baseRevision: number, save: CanonSave) {
    return this.run(async () => {
      const rows = await this.read()
      const current = Object.hasOwn(rows, owner) ? parseCanonEnvelope(rows[owner], owner) : EMPTY
      const next = nextEnvelope(current, baseRevision, save)
      if (next === current) return current
      const temporary = this.file + '.tmp'
      await mkdir(dirname(temporary), { recursive: true })
      await writeFile(temporary, JSON.stringify({ ...rows, [owner]: next }))
      await rename(temporary, this.file)
      return next
    })
  }
}
