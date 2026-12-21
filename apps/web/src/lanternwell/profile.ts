import Dexie, { type Table } from 'dexie'
import { canonicalLanternwell, LANTERNWELL_OPENING_ACTOR, lanternwellReturnPath, regionalPhaseKey, lanternwellCompatibility, LANTERNWELL_LEGACY_COMMAND_VERSION, LANTERNWELL_SAVE_VERSION, makeLanternwellRules, newLanternwellPlay,
  parseLanternwellPin, reduceLanternwell, type LanternwellCommand, type LanternwellEdition, type LanternwellPin,
  type LanternwellPlay, type LanternwellRules, type LanternwellScope } from '@farm/domain'
import { legacyBook, requireCanonBook, verifyBook, type ReleaseChoice, type VerifiedBook } from './book'

import { mayorIdentity, type MayorIdentity } from './identity'

const LEGACY_VERSION = 1

interface LegacyRow { id: string; version: number; commands: LanternwellCommand[] }
interface LegacyBook { id: string; edition: LanternwellEdition }
export interface ProfileRef extends LanternwellScope { id: string; owner: string; restoredFrom?: string; family?: 'canon' }
export interface ProfileListing extends ProfileRef { release?: string; commands?: number }
export interface CheckpointListing extends LanternwellScope { id: string; release: string; revision: number }
interface ProfileRow extends LegacyRow, ProfileRef { pin: LanternwellPin; identity?: MayorIdentity; location?: string }
interface BookRow { id: string; text: string }

export interface ProfileView {
  ref: ProfileRef
  pin: LanternwellPin
  revision: number
  identity?: MayorIdentity
  location?: string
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
  return { id: JSON.stringify([owner, 'lanternwell-canon']), owner, family: 'canon', kind: 'accepted', profile: 'canon' }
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
  return { ref: refOf(row), pin: row.pin, revision: row.commands.length, rules, play, ...(identity && { identity, location: lanternwellReturnPath(row.location) }) }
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
    const row = { ...ref, identity, pin: book.pin, version: LANTERNWELL_SAVE_VERSION, commands: [opening] }
    replay(row, book)
    await keepBook(owner, book)
    await profiles.add(row)
  })
  return readProfile(ref, archive)
}

export class StaleLanternwell extends Error {
  constructor() { super('Another tab changed this Lanternwell save. It has been refreshed.') }
}

async function checkedRow(view: ProfileView) {
  const row = await profiles.get(view.ref.id)
  if (!row || row.owner !== view.ref.owner || row.family !== view.ref.family) throw new StaleLanternwell()
  assertJournal(row, LANTERNWELL_SAVE_VERSION)
  if (row.commands.length !== view.revision || !samePin(row.pin, view.pin)) throw new StaleLanternwell()
  return row
}

export async function rememberCanonLocation(ref: ProfileRef, value: string) {
  const location = lanternwellReturnPath(value)
  if (ref.family !== 'canon' || !location) return
  await database.transaction('rw', profiles, async () => {
    const row = await profiles.get(ref.id)
    if (row?.family === 'canon' && row.owner === ref.owner && row.location !== location) await profiles.put({ ...row, location })
  })
}

/** Settle one command for the loaded revision and book in a single local transaction. */
export async function settleProfile(view: ProfileView, command: LanternwellCommand): Promise<ProfileView> {
  const play = applyProfileCommand(view.rules, view.play, command, view.ref.family === 'canon')
  await database.transaction('rw', profiles, async () => {
    const row = await checkedRow(view)
    await profiles.put({ ...row, commands: [...row.commands, command] })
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
      (canon && (candidate.kind !== 'accepted' || !candidate.book.edition.campaign?.opening?.length))) {
    return { kind: 'incompatible', reason: 'This release belongs to a different profile or game build.' }
  }
  if (samePin(view.pin, candidate.book.pin)) return { kind: 'current', view }
  if (view.play.active || view.play.home.activeDate || view.play.home.activeStory) {
    return { kind: 'busy', reason: 'Finish the active chapter, visit or date before updating.' }
  }
  const verdict = lanternwellCompatibility(view.rules.edition, candidate.book.edition)
  if (verdict.kind === 'incompatible') return verdict

  return database.transaction('rw', profiles, pinnedBooks, checkpoints, async () => {
    const row = await checkedRow(view)
    const next = { ...row, pin: candidate.book.pin }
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
