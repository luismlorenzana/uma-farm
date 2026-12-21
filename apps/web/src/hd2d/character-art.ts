import { ART_NAMES, calendarWalking, withoutStandaloneNightWalking, type CalendarArtScope, type FarmBaseOutfit, type Season } from '@farm/domain'
import type { ArtIndex, CharacterSpriteVariant } from '@luismlorenzana/uma-data'
import { readCalendarArt, readCalendarImage } from '../dialogue/calendar-presentation'
import { useGame } from '../save/game'
import { CONTENT } from '../content/client'
import { castArtIdentity, castArtKey } from '../dialogue/art-identity'
import { masterReady, retiredMasterVisual } from '../master/master'

export type WalkingOutfit = FarmBaseOutfit
export interface WalkingArt { sprite: CharacterSpriteVariant; image: HTMLImageElement }

export const hasWalkingArt = (art: ArtIndex | null, id: string): boolean => {
  const key = castArtKey(id)
  return key !== null && !!art?.characterSprites?.[key]
}

const pages = new Map<string, { loading: Promise<WalkingArt>; users: number }>()
let active = 0
const queue: (() => void)[] = []

async function limited<T>(run: () => Promise<T>): Promise<T> {
  if (active >= 3) await new Promise<void>(resolve => queue.push(resolve))
  else active += 1
  try { return await run() }
  finally {
    const next = queue.shift()
    if (next) next()
    else active -= 1
  }
}

async function atlas(bytes: Uint8Array, sprite: CharacterSpriteVariant): Promise<WalkingArt> {
  const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'image/webp' }))
  const image = new Image()
  try {
    image.src = url
    await image.decode()
    if (image.naturalWidth !== sprite.page.width || image.naturalHeight !== sprite.page.height) throw new Error('Walking atlas size differs from the descriptor')
    return { sprite, image }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** A scene keeps this lease only for the lifetime of the visible figure. */
export function acquireWalkingArt(id: string, outfit: WalkingOutfit, season: Season = 'spring', consumer = 'room',
  supplied?: CalendarArtScope): { ready: Promise<WalkingArt | null>; release: () => void } {
  let get: (() => void) | undefined
  let gone = false
  const retain = async (hash: string, sprite: CharacterSpriteVariant, load: () => Promise<Uint8Array>) => {
    if (gone) return null
    const page = pages.get(hash) ?? { users: 0, loading: limited(async () => atlas(await load(), sprite)) }
    page.users += 1
    pages.set(hash, page)
    get = () => {
      page.users -= 1
      if (page.users === 0) pages.delete(hash)
    }
    const found = await page.loading
    return { sprite, image: found.image }
  }
  const ready = (async (): Promise<WalkingArt | null> => {
    const release = useGame.getState().save?.region?.edition
    const pinned = supplied ?? (release ? { mode: 'valley' as const, release } : undefined)
    const outfitId = supplied?.mode !== 'lanternwell' && outfit === 'spring' ? ART_NAMES[season] : outfit
    if (pinned) {
      const art = await readCalendarArt()
      const set = calendarWalking(art, { ...pinned, actorId: id, outfitId, consumer })
      return set && art ? retain(set.asset.sha256, set.sprite, () => readCalendarImage(set.asset, art.revision)) : null
    }
    const view = await masterReady()
    const identity = castArtIdentity(id, view.outfits)
    const key = castArtKey(id)
    if (gone || !view.art || !key || !identity || !view.art.characterSprites?.[key]) return null
    const client = await CONTENT.release()
    const original = await client.characterSprites(view.manifest, view.art, identity.characterId, identity.outfitId)
    const set = original && withoutStandaloneNightWalking(original)
    const sprite = [set?.variants[outfitId], set?.variants.spring]
      .find(candidate => candidate && !retiredMasterVisual(view, candidate.page.path))
    if (gone || !sprite) return null
    const hash = view.manifest.files.find(file => file.path === sprite.page.path)?.sha256
    if (!hash) return null
    return retain(hash, sprite, () => client.file(view.manifest, sprite.page.path))
  })().catch(() => null)
  return { ready, release() {
    if (gone) return
    gone = true
    get?.()
  } }
}
