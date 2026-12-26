// The Farm's look, held to what docs/look.md promises: words you can read in all three places, and the city behind the title.
import { artKey, type ArtSlot } from '@luismlorenzana/uma-engine'
import type { About } from '@luismlorenzana/uma-engine/react'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { EXTENSIONS, GAME } from '../settings'
import { drawTitle, titleLayer } from './title'

const css = readFileSync(`${import.meta.dirname}/farm.css`, 'utf8')

/** The palette set by the first rule after a heading in the file. */
function palette(heading: string): Record<string, string> {
  const from = css.indexOf(`/* ${heading}`)
  expect(from, heading).toBeGreaterThan(-1)
  const rule = css.slice(css.indexOf('{', from) + 1)
  return Object.fromEntries([...rule.slice(0, rule.indexOf('}')).matchAll(/--ue-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!]))
}
type Rgb = readonly [number, number, number]
/** A colour as it lands: a see-through panel is taken over the worst picture there could be behind it. */
function rgb(value: string, behind: number): Rgb {
  if (value.startsWith('#')) return [1, 3, 5].map((i) => Number.parseInt(value.slice(i, i + 2), 16)) as unknown as Rgb
  const [r, g, b, a = 1] = value.match(/[\d.]+/g)!.map(Number)
  return [r!, g!, b!].map((c) => c * a + behind * (1 - a)) as unknown as Rgb
}
const light = (c: Rgb) => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! }
const contrast = (a: Rgb, b: Rgb) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05) }

it.each([['on a picture', 255], ['on paper', 0], ['in the Hollow', 255]])('can be read %s', (place, behind) => {
  const p = palette(place), at = (name: string) => rgb(p[name]!, behind)
  for (const ground of ['night', 'panel', 'plate']) for (const word of ['ink', 'soft']) expect(contrast(at(word), at(ground)), `${word} on ${ground}`).toBeGreaterThanOrEqual(4.5)
  for (const [word, ground] of [['on-accent', 'accent'], ['accent', 'night'], ['danger', 'night']] as const) expect(contrast(at(word), at(ground)), `${word} on ${ground}`).toBeGreaterThanOrEqual(4.5)
})

it('puts the city behind the title, ahead of any other stand-in, and draws nothing else', async () => {
  const about: About = { game: GAME, hasSound: false, person: () => undefined, place: () => undefined, restrictsCourtship: () => false }
  const layers = (await Promise.all(EXTENSIONS.map(async (e) => [...((await e.layers?.(about))?.art ?? []), ...(e.art ?? [])]))).flat()
  const title: ArtSlot = { kind: 'splash', subject: 'title' }
  expect(layers.map((l) => l.find(artKey(title), title)?.url).find(Boolean)).toBe(titleLayer.find(artKey(title), title)!.url)
  expect(titleLayer.find('', { kind: 'splash', subject: 'somebody', look: 'date-1' })).toBeUndefined()
  expect(titleLayer.find('', { kind: 'place', subject: 'title' })).toBeUndefined()
  const drawn = new DOMParser().parseFromString(drawTitle(), 'image/svg+xml')
  expect(drawn.querySelector('parsererror')).toBeNull()
  expect(drawTitle()).not.toMatch(/NaN|undefined/)
  expect(drawTitle()).toBe(drawTitle())
})
