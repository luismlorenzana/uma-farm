// The title's picture, drawn by code: the city on a clear morning, with the lantern lit in front of it. Approved art takes
// its place as soon as there is some, because a pack's pictures are asked first.
import { ART_FRAMES, randomFrom, type ArtLayer } from '@luismlorenzana/uma-engine'
import icon from './lantern.svg?raw'

const { width: W, height: H } = ART_FRAMES.splash
const n = (v: number) => Math.round(v)
const rect = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" ${more}/>`
const path = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const lantern = icon.slice(icon.indexOf('<g id="lantern">'), icon.lastIndexOf('</svg>'))

const AWNINGS = ['#c9573f', '#3f8a7c', '#d99a3a', '#7b6aa8']

/** Roofs far off, one flat colour: a tower and a dome or two among them. */
function skyline(roll: () => number, base: number, tall: number, colour: string): string {
  let out = ''
  for (let x = -20; x < W;) {
    const w = 60 + roll() * 90, h = tall * (0.35 + roll() * 0.65), top = base - h, kind = roll()
    out += rect(x, top, w + 1, h + 90, colour)
    if (kind > 0.82) out += `<ellipse cx="${n(x + w / 2)}" cy="${n(top)}" rx="${n(w * 0.42)}" ry="${n(w * 0.4)}" fill="${colour}"/>` + rect(x + w / 2 - 2, top - w * 0.7, 4, w * 0.4, colour)
    else if (kind > 0.55) out += path(`M${n(x - 4)} ${n(top + 1)}l${n(w / 2 + 4)} ${n(-w * 0.45)}l${n(w / 2 + 4)} ${n(w * 0.45)}z`, colour)
    x += w
  }
  return out
}

/** The street across the way: painted fronts, warm windows, and an awning over each door. */
function street(roll: () => number, base: number): string {
  const walls = ['#e9b98c', '#d98f6c', '#f0cfa2', '#c98873', '#e3a77f', '#d7b48f']
  let out = '', last = -1
  for (let x = -40; x < W;) {
    const w = 130 + roll() * 80, h = 210 + roll() * 150, top = base - h
    let c = Math.floor(roll() * walls.length)
    if (c === last) c = (c + 1) % walls.length
    last = c
    out += rect(x, top, w, h, walls[c]!) + rect(x, top, 10, h, '#fff', 'opacity=".16"') + rect(x + w - 12, top, 12, h, '#7a4030', 'opacity=".2"')
    out += roll() > 0.45 ? path(`M${n(x - 6)} ${n(top + 2)}l26 -46h${n(w - 40)}l26 46z`, '#8e4b3a') : rect(x - 5, top - 9, w + 10, 13, '#fff3dc')
    if (roll() > 0.4) out += rect(x + w * 0.7, top - 74, 18, 60, '#9c5a45')
    const across = Math.max(2, Math.floor((w - 24) / 44)), gap = w / across
    for (let y = top + 30; y < base - 104; y += 58) for (let i = 0; i < across; i++) {
      const at = x + gap * (i + 0.5) - 12
      out += rect(at - 3, y - 3, 30, 42, '#fff3dc') + rect(at, y, 24, 36, roll() > 0.55 ? '#ffd98a' : '#8fb3b8') + rect(at - 6, y + 38, 36, 5, '#a96a4e')
    }
    out += rect(x + 14, base - 60, w - 28, 60, '#5b3a30') + rect(x + 22, base - 52, w - 44, 40, '#ffdf9e')
    const stripe = AWNINGS[Math.floor(roll() * AWNINGS.length)]!, stripes = Math.round((w - 12) / 18), wide = (w - 12) / stripes
    for (let i = 0; i < stripes; i++) out += path(`M${n(x + 6 + i * wide)} ${n(base - 88)}h${wide.toFixed(1)}l${i % 2 ? 1 : 0} 26q${n(-wide / 2)} 12 ${n(-wide)} 0z`, i % 2 ? '#fff3dc' : stripe)
    x += w
  }
  return out
}

function tram(x: number, y: number): string {
  let out = `<ellipse cx="${x + 230}" cy="${y + 152}" rx="250" ry="12" fill="#5b3a30" opacity=".28"/>`
  out += rect(x, y, 460, 128, '#b9472f', 'rx="22"') + rect(x, y + 74, 460, 20, '#fff3dc') + rect(x + 12, y - 12, 436, 20, '#fff3dc', 'rx="10"')
  for (let i = 0; i < 6; i++) out += rect(x + 24 + i * 70, y + 18, 58, 46, i === 1 || i === 4 ? '#ffe7ae' : '#bfe0dc', 'rx="7"')
  for (const at of [84, 350]) out += `<circle cx="${x + at}" cy="${y + 132}" r="18" fill="#3a2a1e"/><circle cx="${x + at}" cy="${y + 132}" r="7" fill="#c9a37a"/>`
  return out + path(`M${x + 200} ${y - 12}l26 -58h34M${x + 260} ${y - 12}l-26 -58`, 'none', 'stroke="#5b3a30" stroke-width="5"') + `<circle cx="${x + 452}" cy="${y + 104}" r="8" fill="#fff3c0"/>`
}

export function drawTitle(): string {
  const roll = randomFrom('the city in the morning'), ground = 700
  let body = `<circle cx="1010" cy="330" r="430" fill="url(#sun)"/>`
  for (const [x, y, r] of [[250, 170, 150], [760, 120, 190], [1480, 200, 170], [1120, 90, 110]] as const) body += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n(r * 0.13)}" fill="#fff" opacity=".6"/><ellipse cx="${x + r * 0.3}" cy="${y - 14}" rx="${n(r * 0.5)}" ry="${n(r * 0.12)}" fill="#fff" opacity=".6"/>`
  body += skyline(roll, 520, 250, '#f3cfa6') + skyline(roll, 570, 190, '#e8b48d') + street(roll, ground)
  body += rect(0, ground, W, H - ground, '#d9b48e') + rect(0, ground, W, 14, '#f4dfbd') + rect(0, ground + 14, W, 6, '#a97857', 'opacity=".5"')
  for (const y of [ground + 62, ground + 88]) body += rect(0, y, W, 5, '#8c6249')
  body += path(`M0 ${ground - 176}Q${W / 2} ${ground - 130} ${W} ${ground - 176}`, 'none', 'stroke="#5b3a30" stroke-width="3" opacity=".7"') + tram(800, ground - 72)
  // In front: an iron post at the edge, and the lantern hanging from its arm, lit in broad daylight.
  body += rect(1590, 60, 22, H, '#2a1f22') + path('M1601 150H1392q-22 0 -22 24v20', 'none', 'stroke="#2a1f22" stroke-width="16"') + path('M1601 250q-120 -6 -150 -96', 'none', 'stroke="#2a1f22" stroke-width="9"')
  body += `<g transform="translate(1088 136) scale(1.1)">${lantern}</g>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#a9d3d6"/><stop offset=".38" stop-color="#f6ead0"/><stop offset=".66" stop-color="#ffd9a3"/></linearGradient>
<radialGradient id="sun"><stop stop-color="#fff6d8"/><stop offset=".3" stop-color="#fff0c0" stop-opacity=".7"/><stop offset="1" stop-color="#ffe0a0" stop-opacity="0"/></radialGradient></defs>${rect(0, 0, W, H, 'url(#sky)')}${body}</svg>`
}

let drawn: string | undefined
export const titleLayer: ArtLayer = {
  source: 'stand-in',
  find: (_key, slot) => {
    if (slot.kind !== 'splash' || slot.subject !== 'title') return undefined
    drawn ??= `data:image/svg+xml,${encodeURIComponent(drawTitle())}`
    // The lantern stays in view, whatever shape the phone is.
    return { url: drawn, width: W, height: H, focus: [0.86, 0.46] }
  },
}
