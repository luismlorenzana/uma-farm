import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { BadGatewayException } from '@nestjs/common'
import { BucketFileSource, DirectoryFileSource, PrivatePackModule, type FileSource } from '@luismlorenzana/uma-server/content'
import { LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE, LANTERNWELL_RELEASE_FILE, LANTERNWELL_REHEARSAL_RELEASE_FILE,
  LANTERNWELL_BOOK_PATH, LANTERNWELL_ASSET_PATH, isLanternwellWebp, lanternwellAssetPath, lanternwellBookPath, parseLanternwellBook, parseLanternwellEdition, parseLanternwellManifest } from '@farm/domain'

const allow = [LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE, LANTERNWELL_RELEASE_FILE,
  LANTERNWELL_REHEARSAL_RELEASE_FILE, LANTERNWELL_BOOK_PATH, LANTERNWELL_ASSET_PATH]

/** Every route, including the immutable archive, is served behind the Farm owner guard. */
export function lanternwellCatalogs(source: FileSource, mode: 'private' | 'development'): FileSource {
  const read = (path: string) => source.read(mode === 'private' ? 'lanternwell/' + path : path)
  const permitted = (kind: string, expected: string) => kind === expected ||
    (kind === 'draft' && expected === 'accepted' && mode === 'development')
  return {
    async read(path) {
      if (!allow.some(entry => typeof entry === 'string' ? path === entry : entry.test(path))) return null
      const bytes = await read(path)
      if (!bytes) return null
      try {
        if (LANTERNWELL_ASSET_PATH.test(path)) {
          const hash = createHash('sha256').update(bytes).digest('hex')
          if (lanternwellAssetPath(hash) !== path || !isLanternwellWebp(bytes)) throw new Error('Lanternwell standard asset failed verification.')
          return bytes
        }
        const text = Buffer.from(bytes).toString('utf8')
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

export function lanternwellSource(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()): FileSource {
  if (env.STORY_BUCKET && env.AUTH_MODE !== 'disabled') {
    return lanternwellCatalogs(new BucketFileSource(env.STORY_BUCKET), 'private')
  }
  if (!env.STORY_BUCKET && env.NODE_ENV !== 'production' && env.AUTH_MODE === 'disabled') {
    return lanternwellCatalogs(new DirectoryFileSource(resolve(cwd, '../../content/lanternwell')), 'development')
  }
  return { read: async () => null }
}

export const lanternwellContentModule = (source = lanternwellSource()) => PrivatePackModule.forRoot({
  route: 'lanternwell', source, allow,
})
