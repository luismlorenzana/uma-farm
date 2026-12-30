// Holds the map of the regions on docs/night.md to the rules. `pnpm --filter @farm/rules figure` draws it again.
import { readFileSync, writeFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { regionsFigure } from './regions'

const file = new URL('../../../docs/pages/regions.svg', import.meta.url)
it('draws every region as the rules have it', () => {
  if (process.env['FIGURE']) writeFileSync(file, regionsFigure())
  expect(readFileSync(file, 'utf8'), 'docs/pages/regions.svg is out of date: run pnpm --filter @farm/rules figure').toBe(regionsFigure())
})
