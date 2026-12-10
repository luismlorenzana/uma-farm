import { createHash } from 'node:crypto'
import { Storage } from '@google-cloud/storage'
import { authMode } from '@luismlorenzana/uma-server/auth'
import { Controller, Get, Header, Headers, Inject, Module, NotFoundException, Param, Query, Res, ServiceUnavailableException } from '@nestjs/common'
import type { Response } from 'express'
import { REGIONAL_CONTENT } from '../story/regional-content'

const UNIVERSE = 'farm-life'
const COLLECTION = 'farm-runtime'
const PREFIX = `art-private/${UNIVERSE}/${COLLECTION}`
const MAX_INDEX_BYTES = 2 * 1024 * 1024
const MAX_IMAGE_BYTES = 16 * 1024 * 1024
const MAX_PREVIEW_BYTES = 512 * 1024
const INDEX_TTL = 60_000
const sha256 = (bytes: string | Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const hash = /^[a-f0-9]{64}$/
const identity = /^[a-zA-Z0-9][a-zA-Z0-9:._-]{0,159}$/
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

type ObjectReader = (path: string, maxBytes: number) => Promise<Buffer | null>
type RecordValue = Record<string, unknown>
const record = (value: unknown): RecordValue | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : null

interface ImageObject { path: string; sha256: string; bytes: number }
interface Variant extends ImageObject { preview?: ImageObject }

function readIndex(bytes: Buffer | null): Map<string, Variant> {
  const entries = new Map<string, Variant>()
  if (!bytes) return entries
  let index: RecordValue | null
  try { index = record(JSON.parse(bytes.toString('utf8'))) } catch { return entries }
  if (!index || index.schemaVersion !== 1 || index.kind !== 'private-art-index'
    || index.universe !== UNIVERSE || index.collection !== COLLECTION || !Array.isArray(index.assets)) return entries
  for (const value of index.assets as unknown[]) {
    const item = record(value)
    if (!item || item.kind !== 'splash') continue
    const { id, actorId, slot, sourceSha256, sha256: digest, bytes: size, path } = item
    if (typeof id !== 'string' || !identity.test(id) || typeof actorId !== 'string' || !identity.test(actorId)
      || typeof sourceSha256 !== 'string' || !hash.test(sourceSha256) || typeof digest !== 'string' || !hash.test(digest)
      || typeof size !== 'number' || !Number.isSafeInteger(size) || size < png.length || size > MAX_IMAGE_BYTES) return new Map()
    const expectedSlot = sha256(JSON.stringify([UNIVERSE, COLLECTION, actorId, 'splash', id]))
    const expectedPath = `images/${expectedSlot}.${digest}.private.png`
    if (slot !== expectedSlot || path !== expectedPath || entries.has(sourceSha256)) return new Map()
    const preview = record(item.preview)
    const thumbnail = preview && typeof preview.sha256 === 'string' && hash.test(preview.sha256)
      && typeof preview.bytes === 'number' && Number.isSafeInteger(preview.bytes) && preview.bytes >= png.length && preview.bytes <= MAX_PREVIEW_BYTES
      && preview.path === `previews/${expectedSlot}.${preview.sha256}.private.png`
      ? { path: preview.path, sha256: preview.sha256, bytes: preview.bytes } : undefined
    entries.set(sourceSha256, { path: expectedPath, sha256: digest, bytes: size, ...(thumbnail ? { preview: thumbnail } : {}) })
  }
  return entries
}

/** The index is private too. No caller can list it or name an arbitrary bucket path. */
export class PrivateSplashStore {
  private cached?: { until: number; entries: Promise<Map<string, Variant>> }

  constructor(private readonly read: ObjectReader | null, private readonly now = Date.now) {}

  async variant(normalHash: string, preview = false): Promise<ImageObject | null> {
    if (!this.read || !hash.test(normalHash)) return null
    const now = this.now()
    if (!this.cached || this.cached.until <= now) {
      const entries = this.read(`${PREFIX}/index.json`, MAX_INDEX_BYTES).then(readIndex).catch(error => {
        if (this.cached?.entries === entries) this.cached = undefined
        throw error
      })
      this.cached = { until: now + INDEX_TTL, entries }
    }
    const entry = (await this.cached.entries).get(normalHash)
    return (preview ? entry?.preview : entry) ?? null
  }

  async image(variant: ImageObject): Promise<Buffer | null> {
    const image = await this.read?.(`${PREFIX}/${variant.path}`, variant.bytes)
    return image?.length === variant.bytes && image.subarray(0, png.length).equals(png) && sha256(image) === variant.sha256
      ? image : null
  }
}

export function privateSplashStore(env = process.env): PrivateSplashStore {
  if (authMode(env.AUTH_MODE) !== 'enabled' || !env.STORY_BUCKET) return new PrivateSplashStore(null)
  const bucket = new Storage().bucket(env.STORY_BUCKET)
  return new PrivateSplashStore(async (path, maxBytes) => {
    try {
      const file = bucket.file(path)
      const [meta] = await file.getMetadata()
      const size = Number(meta.size)
      if (!Number.isSafeInteger(size) || size < 1 || size > maxBytes || !meta.generation || meta.contentEncoding) return null
      const [bytes] = await bucket.file(path, { generation: meta.generation }).download()
      return bytes.length <= maxBytes ? bytes : null
    } catch (error) {
      if ((error as { code?: number } | null)?.code === 404) return null
      throw error
    }
  })
}

@Controller('private-splashes')
export class PrivateSplashController {
  constructor(@Inject(PrivateSplashStore) private readonly store: PrivateSplashStore) {}

  @Get(':normalHash')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  @Header('Cross-Origin-Resource-Policy', 'same-origin')
  async get(@Param('normalHash') normalHash: string, @Res() response: Response,
    @Query('view') view?: string, @Headers('if-none-match') known?: string,
  ): Promise<void> {
    if (view !== undefined && view !== 'preview') throw new NotFoundException()
    if (!await REGIONAL_CONTENT.standardSplashAllowed(normalHash)) throw new NotFoundException()
    try {
      const variant = await this.store.variant(normalHash, view === 'preview')
      if (variant) {
        const tag = `"${variant.sha256}"`
        if (known === tag) {
          response.setHeader('ETag', tag)
          response.status(304).end()
          return
        }
        const image = await this.store.image(variant)
        if (image) {
          response.setHeader('ETag', tag)
          response.type('image/png').send(image)
          return
        }
      }
    } catch { throw new ServiceUnavailableException() }
    throw new NotFoundException()
  }
}

@Module({ controllers: [PrivateSplashController], providers: [{ provide: PrivateSplashStore, useFactory: () => privateSplashStore() }] })
export class PrivateSplashModule {}
