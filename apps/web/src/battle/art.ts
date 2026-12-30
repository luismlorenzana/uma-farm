// A foe's own picture (docs/foes.md, "Their pictures"): what a fight asks the game's art for, and whether what comes back is
// published. A published picture is one from a pack's art, which the engine reads through the signed-in API; anything else is
// a stand-in, and the stage keeps its paper drawing.
import * as rpg from '@farm/rules/battle'
import type { Art, ArtSlot } from '@luismlorenzana/uma-engine'

const RANKS = ['lieutenant', 'lieutenant', 'lieutenant', 'herald', 'queen'] as const
/** Who a foe's picture is of: a named coven woman by her slot, an unnamed one by her coven and rank, a lost thing by its kind,
 * and a plain one by what it was. One of her that isn't her looks just like her. A root is only ever paper. */
export function foeSubject(fight: rpg.Fight, foe: rpg.Foe): string | null {
  if (foe.plan === 'root') return null
  const her = foe.plan === 'double' ? fight.foes.find((one) => one.id === foe.id.split('~')[0]) ?? foe : foe
  if (her.slot) return her.slot
  if (her.masks) return `${her.masks[0]!.rule}-coven-${RANKS[her.masks.length]}`
  if (her.kind) return `hollowborn-${her.kind}`
  return `hollowborn-${her.thing}`
}
export const foeSlot = (subject: string): ArtSlot => ({ kind: 'foe', subject })
/** Published: it came from a pack's art. The game's own drawn layers and the engine's placeholder are stand-ins. */
export const isPublished = (art: Art | undefined): boolean => !!art && art.signed === true && !art.hold
