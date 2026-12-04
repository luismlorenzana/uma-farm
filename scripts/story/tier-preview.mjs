// Synthetic inputs only. Leaves the production story, art, and save untouched.
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { compileTierRelease } from './tier-release.mjs'

const { tierFixture, tierStoryFixture } = await import('../../packages/domain/src/region/tier.fixture.ts')
const sets = ['characters', 'outfits', 'support-cards', 'skills', 'scenarios', 'races', 'tracks', 'courses', 'objectives']
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const bytes = value => Buffer.from(JSON.stringify(value) + '\n')
const cache = resolve('content/tier-preview')
await mkdir(cache, { recursive: true })
const run = await mkdtemp(join(cache, 'run-'))
const from = join(run, 'source'), master = join(run, 'master')
for (const directory of ['umas', 'routes', 'pairs']) await mkdir(join(from, directory), { recursive: true })
await mkdir(join(master, 'data'), { recursive: true })
for (const [name, value] of Object.entries(tierStoryFixture())) {
  if (['umas', 'routes', 'pairs'].includes(name)) {
    for (const [id, row] of Object.entries(value)) await writeFile(join(from, name, id + '.json'), bytes(row))
  } else await writeFile(join(from, name + '.json'), bytes(value))
}
const files = []
const setPaths = {}
for (const set of sets) {
  const path = 'data/' + set + '.json'
  const data = bytes({ set, items: [] })
  setPaths[set] = path
  files.push({ path, bytes: data.length, sha256: digest(data) })
  await writeFile(join(master, path), data)
}
await writeFile(join(master, 'manifest.json'), bytes({
  version: 'abcdef012345', schemaMajor: 1, schemaVersion: '1.12.0', createdAt: new Date().toISOString(),
  sets: setPaths, art: null, files, sources: { fixture: 'synthetic' },
}))
const tiers = process.argv.includes('--second') ? ['T1', 'T2'] : ['T1']
const result = await compileTierRelease({
  from, out: run, roster: tierFixture(tiers), master,
  receipt: { files: files.map(file => ({ ...file, actors: [] })) },
  previous: tiers.length > 1 ? tierFixture() : undefined,
})
console.log(result.stage)
