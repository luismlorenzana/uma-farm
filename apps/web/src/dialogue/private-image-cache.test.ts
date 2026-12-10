import 'fake-indexeddb/auto'
import { Blob } from 'node:buffer'
import { afterEach, expect, it } from 'vitest'
import { clearPrivateImageCache, openPrivateImageCache } from './private-image-cache'

const scope = { uid: 'invented-owner', revision: 1 }
const image = { blob: new Blob(['invented png data']) as unknown as globalThis.Blob, tag: `"${'a'.repeat(64)}"` }
const current = () => true

afterEach(() => clearPrivateImageCache())

it('reopens the same owner’s cache and fences older tabs when the preference is cleared', async () => {
  const first = (await openPrivateImageCache(scope, current))!
  await first.put('full:test', image)
  const reopened = (await openPrivateImageCache(scope, current))!
  expect((await reopened.get('full:test'))?.tag).toBe(image.tag)
  await clearPrivateImageCache(scope.uid)
  const next = (await openPrivateImageCache(scope, current))!
  await reopened.put('full:test', image)
  expect(await next.get('full:test')).toBeUndefined()
})

it('clears device copies when a different account or preference revision claims the cache', async () => {
  const first = (await openPrivateImageCache(scope, current))!
  await first.put('full:test', image)
  const next = (await openPrivateImageCache({ ...scope, revision: 3 }, current))!
  expect(await next.get('full:test')).toBeUndefined()
  await next.put('full:test', image)
  const other = (await openPrivateImageCache({ ...scope, uid: 'other-owner' }, current))!
  expect(await other.get('full:test')).toBeUndefined()
  expect(await first.get('full:test')).toBeUndefined()
})
