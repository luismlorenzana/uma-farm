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
  valley: 'm12 2 10 7-4 12H6L2 9Zm0 5 5 4-2 5H9l-2-5z',
  town: 'M2 21h20M4 21v-9l4-4 4 4v9m0-12 4-5 4 5v12m-14-3h3m6-5h3m-3 5h3',
  estate: 'm3 10 9-7 9 7v11H3zm6 11v-7h6v7M9 9h6',
  shelf: 'M3 4v17m18-17v17M3 18h18M3 10h18M6 4v6m3-6v6m7-6 2 6M6 12v6m3-5v5m5-5 3 5',
  ledger: 'M5 3h14v18H5zm0 4H3m2 5H3m2 5H3m6-10h6m-6 5h6m-6 5h3',
  diary: 'M5 4h12v17H5zm3 0v17m8-11 5-6 2 2-5 6-3 1z',
  calendar: 'M3 6h18v15H3zm0 4h18M8 3v5m8-5v5M7 14h2m5 0h2m-9 3h2m5 0h2',
  coins: 'M13 6a6 3 0 1 0-12 0 6 3 0 0 0 12 0ZM1 6v4c0 1 3 3 6 3m5 3H7m-6-6v4c0 1 3 3 6 3m4-3a6 3 0 1 0 12 0 6 3 0 0 0-12 0Zm0 0v4c0 4 12 4 12 0v-4',
  rank: 'M3 20h18m-16-4h14M7 12h10M9 8h6m-3 0V3l4 2-4 1',
  loan: 'M5 3h11l3 3v15H5zm11 0v4h3m-8 3v7m-3-5c0-3 7-3 7 0 0 3-7 0-7 3 0 3 7 3 7 0',
  shield: 'm12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zm-4 10 3 3 5-6',
  transfer: 'M2 7h18l-4-4m4 4-4 4M22 17H4l4-4m-4 4 4 4',
  lock: 'M5 10h14v11H5zm3 0V7a4 4 0 1 1 8 0v3m-4 4v3',
  sunup: 'M2 18h20m-17-3a7 7 0 0 1 14 0m-7-13v3M3 7l2 2m16-2-2 2M7 21h10',
  sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0-5v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2',
  moon: 'M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Zm-5-9h4m-2-2v4',
  guide: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9 8a3 3 0 1 1 4 3c-1 1-1 1-1 3m0 3h.01',
  settings: 'M8 3v18m8-18v18M4 8h8m0 8h8M6 5h4v6H6zm8 8h4v6h-4z',
  farmhand: 'M5 13V7a1.5 1.5 0 0 1 3 0v4-7a1.5 1.5 0 0 1 3 0v6-7a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8l2-2a1.5 1.5 0 0 1 2 2l-5 7H9z',
  harvest: 'M3 11h18l-3 9H6zM7 11l4-7m6 7-4-7m-3 10v3m4-3v3',
  seeds: 'M4 4h16v16H4zm0 4h16m-8 8c-3 0-5-2-4-4 3-1 6 1 4 4zm0 0c2-4 4-4 5-4',
  hoe: 'M4 22 17 3m-6 7 4 3 5-3-5-4',
  orchard: 'M12 4c1-2 3-1 5-2m-5 3c5-4 10 0 9 6-1 5-5 10-8 8l-1-1-1 1c-3 2-7-3-8-8-1-6 4-10 9-6z',
  coop: 'M3 12 12 4l9 8m-16-2v11h14V10m-9 11v-6h4v6m-4-9h4',
  barn: 'M3 21V10l4-5h10l4 5v11zM8 21v-8h8v8m-8-8 8 8m0-8-8 8m2-12h4',
  feed: 'M3 11h18l-3 8H6zm6-4 1-2m3 3 1-3m3 3 2-2',
  mine: 'M4 21 17 8M10 5a9 9 0 0 1 11 5l-1 3-4-5-6-3z',
  quarry: 'M2 20l3-9 6-3 5 3 5 9zm8-7 3-8 6-2 3 7',
  saw: 'M3 18 17 4l4 1 1 4-3 3-2-1-1 3-3-1-1 3-3-1-1 3-3 1z',
  smoke: 'M6 20V9h12v11m-6-11V6h3V3m-5 11h4m-6 6h8',
  smelt: 'M4 10h16l-4 9H8zm5-4 3-4 3 4M4 21h16',
  gem: 'M3 9 8 4h8l5 5-9 11zM3 9h18M8 4l2 5 2 11 2-11 2-5',
  cloche: 'M2 18h20m-2-2a8 8 0 0 0-16 0zm-8-8V5m-2 0h4',
  trophy: 'M7 3h10v7a5 5 0 0 1-10 0zm10 2h4v2a4 4 0 0 1-4 4m-10-6H3v2a4 4 0 0 0 4 4m5 4v5m-4 1h8',
  cake: 'M3 11h18v9H3zm0 3c3 3 6 3 9 0 3 3 6 3 9 0M8 8V5m4 3V3m4 5V5',
  picture: 'M3 4h18v16H3zm1 12 5-5 4 4 3-3 5 4m-5-7h.01',
  play: 'M8 4 21 12 8 20z',
  eye: 'M2 12c4-5 7-7 10-7s6 2 10 7c-4 5-7 7-10 7s-6-2-10-7zm7 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0',
  star: 'm12 2 3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  honey: 'm12 3 8 5v8l-8 5-8-5V8zm0 5 4 4-4 4-4-4z',
  loaf: 'M3 15c0-7 4-9 9-9s9 2 9 9v3H3zm6-9v5m4-5v5m4-4v4',
  thread: 'M7 4h10v4l-2 2v4l2 2v4H7v-4l2-2v-4L7 8zm2 7h6m-6 2h6',
  archive: 'M4 7h16v13H4zm-1-4h18v4H3zm6 8h6v3H9',
  stall: 'M4 9v12h16V9M2 9l3-6h14l3 6Zm6 12v-7h8v7',
  trail: 'M12 3v18M5 6h14l3 3-3 3H5zm-2 9 3-3m0 0v6h9',
  dock: 'M5 21V5h5v16m0-12c7 0 7 9 12 9M4 21h7',
  hull: 'm2 14 4 6h12l4-6zm15-2-6-6-7 6h13',
  care: 'M12 4v8m-4-4h8M3 17c2-3 5-3 7 0l2 4 2-4c2-3 5-3 7 0',
} as const

export type ValleySymbol = keyof typeof symbols

export const townSymbol = (town: RegionTown): ValleySymbol => town

const offices: Record<string, ValleySymbol> = {
  grocer: 'harvest', rancher: 'animal', smith: 'forge', cook: 'kitchen', 'dock-steward': 'dock', baker: 'loaf',
  tailor: 'thread', 'seed-merchant': 'seeds', courier: 'letter', 'cafe-host': 'cup', innkeeper: 'key', musician: 'note',
  florist: 'flower', carpenter: 'wood', librarian: 'book', archivist: 'archive', 'bell-keeper': 'bell', 'animal-nurse': 'care',
  'orchard-keeper': 'orchard', 'woodland-guide': 'trail', beekeeper: 'honey', fisher: 'fish', boatwright: 'hull',
  miller: 'wheel', 'expedition-outfitter': 'pack',
}
export const officeSymbol = (office: string): ValleySymbol => offices[office] ?? 'work'

const places: Record<string, ValleySymbol> = {
  fields: 'field', farm: 'field', forest: 'gather', pond: 'fish', fishery: 'fish', dock: 'dock', boat: 'hull',
  barns: 'barn', coop: 'coop', barn: 'barn', living: 'estate', estate: 'estate', mill: 'wheel', sawmill: 'saw', smokehouse: 'smoke',
  smelter: 'smelt', cutter: 'gem', kitchen: 'kitchen', restaurant: 'cloche', forge: 'forge', bench: 'rings',
  warehouse: 'crate', mine: 'mine', quarry: 'quarry', bin: 'ship', board: 'work', gate: 'town', shop: 'stall',
  expeditions: 'pack', calendar: 'calendar', library: 'shelf', account: 'settings', next: 'next', work: 'work',
}
export const placeSymbol = (place: string): ValleySymbol => places[place.split(':')[0] ?? ''] ?? 'work'

const jobs: Record<string, ValleySymbol> = {
  till: 'hoe', clear: 'hoe', plant: 'seeds', water: 'water', harvest: 'harvest', 'save-seed': 'seeds', load: 'crate',
  chop: 'wood', forage: 'gather', fish: 'fish', mine: 'mine', care: 'feed', cook: 'kitchen', 'ship-surplus': 'ship',
}
export const jobSymbol = (kind: string): ValleySymbol => jobs[kind] ?? 'work'

const bonds: Record<string, ValleySymbol> = {
  acquaintances: 'person', farmhands: 'friends', partners: 'heart', married: 'rings', spouse: 'rings',
  'true-love': 'trueLove', friendship: 'friends', confession: 'heart', romance: 'heart', proposal: 'rings', wedding: 'rings',
}
export const relationshipSymbol = (key: string): ValleySymbol => bonds[key] ?? 'person'

export function ValleyIcon({ symbol, size = 17 }: { symbol: ValleySymbol; size?: number }) {
  return <svg aria-hidden="true" data-valley-icon={symbol} width={size} height={size} viewBox="0 0 24 24" className="inline-block shrink-0 align-text-bottom"
    fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={symbols[symbol]} /></svg>
}
