import { HARBOUR_INN, professionCounter, type RegionTown, type TownProfession } from '@farm/domain'
import type { District } from './town-paintings'

export const TOWN_BUILDINGS = {
  [HARBOUR_INN]: { district: 'inn', label: 'Inn' },
  plaza: { district: 'square', label: 'Square' },
  'little-studio': { district: 'square', label: 'Studio' },
  library: { district: 'civic', label: 'Library' },
  mayor: { district: 'civic', label: 'Town Hall' },
  'estate-office': { district: 'civic', label: 'Estate Office' },
  market: { district: 'market', label: 'Market' },
  store: { district: 'market', label: 'Store' },
  'laurel-bakery': { district: 'market', label: 'Bakery' },
  'mejiro-salon': { district: 'market', label: 'Salon' },
  smith: { district: 'workshops', label: 'Smithy' },
  'espoir-garage': { district: 'workshops', label: 'Garage' },
  rancher: { district: 'workshops', label: 'Ranch' },
  track: { district: 'workshops', label: 'Trail Post' },
  expeditions: { district: 'workshops', label: 'Expeditions' },
  cafe: { district: 'cafe', label: 'Café' },
  harbour: { district: 'waterfront', label: 'Harbour' },
} as const satisfies Record<string, { district: District; label: string }>

export type TownBuilding = keyof typeof TOWN_BUILDINGS
export const TOWN_BUILDING_IDS = Object.keys(TOWN_BUILDINGS) as TownBuilding[]
export const isTownBuilding = (id: string): id is TownBuilding => Object.hasOwn(TOWN_BUILDINGS, id)

/** Keep older profession links valid when a service has moved to its painted counter. */
export function formerJobDistrict(job: TownProfession): District {
  if (job.id === 'innkeeper') return 'inn'
  switch (job.at) {
    case 'library': return 'civic'
    case 'harbour': return 'waterfront'
    case 'smith': case 'track': return 'workshops'
    case 'cafe': return 'cafe'
    case 'market': case 'store': case 'rancher': return 'market'
    default: return 'square'
  }
}

export function officeDistrict(job: TownProfession): District {
  const place = professionCounter(job)
  return isTownBuilding(place) ? TOWN_BUILDINGS[place].district : formerJobDistrict(job)
}

// Bounds of the painted entrance (left, top, right, bottom), measured on a half-size 1086 × 362 image.
type EntranceRect = readonly [left: number, top: number, right: number, bottom: number]
export const TOWN_BUILDING_RECTS: Readonly<Record<RegionTown, Readonly<Record<TownBuilding, EntranceRect>>>> = {
  'town-1': {
    'harbour-inn': [124, 61, 302, 158], plaza: [547, 131, 720, 175], 'little-studio': [566, 60, 711, 129],
    library: [773, 58, 863, 151], mayor: [865, 89, 921, 152], 'estate-office': [922, 96, 962, 153],
    market: [368, 147, 459, 170], store: [418, 98, 464, 127], 'laurel-bakery': [350, 102, 410, 143], 'mejiro-salon': [464, 117, 509, 157],
    smith: [348, 187, 435, 264], 'espoir-garage': [425, 227, 476, 276], rancher: [501, 184, 560, 250],
    track: [588, 241, 780, 288], expeditions: [649, 177, 737, 213],
    cafe: [134, 170, 277, 261], harbour: [810, 182, 979, 288],
  },
  'town-2': {
    'harbour-inn': [237, 71, 388, 158], plaza: [555, 120, 704, 168], 'little-studio': [591, 68, 655, 120],
    library: [719, 84, 797, 156], mayor: [795, 67, 842, 158], 'estate-office': [843, 96, 887, 157],
    market: [431, 143, 497, 172], store: [493, 113, 537, 151], 'laurel-bakery': [409, 124, 445, 154], 'mejiro-salon': [444, 108, 492, 136],
    smith: [453, 181, 524, 255], 'espoir-garage': [421, 209, 453, 258], rancher: [523, 187, 563, 252],
    track: [560, 234, 613, 267], expeditions: [563, 193, 613, 233],
    cafe: [255, 186, 380, 258], harbour: [759, 183, 926, 284],
  },
  'town-3': {
    'harbour-inn': [177, 73, 348, 167], plaza: [548, 147, 695, 177], 'little-studio': [589, 62, 645, 148],
    library: [719, 96, 801, 167], mayor: [804, 92, 852, 167], 'estate-office': [853, 103, 891, 168],
    market: [378, 147, 449, 172], store: [447, 106, 531, 159], 'laurel-bakery': [353, 122, 393, 158], 'mejiro-salon': [393, 115, 440, 151],
    smith: [430, 183, 512, 256], 'espoir-garage': [515, 199, 553, 258], rancher: [585, 214, 631, 273],
    track: [548, 250, 579, 288], expeditions: [551, 171, 581, 204],
    cafe: [237, 182, 377, 260], harbour: [749, 181, 896, 270],
  },
  'town-4': {
    'harbour-inn': [177, 64, 336, 166], plaza: [552, 136, 702, 184], 'little-studio': [606, 48, 655, 135],
    library: [736, 82, 811, 157], mayor: [812, 77, 863, 157], 'estate-office': [864, 94, 910, 158],
    market: [419, 148, 488, 174], store: [431, 105, 481, 140], 'laurel-bakery': [379, 117, 429, 162], 'mejiro-salon': [483, 119, 527, 160],
    smith: [445, 184, 529, 258], 'espoir-garage': [420, 212, 455, 267], rancher: [533, 192, 577, 251],
    track: [579, 234, 623, 273], expeditions: [579, 191, 623, 233],
    cafe: [221, 178, 377, 264], harbour: [744, 184, 926, 280],
  },
  'town-5': {
    'harbour-inn': [171, 72, 347, 161], plaza: [548, 130, 666, 172], 'little-studio': [583, 46, 633, 140],
    library: [711, 83, 805, 155], mayor: [805, 64, 857, 156], 'estate-office': [858, 86, 906, 158],
    market: [421, 144, 481, 171], store: [441, 96, 489, 132], 'laurel-bakery': [375, 102, 433, 152], 'mejiro-salon': [481, 109, 528, 151],
    smith: [465, 193, 551, 267], 'espoir-garage': [438, 212, 465, 263], rancher: [551, 192, 583, 248],
    track: [583, 237, 651, 275], expeditions: [583, 195, 651, 236],
    cafe: [238, 181, 417, 267], harbour: [705, 190, 885, 265],
  },
}
