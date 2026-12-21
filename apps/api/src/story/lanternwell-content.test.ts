import 'reflect-metadata'
import { createHash } from 'node:crypto'
import { canonicalLanternwell, FARM_STANDARD_SPLASH_RETIREMENT_PATH, lanternwellAssetPath, lanternwellBookPath, SPLASH_RETIREMENT_FILE, verifyLanternwellReadback } from '@farm/domain'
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

it('reads a retained story and current neutral without requesting the retired Lanternwell bytes', async () => {
  const old = 'a'.repeat(64)
  const splash = 'c'.repeat(64)
  const current = Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQzN51t/+BiOh/AAA=', 'base64')
  const neutral = createHash('sha256').update(current).digest('hex')
  const book = canonicalLanternwell({
    ...manifest('rehearsal'), authorNotes: undefined,
    areas: [{ id: 'lantern-house', kind: 'house', name: 'House' }],
    places: [{ id: 'well', kind: 'well', area: 'lantern-house', name: 'Well' }],
    chapters: [{ id: 'opening', order: 1, act: 1, kind: 'free', leads: [], cast: 'any', needs: [], battles: 0 }],
    campaign: { version: 1, scripts: [{ chapter: 'opening', start: 'end', entry: 'well',
      nodes: [{ id: 'end', kind: 'ending', text: 'She waves.' }] }] },
  })
  const pin = createHash('sha256').update(book).digest('hex')
  const requested: string[] = []
  const source = lanternwellCatalogs({ read: async path => {
    requested.push(path)
    if (path === 'lanternwell/derived-visuals.json') return Buffer.from(JSON.stringify({
      version: 1, scope: 'lanternwell', pins: [pin], retired: [old],
      portraits: [{ actor: 'reed', outfit: 'spring', sha256: neutral, bytes: current.length, sourceSha256: 'b'.repeat(64) }],
    }))
    if (path === FARM_STANDARD_SPLASH_RETIREMENT_PATH) return Buffer.from(JSON.stringify({
      version: 1, kind: 'farm-standard-splash-retirement', valley: [], valleyMasters: [],
      lanternwell: [splash], lanternwellBooks: [pin], sourceDigests: [], sourceKeys: [],
    }))
    if (path === 'lanternwell/' + lanternwellAssetPath(neutral)) return current
    if (path === 'lanternwell/' + lanternwellBookPath(pin)) return Buffer.from(book)
    return null
  } }, 'private')
  expect(await source.read(lanternwellAssetPath(old))).toBeNull()
  expect(requested).not.toContain('lanternwell/' + lanternwellAssetPath(old))
  expect(await source.read(lanternwellAssetPath(splash))).toBeNull()
  expect(requested).not.toContain('lanternwell/' + lanternwellAssetPath(splash))
  expect(requested).not.toContain('regional/' + SPLASH_RETIREMENT_FILE)
  expect(await source.read(lanternwellAssetPath(neutral))).toEqual(current)
  expect(await source.read(lanternwellBookPath(pin))).toEqual(Buffer.from(book))
})

it('boots the selected canon book without consulting a Valley selector or Story', async () => {
  const keys: string[] = []
  const documents = new Map<string, Uint8Array>()
  const source = lanternwellCatalogs({ read: async path => {
    keys.push(path)
    return documents.get(path) ?? null
  } }, 'private')
  const publish = (opening: boolean) => {
    const book = Buffer.from(canonicalLanternwell({
      ...manifest('accepted'), authorNotes: undefined,
      areas: [{ id: 'lantern-house', kind: 'house', name: 'House' }],
      places: [{ id: 'well', kind: 'well', area: 'lantern-house', name: 'Well' }],
      chapters: [{ id: 'opening', order: 1, act: 1, kind: 'free', leads: [], cast: 'any', needs: [], battles: 0 }],
      campaign: { version: 1, scripts: [{ chapter: 'opening', start: 'end', entry: 'well',
        nodes: [{ id: 'end', kind: 'ending', text: 'The lamp is lit.' }] }],
        ...(opening && { opening: [{ id: 'first-morning', place: 'well', lines: ['Across the garden.'] }] }) },
    }))
    const release = createHash('sha256').update(book).digest('hex')
    const path = 'lanternwell/' + lanternwellBookPath(release)
    documents.set(path, book)
    documents.set('lanternwell/release.json', Buffer.from(JSON.stringify({
      version: 1, kind: 'accepted', profile: 'fixture', bytes: book.length, release, commands: 4,
    })))
    return path
  }
  expect(await source.ready()).toBe(false)
  publish(false)
  await expect(source.ready()).rejects.toThrow('Lantern House opening is unavailable')
  const valid = publish(true)
  keys.length = 0
  expect(await source.ready()).toBe(true)
  expect(keys).toEqual(['lanternwell/release.json', valid])
  documents.set(valid, Buffer.from('different bytes'))
  expect(await source.ready()).toBe(false)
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

it('serves the installed rehearsal and verifies candidate and retained books through the owner reader', async () => {
  const owner = 'owner@example.com'
  const documents = new Map<string, unknown>([
    ['lanternwell/catalog.json', manifest('draft')],
    ['lanternwell/rehearsal.json', manifest('rehearsal')],
    ['lanternwell/notes.json', manifest('rehearsal')],
    [FARM_STANDARD_SPLASH_RETIREMENT_PATH, {
      version: 1, kind: 'farm-standard-splash-retirement',
      valley: [], valleyMasters: [], lanternwell: [], lanternwellBooks: [],
      sourceDigests: [], sourceKeys: [],
    }],
  ])
  const source = lanternwellCatalogs({
    read: async path => {
      const fixture = documents.get(path)
      return fixture instanceof Uint8Array ? fixture : fixture === undefined ? null :
        Buffer.from(typeof fixture === 'string' ? fixture : JSON.stringify(fixture))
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

    const webp = Buffer.from('UklGRh4AAABXRUJQVlA4TBEAAAAvAUAAAAfQzN51t/+BiOh/AAA=', 'base64')
    const imageSha = createHash('sha256').update(webp).digest('hex')
    const image = lanternwellAssetPath(imageSha)
    documents.set('lanternwell/' + image, webp)
    expect((await get(image)).status).toBe(401)
    expect((await get(image, 'other-token')).status).toBe(403)
    const illustrated = await get(image, 'owner-token')
    expect(illustrated.status).toBe(200)
    expect(illustrated.headers.get('cache-control')).toBe('private, max-age=31536000, immutable')
    expect(illustrated.headers.get('content-type')).toBe('image/webp')
    expect(Buffer.from(await illustrated.arrayBuffer())).toEqual(webp)
    expect((await get('private.webp', 'owner-token')).status).toBe(404)

    const pack = (kind: 'accepted' | 'rehearsal', profile: string, text: string, withArt = false) => {
      const data = JSON.parse(book)
      data.source = kind
      if (withArt) data.campaign.presentation = { version: 1,
        assets: { 'well-plate': { sha256: imageSha, bytes: webp.length } },
        places: [{ place: 'well', plate: 'well-plate' }], portraits: [], dates: [], scenes: [], fronts: [],
      }
      const canonical = canonicalLanternwell(JSON.parse(canonicalLanternwell(data).replace('The door opens.', text)))
      const hash = createHash('sha256').update(canonical).digest('hex')
      const index = { version: 1, kind, profile, release: hash, commands: 2, bytes: Buffer.byteLength(canonical) }
      documents.set('lanternwell/' + lanternwellBookPath(hash), canonical)
      return index
    }
    const prior = pack('accepted', 'accepted', 'An earlier chapter.')
    const candidate = pack('accepted', 'review', 'A later chapter.', true)
    const practice = pack('rehearsal', 'rehearsal', 'An invented rehearsal.')
    documents.set('lanternwell/release.json', prior)
    documents.set('lanternwell/rehearsal-release.json', practice)
    const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')
    const decode = (bytes: Uint8Array) => new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    const read = async (path: string, token = 'owner-token') => {
      const response = await get(path, token)
      if (response.status === 404) return null
      if (!response.ok) throw new Error('Owner reader returned ' + response.status)
      return new Uint8Array(await response.arrayBuffer())
    }
    const previousSha = sha256((await read('release.json'))!)
    const report = await verifyLanternwellReadback({ read, sha256, decode }, candidate, previousSha)
    expect(report).toMatchObject({
      candidate: { release: candidate.release, commands: 2, playableChapters: 1, standardAssets: 1 },
      previous: { release: prior.release, pointerSha256: previousSha },
      rehearsal: { release: practice.release, playableChapters: 1 },
      retention: { kind: 'separate-profile' },
    })
    expect(await (await get('release.json', 'owner-token')).json()).toEqual(prior)
    await expect(verifyLanternwellReadback({ read, sha256, decode }, candidate, null)).rejects.toThrow('expected previous')
    await expect(verifyLanternwellReadback({
      read: path => read(path, 'other-token'), sha256, decode,
    }, candidate, previousSha)).rejects.toThrow('403')

    documents.set('lanternwell/' + image, Buffer.alloc(webp.length))
    expect((await get(image, 'owner-token')).status).toBe(502)
    await expect(verifyLanternwellReadback({ read, sha256, decode }, candidate, previousSha)).rejects.toThrow('502')
    documents.set('lanternwell/' + image, webp)

    const previousArt = pack('accepted', 'accepted', 'An earlier painted chapter.', true)
    const nextWithNativeVenue = pack('accepted', 'review', 'A fresh venue.')
    documents.set('lanternwell/release.json', previousArt)
    documents.delete('lanternwell/' + image)
    const paintedPointer = sha256((await read('release.json'))!)
    const retiredAssets = (release: string) => release === previousArt.release ? new Set([imageSha]) : new Set<string>()
    await expect(verifyLanternwellReadback({ read, sha256, decode, retiredAssets }, nextWithNativeVenue, paintedPointer))
      .resolves.toMatchObject({ previous: { release: previousArt.release }, candidate: { release: nextWithNativeVenue.release } })
    await expect(verifyLanternwellReadback({ read, sha256, decode, retiredAssets }, previousArt, paintedPointer))
      .rejects.toThrow('standard asset failed readback')
    documents.set('lanternwell/release.json', prior)
    documents.set('lanternwell/' + image, webp)

    const race = async (path: string) => {
      const bytes = await read(path)
      if (path === lanternwellBookPath(candidate.release)) documents.set('lanternwell/release.json', candidate)
      return bytes
    }
    await expect(verifyLanternwellReadback({ read: race, sha256, decode }, candidate, previousSha)).rejects.toThrow('changed during readback')
    documents.set('lanternwell/release.json', prior)
    documents.delete('lanternwell/' + lanternwellBookPath(prior.release))
    await expect(verifyLanternwellReadback({ read, sha256, decode }, candidate, previousSha)).rejects.toThrow('archive missing')

    documents.set('lanternwell/rehearsal.json', manifest('accepted'))
    expect((await get('rehearsal.json', 'owner-token')).status).toBe(404)
  } finally {
    await app.close()
  }
})
