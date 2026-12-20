import { homeDateScenes, homeHouseholdScenes, homeSceneTree, homeStoryScenes } from './home-story'
import { isLanternwellWebp, lanternwellAssetPath } from './presentation'
import { LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE } from './catalog'
import { createRehearsal, parseLanternwellEdition, type LanternwellEdition } from './campaign'
import { canonicalLanternwell, lanternwellBookPath, lanternwellCompatibility, LANTERNWELL_COMMAND_VERSION,
  LANTERNWELL_LEGACY_COMMAND_VERSION, LANTERNWELL_RELEASE_FILE, LANTERNWELL_REHEARSAL_RELEASE_FILE,
  parseLanternwellBook, parseLanternwellManifest, type LanternwellKind, type LanternwellManifest, type LanternwellPin } from './release'

export interface LanternwellReadbackSource {
  read(path: string): Promise<Uint8Array | null>
  sha256(value: Uint8Array | string): string | Promise<string>
  decode(bytes: Uint8Array): string
  retiredAssets?(release: string): ReadonlySet<string>
}

interface Pointer { path: string; sha256: string; bytes: Uint8Array }
interface ReleaseIdentity extends LanternwellPin { kind: LanternwellKind; profile: string }
interface BookCheck {
  identity: ReleaseIdentity
  edition: LanternwellEdition
}

export async function readLanternwellPointer(source: LanternwellReadbackSource, kind: 'accepted' | 'rehearsal'): Promise<Pointer | null> {
  const paths = kind === 'accepted' ? [LANTERNWELL_RELEASE_FILE, LANTERNWELL_FILE] :
    [LANTERNWELL_REHEARSAL_RELEASE_FILE, LANTERNWELL_REHEARSAL_FILE]
  for (const path of paths) {
    const bytes = await source.read(path)
    if (bytes) return { path, bytes, sha256: await source.sha256(bytes) }
  }
  return null
}

async function checkBook(source: LanternwellReadbackSource, manifest: LanternwellManifest, archived = false): Promise<BookCheck> {
  const path = lanternwellBookPath(manifest.release)
  const bytes = await source.read(path)
  if (!bytes) throw new Error('Lanternwell archive missing: ' + path)
  if (bytes.length !== manifest.bytes || await source.sha256(bytes) !== manifest.release) {
    throw new Error('Lanternwell archive checksum mismatch: ' + path)
  }
  const { kind, profile, release, commands } = manifest
  const edition = parseLanternwellBook(source.decode(bytes), kind, commands)
  const retired = archived ? source.retiredAssets?.(manifest.release) : undefined
  const assets = Object.entries(edition.campaign?.presentation?.assets ?? {}).filter(([, file]) => !retired?.has(file.sha256))
  for (let i = 0; i < assets.length; i += 8) {
    await Promise.all(assets.slice(i, i + 8).map(async ([id, asset]) => {
      const data = await source.read(lanternwellAssetPath(asset.sha256))
      if (!data || data.length !== asset.bytes || !isLanternwellWebp(data) || await source.sha256(data) !== asset.sha256) {
        throw new Error('Lanternwell standard asset failed readback: ' + id)
      }
    }))
  }
  return { identity: { kind, profile, release, commands }, edition }
}

export async function checkLanternwellPointer(source: LanternwellReadbackSource, pointer: Pointer, kind: 'accepted' | 'rehearsal'): Promise<BookCheck> {
  if (pointer.path === LANTERNWELL_RELEASE_FILE || pointer.path === LANTERNWELL_REHEARSAL_RELEASE_FILE) {
    const manifest = parseLanternwellManifest(JSON.parse(source.decode(pointer.bytes)))
    if (manifest.kind !== kind) throw new Error('Unexpected Lanternwell pointer kind: ' + pointer.path)
    return checkBook(source, manifest, true)
  }
  let edition = parseLanternwellEdition(JSON.parse(source.decode(pointer.bytes)))
  if (edition.source !== kind) throw new Error('Unexpected Lanternwell legacy kind: ' + pointer.path)
  if (kind === 'rehearsal') {
    if (edition.campaign) throw new Error('A legacy rehearsal must use the foundation projection.')
    const scripts = createRehearsal(edition)
    if (scripts.size !== edition.chapters.length) throw new Error('The legacy rehearsal has an unavailable chapter.')
    edition = parseLanternwellEdition({ ...edition, campaign: { version: 1, scripts: [...scripts.values()] } })
  }
  const release = await source.sha256(canonicalLanternwell(edition))
  return { identity: { kind, profile: kind, commands: LANTERNWELL_LEGACY_COMMAND_VERSION, release }, edition }
}

const describe = ({ edition, identity }: BookCheck) => ({
  ...identity, playableChapters: edition.campaign?.scripts.length ?? 0, dateRoutes: edition.campaign?.dates?.length ?? 0,
  homeScenes: (edition.campaign?.homeStories?.flatMap(homeStoryScenes).length ?? 0) +
    (edition.campaign?.dates?.flatMap(date => date.story ? homeDateScenes(date.story) : []).length ?? 0) +
    (edition.campaign?.memories?.flatMap(memory => homeSceneTree(memory.scene)).length ?? 0) +
    (edition.campaign?.households?.flatMap(homeHouseholdScenes).length ?? 0),
  standardOutfits: edition.campaign?.presentation?.portraits.reduce((count, portrait) =>
    count + Object.keys(portrait.outfits ?? {}).length, 0) ?? 0,
  ...(edition.campaign?.presentation?.master && { master: edition.campaign.presentation.master }),
  standardAssets: Object.keys(edition.campaign?.presentation?.assets ?? {}).length,
})

/** Review the candidate's immutable bytes alongside the existing owner reader. This never selects a release. */
export async function verifyLanternwellReadback(source: LanternwellReadbackSource, candidate: unknown,
  expectedPrevious: string | null) {
  if (expectedPrevious !== null && !/^[a-f0-9]{64}$/.test(expectedPrevious)) {
    throw new Error('Expected previous pointer must be absent or a SHA-256 digest.')
  }
  const manifest = parseLanternwellManifest(candidate)
  if (manifest.kind !== 'accepted' || manifest.commands < LANTERNWELL_COMMAND_VERSION) {
    throw new Error('The Lanternwell candidate must use the current Accepted Story contract.')
  }
  const previous = await readLanternwellPointer(source, 'accepted')
  if ((previous?.sha256 ?? null) !== expectedPrevious) throw new Error('Selected Lanternwell pointer differs from the expected previous pointer.')
  const rehearsal = await readLanternwellPointer(source, 'rehearsal')
  if (!rehearsal) throw new Error('The Lanternwell rehearsal pointer is missing.')
  const [checked, prior, practice] = await Promise.all([
    checkBook(source, manifest),
    previous ? checkLanternwellPointer(source, previous, 'accepted') : undefined,
    checkLanternwellPointer(source, rehearsal, 'rehearsal'),
  ])
  const after = await readLanternwellPointer(source, 'accepted')
  if (after?.path !== previous?.path || after?.sha256 !== previous?.sha256) {
    throw new Error('Selected Lanternwell pointer changed during readback.')
  }
  const retention = !prior ? { kind: 'first-profile' as const } :
    prior.identity.profile !== checked.identity.profile ? { kind: 'separate-profile' as const } :
      lanternwellCompatibility(prior.edition, checked.edition)
  return {
    mode: 'readback' as const,
    candidate: describe(checked),
    previous: previous && prior ? { path: previous.path, pointerSha256: previous.sha256, ...describe(prior) } : null,
    rehearsal: { path: rehearsal.path, pointerSha256: rehearsal.sha256, ...describe(practice) },
    retention,
  }
}
