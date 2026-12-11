import type { RegionTown } from '@farm/domain'
import type { PaintingFootprint, PanoramaPainting } from './PaintedPanorama'
import type { FarmRegion } from './farm-regions'
import amberfield from './region-art/amberfield-farm-panorama.jpg'
import highfield from './region-art/highfield-farm-panorama.jpg'
import oakfield from './region-art/oakfield-farm-panorama.jpg'
import reedfield from './region-art/reedfield-farm-panorama.jpg'
import summerfield from './region-art/summerfield-farm-panorama.jpg'

interface FarmPainting extends PanoramaPainting {
  entrances: Record<FarmRegion, PaintingFootprint>
}

const LANDSCAPE = 2172 / 724

export const FARM_PAINTINGS: Readonly<Record<RegionTown, FarmPainting>> = {
  'town-1': {
    art: summerfield, aspect: LANDSCAPE, safeWidth: .62, safeHeight: .74,
    entrances: {
      forest: [21, 23, 36.4, 50], farm: [38.4, 20.2, 57.3, 49.7], barns: [59.6, 17.3, 79.7, 50.2],
      pond: [21.5, 54.9, 36.2, 83.5], work: [38.5, 53, 57.8, 83.6], living: [59.7, 54, 79.8, 83.2],
    },
  },
  'town-2': {
    art: oakfield, aspect: LANDSCAPE, safeWidth: .7, safeHeight: .74,
    entrances: {
      forest: [19.3, 21, 35.8, 49.5], farm: [36.5, 21.5, 57.8, 49.5], barns: [59.5, 17.5, 79.4, 50.1],
      pond: [17.5, 53.7, 35.9, 82.7], work: [37.3, 51, 61.6, 82], living: [63.7, 54.3, 80.3, 79.5],
    },
  },
  'town-3': {
    art: highfield, aspect: LANDSCAPE, safeWidth: .63, safeHeight: .76,
    entrances: {
      forest: [22.3, 25, 36.6, 50.4], farm: [37.9, 20, 58.9, 50.4], barns: [60.2, 19, 77.8, 50.7],
      pond: [21, 54.2, 38.7, 80], work: [40.3, 54.1, 60.8, 80], living: [62, 54.9, 78.5, 78.1],
    },
  },
  'town-4': {
    art: amberfield, aspect: LANDSCAPE, safeWidth: .69, safeHeight: .75,
    entrances: {
      forest: [19.1, 23, 35.3, 48.8], farm: [36.7, 19.4, 58.4, 48.5], barns: [60, 16.7, 80.3, 49.6],
      pond: [17.6, 53.6, 37.1, 80.2], work: [39, 53, 60.4, 79.5], living: [63.4, 54, 82, 78.5],
    },
  },
  'town-5': {
    art: reedfield, aspect: LANDSCAPE, safeWidth: .62, safeHeight: .76,
    entrances: {
      forest: [22.9, 23, 35.4, 49.1], farm: [36.2, 23.2, 56.7, 50.8], barns: [58, 20.8, 76.3, 50.8],
      pond: [22.4, 54.9, 38.8, 78.2], work: [40.4, 54.1, 60.7, 78.2], living: [62.1, 55, 76.7, 77.1],
    },
  },
}
