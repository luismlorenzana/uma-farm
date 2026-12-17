import { resolve } from 'node:path'
import { BucketFileSource, DirectoryFileSource, PrivatePackModule, type FileSource } from '@luismlorenzana/uma-server/content'
import { LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE, parseLanternwellEdition } from '@farm/domain'

/** Each published object has an explicit release kind. A development draft can never open through the bucket route. */
export function lanternwellCatalogs(source: FileSource, mode: 'private' | 'development'): FileSource {
  return {
    async read(path) {
      if (path !== LANTERNWELL_FILE && (mode !== 'private' || path !== LANTERNWELL_REHEARSAL_FILE)) return null
      const bytes = await source.read(mode === 'private' ? 'lanternwell/' + path : path)
      if (!bytes) return null
      const data = parseLanternwellEdition(JSON.parse(Buffer.from(bytes).toString('utf8')))
      if (path === LANTERNWELL_REHEARSAL_FILE) {
        if (data.source !== 'rehearsal' || data.campaign) return null
      } else if (data.source !== 'accepted' && (mode !== 'development' || data.source !== 'draft')) return null
      return Buffer.from(JSON.stringify(data))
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
  route: 'lanternwell', source, allow: [LANTERNWELL_FILE, LANTERNWELL_REHEARSAL_FILE],
})
