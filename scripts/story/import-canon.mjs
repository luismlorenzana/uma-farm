import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const game = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const { values } = parseArgs({ options: { check: { type: 'boolean' } } })
const platform = resolve(process.env.STORY_PLATFORM_DIR ?? resolve(game, '../uma-platform'))
try {
  const { importCanonBook } = await import(pathToFileURL(resolve(platform, 'scripts/roster/import-canon-book.mjs')).href)
  console.log(JSON.stringify(await importCanonBook({ world: 'uma-farm', platform, check: values.check })))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
