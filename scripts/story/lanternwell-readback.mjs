// Verify a private staging directory. The only filesystem operation is reading named release objects.
import { createHash } from 'node:crypto'
import { readFile, realpath } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { verifyLanternwellReadback } from '../../packages/domain/src/lanternwell/readback.ts'
import { LANTERNWELL_RELEASE_FILE, lanternwellBookPath, parseLanternwellBook, parseLanternwellManifest } from '../../packages/domain/src/lanternwell/release.ts'

import { lanternwellAssetPath } from '../../packages/domain/src/lanternwell/presentation.ts'
import { standardFile } from './tier-release.mjs'

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const optional = (dir, path) => readFile(resolve(dir, path)).catch(error => {
  if (error.code === 'ENOENT') return null
  throw error
})

async function main() {
  const { values } = parseArgs({ options: { candidate: { type: 'string' },
    served: { type: 'string' }, 'expected-previous': { type: 'string' } } })
  if (!values.candidate || !values.served || !values['expected-previous']) {
    throw new Error('Use --candidate <directory> --served <directory> --expected-previous <absent|sha256>.')
  }
  const staged = await realpath(resolve(values.candidate))
  const served = resolve(values.served)
  const pointer = await readFile(resolve(staged, LANTERNWELL_RELEASE_FILE), 'utf8')
  const manifest = parseLanternwellManifest(JSON.parse(pointer))
  const payload = lanternwellBookPath(manifest.release)
  const local = await standardFile(staged, payload)
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const book = parseLanternwellBook(decoder.decode(local), 'accepted', manifest.commands)
  const assets = new Set(Object.values(book.campaign?.presentation?.assets ?? {}).map(asset => lanternwellAssetPath(asset.sha256)))
  const source = { sha256, decode: bytes => decoder.decode(bytes), async read(path) {
    const bytes = await optional(served, path)
    const candidate = path === payload ? local : assets.has(path) ? await standardFile(staged, path) : null
    if (bytes && candidate && !bytes.equals(candidate)) throw new Error('Served candidate object differs from staging: ' + path)
    return bytes ?? candidate
  } }
  const expected = values['expected-previous'] === 'absent' ? null : values['expected-previous']
  const receipt = await verifyLanternwellReadback(source, manifest, expected)
  process.stdout.write(JSON.stringify({ source: 'local-snapshot', ...receipt }, null, 2) + '\n')
}

main().catch(error => {
  console.error(error instanceof SyntaxError ? 'Invalid Lanternwell JSON in the staging input.' : error.message)
  process.exitCode = 1
})
