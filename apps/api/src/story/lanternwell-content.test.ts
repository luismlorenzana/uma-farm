import 'reflect-metadata'
import { createHash } from 'node:crypto'
import { canonicalLanternwell, lanternwellBookPath } from '@farm/domain'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { AuthModule } from '@luismlorenzana/uma-server/auth'
import { Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { expect, it } from 'vitest'
import { lanternwellCatalogs, lanternwellContentModule, lanternwellSource } from './lanternwell-content'

const manifest = (source: string) => ({
  version: 1, source, areas: [], places: [], people: [], teams: [], chapters: [], authorNotes: 'invented',
})

it('keeps development drafts off the signed-in release paths', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'farm-lanternwell-'))
  try {
    const cwd = join(directory, 'apps/api')
    const content = join(directory, 'content/lanternwell')
    await mkdir(content, { recursive: true })
    await mkdir(cwd, { recursive: true })
    await writeFile(join(content, 'catalog.json'), JSON.stringify(manifest('draft')))
    const local = lanternwellSource({ AUTH_MODE: 'disabled' }, cwd)
    const bytes = await local.read('catalog.json')
    expect(bytes).not.toBeNull()
    expect(JSON.parse(Buffer.from(bytes!).toString())).not.toHaveProperty('authorNotes')
    expect(await local.read('rehearsal.json')).toBeNull()
    expect(await lanternwellSource({}, cwd).read('catalog.json')).toBeNull()
    expect(await lanternwellSource({ AUTH_MODE: 'disabled', NODE_ENV: 'production' }, cwd).read('catalog.json')).toBeNull()
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

it('serves the installed rehearsal to the owner while rejecting drafts and unlisted objects', async () => {
  const owner = 'owner@example.com'
  const documents = new Map<string, unknown>([
    ['lanternwell/catalog.json', manifest('draft')],
    ['lanternwell/rehearsal.json', manifest('rehearsal')],
    ['lanternwell/notes.json', manifest('rehearsal')],
  ])
  const source = lanternwellCatalogs({
    read: async path => {
      const fixture = documents.get(path)
      return fixture === undefined ? null : Buffer.from(typeof fixture === 'string' ? fixture : JSON.stringify(fixture))
    },
  }, 'private')
  class InstalledLanternwell {}
  Module({
    imports: [
      AuthModule.forRoot({
        mode: 'enabled', allowedEmail: owner,
        verifyIdToken: async token => ({ uid: token, email: token === 'owner-token' ? owner : 'other@example.com' }),
      }),
      lanternwellContentModule(source),
    ],
  })(InstalledLanternwell)
  const app = await NestFactory.create(InstalledLanternwell, { logger: false })
  try {
    app.setGlobalPrefix('api')
    await app.listen(0, '127.0.0.1')
    const { port } = (app.getHttpServer() as { address(): AddressInfo }).address()
    const get = (name: string, token?: string) => fetch('http://127.0.0.1:' + port + '/api/lanternwell/' + name,
      { headers: token ? { Authorization: 'Bearer ' + token } : {} })
    expect((await get('rehearsal.json')).status).toBe(401)
    expect((await get('rehearsal.json', 'other-token')).status).toBe(403)
    const result = await get('rehearsal.json', 'owner-token')
    expect(result.status).toBe(200)
    const rehearsal: unknown = await result.json()
    expect(rehearsal).toMatchObject({ source: 'rehearsal' })
    expect(rehearsal).not.toHaveProperty('authorNotes')
    expect((await get('catalog.json', 'owner-token')).status).toBe(404)
    expect((await get('notes.json', 'owner-token')).status).toBe(404)
    documents.set('lanternwell/catalog.json', manifest('accepted'))
    expect(await (await get('catalog.json', 'owner-token')).json()).toMatchObject({ source: 'accepted' })
    const book = canonicalLanternwell({
      ...manifest('accepted'), authorNotes: undefined,
      areas: [{ id: 'lantern-house', kind: 'house', name: 'House' }],
      places: [{ id: 'well', kind: 'well', area: 'lantern-house', name: 'Well' }],
      chapters: [{ id: 'opening', order: 1, act: 1, kind: 'free', leads: [], cast: 'any', needs: [], battles: 0 }],
      campaign: { version: 1, scripts: [{ chapter: 'opening', start: 'end', entry: 'well',
        nodes: [{ id: 'end', kind: 'ending', text: 'The door opens.' }] }] },
    })
    const release = createHash('sha256').update(book).digest('hex')
    const file = lanternwellBookPath(release)
    documents.set('lanternwell/release.json', { version: 1, kind: 'accepted', profile: 'accepted', commands: 1, release,
      bytes: Buffer.byteLength(book) })
    documents.set('lanternwell/' + file, book)
    expect((await get('release.json')).status).toBe(401)
    expect((await get(file, 'other-token')).status).toBe(403)
    const selected = await get('release.json', 'owner-token')
    expect(selected.headers.get('cache-control')).toBe('private, no-cache')
    expect(await selected.json()).toMatchObject({ release })
    const archive = await get(file, 'owner-token')
    expect(archive.headers.get('cache-control')).toBe('private, max-age=31536000, immutable')
    expect(await archive.text()).toBe(book)
    documents.delete('lanternwell/release.json')
    expect(await (await get(file, 'owner-token')).text()).toBe(book)
    documents.set('lanternwell/' + file, book.replace('opens', 'closes'))
    const corrupt = await get(file, 'owner-token')
    expect(corrupt.status).toBe(502)
    expect(await corrupt.json()).toMatchObject({ message: 'Lanternwell archive checksum mismatch.' })

    documents.set('lanternwell/rehearsal.json', manifest('accepted'))
    expect((await get('rehearsal.json', 'owner-token')).status).toBe(404)
  } finally {
    await app.close()
  }
})
