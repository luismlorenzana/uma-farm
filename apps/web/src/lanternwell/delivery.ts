import { idToken } from '@luismlorenzana/uma-kit/auth'
import { DERIVED_VISUALS_FILE, LANTERNWELL_COMMAND_VERSION, LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE, LANTERNWELL_RELEASE_FILE, LANTERNWELL_REHEARSAL_RELEASE_FILE,
  lanternwellBookPath, parseLanternwellManifest, parseLanternwellPin, type LanternwellKind, type LanternwellPin } from '@farm/domain'
import { FIREBASE } from '../app/firebase-config'
import { legacyBook, requireCanonBook, verifyBook, type ReleaseChoice } from './book'
import { cachedLegacyChoice, importLegacyProfile, listCheckpoints, listProfiles, type CheckpointListing, type ProfileListing } from './profile'
import { loadDerivedVisuals } from '../content/derived-visuals'
import { CANON_ROSTER_PACK, readEditionRoster } from './canon-roster'

class CatalogError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

const refused = (error: unknown) => error instanceof CatalogError && (error.status === 401 || error.status === 403)
const visible = (kind: LanternwellKind) => kind !== 'draft' || import.meta.env.DEV

async function read(file: string, token: string | null) {
  const response = await fetch('/api/lanternwell/' + file, {
    headers: token ? { Authorization: 'Bearer ' + token } : {},
    cache: 'no-store', signal: AbortSignal.timeout?.(12_000),
  })
  if (response.status === 404) return null
  if (!response.ok) {
    const body = response.status === 502 ? await response.json().catch(() => null) as { message?: unknown } | null : null
    const message = typeof body?.message === 'string' ? body.message : 'Lanternwell content could not load.'
    throw new CatalogError(response.status, message)
  }
  return response
}

export const loadLanternwellVisuals = (release: string) => loadDerivedVisuals('lanternwell', release, async () =>
  (await read(DERIVED_VISUALS_FILE, await idToken(FIREBASE)))?.json())

async function readBook(pin: LanternwellPin, kind: LanternwellKind, token: string | null, bytes?: number) {
  parseLanternwellPin(pin)
  const response = await read(lanternwellBookPath(pin.release), token)
  if (!response) throw new CatalogError(404, 'The recorded Lanternwell release is missing (' + pin.release.slice(0, 12) + ').')
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await response.arrayBuffer())
  const book = await verifyBook(pin, text, kind, bytes)
  if (kind !== 'accepted') return book
  const feed = await read(CANON_ROSTER_PACK, token).then(result => result?.json()).catch(() => undefined)
  const roster = readEditionRoster(feed, 'uma-farm', pin.release)
  const people = book.edition.people
  const slots = roster?.locate(roster.edition.slots, people.length)
  if (!slots || slots.some(soul => !soul)) return book
  return { ...book, edition: { ...book.edition, people: people.map((person, index) => ({
    ...person, name: slots[index]!.displayName, canonId: slots[index]!.id, keywords: slots[index]!.keywords,
  })) } }
}

export async function readCanonArchive(pin: LanternwellPin) {
  return requireCanonBook(await readBook(pin, 'accepted', await idToken(FIREBASE)))
}

export async function readLanternwellArchive(pin: LanternwellPin, kind: LanternwellKind) {
  const token = await idToken(FIREBASE)
  try { return await readBook(pin, kind, token) } catch (error) {
    if (!(error instanceof CatalogError) || error.status !== 404) throw error
    const prior = await read(kind === 'rehearsal' ? LANTERNWELL_REHEARSAL_FILE : LANTERNWELL_FILE, token)
    const legacy = prior && await legacyBook(await prior.json())
    if (!legacy || legacy.kind !== kind || legacy.book.pin.release !== pin.release) throw error
    return verifyBook(pin, legacy.book.text, kind)
  }
}

async function current(kind: 'accepted' | 'rehearsal', token: string | null): Promise<ReleaseChoice | undefined> {
  const accepted = kind === 'accepted'
  const index = await read(accepted ? LANTERNWELL_RELEASE_FILE : LANTERNWELL_REHEARSAL_RELEASE_FILE, token)
  if (index) {
    const manifest = parseLanternwellManifest(await index.json())
    if (manifest.kind !== kind && !(accepted && visible(manifest.kind) && manifest.kind === 'draft')) {
      throw new Error('Lanternwell release is listed under the wrong edition.')
    }
    return { kind: manifest.kind, profile: manifest.profile,
      book: await readBook(manifest, manifest.kind, token, manifest.bytes) }
  }
  // The deployed catalog and rehearsal URLs keep their original wire format.
  const legacy = await read(accepted ? LANTERNWELL_FILE : LANTERNWELL_REHEARSAL_FILE, token)
  if (!legacy) return
  const choice = await legacyBook(await legacy.json())
  if (!choice || (choice.kind !== kind && (!accepted || choice.kind !== 'draft' || !visible(choice.kind)))) return
  if (choice.kind === 'accepted') return choice
  return { ...choice, book: { ...choice.book, pin: { ...choice.book.pin, commands: LANTERNWELL_COMMAND_VERSION } } }
}

export async function loadCanonRelease(): Promise<ReleaseChoice> {
  const token = await idToken(FIREBASE)
  const response = await read(LANTERNWELL_RELEASE_FILE, token)
  if (!response) throw new Error('The Lanternwell story is unavailable.')
  const manifest = parseLanternwellManifest(await response.json())
  if (manifest.kind !== 'accepted') throw new Error('The Lanternwell story is unavailable.')
  return { kind: manifest.kind, profile: manifest.profile,
    book: requireCanonBook(await readBook(manifest, manifest.kind, token, manifest.bytes)) }
}

export interface LanternwellSelection {
  choices: ReleaseChoice[]
  profiles: ProfileListing[]
  checkpoints: CheckpointListing[]
  warnings: string[]
}

export async function loadLanternwellSelection(owner: string): Promise<LanternwellSelection> {
  const warnings: string[] = []
  const warn = (error: unknown) => warnings.push(error instanceof Error ? error.message : 'Lanternwell content could not load.')
  const choices: ReleaseChoice[] = []
  try {
    const token = await idToken(FIREBASE)
    const advertised = await Promise.allSettled([current('accepted', token), current('rehearsal', token)])
    for (const result of advertised) {
      if (result.status === 'rejected') {
        if (refused(result.reason)) throw result.reason
        warn(result.reason)
      } else if (result.value) choices.push(result.value)
    }
  } catch (error) {
    if (refused(error)) throw error
    warn(error)
  }

  // Import the old pinned book before considering a newer advertised digest for its default profile.
  let legacy: ReleaseChoice | undefined
  let legacyFailed = false
  try {
    legacy = await cachedLegacyChoice(owner)
    if (legacy && visible(legacy.kind)) await importLegacyProfile(owner, legacy)
  } catch (error) {
    legacyFailed = true
    warn(error)
  }
  for (const choice of choices) {
    if (legacyFailed && legacy?.kind === choice.kind && legacy.profile === choice.profile) continue
    try { await importLegacyProfile(owner, choice) } catch (error) { warn(error) }
  }

  const [profiles, checkpoints] = await Promise.all([listProfiles(owner), listCheckpoints(owner)])
  return { choices, profiles: profiles.filter(row => visible(row.kind)), checkpoints: checkpoints.filter(row => visible(row.kind)),
    warnings: [...new Set(warnings)] }
}
