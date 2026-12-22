import { expect, it } from 'vitest'
import { spread } from './spread'

const xs = (...at: [number, number][]) => spread(at.map(([x, top]) => ({ x, top }))).map(one => Math.round(one.x))
it('makes room between tags at the same height, evenly', () => {
  expect(xs([300, 100], [340, 105])).toEqual([277, 363])
  const [a, b, c] = xs([300, 100], [320, 100], [340, 100]) as [number, number, number]
  expect(b - a).toBeGreaterThan(74); expect(c - b).toBeGreaterThan(74)
})
it('leaves tags alone when they already have room, or one is well above the other', () => {
  expect(xs([300, 100], [400, 100])).toEqual([300, 400])
  expect(xs([300, 100], [320, 170])).toEqual([300, 320])
})
