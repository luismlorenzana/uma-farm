// Players of the city's defence in code (docs/defence.md, "How it's checked"): a careful one and an idle one, played through the
// real fight, step by step, the way the screen does. Never shipped.
import { begin, between, heroReach, move, reachOf, step, upgradeCost, type Move, type Play, type Setup } from '../defence/fight'
import { DEFENCE as D } from '../defence/numbers'
import type { Pad } from '../defence/map'

/** How much of the lanes a pad covers within a reach: lane points every half metre. */
function cover(play: Play, pad: Pad, reach: number): number {
  let n = 0
  for (const lane of play.map.lanes) for (let i = 1; i < lane.points.length; i++) {
    const a = lane.points[i - 1]!, b = lane.points[i]!, run = Math.hypot(b.x - a.x, b.z - a.z)
    for (let at = 0; at < run; at += 0.5) { const x = a.x + ((b.x - a.x) * at) / run, z = a.z + ((b.z - a.z) * at) / run; if (Math.hypot(x - pad.x, z - pad.z) <= reach) n++ }
  }
  return n
}
/** Somebody careful: before the first wave, each of the five where she covers most of the lanes in her reach (a lit lamp counting more), the
 * shortest-reach first; every tower on the free site that covers most; then whenever there's Light, the tower that hits hardest
 * upgraded, and a lull's repairs. Every move she makes, at its step. */
export function careful(setup: Setup): { play: Play; moves: Move[] } {
  let now = begin(setup)
  const moves: Move[] = [], doing = (m: Move) => { const next = move(now, m); if (typeof next !== 'string') { now = next; moves.push(m) } }
  const free = (kind: Pad['kind']) => now.map.pads.filter((pad) => pad.kind === kind && !now.heroes.some((one) => one.pad === pad.id) && !now.towers.some((one) => one.pad === pad.id))
  // A lit lamp makes her brighter, so a lamp's worth a little more ground than a site.
  const worth = (pad: Pad, reach: number) => cover(now, pad, reach) * (pad.kind === 'lamp' && now.setup.arms.lamps > 0 ? D.heroes.lit : 1)
  for (const hero of [...now.heroes].sort((a, b) => heroReach(a) - heroReach(b))) {
    const pad = [...free('lamp'), ...free('site')].sort((a, b) => worth(b, heroReach(hero)) - worth(a, heroReach(hero)))[0]
    if (pad) doing({ at: 0, do: 'hero', who: hero.id, pad: pad.id })
  }
  const order = ['lamps', 'substation', 'bench', 'ways', 'cheer', 'suppers', 'camp']
  for (const tower of [...now.towers].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))) {
    const reach = Math.max(1, reachOf(tower)), pad = free('site').sort((a, b) => cover(now, b, reach) - cover(now, a, reach))[0]
    if (pad) doing({ at: 0, do: 'place', tower: tower.id, pad: pad.id })
  }
  while (!now.over && now.t < 20 * 60 / D.tick) {
    const best = now.towers.filter((t) => t.pad && upgradeCost(t) !== undefined && upgradeCost(t)! <= now.light).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.level - b.level)[0]
    if (best) doing({ at: now.t, do: 'upgrade', tower: best.id })
    if (between(now)) for (const t of now.towers.filter((one) => one.pad && one.health < D.health)) doing({ at: now.t, do: 'repair', tower: t.id })
    now = step(now)
  }
  return { play: now, moves }
}
/** Somebody who sets nothing down: only the lit street lamps answer. */
export function idle(setup: Setup): Play {
  let now = begin(setup)
  while (!now.over && now.t < 20 * 60 / D.tick) now = step(now)
  return now
}
