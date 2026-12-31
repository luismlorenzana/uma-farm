// A breach, played (docs/defence.md, "The fight"): shadows walk a quarter's lanes in waves, the city's towers and your five stand on
// its pads, and every step is the same for the same setup and moves, so a held quarter can be replayed from what the player did.
// Real time is the screen's: it steps this ten times a second, twenty at double speed, and not at all on pause.
import { KINDS } from '../battle/kinds'
import { OPPOSITE, type Element, type Part, type Style } from '../battle/elements'
import { NUMBERS } from '../battle/numbers'
import type { Effect } from '../world/city'
import type { Quarter } from '../world/index'
import { MAPS_OF, pointAt, type DefenceMap, type Pad, type Point } from './map'
import { DEFENCE as D } from './numbers'

export type TowerKind = 'lamp' | 'substation' | Effect
/** One of your five, as her sheet makes her: her colour, her way of fighting and her part. */
export interface HeroIn { id: string; element: Element; style: Style; part: Part }
/** What the city brings (docs/defence.md, "The ledger"): a tower for each active facility it can power, by the effect it gives, the
 * substation if it's powered, how many street lamps the fuel lights, and how many repairs the budget buys. */
export interface Arms { towers: readonly { id: string; kind: Effect }[]; substation: boolean; lamps: number; repairs: number }
export interface Setup { quarter: Quarter; seed: number; day: number; heroes: readonly HeroIn[]; arms: Arms; coven?: { element: Element; rank: 0 | 1 | 2 } }

export interface Shadow { n: number; kind: string; lane: number; at: number; health: number; most: number; speed: number; bite: number; armour: number; sap: number; mend: number; answer?: string; slow: number; slowUntil: number; coven?: boolean }
export interface Tower { id: string; kind: TowerKind; pad?: string; level: 0 | 1 | 2; health: number; cool: number }
export interface Hero extends HeroIn { pad?: string; cool: number; hits: number }
interface Spawn { tick: number; shadow: Shadow }
export interface Play {
  setup: Setup; map: DefenceMap; t: number
  /** Waves begun, and the tick the next begins. */
  wave: number; next: number
  queue: Spawn[]; shadows: Shadow[]; towers: Tower[]; heroes: Hero[]
  hold: number; light: number; repairs: number; home: number
  over?: 'held' | 'lost'
}
export type Move = { at: number } & ({ do: 'place'; tower: string; pad: string } | { do: 'hero'; who: string; pad: string } | { do: 'upgrade'; tower: string } | { do: 'repair'; tower: string } | { do: 'call' })

const ticks = (seconds: number) => Math.round(seconds / D.tick)
const near = (a: Point, b: Point, reach: number) => Math.hypot(a.x - b.x, a.z - b.z) <= reach
function rng(text: string) {
  let h = 1779033703 ^ text.length
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296 }
}
const KIND_IDS = Object.keys(KINDS) as (keyof typeof KINDS)[]

/** How strong a breach's shadows are this season: the year's first plays as written, each later one a little harder, four at most. */
export const seasonOf = (day: number): number => 1 + D.shadow.season * Math.min(D.shadow.seasons, Math.floor(((day - 1) % 120) / 30))
/** The waves, worked out once from the setup: in wave n, `base + more × n` shadows of the sixteen kinds, each one meant for one of
 * your five to answer (HR33), the lanes in turn; a pair's twin comes with it, a drainer bites twice; the coven woman last. */
export function wavesOf(setup: Setup, map: DefenceMap): Shadow[][] {
  const roll = rng(`${setup.seed}:${setup.day}:${setup.quarter}`), grow = seasonOf(setup.day)
  let n = 0
  return Array.from({ length: D.waves }, (_, wave) => {
    const out: Shadow[] = [], count = D.count.base + D.count.more * wave
    while (out.length < count) {
      const kind = KIND_IDS[Math.floor(roll() * KIND_IDS.length)]!, of = KINDS[kind], plan = D.plans[of.plan as keyof typeof D.plans]
      const health = Math.round((D.shadow.health + D.shadow.perWave * wave) * plan.health * grow), answer = setup.heroes[Math.floor(roll() * setup.heroes.length)]?.id
      const one = (): Shadow => ({ n: n++, kind, lane: n % Math.max(1, map.lanes.length), at: 0, health, most: health, speed: D.shadow.speed * plan.speed, bite: D.shadow.bite * (of.habit === 'drain' ? D.drain : 1),
        armour: 'armour' in plan ? plan.armour : 1, sap: 'sap' in plan ? plan.sap : 0, mend: 'mend' in plan ? plan.mend : 0, ...(answer && { answer }), slow: 0, slowUntil: 0 })
      out.push(one())
      if (of.habit === 'pairs' && out.length < count) out.push({ ...one(), lane: out.at(-1)!.lane })
    }
    if (wave === D.waves - 1 && setup.coven) {
      const health = Math.round((D.coven.health + D.coven.perRank * setup.coven.rank) * grow), weak = OPPOSITE[setup.coven.element], answer = setup.heroes.find((one) => one.element === weak)?.id
      out.push({ n: n++, kind: 'coven', lane: 0, at: 0, health, most: health, speed: D.coven.speed, bite: D.coven.bite, armour: 1, sap: 0, mend: 0, ...(answer && { answer }), slow: 0, slowUntil: 0, coven: true })
    }
    return out
  })
}

/** A breach about to begin: nothing placed yet, the first wave a few seconds off. */
export function begin(setup: Setup): Play {
  const map = MAPS_OF()[setup.quarter]
  const towers: Tower[] = [...(setup.arms.substation ? [{ id: 'substation', kind: 'substation' as const }] : []), ...setup.arms.towers].map((one) => ({ id: one.id, kind: one.kind, level: 0, health: D.health, cool: 0 }))
  return { setup, map, t: 0, wave: 0, next: ticks(D.first), queue: [], shadows: [], towers, heroes: setup.heroes.map((one) => ({ ...one, cool: 0, hits: 0 })), hold: D.hold, light: D.light.start, repairs: setup.arms.repairs, home: 0 }
}
const padOf = (play: Play, id: string | undefined): Pad | undefined => (id ? play.map.pads.find((pad) => pad.id === id) : undefined)
/** The street lamps lit tonight: as many as the fuel lights, those your five stand at first, then the nearest the heart. */
export function litPads(play: Play): Set<string> {
  const lamps = play.map.pads.filter((pad) => pad.kind === 'lamp'), stood = new Set(play.heroes.flatMap((one) => (one.pad ? [one.pad] : [])))
  const order = [...lamps.filter((pad) => stood.has(pad.id)), ...lamps.filter((pad) => !stood.has(pad.id)).sort((a, b) => Math.hypot(a.x - play.map.heart.x, a.z - play.map.heart.z) - Math.hypot(b.x - play.map.heart.x, b.z - play.map.heart.z))]
  return new Set(order.slice(0, play.setup.arms.lamps).map((pad) => pad.id))
}
/** Between waves: nothing on the map and nothing still to come in this wave. */
export const between = (play: Play): boolean => !play.shadows.length && !play.queue.length
/** What the next upgrade of a tower costs in Light, or none at the top. */
export const upgradeCost = (tower: Pick<Tower, 'level'>): number | undefined => D.light.upgrade[tower.level]
/** A tower's reach, at its level. Lamps' are the street lamps'. */
export const reachOf = (tower: Pick<Tower, 'kind' | 'level'>): number => D.towers[tower.kind].reach * D.levels.reach[tower.level]!
/** Her reach, by her way of fighting. */
export const heroReach = (hero: Pick<HeroIn, 'style'>): number => D.heroes.reach[hero.style]

/** One of the player's moves, now: refused moves say why, as a string. */
export function move(play: Play, m: Move): Play | string {
  if (play.over) return 'It\'s over.'
  if (m.do === 'call') return between(play) && play.wave < D.waves ? { ...play, next: play.t } : 'Not between waves.'
  if (m.do === 'hero') {
    const pad = padOf(play, m.pad)
    if (!pad) return 'There\'s nowhere there to stand.'
    if (play.heroes.some((one) => one.pad === pad.id && one.id !== m.who) || play.towers.some((one) => one.pad === pad.id)) return 'Somebody stands there.'
    if (!play.heroes.some((one) => one.id === m.who)) return 'She isn\'t here.'
    return { ...play, heroes: play.heroes.map((one) => (one.id === m.who ? { ...one, pad: pad.id } : one)) }
  }
  const tower = play.towers.find((one) => one.id === m.tower)
  if (!tower) return 'There\'s no such tower.'
  if (m.do === 'place') {
    const pad = padOf(play, m.pad)
    if (tower.pad) return 'It stands already.'
    if (!pad || pad.kind !== 'site') return 'Towers stand on the open ground.'
    if (play.towers.some((one) => one.pad === pad.id) || play.heroes.some((one) => one.pad === pad.id)) return 'Something stands there.'
    return { ...play, towers: play.towers.map((one) => (one.id === tower.id ? { ...one, pad: pad.id } : one)) }
  }
  if (m.do === 'upgrade') {
    const cost = upgradeCost(tower)
    if (cost === undefined) return 'It\'s as good as it gets.'
    if (play.light < cost) return 'Not enough Light yet.'
    return { ...play, light: play.light - cost, towers: play.towers.map((one) => (one.id === tower.id ? { ...one, level: (one.level + 1) as 0 | 1 | 2 } : one)) }
  }
  if (!between(play)) return 'Repairs wait for a lull.'
  if (tower.health >= D.health) return 'It needs nothing.'
  if (play.repairs <= 0) return 'The budget can\'t pay for more.'
  return { ...play, repairs: play.repairs - 1, towers: play.towers.map((one) => (one.id === tower.id ? { ...one, health: D.health } : one)) }
}

/** One step of the fight. */
export function step(before: Play): Play {
  if (before.over) return before
  const play: Play = { ...before, queue: [...before.queue], shadows: before.shadows.map((one) => ({ ...one })), towers: before.towers.map((one) => ({ ...one })), heroes: before.heroes.map((one) => ({ ...one })) }
  const dt = D.tick, map = play.map, now = play.t * dt
  // A wave begins: its shadows come in one after another, and the next wave's due a little after its last.
  if (play.wave < D.waves && play.t >= play.next) {
    const wave = wavesOf(play.setup, map)[play.wave]!, every = ticks(D.spawn)
    wave.forEach((shadow, i) => play.queue.push({ tick: play.t + i * every, shadow }))
    play.wave++; play.next = play.t + wave.length * every + ticks(D.gap)
  }
  while (play.queue[0] && play.queue[0].tick <= play.t) play.shadows.push(play.queue.shift()!.shadow)
  const where = (s: Shadow) => pointAt(map.lanes[s.lane]!, s.at), placed = (one: { pad?: string }) => padOf(play, one.pad)
  const support = play.heroes.filter((one) => one.part === 'support' && one.pad).map(placed) as Pad[]
  const quicker = (at: Point) => (support.some((pad) => near(pad, at, D.heroes.support.near)) ? D.heroes.support.quicker : 1)
  // Shadows walk, slowed by a guard in reach and whatever slowed them; one at the heart bites and is gone.
  const guards = play.heroes.filter((one) => one.part === 'guard' && one.pad).map((one) => ({ pad: placed(one)!, reach: heroReach(one) }))
  for (const s of play.shadows) {
    const at = where(s), slow = Math.max(now < s.slowUntil ? s.slow : 0, guards.some((g) => near(g.pad, at, g.reach)) ? D.heroes.guard : 0)
    s.at += s.speed * (1 - slow) * dt
    if (s.sap) for (const t of play.towers) if (t.pad && t.health > 0 && near(placed(t)!, at, D.near.sap)) t.health = Math.max(0, t.health - s.sap * dt)
    if (s.mend) for (const o of play.shadows) if (o !== s && o.health > 0 && near(where(o), at, D.near.mend)) o.health = Math.min(o.most, o.health + s.mend * dt)
  }
  for (const s of play.shadows.filter((one) => one.at >= map.lanes[one.lane]!.length)) play.hold -= s.bite
  play.shadows = play.shadows.filter((one) => one.at < map.lanes[one.lane]!.length)
  if (play.hold <= 0) return { ...play, hold: 0, over: 'lost', t: play.t + 1 }
  const nearest = (from: Point, reach: number, first?: string) => {
    const inReach = play.shadows.filter((s) => s.health > 0 && near(from, where(s), reach))
    return inReach.find((s) => first && s.answer === first) ?? inReach.sort((a, b) => (map.lanes[a.lane]!.length - a.at) - (map.lanes[b.lane]!.length - b.at) || a.n - b.n)[0]
  }
  const hurt = (s: Shadow, n: number, answered: boolean) => { s.health -= n * (answered ? 1 : s.armour) }
  // The towers.
  const cheers = play.towers.filter((t) => t.kind === 'cheer' && t.pad && t.health > 0)
  for (const t of play.towers) {
    const pad = placed(t)
    if (!pad || t.health <= 0) continue
    t.cool -= dt
    if (t.cool > 0) continue
    const spec = D.towers[t.kind] as { reach: number; hit: number; every: number; slow?: number; slowFor?: number; mends?: number; repairs?: number; repairEvery?: number; light?: number }, lift = D.levels.hit[t.level]!, reach = reachOf(t)
    if (t.kind === 'substation' || t.kind === 'ways') {
      const hit = play.shadows.filter((s) => s.health > 0 && near(pad, where(s), reach))
      if (!hit.length) continue
      for (const s of hit) { hurt(s, spec.hit * lift, false); s.slow = Math.min(0.8, spec.slow! * (t.kind === 'ways' ? Math.min(1.5, lift) : 1)); s.slowUntil = now + spec.slowFor! }
    } else if (t.kind === 'suppers') play.hold = Math.min(D.hold, play.hold + spec.mends! * lift)
    else if (t.kind === 'camp') play.light += Math.round(spec.light! * lift)
    else if (t.kind === 'cheer') continue
    else {
      if (t.kind === 'bench') for (const o of play.towers) if (o.pad && o !== t && near(pad, placed(o)!, reach)) o.health = Math.min(D.health, o.health + (spec.repairs! * spec.every) / spec.repairEvery!)
      const s = nearest(pad, reach)
      if (!s) continue
      hurt(s, spec.hit * lift, false)
    }
    t.cool = spec.every * quicker(pad)
  }
  // The street lamps nobody stands at, lit by the fuel.
  const lit = litPads(play), stood = new Set(play.heroes.map((one) => one.pad))
  for (const [i, pad] of map.pads.entries()) {
    if (pad.kind !== 'lamp' || !lit.has(pad.id) || stood.has(pad.id) || (play.t + i) % ticks(D.towers.lamp.every) !== 0) continue
    const s = nearest(pad, D.towers.lamp.reach)
    if (s) hurt(s, D.towers.lamp.hit, false)
  }
  // Your five.
  for (const h of play.heroes) {
    const pad = placed(h)
    if (!pad) continue
    h.cool -= dt
    if (h.cool > 0) continue
    const s = nearest(pad, heroReach(h), h.id)
    if (!s) continue
    const answered = s.answer === h.id, cheer = cheers.some((t) => near(placed(t)!, pad, reachOf(t))) ? 1 + D.towers.cheer.lift * D.levels.hit[Math.max(...cheers.filter((t) => near(placed(t)!, pad, reachOf(t))).map((t) => t.level))]! : 1
    let n = NUMBERS.parts[h.part].power * (lit.has(pad.id) ? D.heroes.lit : 1) * cheer * (answered ? D.heroes.answer : 1)
    if (h.part === 'striker' && s.health < s.most / 2) n *= D.heroes.striker
    hurt(s, n, answered)
    if (h.part === 'blaster') for (const o of play.shadows) if (o !== s && o.health > 0 && near(where(o), where(s), D.heroes.blaster.near)) hurt(o, n * D.heroes.blaster.share, false)
    h.hits++
    if (h.part === 'trickster' && h.hits % D.heroes.trickster.every === 0) s.at = Math.max(0, s.at - D.heroes.trickster.back)
    h.cool = (D.heroes.cooldown / NUMBERS.parts[h.part].pace) * quicker(pad)
  }
  const home = play.shadows.filter((s) => s.health <= 0)
  play.shadows = play.shadows.filter((s) => s.health > 0)
  play.home += home.length; play.light += home.length * D.light.home
  play.t++
  if (play.wave >= D.waves && between(play)) play.over = 'held'
  return play
}

/** A whole breach from its setup and the player's moves, each at its step; a move that's refused is passed over. */
export function play(setup: Setup, moves: readonly Move[], most = ticks(20 * 60)): Play {
  let now = begin(setup)
  const todo = [...moves].sort((a, b) => a.at - b.at)
  while (!now.over && now.t < most) {
    while (todo[0] && todo[0].at <= now.t) { const next = move(now, todo.shift()!); if (typeof next !== 'string') now = next }
    now = step(now)
  }
  return now
}
