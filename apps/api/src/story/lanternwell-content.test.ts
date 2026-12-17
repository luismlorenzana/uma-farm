import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { lanternwellSource } from './lanternwell-content'

it('only exposes the catalog from the isolated draft folder in local auth-disabled development', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'farm-lanternwell-'))
  try {
    const cwd = join(directory, 'apps/api')
    const content = join(directory, 'content/lanternwell')
    await mkdir(content, { recursive: true })
    await mkdir(cwd, { recursive: true })
    await writeFile(join(content, 'catalog.json'), JSON.stringify({
      version: 1, source: 'draft', areas: [], places: [], people: [], teams: [], chapters: [], authorNotes: 'invented',
    }))
    const local = lanternwellSource({ AUTH_MODE: 'disabled' }, cwd)
    const bytes = await local.read('catalog.json')
    expect(bytes).not.toBeNull()
    expect(JSON.parse(Buffer.from(bytes!).toString())).not.toHaveProperty('authorNotes')
    expect(await local.read('other.json')).toBeNull()
    expect(await lanternwellSource({}, cwd).read('catalog.json')).toBeNull()
    expect(await lanternwellSource({ AUTH_MODE: 'disabled', NODE_ENV: 'production' }, cwd).read('catalog.json')).toBeNull()
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
