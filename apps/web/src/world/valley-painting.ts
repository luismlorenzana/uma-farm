import type { RegionTown } from '@farm/domain'
import type { PaintingFootprint, PanoramaPainting } from './PaintedPanorama'
import art from './region-art/valley-panorama.jpg'

interface ValleyPainting extends PanoramaPainting {
  sectors: Record<RegionTown, { town: PaintingFootprint; farm: PaintingFootprint }>
  estate: PaintingFootprint
}

export const VALLEY_PAINTING: ValleyPainting = {
  art, aspect: 1983 / 793, safeWidth: .715, safeHeight: .985,
  sectors: {
    'town-1': { town: [39.7, 1.2, 58.8, 23.4], farm: [44, 24.8, 54.8, 38.8] },
    'town-2': { town: [65.9, 18.3, 85.1, 47], farm: [56.8, 34.1, 65.9, 50.4] },
    'town-3': { town: [61.6, 66, 78.6, 89], farm: [56.3, 55.1, 66.1, 69.7] },
    'town-4': { town: [19.5, 66.6, 37.9, 88.8], farm: [34.3, 55, 43.1, 69.6] },
    'town-5': { town: [14.9, 15, 32.9, 43.2], farm: [33.2, 34.6, 42.6, 50.1] },
  },
  estate: [43, 40.3, 56.7, 65.5],
}
