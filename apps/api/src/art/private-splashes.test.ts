import 'reflect-metadata'
import { createHash } from 'node:crypto'
import { NotFoundException } from '@nestjs/common'
import { HEADERS_METADATA } from '@nestjs/common/constants'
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

it('only reads approved, exact-revision splash objects and refreshes the index', async () => {
  let now = 0
  const read = vi.fn(async (path: string) => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  const store = new PrivateSplashStore(read, () => now)
  expect(await store.image('../placeholder')).toBeNull()
  expect(read).not.toHaveBeenCalled()
  expect(await store.image('b'.repeat(64))).toBeNull()
  expect(await store.image(NORMAL)).toEqual(IMAGE)
  expect(await store.image(NORMAL)).toEqual(IMAGE)
  expect(read.mock.calls.map(([path]) => path)).toEqual([PREFIX + 'index.json', PREFIX + ASSET.path, PREFIX + ASSET.path])
  now = 60_001
  read.mockImplementation(async () => index([{ ...ASSET, path: '../another-object' }]))
  expect(await store.image(NORMAL)).toBeNull()
  expect(read).toHaveBeenLastCalledWith(PREFIX + 'index.json', expect.any(Number))
})

it('rejects mismatched object bytes and refuses the cloud feed in auth-disabled previews', async () => {
  const store = new PrivateSplashStore(async path => path.endsWith('index.json') ? index([ASSET]) : Buffer.alloc(IMAGE.length))
  expect(await store.image(NORMAL)).toBeNull()
  expect(await privateSplashStore({ AUTH_MODE: 'disabled', STORY_BUCKET: 'invented-bucket' }).image(NORMAL)).toBeNull()
})

it('serves only an approved preview of the same standard splash and keeps the original lookup intact', async () => {
  const small = Buffer.concat([IMAGE, Buffer.from([3])])
  const preview = { path: `previews/${SLOT}.${sha(small)}.private.png`, sha256: sha(small), bytes: small.length }
  const read = vi.fn(async (path: string) => path.endsWith('index.json') ? index([{ ...ASSET, preview }]) : path.endsWith(preview.path) ? small : IMAGE)
  const store = new PrivateSplashStore(read)
  await expect(store.image(NORMAL, true)).resolves.toEqual(small)
  await expect(store.image(NORMAL)).resolves.toEqual(IMAGE)
  const legacy = new PrivateSplashStore(async path => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  await expect(legacy.image(NORMAL, true)).resolves.toBeNull()
})

it('retries a transient index failure without treating an approved variant as permanently absent', async () => {
  const read = vi.fn(async (path: string) => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  read.mockRejectedValueOnce(new Error('invented temporary error'))
  const store = new PrivateSplashStore(read)
  await expect(store.image(NORMAL)).rejects.toThrow()
  await expect(store.image(NORMAL)).resolves.toEqual(IMAGE)
})

it('serves the verified PNG as a no-store, same-origin response and keeps the index internal', async () => {
  const store = new PrivateSplashStore(async path => path.endsWith('index.json') ? index([ASSET]) : IMAGE)
  const controller = new PrivateSplashController(store)
  await expect(controller.get('index.json')).rejects.toBeInstanceOf(NotFoundException)
  const result = await controller.get(NORMAL)
  expect(result.getHeaders()).toMatchObject({ type: 'image/png', length: IMAGE.length })
  expect(Buffer.concat(await result.getStream().toArray())).toEqual(IMAGE)
  expect(Reflect.getMetadata(HEADERS_METADATA, controller.get)).toEqual(expect.arrayContaining([
    { name: 'Cache-Control', value: 'private, no-store' },
    { name: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  ]))
})
