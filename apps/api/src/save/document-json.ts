import { gunzipSync, gzipSync } from 'node:zlib'

export const SAVE_JSON_LIMIT = 16 * 1024 * 1024
const FIRESTORE_INLINE_BYTES = 900_000

/** Existing documents keep JSON strings or legacy maps. Large saves use Firestore's binary value. */
export function storedJson(value: unknown): unknown {
  if (value instanceof Uint8Array) return JSON.parse(gunzipSync(value, { maxOutputLength: SAVE_JSON_LIMIT }).toString('utf8'))
  return typeof value === 'string' ? JSON.parse(value) : value
}

export function cloudJsonValue(value: unknown): string | Buffer {
  const text = JSON.stringify(value) ?? 'null'
  return Buffer.byteLength(text) > FIRESTORE_INLINE_BYTES ? gzipSync(text) : text
}
