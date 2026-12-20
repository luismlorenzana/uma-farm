import type { Season } from '../farm/calendar'
import type { EveningKind } from '../save/v4'
import type { StoryOutfit } from './look'

interface OutfitDateSlot {
  outfit: StoryOutfit
  label: string
  activity: EveningKind
  season?: Season
  spousesOnly?: true
}

/** Authored outfit dates. Earlier route IDs still describe their activities and resolve through current art. */
const SLOTS: Readonly<Record<string, OutfitDateSlot>> = {
  'date-look-spring': { outfit: 'spring', label: 'Blossom walk', activity: 'morning-walk', season: 'spring' },
  'date-look-summer': { outfit: 'summer', label: 'Iced tea by the water', activity: 'tea-by-the-pond', season: 'summer' },
  'date-look-fall': { outfit: 'autumn', label: 'Autumn market walk', activity: 'market', season: 'autumn' },
  'date-look-winter': { outfit: 'winter', label: 'Winter bakery stop', activity: 'bakery-stop', season: 'winter' },
  'date-look-farm-work': { outfit: 'work', label: 'Riverside cooldown', activity: 'walk' },
  'date-look-garden-party': { outfit: 'garden-party', label: 'A date in the flower garden', activity: 'picnic' },
  'date-look-kimono': { outfit: 'kimono', label: 'Lantern stroll', activity: 'walk' },
  'date-look-dinner': { outfit: 'dinner', label: 'Dinner in the orchard', activity: 'dinner' },
  'date-look-swimsuit': { outfit: 'swimsuit', label: 'Summer shore date', activity: 'walk', season: 'summer' },
  'date-look-pajamas': { outfit: 'pajamas', label: 'A night in', activity: 'night-in' },
  'date-look-wedding': { outfit: 'wedding', label: 'Vow renewal', activity: 'dinner', spousesOnly: true },
}

export interface OutfitDate extends OutfitDateSlot { id: string }
export interface OutfitDateChoice { activity?: EveningKind; label?: string }

export function outfitDate(id: string, choice?: OutfitDateChoice): OutfitDate | undefined {
  if (!Object.hasOwn(SLOTS, id)) return undefined
  const slot = SLOTS[id]!
  return { ...slot, id, activity: choice?.activity ?? slot.activity, label: choice?.label ?? slot.label }
}
