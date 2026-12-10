import 'reflect-metadata'
import { createHash } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import { AuthModule } from '@luismlorenzana/uma-server/auth'
import { Module, NotFoundException } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { HEADERS_METADATA } from '@nestjs/common/constants'
import type { Response } from 'express'
import { expect, it, vi } from 'vitest'
import { PrivateSplashController, PrivateSplashStore, privateSplashStore } from './private-splashes'

const PREFIX = 'art-private/farm-life/farm-runtime/'
const IMAGE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 1, 2])
const NORMAL = 'a'.repeat(64)
const sha = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex')
const SLOT = sha(JSON.stringify(['farm-life', 'farm-runtime', '1234', 'splash', 'invented-scene']))
const ASSET = { actorId: '1234', id: 'invented-scene', kind: 'splash', slot: SLOT, sourceSha256: NORMAL,
  sha256: sha(IMAGE), path: `images/${SLOT}.${sha(IMAGE)}.private.png`, bytes: IMAGE.length }
const index = (assets: unknown[]) => Buffer.from(JSON.stringify({
  schemaVersion: 1, kind: 'private-art-index', universe: 'farm-life', collection: 'farm-runtime', assets,
}))

function reply() {
  const wire = { setHeader: vi.fn(), type: vi.fn().mockReturnThis(), send: vi.fn(), status: vi.fn().mockReturnThis(), end: vi.fn() }
  return { wire, response: wire as unknown as Response }
}

it('only reads approved, exact-revision splash objects and refreshes the index', async () => {
  let now = 0
  const read = vi.fn(async (path: string) => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  const store = new PrivateSplashStore(read, () => now)
  expect(await store.variant('../placeholder')).toBeNull()
  expect(read).not.toHaveBeenCalled()
  expect(await store.variant('b'.repeat(64))).toBeNull()
  expect(await store.image((await store.variant(NORMAL))!)).toEqual(IMAGE)
  expect(await store.image((await store.variant(NORMAL))!)).toEqual(IMAGE)
  expect(read.mock.calls.map(([path]) => path)).toEqual([PREFIX + 'index.json', PREFIX + ASSET.path, PREFIX + ASSET.path])
  now = 60_001
  read.mockImplementation(async () => index([{ ...ASSET, path: '../another-object' }]))
  expect(await store.variant(NORMAL)).toBeNull()
  expect(read).toHaveBeenLastCalledWith(PREFIX + 'index.json', expect.any(Number))
})

it('rejects mismatched object bytes and refuses the cloud feed in auth-disabled previews', async () => {
  const store = new PrivateSplashStore(async path => path.endsWith('index.json') ? index([ASSET]) : Buffer.alloc(IMAGE.length))
  expect(await store.image((await store.variant(NORMAL))!)).toBeNull()
  expect(await privateSplashStore({ AUTH_MODE: 'disabled', STORY_BUCKET: 'invented-bucket' }).variant(NORMAL)).toBeNull()
})

it('serves only an approved preview of the same standard splash and keeps the original lookup intact', async () => {
  const small = Buffer.concat([IMAGE, Buffer.from([3])])
  const preview = { path: `previews/${SLOT}.${sha(small)}.private.png`, sha256: sha(small), bytes: small.length }
  const read = vi.fn(async (path: string) => path.endsWith('index.json') ? index([{ ...ASSET, preview }]) : path.endsWith(preview.path) ? small : IMAGE)
  const store = new PrivateSplashStore(read)
  await expect(store.image((await store.variant(NORMAL, true))!)).resolves.toEqual(small)
  await expect(store.image((await store.variant(NORMAL))!)).resolves.toEqual(IMAGE)
  const legacy = new PrivateSplashStore(async path => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  await expect(legacy.variant(NORMAL, true)).resolves.toBeNull()
})

it('retries a transient index failure without treating an approved variant as permanently absent', async () => {
  const read = vi.fn(async (path: string) => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  read.mockRejectedValueOnce(new Error('invented temporary error'))
  const store = new PrivateSplashStore(read)
  await expect(store.variant(NORMAL)).rejects.toThrow()
  await expect(store.image((await store.variant(NORMAL))!)).resolves.toEqual(IMAGE)
})

it('serves the verified PNG as a no-store, same-origin response and keeps the index internal', async () => {
  const store = new PrivateSplashStore(async path => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  const controller = new PrivateSplashController(store)
  const { response, wire } = reply()
  await expect(controller.get('index.json', response)).rejects.toBeInstanceOf(NotFoundException)
  await controller.get(NORMAL, response)
  expect(wire.type).toHaveBeenCalledWith('image/png')
  expect(wire.send).toHaveBeenCalledWith(IMAGE)
  expect(Reflect.getMetadata(HEADERS_METADATA, controller.get)).toEqual(expect.arrayContaining([
    { name: 'Cache-Control', value: 'private, no-store' },
    { name: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  ]))
})

it('validates the current approved variant before reusing device bytes and skips reading the PNG', async () => {
  let now = 0
  const read = vi.fn(async (path: string) => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  const controller = new PrivateSplashController(new PrivateSplashStore(read, () => now))
  const { response, wire } = reply()
  const tag = `"${ASSET.sha256}"`
  await expect(controller.get(NORMAL, response, undefined, tag)).resolves.toBeUndefined()
  expect(wire.status).toHaveBeenCalledWith(304)
  expect(wire.end).toHaveBeenCalled()
  expect(wire.send).not.toHaveBeenCalled()
  expect(read.mock.calls.map(([path]) => path)).toEqual([PREFIX + 'index.json'])
  now = 60_001
  read.mockResolvedValue(index([]))
  await expect(controller.get(NORMAL, response, undefined, tag)).rejects.toBeInstanceOf(NotFoundException)
})

it('preserves the owner guard and no-store header on a real conditional response', async () => {
  const read = vi.fn(async (path: string) => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  const ownerEmail = 'invented-owner@example.com'
  class FixtureModule {}
  Module({
    imports: [AuthModule.forRoot({ mode: 'enabled', allowedEmail: ownerEmail, verifyIdToken: async () => ({ uid: 'fixture', email: ownerEmail }) })],
    controllers: [PrivateSplashController],
    providers: [{ provide: PrivateSplashStore, useValue: new PrivateSplashStore(read) }],
  })(FixtureModule)
  const app = await NestFactory.create(FixtureModule, { logger: false, forceCloseConnections: true })
  try {
    await app.listen(0, '127.0.0.1')
    const { port } = app.getHttpServer().address() as AddressInfo
    const path = `http://127.0.0.1:${port}/private-splashes/${NORMAL}`
    const first = await fetch(path, { headers: { Authorization: 'Bearer fixture' }, signal: AbortSignal.timeout(10_000) })
    expect(first.status).toBe(200)
    expect(Buffer.from(await first.arrayBuffer())).toEqual(IMAGE)
    const known = first.headers.get('etag')!
    const declined = await fetch(path, { headers: { 'If-None-Match': known }, signal: AbortSignal.timeout(10_000) })
    expect(declined.status).toBe(401)
    const reuse = await fetch(path, { headers: { Authorization: 'Bearer fixture', 'If-None-Match': known }, signal: AbortSignal.timeout(10_000) })
    expect(reuse.status).toBe(304)
    expect(reuse.headers.get('cache-control')).toBe('private, no-store')
    expect(await reuse.text()).toBe('')
    expect(read.mock.calls.map(([name]) => name)).toEqual([PREFIX + 'index.json', PREFIX + ASSET.path])
  } finally { await app.close() }
}, 45_000)
