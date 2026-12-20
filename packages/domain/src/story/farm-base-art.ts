export const FARM_BASE_SLOTS = {
  spring: 'BASE01',
  summer: 'BASE02',
  fall: 'BASE03',
  winter: 'BASE04',
  'farm-work': 'BASE05',
  'garden-party': 'BASE06',
  'magical-transformation-var01': 'BASE07',
  'magical-transformation-var02': 'BASE08',
  swimsuit: 'BASE09',
  wedding: 'BASE10',
  pajamas: 'DATE01',
} as const

export type FarmBaseOutfit = keyof typeof FARM_BASE_SLOTS
export const FARM_SEASONAL_OUTFITS = ['spring', 'summer', 'fall', 'winter'] as const
export const FARM_COMBAT_OUTFITS = ['magical-transformation-var01', 'magical-transformation-var02'] as const
export const isRetiredFarmOutfit = (outfit: string) =>
  /^(?:kimono|dinner|night-dress|wedding-night|pajamas-.+|wedding-anniversary(?:-.+)?)$/.test(outfit)

export const isFarmBaseOutfit = (value: unknown): value is FarmBaseOutfit =>
  typeof value === 'string' && Object.hasOwn(FARM_BASE_SLOTS, value)

export const isRetiredFarmOuting = (outfit: string) => outfit === 'kimono' || outfit === 'dinner'
export const currentFarmOutfit = (outfit: string): FarmBaseOutfit | undefined =>
  isRetiredFarmOuting(outfit) ? 'garden-party' : isFarmBaseOutfit(outfit) ? outfit : undefined

export const isStandardNightSplash = (id: string) => id === 'date-look-pajamas' || id === 'pajamas-bedroom-recline'
export const isRetiredOutingSplash = (id: string) =>
  /^(?:date-look-(?:kimono|dinner)|(?:.+-)?(?:kimono-confession|dinner-garden-date))$/.test(id)
export const isLegacyNightCue = (id: string) => !isStandardNightSplash(id) &&
  /^(?:wedding-night(?:-|$)|night-(?:pajamas|anniversary)-|pajamas(?:-|$)|quiet-evening(?:-|$)|night-in$|companion$)/.test(id)

export function isRetiredOutingScene({ id, outfit }: { id: string; outfit?: string }): boolean {
  return !id.startsWith('duo-') && !isStandardNightSplash(id) &&
    (isRetiredOutingSplash(id) || isRetiredFarmOuting(outfit ?? ''))
}

export function isRetiredFarmIllustration({ id, outfit, moment }: { id: string; outfit?: string; moment: string }) {
  if (id.startsWith('duo-')) return false
  if (isRetiredOutingScene({ id, outfit }) || isRetiredFarmOutfit(outfit ?? '')) return true
  if (isStandardNightSplash(id) || (id.startsWith('date-look-') && isFarmBaseOutfit(id.slice('date-look-'.length)))) return false
  return isLegacyNightCue(id) || isLegacyNightCue(moment)
}


const numberedNightOutfit = /^(?:pajamas-(?:0?[1-9]|10|playful)|wedding-anniversary(?:-(?:0?[1-9]|10))?)$/
const numberedNightFace = /^look-(?:pajamas-(?:0?[1-9]|10|playful)|wedding-anniversary(?:-(?:0?[1-9]|10))?)-/
const numberedNightCue = /(?:^|-)night-(?:pajamas|anniversary)(?:-|$)|(?:^|-)pajamas-(?:0?[1-9]|10|playful)(?:-|$)|(?:^|-)wedding-anniversary(?:-|$)/

/** These projections run after the original art descriptor has been read and verified. */
export function withoutNumberedNightPortraits<B, F, T extends { bases: Record<string, B>; faces: Record<string, F> }>(portraits: T): T {
  return {
    ...portraits,
    bases: Object.fromEntries(Object.entries(portraits.bases).filter(([outfit]) => !numberedNightOutfit.test(outfit))),
    faces: Object.fromEntries(Object.entries(portraits.faces).filter(([expression]) => !numberedNightFace.test(expression))),
  }
}

export function withoutNumberedNightScenes<S extends { id: string; outfit?: string; moment: string }, T extends { scenes: readonly S[] }>(illustrations: T): T {
  return {
    ...illustrations,
    scenes: illustrations.scenes.filter(scene => isStandardNightSplash(scene.id) || scene.id.startsWith('duo-') ||
      !(numberedNightOutfit.test(scene.outfit ?? '') || numberedNightCue.test(scene.id) || numberedNightCue.test(scene.moment))),
  }
}

export function withoutRetiredOutingPortraits<B, F, T extends { bases: Record<string, B>; faces: Record<string, F> }>(portraits: T): T {
  return {
    ...portraits,
    bases: Object.fromEntries(Object.entries(portraits.bases).filter(([outfit]) => !isRetiredFarmOuting(outfit))),
    faces: Object.fromEntries(Object.entries(portraits.faces).filter(([face]) => !/^look-(?:kimono|dinner)-/.test(face))),
  }
}

export function withoutRetiredOutingScenes<S extends { id: string; outfit?: string }, T extends { scenes: readonly S[] }>(illustrations: T): T {
  return { ...illustrations, scenes: illustrations.scenes.filter(scene => !isRetiredOutingScene(scene)) }
}

export function withoutStandaloneNightWalking<V, T extends { variants: Record<string, V> }>(sprites: T): T {
  const { pajamas: _, ...variants } = sprites.variants
  return { ...sprites, variants }
}
