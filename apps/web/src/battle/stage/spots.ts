// Where everybody stands, in the street's own units: across, and towards you. Kept clear of the commands on the right and the five
// along the bottom.
import type { Foe, Hero, Part } from '@farm/rules/battle'

export type Spot = readonly [number, number]
export const LANTERN: { alone: Spot; team: Spot } = { alone: [-4.7, 1.7], team: [-6.3, 1.1] }
/** The five, by what each of them is for: whoever guards is in front, and whoever mends is at the back. */
const PARTS: Record<Part, Spot> = { guard: [-1.75, 1], striker: [-2.7, -0.9], trickster: [-3.75, 1.5], blaster: [-4.6, -0.2], support: [-5.6, -1.5] }
export function heroSpots(heroes: readonly Pick<Hero, 'id' | 'part'>[]): Map<string, Spot> {
  if (heroes.length === 1) return new Map([[heroes[0]!.id, [-3.1, 0.7]]])
  const free = new Set(Object.values(PARTS)), out = new Map<string, Spot>()
  for (const one of heroes) if (free.delete(PARTS[one.part])) out.set(one.id, PARTS[one.part])
  // Two of the same part: the second takes whatever's left.
  for (const one of heroes) if (!out.has(one.id)) { const next = [...free][0] ?? PARTS.trickster; free.delete(next); out.set(one.id, next) }
  return out
}

const ALONE: Record<string, Spot> = { small: [1.5, -1], big: [4.3, 0.4] }
const SEATS: Record<string, Spot> = { small: [0.1, -1.8], hunter: [1.85, 1], big: [3.95, -0.9] }
/** She stands in the middle, with whoever's beside her on either side, and three places for a face each. */
const LEADS: readonly Spot[] = [[2.6, -0.2], [0.5, -1.7], [4.3, -1.6]]
const FACES: readonly Spot[] = [[0.5, -1.5], [2.5, 0.5], [4.2, -1.2]]
const ROOTS: readonly Spot[] = [[0.9, 1.7], [2.6, 2.3], [4.1, 1.7]]
const BESIDE: Spot = [0.3, 0.9]
export function foeSpots(foes: readonly Pick<Foe, 'id' | 'plan'>[], alone: boolean): Map<string, Spot> {
  const out = new Map<string, Spot>(), faces = foes.filter((foe) => foe.plan === 'double' || foes.some((other) => other.plan === 'double' && other.id.startsWith(`${foe.id}~`)))
  let root = 0
  for (const foe of foes) {
    const face = faces.indexOf(foe)
    if (face >= 0) out.set(foe.id, FACES[faces.length === 2 ? face * 2 : face % 3]!)
    else if (foe.plan === 'root') out.set(foe.id, ROOTS[root++ % ROOTS.length]!)
    else if (foe.id.endsWith('-company')) out.set(foe.id, BESIDE)
    else if (foe.plan === 'lead') out.set(foe.id, LEADS[(Number(foe.id.split('-')[1]) || 1) - 1] ?? LEADS[0]!)
    else out.set(foe.id, (alone ? ALONE : SEATS)[foe.id] ?? SEATS['small']!)
  }
  return out
}
