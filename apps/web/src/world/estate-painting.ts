import type { EstateWing } from '@farm/domain'
import type { PaintingFootprint, PanoramaPainting } from './PaintedPanorama'
import art from './region-art/estate-panorama.jpg'

export const ESTATE_PAINTING: PanoramaPainting & { wings: Record<EstateWing, PaintingFootprint> } = {
  art, aspect: 1817 / 866, safeWidth: .63, safeHeight: .83,
  wings: {
    'wing-1': [40, 10.7, 59.7, 33.2],
    'wing-2': [63.2, 23, 78.3, 51.5],
    'wing-3': [56.4, 52, 74.8, 80.7],
    'wing-4': [25, 52, 43.7, 80.7],
    'wing-5': [21.6, 23, 36.6, 51.5],
  },
}
