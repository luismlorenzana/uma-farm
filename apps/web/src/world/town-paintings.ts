import type { RegionTown } from '@farm/domain'
import emberwick from './region-art/emberwick-panorama.jpg'
import heronsford from './region-art/heronsford-panorama.jpg'
import larkcliff from './region-art/larkcliff-panorama.jpg'
import rookhaven from './region-art/rookhaven-panorama.jpg'
import willowmere from './region-art/willowmere-panorama.jpg'

export type District = 'inn' | 'square' | 'civic' | 'market' | 'workshops' | 'waterfront' | 'cafe'
/** Left, top, right and bottom as percentages of the original painting. */
export type DistrictFootprint = readonly [number, number, number, number]

interface TownPainting {
  art: string
  aspect: number
  /** Minimum share of the centered painting required to keep the buildings in view. */
  safeWidth: number
  safeHeight: number
  districts: Record<District, DistrictFootprint>
}

const LANDSCAPE = 2172 / 724

export const TOWN_PAINTINGS: Readonly<Record<RegionTown, TownPainting>> = {
  'town-1': {
    art: willowmere, aspect: LANDSCAPE, safeWidth: .8, safeHeight: .82,
    districts: {
      inn: [11.5, 16, 29, 45], market: [32.5, 25, 47.8, 45.8], square: [51, 13, 66.8, 49],
      civic: [71, 14.5, 89.1, 45], cafe: [12.6, 47.5, 28.3, 76.6],
      workshops: [31.5, 47.5, 52, 78.5], waterfront: [74.5, 46.4, 89.9, 80.6],
    },
  },
  'town-2': {
    art: rookhaven, aspect: LANDSCAPE, safeWidth: .76, safeHeight: .76,
    districts: {
      inn: [21.9, 20, 35.7, 46], market: [37.4, 30, 50.6, 46], square: [51.3, 13, 64.8, 47],
      civic: [65.4, 16, 81, 46.5], cafe: [22, 47.2, 36.8, 75.5],
      workshops: [38.5, 47.7, 57.3, 75], waterfront: [58, 48, 86.4, 81],
    },
  },
  'town-3': {
    art: larkcliff, aspect: LANDSCAPE, safeWidth: .73, safeHeight: .72,
    districts: {
      inn: [15.6, 19, 32.3, 48], market: [32.5, 27, 49.3, 49], square: [50.9, 15, 65.1, 50],
      civic: [65.4, 21, 83.7, 49], cafe: [19.8, 48.4, 36.2, 78.6],
      workshops: [36.4, 48.8, 59.1, 78], waterfront: [64.5, 49, 82.8, 79.3],
    },
  },
  'town-4': {
    art: emberwick, aspect: LANDSCAPE, safeWidth: .74, safeHeight: .82,
    districts: {
      inn: [15.9, 14.7, 31.7, 47.1], market: [34.7, 28.5, 49.3, 48.5], square: [49.6, 10.6, 67.5, 51.8],
      civic: [67.8, 18.3, 85.6, 47.2], cafe: [19.4, 48.5, 37, 77.6],
      workshops: [38, 48.3, 57.5, 78.2], waterfront: [59, 48.7, 85.4, 81.3],
    },
  },
  'town-5': {
    art: heronsford, aspect: LANDSCAPE, safeWidth: .72, safeHeight: .8,
    districts: {
      inn: [15, 18.3, 33.2, 47.3], market: [33.4, 24, 49.3, 48], square: [50.2, 10, 64.3, 49],
      civic: [65, 16.7, 84.5, 47], cafe: [21.7, 48.7, 39, 75.4],
      workshops: [40.3, 49.4, 61, 76], waterfront: [62, 50, 82.3, 77],
    },
  },
}
