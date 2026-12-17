import { resolve } from 'node:path'
import { BucketFileSource, DirectoryFileSource, PrivatePackModule, type FileSource } from '@luismlorenzana/uma-server/content'
import { LANTERNWELL_FILE, parseLanternwellCatalog } from '@farm/domain'

/** The preview has one read-only path and uses the same owner guard as the Farm story pack. */
export function lanternwellSource(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()): FileSource {
  const local = !env.STORY_BUCKET && env.NODE_ENV !== 'production' && env.AUTH_MODE === 'disabled'
  const bucket = env.STORY_BUCKET
  const source = bucket ? new BucketFileSource(bucket)
    : local ? new DirectoryFileSource(resolve(cwd, '../../content/lanternwell')) : null
  return {
    async read(path) {
      if (path !== LANTERNWELL_FILE || !source) return null
      const bytes = await source.read(bucket ? 'lanternwell/' + path : path)
      if (!bytes) return null
      const data = parseLanternwellCatalog(JSON.parse(Buffer.from(bytes).toString('utf8')))
      if (data.source === 'draft' && !local) return null
      return Buffer.from(JSON.stringify(data))
    },
  }
}

export const lanternwellContentModule = () => PrivatePackModule.forRoot({
  route: 'lanternwell', source: lanternwellSource(), allow: [LANTERNWELL_FILE],
})
