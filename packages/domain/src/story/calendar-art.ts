import { parseCharacterSprites, type CharacterSpriteVariant } from '@luismlorenzana/uma-data'
import { CONTENT_SHA } from '../region/tier'

export const CALENDAR_ART_POINTER = 'active.json'
export const CALENDAR_ART_ARCHIVE = /^selection\.([a-f0-9]{64})\.json$/
export const CALENDAR_ART_BOUND_FILE = /^([a-f0-9]{64})\/(asset\.[a-f0-9]{64}\.webp)$/
export const calendarArtArchive = (revision: string) => 'selection.' + revision + '.json'
export const CALENDAR_ART_FILE = /^asset\.[a-f0-9]{64}\.webp$/
export type CalendarArtMode = 'valley' | 'lanternwell'
export interface CalendarArtScope { mode: CalendarArtMode; release: string }
export interface CalendarImage {
  path: string
  sha256: string
  bytes: number
  width: number
  height: number
  sourceSha256: string
  sourceKey?: string
}
export interface CalendarPortraitRequest extends CalendarArtScope {
  actorId: string
  outfitId: string
  expressionId: string
  consumer: string
}
export interface CalendarWalkingRequest extends CalendarArtScope { actorId: string; outfitId: string; consumer: string }
export interface CalendarSplashRequest extends CalendarArtScope {
  dateId: string
  venueId: string
  sceneId: string
  cueId: string
  participantIds: readonly string[]
}
interface Portrait extends CalendarPortraitRequest { asset: CalendarImage; defaultOutfit?: true }
interface Look extends CalendarWalkingRequest { lookId: string }
interface Walking extends CalendarArtScope { actorId: string; lookId: string; asset: CalendarImage; sprite: CharacterSpriteVariant }
interface Splash extends CalendarSplashRequest { asset: CalendarImage }
export interface CalendarArt {
  revision: string
  portraits: ReadonlyMap<string, Portrait>
  defaults: ReadonlyMap<string, Portrait>
  walking: ReadonlyMap<string, Walking>
  looks: ReadonlyMap<string, Look>
  splashes: ReadonlyMap<string, Splash>
  files: ReadonlyMap<string, CalendarImage>
  revoked: ReadonlySet<string>
}

const id = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$/
const bad = () => new Error('Invalid Farm calendar presentation release.')
const obj = (x: unknown): Record<string, unknown> => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw bad()
  return x as Record<string, unknown>
}
const str = (value: unknown, format = id): string => {
  if (typeof value !== 'string' || !format.test(value)) throw bad()
  return value
}
const integer = (value: unknown, max: number): number => {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1 || value > max) throw bad()
  return value
}
const scope = (row: Record<string, unknown>): CalendarArtScope => {
  if (row.mode !== 'valley' && row.mode !== 'lanternwell') throw bad()
  return { mode: row.mode, release: str(row.release, CONTENT_SHA) }
}
const scoped = ({ mode, release }: CalendarArtScope, ...rest: string[]) => [mode, release, ...rest].join('/')
const portraitKey = (r: CalendarPortraitRequest) => scoped(r, r.actorId, r.consumer, r.outfitId, r.expressionId)
const actorKey = (r: CalendarWalkingRequest) => scoped(r, r.actorId, r.consumer, r.outfitId)
const walkingKey = (r: Pick<Walking, 'mode' | 'release' | 'actorId' | 'lookId'>) => scoped(r, r.actorId, r.lookId)
const splashKey = (r: CalendarSplashRequest) => scoped(r, r.dateId, r.venueId, r.sceneId, r.cueId, ...[...r.participantIds].sort())
const rows = <T>(value: unknown, key: (row: T) => string, parse: (row: Record<string, unknown>) => T) => {
  if (!Array.isArray(value) || value.length > 50000) throw bad()
  const result = new Map<string, T>()
  for (const item of value) {
    const value = parse(obj(item))
    const id = key(value)
    if (result.has(id)) throw bad()
    result.set(id, value)
  }
  return result
}

export function parseCalendarArt(value: unknown): CalendarArt {
  const row = obj(value)
  if (row.version !== 1 || row.world !== 'farm') throw bad()
  const files = rows<CalendarImage>(row.files, r => r.path, descriptor => {
    const sha256 = str(descriptor.sha256, CONTENT_SHA)
    const path = str(descriptor.path, CALENDAR_ART_FILE)
    if (path !== 'asset.' + sha256 + '.webp') throw bad()
    return { path, sha256, bytes: integer(descriptor.bytes, 12_000_000), width: integer(descriptor.width, 8192),
      height: integer(descriptor.height, 8192), sourceSha256: str(descriptor.sourceSha256, CONTENT_SHA),
      ...(descriptor.sourceKey !== undefined && { sourceKey: str(descriptor.sourceKey, /^character-art\/uma-farm\/(?:[a-z0-9._-]+\/){1,12}[a-z0-9._-]+$/) }) }
  })
  const image = (value: unknown) => {
    const file = files.get(str(value, CALENDAR_ART_FILE))
    if (!file) throw bad()
    return file
  }
  const walkers = (r: Record<string, unknown>): CalendarWalkingRequest =>
    ({ ...scope(r), actorId: str(r.actorId), outfitId: str(r.outfitId), consumer: str(r.consumer) })
  const portraits = rows<Portrait>(row.portraits, portraitKey, r => {
    const expressionId = str(r.expressionId)
    if (r.defaultOutfit !== undefined && (r.defaultOutfit !== true || expressionId !== 'neutral')) throw bad()
    return { ...walkers(r), expressionId, asset: image(r.path), ...(r.defaultOutfit === true && { defaultOutfit: true }) }
  })
  const defaults = new Map<string, Portrait>()
  for (const row of portraits.values()) {
    const neutral = portraits.get(portraitKey({ ...row, expressionId: 'neutral' }))
    if (!neutral || neutral.asset.width !== row.asset.width || neutral.asset.height !== row.asset.height) throw bad()
    const key = scoped(row, row.actorId, row.consumer)
    if (row.defaultOutfit && defaults.has(key)) throw bad()
    if (row.defaultOutfit) defaults.set(key, row)
  }
  const walking = rows<Walking>(row.walking, walkingKey, r => {
    const asset = image(r.path)
    const lookId = str(r.lookId, /^[a-z][a-z0-9-]{0,39}$/)
    // Use the Platform atlas wire parser. The native scope and actor come from the signed row.
    const sprite = parseCharacterSprites({ characterId: 1, variants: { [lookId]: { ...obj(r.atlas), page: asset } } },
      'calendar walking').variants[lookId]!
    return { ...scope(r), actorId: str(r.actorId), lookId, asset, sprite }
  })
  const looks = rows<Look>(row.looks, actorKey, r => {
    const look = { ...walkers(r), lookId: str(r.lookId) }
    if (!walking.has(walkingKey(look))) throw bad()
    return look
  })
  const splashes = rows<Splash>(row.splashes, splashKey, r => {
    if (!Array.isArray(r.participantIds) || r.participantIds.length < 1 || r.participantIds.length > 4) throw bad()
    const participantIds = r.participantIds.map(x => str(x))
    if (new Set(participantIds).size !== participantIds.length) throw bad()
    return { ...scope(r), dateId: str(r.dateId), venueId: str(r.venueId), sceneId: str(r.sceneId), cueId: str(r.cueId),
      participantIds, asset: image(r.path) }
  })
  const revoked = new Set<string>()
  if (row.revoked !== undefined) {
    if (!Array.isArray(row.revoked) || row.revoked.length > files.size) throw bad()
    for (const value of row.revoked) {
      const path = str(value, CALENDAR_ART_FILE)
      if (!files.has(path)) throw bad()
      revoked.add(path)
    }
  }
  return { revision: str(row.revision, CONTENT_SHA), revoked, files, portraits, defaults, walking, looks, splashes }
}

export function calendarPortrait(art: CalendarArt | undefined, request: CalendarPortraitRequest) {
  if (!art) return []
  const exact = art.portraits.get(portraitKey(request))
  const neutral = art.portraits.get(portraitKey({ ...request, expressionId: 'neutral' }))
  const fallback = art.defaults.get(scoped(request, request.actorId, request.consumer))
  return [...new Set([exact?.asset, neutral?.asset, fallback?.asset])].filter((asset): asset is CalendarImage => !!asset && !art.revoked.has(asset.path))
}
export function calendarWalking(art: CalendarArt | undefined, request: CalendarWalkingRequest) {
  const look = art?.looks.get(actorKey(request))
  const set = look && art?.walking.get(walkingKey(look))
  return set && !art?.revoked.has(set.asset.path) ? set : undefined
}
export function calendarSplash(art: CalendarArt | undefined, request: CalendarSplashRequest) {
  const file = art?.splashes.get(splashKey(request))?.asset
  return file && !art?.revoked.has(file.path) ? file : undefined
}
