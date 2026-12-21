import { isFarmBaseOutfit, type FarmBaseOutfit } from './farm-base-art'

export const DERIVED_VISUALS_FILE = 'derived-visuals.json'
export const CALENDAR_RETIRED_VISUALS_FILE = 'standard/calendar-retired-visuals.json'
export const DERIVED_NEUTRAL_PATH = /^master\/neutral\.[a-f0-9]{64}\.webp$/
const digest = /^[a-f0-9]{64}$/
const actorKey = /^[a-z0-9][a-z0-9-]{0,95}$/
type Scope = 'valley' | 'lanternwell'

export interface DerivedNeutral {
  sha256: string
  bytes: number
  sourceSha256: string
}

export interface DerivedVisuals {
  scope: Scope
  pins: ReadonlySet<string>
  retired: ReadonlySet<string>
  portraits: ReadonlyMap<string, ReadonlyMap<FarmBaseOutfit, DerivedNeutral>>
  currentBaseArt?: ReadonlyMap<string, ReadonlyMap<FarmBaseOutfit, DerivedNeutral>>
}

const isDigest = (value: unknown): value is string => typeof value === 'string' && digest.test(value)

export function parseDerivedVisuals(raw: unknown, scope: Scope, release?: string): DerivedVisuals {
  const row = (raw ?? {}) as Record<string, unknown>
  const bad = (): never => { throw new Error('Invalid Farm derived visual selection.') }
  if (row.version !== 1 || row.scope !== scope ||
      !Array.isArray(row.pins) || !row.pins.length || !row.pins.every(isDigest) || row.pins.length > 64 ||
      !Array.isArray(row.retired) || !row.retired.every(isDigest) || row.retired.length > 30000 ||
      !Array.isArray(row.portraits) || row.portraits.length > 5500) return bad()
  const pins = new Set<string>(row.pins), retired = new Set<string>(row.retired)
  if (pins.size !== row.pins.length || retired.size !== row.retired.length) return bad()
  const parsePortraits = (values: unknown[]) => {
    const portraits = new Map<string, Map<FarmBaseOutfit, DerivedNeutral>>()
    for (const value of values) {
      const { actor, outfit, sha256, bytes, sourceSha256 } = (value ?? {}) as Record<string, unknown>
      if (typeof actor !== 'string' || !actorKey.test(actor) || !isFarmBaseOutfit(outfit) ||
          !isDigest(sha256) || !isDigest(sourceSha256) || retired.has(sha256) ||
          typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes <= 0 || bytes > 5 * 1024 * 1024) return bad()
      const layers = portraits.get(actor) ?? new Map<FarmBaseOutfit, DerivedNeutral>()
      if (layers.has(outfit)) return bad()
      layers.set(outfit, { sha256, bytes, sourceSha256 })
      portraits.set(actor, layers)
    }
    return portraits
  }
  const portraits = parsePortraits(row.portraits)
  if (row.baseArt === undefined) return { scope, pins, retired, portraits }
  const baseArt = (row.baseArt ?? {}) as Record<string, unknown>
  if (scope !== 'lanternwell' || !isDigest(baseArt.book) || !pins.has(baseArt.book) ||
      !Array.isArray(baseArt.portraits) || baseArt.portraits.length > 5500) return bad()
  const exact = parsePortraits(baseArt.portraits)
  return { scope, pins, retired, portraits, currentBaseArt: baseArt.book === release ? exact : undefined }
}

export function derivedNeutralPath(sha256: string): string {
  if (!isDigest(sha256)) throw new Error('Invalid derived Neutral SHA-256.')
  return 'master/neutral.' + sha256 + '.webp'
}
