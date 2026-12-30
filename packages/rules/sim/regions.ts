// A map of every region of the Hollow, drawn from the rules (docs/night.md, "The regions"): each street from above, with what
// stands in it, where the lost things walk, where things lie, its doors, its stop and its lamp. regions.test.ts holds
// docs/pages/regions.svg to it, and `pnpm --filter @farm/rules figure` writes it again.
import { REGION_IDS, REGIONS, type RegionId } from '../battle/regions'
import { NUMBERS } from '../battle/numbers'
import { SOLID, type StreetPlan } from '../battle/streets'

const N = NUMBERS.streets, X = 4.2, Z = 7, GAP = 18, LEFT = 182, ROW = 92, TOP = 40
const NAMES: Record<RegionId, string> = { well: 'The home crossing’s', 'storm-steel': 'Storm and Steel’s city', 'tide-dream': 'Tide and Dream’s city', 'flame-radiance': 'Flame and Radiance’s city', 'shade-frost': 'Shade and Frost’s city', 'gale-thorn': 'Gale and Thorn’s city', deep: 'The deep' }
const INK = '#2a272d', MUTED = '#6b6670'
const n = (value: number) => Math.round(value * 10) / 10

/** One street from above: the way in on the left, the back wall at the top. */
function street(plan: StreetPlan, x0: number, y0: number, landmark: string): string {
  const x = (at: number) => n(x0 + at * X), y = (at: number) => n(y0 + (at - N.back) * Z), w = n(plan.length * X), h = n((N.front - N.back) * Z)
  const out = [`<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="3" fill="#f4f1ea" stroke="#cfc8bc"/>`]
  for (const { kind, at: [px, pz] } of plan.props) for (const [dx, dz, r] of SOLID[kind]) out.push(`<ellipse cx="${x(px + dx)}" cy="${y(pz + dz)}" rx="${n(r * X)}" ry="${n(r * Z)}" fill="${kind === landmark ? '#e3c46a' : kind === 'tram' ? '#d98a85' : '#bdb6aa'}"/>`)
  for (const { from, to } of plan.beats) out.push(`<line x1="${x(from[0])}" y1="${y(from[1])}" x2="${x(to[0])}" y2="${y(to[1])}" stroke="#c8433f" stroke-width="2" stroke-dasharray="3 2"/>`)
  for (const [fx, fz] of plan.finds) out.push(`<circle cx="${x(fx)}" cy="${y(fz)}" r="2.6" fill="#2f7f78"/>`)
  for (const [dx] of plan.doors ?? []) out.push(`<rect x="${n(x(dx) - 3)}" y="${y0}" width="6" height="4" fill="#7a4f8f"/>`)
  if (plan.glass) out.push(`<rect x="${n(x(plan.glass[0]) - 4)}" y="${y0}" width="8" height="5" fill="#3f6fb0"/>`)
  if (plan.stop) out.push(`<path d="M${x(plan.stop.at[0])} ${n(y(plan.stop.at[1]) - 5)}l5 5-5 5-5-5z" fill="#4f8f57"/>`)
  if (plan.lamp) out.push(`<circle cx="${x(plan.lamp[0])}" cy="${y(plan.lamp[1])}" r="4.5" fill="#ffb13d" stroke="${INK}"/>`)
  return out.join('')
}

/** The whole map, as an SVG file. */
export function regionsFigure(): string {
  const widths = [0, 1, 2, 3].map(i => Math.max(...REGION_IDS.map(id => REGIONS[id].streets[i]!.length)) * X)
  const width = Math.ceil(LEFT + widths.reduce((a, b) => a + b + GAP, 0)), height = TOP + REGION_IDS.length * ROW + 34
  const rows = REGION_IDS.map((id, row) => {
    const region = REGIONS[id], y0 = TOP + row * ROW + 6
    let x0 = LEFT
    const streets = region.streets.map((plan, i) => { const drawn = street(plan, x0, y0, region.landmark); x0 += widths[i]! + GAP; return drawn }).join('')
    const holder = region.streets[3]!, hx = LEFT + widths.slice(0, 3).reduce((a, b) => a + b + GAP, 0) + region.holder[0] * X, hy = y0 + (region.holder[1] - N.back) * Z
    return `<g><text x="8" y="${y0 + 18}" font-weight="700" fill="${INK}">${NAMES[id]}</text><text x="8" y="${y0 + 36}" fill="${MUTED}">${id} · rank ${region.rank}</text><text x="8" y="${y0 + 52}" fill="${MUTED}">pane: ${region.glass}</text>${streets}<circle cx="${n(hx)}" cy="${n(hy)}" r="5" fill="${INK}"/><title>${holder.id}</title></g>`
  }).join('\n')
  const heads = ['The first street', 'The second street', 'The third street', 'The heart'].map((title, i) => `<text x="${n(LEFT + widths.slice(0, i).reduce((a, b) => a + b + GAP, 0))}" y="24" font-weight="700" fill="${INK}">${title}</text>`).join('')
  const key = [['#bdb6aa', 'what stands there'], ['#e3c46a', 'the landmark'], ['#d98a85', 'the tram'], ['#c8433f', 'a lost thing’s beat'], ['#2f7f78', 'where something lies'], ['#7a4f8f', 'a side door'], ['#3f6fb0', 'the pane'], ['#4f8f57', 'a stop'], ['#ffb13d', 'the lamp'], [INK, 'who holds the heart']]
    .map(([hue, words], i) => `<rect x="${8 + i * 132}" y="${height - 22}" width="10" height="10" fill="${hue}"/><text x="${22 + i * 132}" y="${height - 13}" fill="${MUTED}">${words}</text>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" font-family="system-ui, sans-serif" font-size="12">\n<rect width="100%" height="100%" fill="#fffdf8"/>\n${heads}\n${rows}\n${key}\n</svg>\n`
}
