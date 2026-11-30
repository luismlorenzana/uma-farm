// The story pack's delivery on the device: `story.json` from farm-api's
// `/api/content/…` at boot, always fresh; then each file by its hash through uma-kit's content client, which verifies the
// bytes against the index and keeps them in its Cache Storage, so a release's file downloads once ("cached
// immutably", in the kit's content-addressed cache rather than IndexedDB). The cast, the ties, the bibles and the
// household load at boot (the night reads the household's lines); routes and pairs on demand. The last good index stays
// on the device, so an offline boot plays the last version. Each file is read by the game's one reader, which skips a part it
// can't read and keeps the rest; a release that can't load (no index, a hash mismatch, a route or pair that isn't what the
// index lists) throws, and the boot gate offers Try again. A fresh index of a shipped release this device hasn't seen
// (its number isn't the last index's) is told to the morning's "New story arrived" (`news.ts`). Loaded with `load.ts`,
// on demand.
import { parseStoryIndex, releasedStoryPack, STORY_INDEX, type StoryIndex, type StoryPack } from '@farm/domain'
import type { ContentClient } from '@luismlorenzana/uma-kit/content'

/** Where the device keeps the last good index. */
export interface IndexStore {
  read(): unknown
  write(index: StoryIndex): void
}

/** The device's key for the last good index: a few KB of ids and hashes, never a line of the story. */
export const LAST_INDEX_KEY = 'farm.story-index'

/** The last good index in `localStorage` ("kept on the device"); a private window or a full store keeps it
 * in memory only, and the next boot reads the server again. */
export function deviceIndexStore(storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = globalThis.localStorage, key = LAST_INDEX_KEY): IndexStore {
  return {
    read: () => {
      try {
        const text = storage?.getItem(key)
        return text ? (JSON.parse(text) as unknown) : null
      } catch {
        return null
      }
    },
    write: (index) => {
      try {
        storage?.setItem(key, JSON.stringify(index))
      } catch { /* Memory only: the server is read again next boot. */ }
    },
  }
}

const json = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes))
const statusOf = (error: unknown): number | null => {
  const status = (error as { status?: unknown } | null)?.status
  return typeof status === 'number' ? status : null
}

export interface LoadOptions<M> {
  indexPath?: string
  verify?: (pack: StoryPack) => void
  /** What to play when the server holds no pack at all (a 404 for `story.json`): the game's, no pack (null), so the
   * placeholders play. Without it, a 404 falls back on the last index, as any failure does. */
  missing?: () => Promise<M>
  /** Told when a fresh index new to this device has loaded: a shipped one (numbered) whose number isn't the last index's
   * kept here. The morning says "New story arrived" for it, once. */
  arrived?: (index: StoryIndex) => void
}

/** Whether a fresh index is a release this device hasn't seen: shipped (numbered), and not the last index kept's number. */
export function isNewRelease(index: StoryIndex, last: unknown): boolean {
  if (index.number === undefined) return false
  return typeof last !== 'object' || last === null || (last as { number?: unknown }).number !== index.number
}

/**
 * The released pack: the index fresh from the server, else (offline, or the server failing) the last good one kept on
 * the device; then its files, verified and read. The index is kept once the pack it names has loaded; a fresh one new to
 * the device is told to `arrived` first. With `missing`, a server that holds no pack plays what it gives.
 */
export async function loadReleasedPack<M = never>(client: Pick<ContentClient, 'pack'>, store: IndexStore, { missing, arrived, indexPath = STORY_INDEX, verify }: LoadOptions<M> = {}): Promise<StoryPack | M> {
  let index: StoryIndex
  let fresh = true
  try {
    index = parseStoryIndex(json(await client.pack(indexPath)))
  } catch (error) {
    if (missing && statusOf(error) === 404) return missing()
    const last = store.read()
    if (last === null) throw error
    index = parseStoryIndex(last)
    fresh = false
  }
  const read = async (release: StoryIndex) => {
    const pack = await releasedStoryPack(release, async (_name, file) => json(await client.pack(file.path, file)))
    verify?.(pack)
    return pack
  }
  let pack: StoryPack
  const last = store.read()
  try {
    pack = await read(index)
  } catch (error) {
    if (!fresh || last === null) throw error
    const previous = parseStoryIndex(last)
    if (previous.release === index.release) throw error
    return read(previous)
  }
  if (fresh) {
    if (arrived && isNewRelease(index, last)) arrived(index)
    store.write(index)
  }
  return pack
}
