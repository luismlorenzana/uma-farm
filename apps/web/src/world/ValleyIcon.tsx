import type { RegionTown } from '@farm/domain'

const symbols = {
  'town-1': 'M12 21V9m0 6C6 15 3 12 3 8c4 0 7 1 9 4m0 0c2-3 5-4 9-4 0 4-3 7-9 7M6 21h12',
  'town-2': 'M6 3v5l3 3-2 7h10l-2-7 3-3V3h-3v3h-6V3H6Zm0 18h12',
  'town-3': 'M2 19h8l5-8 7 8M3 7c3 0 5 1 7 4 1-3 4-4 7-4',
  'town-4': 'M12 3c0 5 5 6 5 11a5 5 0 1 1-10 0c0-3 2-5 3-6 0 3 1 4 2 4 2-3 1-6 0-9Z',
  'town-5': 'M5 20h14m-8-1 1-6 4-3-4-3 2-3 4 1 4 1-4 2-2 4m-7 0c-4 0-5 4-3 5 2 2 6 0 6-3',
  field: 'M3 20h18M3 15h18M3 10h18m-8-1V4m0 3c2-2 4-2 5-2m-5 2C11 5 9 5 8 5',
  work: 'M8 5H5v16h14V5h-3M9 3h6v4H9zM8 12l2 2 4-4m-6 8h7',
  next: 'M4 7h9m-3-3 3 3-3 3m3-2v10h7m-3-3 3 3-3 3',
  forge: 'M2 7h20l-3 4-5 1v4l3 3H7l3-3v-4H5L2 7zM6 5h12',
  person: 'M9 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M5 21v-2a7 7 0 0 1 14 0v2',
  friends: 'M6 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v1',
  heart: 'M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6z',
  rings: 'M3 13a6 6 0 1 0 12 0 6 6 0 1 0-12 0m11-5a6 6 0 1 1 0 10m-5-9 1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  trueLove: 'M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6zm0-10v6m-3-3h6',
  crop: 'M5 21 19 7m-8 8 1-6m2 3 6-1M7 19l1-6m2 3 6-1',
  water: 'M12 3c4 6 6 9 6 12a6 6 0 1 1-12 0c0-3 2-6 6-12Z',
  animal: 'M4 15c2 0 4-2 5-4 2-3 4-3 6 0 1 2 3 4 5 4v4H4zm0-8h2m5-3h2m5 3h2',
  gather: 'M12 22V11m0 0c-7 0-9-3-9-7 6 0 9 3 9 7m0 4c7 0 9-3 9-7-6 0-9 3-9 7',
  crate: 'M3 7h18v12H3zm0 0 4 4h10l4-4M8 15h8',
  kitchen: 'M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zm-2 2h2m16 0h2M8 7h8m-4 0V4',
  book: 'M3 5h5l4 2 4-2h5v14h-5l-4 2-4-2H3zm9 2v14',
  cup: 'M4 6h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zm13 2h2a2 2 0 0 1 0 4h-2M3 21h18',
  bell: 'M5 16h14l-2-3V9a5 5 0 0 0-10 0v4zm5 3a2 2 0 0 0 4 0',
  ship: 'm3 14 3 5h12l3-5zM12 4v10m0-9 6 7h-6',
  wood: 'M3 17 15 5l5 5L8 22zm12-8 2 2m-6 2 2 2m-6 2 2 2',
  key: 'M13 10a5 5 0 1 0 4-6 5 5 0 0 0-4 6l-9 9 3 3 3-3-1-1 2-2 1 1 3-3',
  letter: 'M3 5h18v14H3zm0 0 9 8 9-8',
  flower: 'M12 13v8m0-9a3 3 0 1 0 0-6 3 3 0 1 0 0 6m0-6C8 1 4 4 6 8c-4 0-4 6 0 6 0 4 6 4 6-1 1 5 7 5 7 1 4-1 3-6-1-6 2-4-2-7-6-2Z',
  fish: 'M4 12c3-6 9-6 13-1l4-4v10l-4-4c-4 5-10 5-13-1zm4-1h.01',
  note: 'M9 17V5l11-2v12M9 17c0 4-6 4-6 1s6-4 6-1Zm11-2c0 4-6 4-6 1s6-4 6-1Z',
  pack: 'M5 21V9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v12zM9 6V3h6v3M9 12h6v5H9z',
  wheel: 'M12 3v18M3 12h18M6 6l12 12M6 18 18 6m3 6a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  check: 'm5 12 4 4 10-10',
  pending: 'M12 6v7l4 2m5-3a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
  blocked: 'M12 3 2 21h20L12 3zm0 7v4m0 3h.01',
} as const

export type ValleySymbol = keyof typeof symbols

export const townSymbol = (town: RegionTown): ValleySymbol => town

const offices: Record<string, ValleySymbol> = {
  grocer: 'crate', rancher: 'animal', smith: 'forge', cook: 'kitchen', 'dock-steward': 'ship', baker: 'kitchen',
  tailor: 'wheel', 'seed-merchant': 'crop', courier: 'letter', 'cafe-host': 'cup', innkeeper: 'key', musician: 'note',
  florist: 'flower', carpenter: 'wood', librarian: 'book', archivist: 'crate', 'bell-keeper': 'bell', 'animal-nurse': 'animal',
  'orchard-keeper': 'crop', 'woodland-guide': 'gather', beekeeper: 'flower', fisher: 'fish', boatwright: 'ship',
  miller: 'wheel', 'expedition-outfitter': 'pack',
}
export const officeSymbol = (office: string): ValleySymbol => offices[office] ?? 'work'

export function ValleyIcon({ symbol, size = 17 }: { symbol: ValleySymbol; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" className="inline-block shrink-0 align-text-bottom"
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[symbol]} /></svg>
}
