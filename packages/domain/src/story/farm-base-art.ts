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

export const isStandardNightSplash = (id: string) => id === 'date-look-pajamas' || id === 'pajamas-bedroom-recline'
export const isRetiredOutingSplash = (id: string) =>
  /^(?:date-look-(?:kimono|dinner)|(?:.+-)?(?:kimono-confession|dinner-garden-date))$/.test(id)
export const isLegacyNightCue = (id: string) => !isStandardNightSplash(id) &&
  /^(?:wedding-night(?:-|$)|night-(?:pajamas|anniversary)-|pajamas(?:-|$)|quiet-evening(?:-|$)|night-in$|companion$)/.test(id)

export function isRetiredFarmIllustration({ id, outfit, moment }: { id: string; outfit?: string; moment: string }) {
  if (id.startsWith('duo-')) return false
  if (isRetiredOutingSplash(id) || isRetiredFarmOutfit(outfit ?? '')) return true
  if (isStandardNightSplash(id) || (id.startsWith('date-look-') && isFarmBaseOutfit(id.slice('date-look-'.length)))) return false
  return isLegacyNightCue(id) || isLegacyNightCue(moment)
}
