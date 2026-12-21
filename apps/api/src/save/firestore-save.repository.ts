import { getApps, initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore, type DocumentSnapshot, type Firestore } from 'firebase-admin/firestore'
import { isOlderSave, parseStored, versionOf, type SaveEnvelope, type SaveV4 } from '@farm/domain'
import { cloudJsonValue, storedJson } from './document-json'
import { EMPTY_ENVELOPE, RevisionConflict, type SaveRepository } from './save.repository'

// Production persistence in the `farm` database (FIRESTORE_DATABASE; never `(default)`, which is uma-rpg's):
// `saves/{uid}` = { revision, save }, revision-checked inside a transaction. Copied from uma-rpg at 30a322a. `save` is
// JSON text or gzip bytes. When a newer save version first replaces a stored one (the farm's
// v5 over a save from before it), the stored document is copied whole to `saveBackups/{uid}-v{n}`, so the older farm
// can be read back by hand. A refused upload waits in `saveRescues/{uid}`, newest only. The server never changes a save;
// it stores what the app sent.


export class FirestoreSaveRepository implements SaveRepository {
  constructor(private readonly databaseId: string, private readonly family?: 'official') {}

  private collection(kind: 'saves' | 'saveBackups' | 'saveRescues') {
    return this.family === 'official' ? 'officialValley' + kind[0]!.toUpperCase() + kind.slice(1) : kind
  }

  private db(): Firestore {
    return getFirestore(getApps()[0] ?? initializeApp(), this.databaseId)
  }

  private static envelope(snapshot: DocumentSnapshot): SaveEnvelope {
    if (!snapshot.exists) return EMPTY_ENVELOPE
    const data = snapshot.data() as { revision?: unknown; save?: unknown }
    return { revision: Number(data.revision ?? 0), save: parseStored(storedJson(data.save)) }
  }

  async load(uid: string): Promise<SaveEnvelope> {
    return FirestoreSaveRepository.envelope(await this.db().collection(this.collection('saves')).doc(uid).get())
  }

  put(uid: string, baseRevision: number, save: SaveV4): Promise<SaveEnvelope> {
    const db = this.db()
    const ref = db.collection(this.collection('saves')).doc(uid)
    return db.runTransaction(async (tx) => {
      const snapshot = await tx.get(ref)
      const current = FirestoreSaveRepository.envelope(snapshot)
      const storedVersion = versionOf(current.save)
      if (current.revision !== baseRevision || save.version < storedVersion || (current.save && 'forge' in current.save && current.save.forge && !save.forge)) throw new RevisionConflict(current)
      if (current.save && 'relationshipCredits' in current.save && current.save.relationshipCredits && !save.relationshipCredits) {
        throw new RevisionConflict(current)
      }
      if (current.save && 'calendar' in current.save && save.calendar.start !== current.save.calendar.start) {
        throw new RevisionConflict(current)
      }
      if ((current.save && !isOlderSave(current.save) && current.save.version !== 5) && (save.calendar.expandedAt !== current.save.calendar.expandedAt
        || save.calendar.finishingContest !== current.save.calendar.finishingContest)) throw new RevisionConflict(current)
      if (snapshot.exists && save.version > storedVersion) {
        tx.set(db.collection(this.collection('saveBackups')).doc(`${uid}-v${storedVersion}`), { ...snapshot.data(), backedUpAt: FieldValue.serverTimestamp() })
      }
      const next = { revision: baseRevision + 1, save }
      tx.set(ref, { revision: next.revision, save: cloudJsonValue(save), updatedAt: FieldValue.serverTimestamp() })
      return next
    })
  }

  async rescue(uid: string, upload: unknown, reason: string): Promise<void> {
    await this.db().collection(this.collection('saveRescues')).doc(uid).set({ upload: cloudJsonValue(upload), reason, rescuedAt: FieldValue.serverTimestamp() })
  }
}
