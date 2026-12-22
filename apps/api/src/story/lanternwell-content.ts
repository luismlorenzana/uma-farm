import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { BadGatewayException } from '@nestjs/common'
import { BucketFileSource, DirectoryFileSource, PrivatePackModule, type FileSource } from '@luismlorenzana/uma-server/content'
import { DERIVED_VISUALS_FILE, FARM_STANDARD_SPLASH_RETIREMENT_PATH, LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE, LANTERNWELL_RELEASE_FILE, LANTERNWELL_REHEARSAL_RELEASE_FILE,
  LANTERNWELL_BOOK_PATH, LANTERNWELL_ASSET_PATH, isLanternwellWebp, lanternwellAssetPath, lanternwellBookPath,
  parseDerivedVisuals, parseLanternwellBook, parseLanternwellEdition, parseLanternwellManifest, parseStandardSplashRetirement, requireCanonEdition, SPLASH_RETIREMENT_FILE } from '@farm/domain'

type LanternwellContent = FileSource & { ready(): Promise<boolean> }

const CANON_ROSTER = 'canon-roster-v2.json'
const allow = [CANON_ROSTER, LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE, LANTERNWELL_RELEASE_FILE,
  LANTERNWELL_REHEARSAL_RELEASE_FILE, LANTERNWELL_BOOK_PATH, LANTERNWELL_ASSET_PATH, DERIVED_VISUALS_FILE]

/** Every route, including the immutable archive, is served behind the Farm owner guard. */
export function lanternwellCatalogs(source: FileSource, mode: 'private' | 'development'): LanternwellContent {
  const read = (path: string) => source.read(mode === 'private' ? 'lanternwell/' + path : path)
  const permitted = (kind: string, expected: string) => kind === expected ||
    (kind === 'draft' && expected === 'accepted' && mode === 'development')
  async function readDerived() {
    const [bytes, restriction] = await Promise.all([
      read(DERIVED_VISUALS_FILE),
      source.read(mode === 'private' ? FARM_STANDARD_SPLASH_RETIREMENT_PATH : SPLASH_RETIREMENT_FILE),
    ])
    if (mode === 'private' && !restriction) throw new Error('Farm standard splash policy is missing.')
    const splash = restriction && parseStandardSplashRetirement(JSON.parse(Buffer.from(restriction).toString('utf8')))
    const selection = bytes ? JSON.parse(Buffer.from(bytes).toString('utf8')) : null
    if (splash && splash.lanternwell.size) {
      const body = { ...(selection ?? { version: 1, scope: 'lanternwell', portraits: [] }),
        pins: [...new Set([...(selection?.pins ?? []), ...splash.lanternwellBooks])],
        retired: [...new Set([...(selection?.retired ?? []), ...splash.lanternwell])] }
      return { bytes: Buffer.from(JSON.stringify(body)), visual: parseDerivedVisuals(body, 'lanternwell') }
    }
    return bytes ? { bytes, visual: parseDerivedVisuals(selection, 'lanternwell') } : null
  }
  let cached: { until: number; selection: ReturnType<typeof readDerived> } | undefined
  const derived = () => {
    if (!cached || cached.until <= Date.now()) {
      const selection = readDerived()
      cached = { until: Date.now() + 5000, selection }
      void selection.catch(() => { if (cached?.selection === selection) cached = undefined })
    }
    return cached.selection
  }
  return {
    async ready() {
      if (mode === 'development') return true
      const selector = await read(LANTERNWELL_RELEASE_FILE)
      if (!selector) return false
      const manifest = parseLanternwellManifest(JSON.parse(Buffer.from(selector).toString('utf8')))
      if (manifest.kind !== 'accepted') return false
      const bytes = await read(lanternwellBookPath(manifest.release))
      if (!bytes || bytes.length !== manifest.bytes || createHash('sha256').update(bytes).digest('hex') !== manifest.release) return false
      requireCanonEdition(parseLanternwellBook(Buffer.from(bytes).toString('utf8'), manifest.kind, manifest.commands))
      return true
    },
    async read(path) {
      if (!allow.some(entry => typeof entry === 'string' ? path === entry : entry.test(path))) return null
      try {
        if (path === DERIVED_VISUALS_FILE) return (await derived())?.bytes ?? null
        if (LANTERNWELL_ASSET_PATH.test(path) && (await derived())?.visual.retired.has(path.slice(6, -5))) return null
        const bytes = await read(path)
        if (!bytes) return null
        if (LANTERNWELL_ASSET_PATH.test(path)) {
          const hash = createHash('sha256').update(bytes).digest('hex')
          if (lanternwellAssetPath(hash) !== path || !isLanternwellWebp(bytes)) throw new Error('Lanternwell standard asset failed verification.')
          return bytes
        }
        const text = Buffer.from(bytes).toString('utf8')
        if (path === CANON_ROSTER) return bytes
        if (LANTERNWELL_BOOK_PATH.test(path)) {
          const hash = createHash('sha256').update(bytes).digest('hex')
          if (lanternwellBookPath(hash) !== path) throw new Error('Lanternwell archive checksum mismatch.')
          const book = parseLanternwellBook(text)
          return book.source === 'draft' && mode === 'private' ? null : bytes
        }
        const expected = path === LANTERNWELL_REHEARSAL_FILE || path === LANTERNWELL_REHEARSAL_RELEASE_FILE ? 'rehearsal' : 'accepted'
        if (path === LANTERNWELL_RELEASE_FILE || path === LANTERNWELL_REHEARSAL_RELEASE_FILE) {
          const manifest = parseLanternwellManifest(JSON.parse(text))
          return permitted(manifest.kind, expected) ? Buffer.from(JSON.stringify(manifest)) : null
        }
        const edition = parseLanternwellEdition(JSON.parse(text))
        if (!permitted(edition.source, expected) || (edition.source === 'rehearsal' && edition.campaign)) return null
        return Buffer.from(JSON.stringify(edition))
      } catch (error) {
        const message = error instanceof SyntaxError ? 'Invalid Lanternwell JSON.' :
          error instanceof Error ? error.message : 'Invalid Lanternwell release.'
        throw new BadGatewayException(message)
      }
    },
  }
}

export function lanternwellSource(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()): LanternwellContent {
  if (env.STORY_BUCKET && env.AUTH_MODE !== 'disabled') {
    return lanternwellCatalogs(new BucketFileSource(env.STORY_BUCKET), 'private')
  }
  if (!env.STORY_BUCKET && env.NODE_ENV !== 'production' && env.AUTH_MODE === 'disabled') {
    const local = new DirectoryFileSource(resolve(cwd, '../../content/lanternwell'))
    const archive = resolve(cwd, env.UMA_PLATFORM_GAME_RELEASES ??
      '../../../uma-platform/content/authoring/ranker/game-releases', 'uma-farm/lanternwell')
    if (!existsSync(resolve(archive, LANTERNWELL_RELEASE_FILE))) return lanternwellCatalogs(local, 'development')
    const mirror = new DirectoryFileSource(archive)
    return lanternwellCatalogs({ read: async path => (await mirror.read(path)) ?? local.read(path) }, 'development')
  }
  return { read: async () => null, ready: async () => env.NODE_ENV !== 'production' }
}

export const LANTERNWELL_CONTENT = lanternwellSource()
export const lanternwellContentModule = (source = LANTERNWELL_CONTENT) => PrivatePackModule.forRoot({
  route: 'lanternwell', source, allow,
})
