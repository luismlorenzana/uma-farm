import Dexie, { type Table } from 'dexie'
import { canonicalLanternwell, CANON_SAVE_FAMILY, LANTERNWELL_OPENING_ACTOR, lanternwellReturnPath, regionalPhaseKey, lanternwellCompatibility, LANTERNWELL_LEGACY_COMMAND_VERSION, LANTERNWELL_SAVE_VERSION, makeLanternwellRules, newLanternwellPlay,
  parseLanternwellPin, reduceLanternwell, type CanonEnvelope, type CanonSave, type LanternwellCommand, type LanternwellEdition, type LanternwellPin,
  type LanternwellPlay, type LanternwellRules, type LanternwellScope } from '@farm/domain'
import { legacyBook, requireCanonBook, verifyBook, type ReleaseChoice, type VerifiedBook } from './book'

import { mayorIdentity, type MayorIdentity } from './identity'

const LEGACY_VERSION = 1

interface LegacyRow { id: string; version: number; commands: LanternwellCommand[] }
interface LegacyBook { id: string; edition: LanternwellEdition }
export interface ProfileRef extends LanternwellScope { id: string; owner: string; restoredFrom?: string; family?: 'canon' }
export interface ProfileListing extends ProfileRef { release?: string; commands?: number }
export interface CheckpointListing extends LanternwellScope { id: string; release: string; revision: number }
interface ProfileRow extends LegacyRow, ProfileRef { pin: LanternwellPin; identity?: MayorIdentity; location?: string; journalKey?: string;
  syncEpoch?: number; syncedEpoch?: number; cloudRevision?: number }
interface BookRow { id: string; text: string }

export interface ProfileView {
  ref: ProfileRef
  pin: LanternwellPin
  revision: number
  identity?: MayorIdentity
  location?: string
  journalKey?: string
  play: LanternwellPlay
  rules: LanternwellRules
}

export type ReadArchive = (pin: LanternwellPin, kind: LanternwellScope['kind']) => Promise<VerifiedBook>

const database = new Dexie('uma-farm-lanternwell')
database.version(1).stores({ journals: 'id', books: 'id' })
database.version(2).stores({ profiles: 'id,owner', pinnedBooks: 'id' })
database.version(3).stores({ checkpoints: 'id,owner' })
const journals: Table<LegacyRow, string> = database.table('journals')
const books: Table<LegacyBook, string> = database.table('books')
const profiles: Table<ProfileRow, string> = database.table('profiles')
const pinnedBooks: Table<BookRow, string> = database.table('pinnedBooks')
const checkpoints: Table<ProfileRow, string> = database.table('checkpoints')

export function profileRef(owner: string, { kind, profile }: LanternwellScope): ProfileRef {
  return { id: JSON.stringify([owner, 'lanternwell', kind, profile]), owner, kind, profile }
}

function canonRef(owner: string): ProfileRef {
  return { id: JSON.stringify([owner, 'lanternwell-canon-souls']), owner, family: 'canon', kind: 'accepted', profile: 'canon' }
}

function isArchivedProfileKey(id: unknown, owner: string, kind: LanternwellScope['kind'], profile: string) {
  let encoded: unknown = id
  while (typeof encoded === 'string') {
    let tuple: unknown
    try { tuple = JSON.parse(encoded) } catch { return false }
    if (!Array.isArray(tuple) || tuple.length !== 4 || tuple[0] !== owner || tuple[1] !== 'lanternwell') return false
    if (tuple[2] !== 'checkpoint') return tuple[2] === kind && tuple[3] === profile
    const source = checkpointKey(tuple[3])
    if (!source || source.length >= encoded.length) return false
    encoded = source
  }
  return false
}

function checkpointKey(id: unknown): string | undefined {
  if (typeof id !== 'string') return
  let entry: unknown
  try { entry = JSON.parse(id) } catch { return }
  if (Array.isArray(entry) && entry.length === 4 && typeof entry[0] === 'string' &&
      Number.isSafeInteger(entry[3]) && entry[3] >= 0) {
    try { parseLanternwellPin({ release: entry[1], commands: entry[2] }); return entry[0] } catch { /* Unclassified key. */ }
  }
}

function archivedProfileId(row: ProfileRow, owner: string) {
  if (row.owner !== owner || row.family !== undefined || row.version !== LANTERNWELL_SAVE_VERSION ||
      !Array.isArray(row.commands) || !['accepted', 'rehearsal', 'draft'].includes(row.kind) ||
      typeof row.profile !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.profile) || row.profile.length > 64) return
  try { parseLanternwellPin(row.pin) } catch { return }
  if (row.restoredFrom === undefined) return profileRef(owner, row).id
  if (isArchivedProfileKey(checkpointKey(row.restoredFrom), owner, row.kind, row.profile)) {
    return JSON.stringify([owner, 'lanternwell', 'checkpoint', row.restoredFrom])
  }
}

/** Sweep only known retired progress keys. Canon rows and immutable books stay outside the write transaction. */
export async function retireArchivedLanternwell(owner: string, signal: AbortSignal, authorized: () => boolean) {
  const cached = await cachedLegacyChoice(owner).catch(() => undefined)
  if (!authorized()) throw new Error('Device cleanup paused.')
  let abort = () => {}
  try {
    return await database.transaction('rw', profiles, checkpoints, journals, async () => {
      if (!authorized()) throw new Error('Device cleanup paused.')
      const transaction = Dexie.currentTransaction
      abort = () => transaction?.abort()
      signal.addEventListener('abort', abort, { once: true })
      const oldest = new Set(cached ? [cached.book.pin.release] : [])
      const profileIds: string[] = [], checkpointIds: string[] = [], journalIds: string[] = []
      let unclassified = 0
      for (const row of await profiles.where('owner').equals(owner).toArray()) {
        if (row.family === 'canon' || row.id === canonRef(owner).id) continue
        if (!row.id || archivedProfileId(row, owner) !== row.id) { unclassified++; continue }
        profileIds.push(row.id)
        if (row.pin.commands === LEGACY_VERSION) oldest.add(row.pin.release)
      }
      for (const row of await checkpoints.where('owner').equals(owner).toArray()) {
        if (row.family === 'canon' || checkpointKey(row.id) === canonRef(owner).id) continue
        const archived = archivedProfileId(row, owner)
        if (!archived || JSON.stringify([archived, row.pin.release, row.pin.commands, row.commands.length]) !== row.id) {
          unclassified++
          continue
        }
        checkpointIds.push(row.id)
        if (row.pin.commands === LEGACY_VERSION) oldest.add(row.pin.release)
      }
      const ownerPrefix = JSON.stringify([owner]).slice(0, -1) + ','
      const identified = new Set([...oldest].map(release => legacyId(owner, { release, commands: LEGACY_VERSION })))
      for (const row of await journals.where('id').startsWith(ownerPrefix).toArray() as Array<LegacyRow & { family?: unknown }>) {
        if (row.family !== undefined || row.version !== LEGACY_VERSION || !Array.isArray(row.commands) || !identified.has(row.id)) {
          unclassified++
          continue
        }
        journalIds.push(row.id)
      }
      if (!authorized()) throw new Error('Device cleanup paused.')
      await Promise.all([profiles.bulkDelete(profileIds), checkpoints.bulkDelete(checkpointIds), journals.bulkDelete(journalIds)])
      return { profiles: profileIds.length, checkpoints: checkpointIds.length, journals: journalIds.length, unclassified }
    })
  } finally {
    signal.removeEventListener('abort', abort)
  }
}

function refOf({ id, owner, kind, profile, family, restoredFrom }: ProfileRow): ProfileRef {
  return { id, owner, kind, profile, ...(family && { family }), ...(restoredFrom && { restoredFrom }) }
}

const legacyId = (owner: string, pin: LanternwellPin) => JSON.stringify([owner, pin.release])
const bookId = (owner: string, pin: LanternwellPin) => JSON.stringify([owner, pin.release, pin.commands])
const samePin = (a: LanternwellPin, b: LanternwellPin) => a.release === b.release && a.commands === b.commands

export async function listProfiles(owner: string): Promise<ProfileListing[]> {
  return (await profiles.where('owner').equals(owner).toArray()).filter(row => row.family !== 'canon').map(row => ({ ...refOf(row), release: row.pin?.release, commands: row.pin?.commands }))
}

export async function listCheckpoints(owner: string): Promise<CheckpointListing[]> {
  return (await checkpoints.where('owner').equals(owner).toArray()).filter(row => row.family !== 'canon').map(row => ({
    id: row.id, kind: row.kind, profile: row.profile, release: row.pin.release, revision: row.commands.length,
  }))
}

export async function cachedLegacyChoice(owner: string) {
  const cached = await books.get(owner)
  return cached && legacyBook(cached.edition)
}

function assertJournal(row: LegacyRow, version: number) {
  if (row.version > version) throw new Error('This Lanternwell save is from a newer build.')
  if (row.version !== version || !Array.isArray(row.commands)) throw new Error('This Lanternwell save could not be read.')
}

export const canonOpeningComplete = (play: LanternwellPlay) => play.home.activeStory?.event !== 'opening' &&
  !!play.home.storyLog?.some(row => row.event === 'opening')

function canonOpening(rules: LanternwellRules, play: LanternwellPlay): LanternwellCommand {
  return { kind: 'start-home-story', actor: LANTERNWELL_OPENING_ACTOR,
    scene: rules.edition.campaign!.opening![0]!.id, phase: regionalPhaseKey(play.home.turn) }
}

function applyProfileCommand(rules: LanternwellRules, play: LanternwellPlay, command: LanternwellCommand, canon: boolean) {
  if (canon && !canonOpeningComplete(play)) {
    const expected = play.home.activeStory ? command.kind === 'next-home-story'
      : canonicalLanternwell(command) === canonicalLanternwell(canonOpening(rules, play))
    if (!expected) throw new Error('Finish your first morning at the Lantern House.')
  }
  return reduceLanternwell(rules, play, command)
}

function replay(row: ProfileRow, book: VerifiedBook): ProfileView {
  const canon = row.family === 'canon'
  if (canon) requireCanonBook(book)
  const identity = canon ? mayorIdentity(row.identity) : undefined
  const rules = makeLanternwellRules(book.edition, row.pin.commands, row.family)
  const play = row.commands.reduce((state, command) => applyProfileCommand(rules, state, command, canon), newLanternwellPlay(rules))
  return { ref: refOf(row), pin: row.pin, revision: row.commands.length, rules, play, ...(identity && { identity, location: lanternwellReturnPath(row.location), journalKey: row.journalKey }) }
}

function keepBook(owner: string, book: VerifiedBook) {
  return pinnedBooks.put({ id: bookId(owner, book.pin), text: book.text })
}

/** Copy legacy commands only after proving the exact book replays them. Both original v1 rows stay in place. */
export async function importLegacyProfile(owner: string, choice: ReleaseChoice) {
  if (choice.profile !== choice.kind) return
  const ref = profileRef(owner, choice)
  await database.transaction('rw', profiles, pinnedBooks, journals, async () => {
    if (await profiles.get(ref.id)) return
    const legacy = await journals.get(legacyId(owner, choice.book.pin))
    if (!legacy) return
    assertJournal(legacy, LEGACY_VERSION)
    const legacyBook = { ...choice.book, pin: { ...choice.book.pin, commands: LANTERNWELL_LEGACY_COMMAND_VERSION } }
    const row = { ...ref, pin: legacyBook.pin, version: LANTERNWELL_SAVE_VERSION, commands: legacy.commands }
    replay(row, legacyBook)
    await keepBook(owner, legacyBook)
    await profiles.add(row)
  })
}

export async function readProfile(ref: ProfileRef, archive: ReadArchive): Promise<ProfileView> {
  const row = await profiles.get(ref.id)
  if (!row || row.owner !== ref.owner || row.family !== ref.family) throw new Error('This Lanternwell profile is unavailable.')
  return readPinnedRow(row, archive)
}

async function readPinnedRow(row: ProfileRow, archive: ReadArchive): Promise<ProfileView> {
  assertJournal(row, LANTERNWELL_SAVE_VERSION)
  const pin = parseLanternwellPin(row.pin)
  const cached = await pinnedBooks.get(bookId(row.owner, pin))
  let book: VerifiedBook | undefined
  if (cached) {
    try { book = await verifyBook(pin, cached.text, row.kind) } catch { /* Recover the same release from the archive. */ }
  }
  if (!book) {
    book = await archive(pin, row.kind)
    if (!samePin(pin, book.pin)) throw new Error('The archived Lanternwell book differs from this save.')
    await keepBook(row.owner, book)
  }
  return replay(row, book)
}

/** Continue the archived pin in its own profile, leaving both the archive and newer save intact. */
export async function restoreCheckpoint(owner: string, checkpointId: string, archive: ReadArchive): Promise<ProfileView> {
  const checkpoint = await checkpoints.get(checkpointId)
  if (!checkpoint || checkpoint.owner !== owner || checkpoint.family === 'canon') throw new Error('This Lanternwell checkpoint is unavailable.')
  const id = JSON.stringify([owner, 'lanternwell', 'checkpoint', checkpointId])
  const restored = await profiles.get(id)
  if (restored) return readPinnedRow(restored, archive)

  const previous = await readPinnedRow(checkpoint, archive)
  const fork = { ...checkpoint, id, restoredFrom: checkpointId }
  const existing = await database.transaction('rw', profiles, async () => {
    const current = await profiles.get(id)
    if (current) return current
    await profiles.add(fork)
  })
  return existing ? readPinnedRow(existing, archive) : { ...previous, ref: refOf(fork) }
}

/** Open a selected release for a fresh profile, or load an existing profile on its own pin. */
export async function prepareProfile(owner: string, choice: ReleaseChoice, archive: ReadArchive) {
  const previous = await cachedLegacyChoice(owner).catch(() => undefined)
  if (previous?.kind === choice.kind && previous.profile === choice.profile) await importLegacyProfile(owner, previous)
  await importLegacyProfile(owner, choice)
  const ref = profileRef(owner, choice)
  await database.transaction('rw', profiles, pinnedBooks, async () => {
    if (await profiles.get(ref.id)) return
    await keepBook(owner, choice.book)
    await profiles.add({ ...ref, pin: choice.book.pin, version: LANTERNWELL_SAVE_VERSION, commands: [] })
  })
  return readProfile(ref, archive)
}

export async function readCanonProfile(owner: string, archive: ReadArchive) {
  const ref = canonRef(owner)
  const row = await profiles.get(ref.id)
  return row ? readProfile(ref, archive) : undefined
}

export async function prepareCanonProfile(owner: string, book: VerifiedBook, input: MayorIdentity, archive: ReadArchive) {
  requireCanonBook(book)
  const ref = canonRef(owner)
  const identity = mayorIdentity(input)
  const rules = makeLanternwellRules(book.edition, book.pin.commands, ref.family)
  const opening = canonOpening(rules, newLanternwellPlay(rules))
  await database.transaction('rw', profiles, pinnedBooks, async () => {
    if (await profiles.get(ref.id)) return
    const row = { ...ref, identity, pin: book.pin, version: LANTERNWELL_SAVE_VERSION, commands: [opening], syncEpoch: 1 }
    replay(row, book)
    await keepBook(owner, book)
    await profiles.add(row)
  })
  return readProfile(ref, archive)
}

export interface CanonLocal {
  save: CanonSave
  epoch: number
  syncedEpoch: number
  cloudRevision: number
}

export async function canonLocal(owner: string): Promise<CanonLocal | undefined> {
  const ref = canonRef(owner)
  const row = await profiles.get(ref.id)
  if (!row) return
  if (row.family !== 'canon' || row.owner !== owner) throw new Error('This Lanternwell profile is unavailable.')
  return { save: { version: 1, family: CANON_SAVE_FAMILY, owner, identity: mayorIdentity(row.identity),
    pin: row.pin, commands: row.commands, ...(row.location && { location: row.location }) },
    epoch: row.syncEpoch ?? 1, syncedEpoch: row.syncedEpoch ?? 0, cloudRevision: row.cloudRevision ?? 0 }
}

export async function acknowledgeCanonCloud(owner: string, local: CanonLocal, revision: number) {
  const ref = canonRef(owner)
  await database.transaction('rw', profiles, async () => {
    const row = await profiles.get(ref.id)
    if (!row || row.owner !== owner || row.family !== 'canon' || (row.cloudRevision ?? 0) !== local.cloudRevision ||
        (row.syncEpoch ?? 1) < local.epoch) return
    await profiles.put({ ...row, cloudRevision: revision, syncedEpoch: local.epoch })
  })
}

/** Verify and replay the cloud copy before the transaction. It can never replace writes made while it was loading. */
export async function openCanonCloud(owner: string, envelope: CanonEnvelope, local: CanonLocal | undefined, archive: ReadArchive,
  keepDeviceCopy = false) {
  const save = envelope.save
  if (!save || save.owner !== owner) throw new Error('This Lanternwell cloud save is unavailable.')
  const ref = canonRef(owner)
  const epoch = (local?.epoch ?? 0) + 1
  const row = { ...ref, identity: save.identity, pin: save.pin, location: save.location, commands: save.commands,
    version: LANTERNWELL_SAVE_VERSION, cloudRevision: envelope.revision, syncEpoch: epoch, syncedEpoch: epoch,
    journalKey: crypto.randomUUID() }
  const view = await readPinnedRow(row, archive)
  await database.transaction('rw', profiles, checkpoints, async () => {
    const current = await profiles.get(ref.id)
    if (current && (current.owner !== owner || current.family !== 'canon') ||
        (current ? current.syncEpoch ?? 1 : undefined) !== local?.epoch ||
        (current?.cloudRevision ?? 0) !== (local?.cloudRevision ?? 0)) throw new StaleLanternwell()
    if (current && keepDeviceCopy) {
      const id = JSON.stringify([ref.id, 'sync-conflict', local?.epoch, envelope.revision])
      await checkpoints.put({ ...current, id })
    }
    await profiles.put(row)
  })
  return view
}

export class StaleLanternwell extends Error {
  constructor() { super('Another tab changed this Lanternwell save. It has been refreshed.') }
}

async function checkedRow(view: ProfileView) {
  const row = await profiles.get(view.ref.id)
  if (!row || row.owner !== view.ref.owner || row.family !== view.ref.family) throw new StaleLanternwell()
  assertJournal(row, LANTERNWELL_SAVE_VERSION)
  if (row.commands.length !== view.revision || row.journalKey !== view.journalKey || !samePin(row.pin, view.pin)) throw new StaleLanternwell()
  return row
}

export async function renameCanonMayor(view: ProfileView, input: MayorIdentity): Promise<ProfileView> {
  if (view.ref.family !== 'canon') throw new Error('This profile is unavailable.')
  const identity = mayorIdentity(input)
  await database.transaction('rw', profiles, async () => {
    const row = await checkedRow(view)
    await profiles.put({ ...row, identity, syncEpoch: (row.syncEpoch ?? 1) + 1 })
  })
  return { ...view, identity }
}

export async function rememberCanonLocation(ref: ProfileRef, value: string) {
  const location = lanternwellReturnPath(value)
  if (ref.family !== 'canon' || !location) return
  await database.transaction('rw', profiles, async () => {
    const row = await profiles.get(ref.id)
    if (row?.family === 'canon' && row.owner === ref.owner && row.location !== location) await profiles.put({ ...row, location, syncEpoch: (row.syncEpoch ?? 1) + 1 })
  })
}

/** Settle one command for the loaded revision and book in a single local transaction. */
export async function settleProfile(view: ProfileView, command: LanternwellCommand): Promise<ProfileView> {
  const play = applyProfileCommand(view.rules, view.play, command, view.ref.family === 'canon')
  await database.transaction('rw', profiles, async () => {
    const row = await checkedRow(view)
    await profiles.put({ ...row, commands: [...row.commands, command],
      ...(row.family === 'canon' && { syncEpoch: (row.syncEpoch ?? 1) + 1 }) })
  })
  return { ...view, play, revision: view.revision + 1 }
}

export type Adoption =
  | { kind: 'current' | 'adopted'; view: ProfileView }
  | { kind: 'busy' | 'incompatible'; reason: string }

export async function adoptProfile(view: ProfileView, candidate: ReleaseChoice): Promise<Adoption> {
  const canon = view.ref.family === 'canon'
  const target = canon ? canonRef(view.ref.owner) : profileRef(view.ref.owner, candidate)
  if (target.id !== view.ref.id || candidate.book.pin.commands < view.pin.commands ||
      (canon && candidate.kind !== 'accepted')) {
    return { kind: 'incompatible', reason: 'This release belongs to a different profile or game build.' }
  }
  if (canon) {
    try { requireCanonBook(candidate.book) } catch (error) {
      return { kind: 'incompatible', reason: error instanceof Error ? error.message : 'The Story update is unavailable.' }
    }
  }
  if (samePin(view.pin, candidate.book.pin)) return { kind: 'current', view }
  if (view.play.active || view.play.home.activeDate || view.play.home.activeStory) {
    return { kind: 'busy', reason: 'Finish the active chapter, visit or date before updating.' }
  }
  const verdict = lanternwellCompatibility(view.rules.edition, candidate.book.edition)
  if (verdict.kind === 'incompatible') return verdict

  return database.transaction('rw', profiles, pinnedBooks, checkpoints, async () => {
    const row = await checkedRow(view)
    const next = { ...row, pin: candidate.book.pin, ...(canon && { syncEpoch: (row.syncEpoch ?? 1) + 1 }) }
    let adopted: ProfileView
    try {
      adopted = replay(next, candidate.book)
    } catch {
      return { kind: 'incompatible', reason: 'Saved actions could not replay on this release.' }
    }
    if (canonicalLanternwell(adopted.play) !== canonicalLanternwell(view.play)) {
      return { kind: 'incompatible', reason: 'Saved progress would change on this release.' }
    }
    const id = JSON.stringify([row.id, row.pin.release, row.pin.commands, row.commands.length])
    await checkpoints.add({ ...row, id })
    await keepBook(row.owner, candidate.book)
    await profiles.put(next)
    return { kind: 'adopted', view: adopted }
  })
}
