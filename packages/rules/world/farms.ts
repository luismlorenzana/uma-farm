// The farms on the city's edge, one beyond each quarter. Their crews farm; the player never does. Every morning each one's cart brings
// something in, and the pantry has it for a night that needs it.
import type { Quarter } from './index'

/** Everything that comes in, and beyond which quarter it's grown. */
export const GOODS = {
  fruit: 'market', herbs: 'market', beans: 'market', greens: 'hill', tea: 'hill', dye: 'hill', milk: 'river', cheese: 'river', cress: 'river', flax: 'works', oil: 'works', thread: 'works', honey: 'shore', wool: 'shore', asters: 'shore',
} as const satisfies Record<string, Quarter>
export type Good = keyof typeof GOODS
export const goodsOf = (quarter: Quarter): Good[] => (Object.keys(GOODS) as Good[]).filter((good) => GOODS[good] === quarter)

/** What each cart brought in that morning. The same city on the same day has the same carts, and a farm sends all it has before anything
 * comes round again. */
export function cartsOn(seed: number, day: number): Record<Quarter, Good> {
  return Object.fromEntries([...new Set(Object.values(GOODS))].map((quarter, i) => { const goods = goodsOf(quarter); return [quarter, goods[(Math.abs(Math.trunc(seed)) + i + day) % goods.length]!] })) as Record<Quarter, Good>
}
/** What the carts bring this morning, with a second good from each farm whose crew was given what they asked this season
 * (docs/city.md, "The green belt's agreements"): the next of its goods after the day's. */
export function goodsOn(seed: number, day: number, given: readonly Quarter[] = []): Good[] {
  const carts = cartsOn(seed, day)
  return [...Object.values(carts), ...given.flatMap((quarter) => { const goods = goodsOf(quarter), first = goods.indexOf(carts[quarter]); return goods.length > 1 ? [goods[(first + 1) % goods.length]!] : [] })]
}
