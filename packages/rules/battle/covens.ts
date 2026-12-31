// The coven women (docs/foes.md): one rule for each coven, stronger behind each mask, and one twist for each woman. Nobody is
// named here. The pack says who holds a slot, and `leadFoe` makes her.
import { ELEMENTS, TWISTS, type Element, type Twist } from './elements'
import { answeredBy, type FoeSpec, type Going, type Mask } from './encounters'
import { pick, put, roll, standing, type Fight, type Foe, type Hero, type Move } from './fight'
import { herPane, type HerPane } from './glass'
import { LEADS } from './numbers'

export const RANKS = ['lieutenant', 'herald', 'queen'] as const
export type Rank = (typeof RANKS)[number]
/** Who a coven woman is, as the rules need her. `other` is her city's other coven, for a Queen. */
export interface LeadSheet { coven: Element; rank: Rank; twist?: Twist; other?: Element }
/** One of them in a fight: her slot on the shared ladder, and whether she's back for a second time with only her own face. */
export interface Lead extends LeadSheet { slot: string; back?: boolean }
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { lead: LeadSheet }
}
export function leadProblem(data: unknown): string | null {
  const row = (data ?? {}) as Record<string, unknown>, among = (list: readonly string[], key: string) => (list.includes(row[key] as string) ? null : `${key} is ${JSON.stringify(row[key])}, and should be one of ${list.join(', ')}`)
  return among(ELEMENTS, 'coven') ?? among(RANKS, 'rank') ?? (row['twist'] === undefined ? null : among(TWISTS, 'twist')) ?? (row['rank'] === 'queen' ? among(ELEMENTS, 'other') : null)
}

const L = LEADS
/** How a rule is behind each mask: it teaches, it's whole, or it has broken down. */
export type How = 'gentle' | 'full' | 'wild'
const MASKS: Record<Rank, readonly (readonly [How, 'own' | 'other'])[]> = {
  lieutenant: [['gentle', 'own'], ['wild', 'own']], herald: [['gentle', 'own'], ['full', 'own'], ['wild', 'own']], queen: [['gentle', 'own'], ['full', 'own'], ['full', 'other'], ['wild', 'own']],
}
/** She, ready for a fight, with any company she keeps. */
export function leadFoe(lead: Lead, going: Going, seat: number, beside = false): FoeSpec[] {
  const { health, power, pace, greed } = L.she, by = L.covens[lead.coven][RANKS.indexOf(lead.rank)]! * (beside && !lead.back ? L.back.beside : 1), id = seat ? `lead-${seat + 1}` : 'lead'
  const all: Mask[] = MASKS[lead.rank].map(([how, whose], i) => {
    const rule = whose === 'other' ? lead.other ?? lead.coven : lead.coven, element = i === 0 ? lead.coven : whose === 'other' ? rule : answeredBy(going, how === 'wild' ? 'blaster' : 'guard'), hard = Math.round(power * L.masks[how].power * by)
    return { element, rule, how, health: Math.round(health * L.masks[how].health * by), power: hard, bolt: Math.round(hard * L.masks[how].bolt) }
  })
  const masks = lead.back ? all.slice(-1).map(mask => ({ ...mask, health: Math.round(mask.health * L.back.health), power: Math.round(mask.power * L.back.power) })) : all, first = masks[0]!
  const she: FoeSpec = { id, slot: lead.slot, thing: 'herald', plan: 'lead', masks, element: first.element, health: first.health, power: first.power, pace: pace - seat, greed: Math.min(0.9, greed + (lead.twist === 'hungry' ? L.twists.hungry : 0)), ...(lead.twist && { twist: lead.twist }), ...(!lead.back && { turns: 2 as const }) }
  return lead.twist === 'company' && !lead.back ? [she, { id: `${id}-company`, thing: 'umbrella', plan: 'nip', element: answeredBy(going, 'trickster'), ...L.twists.company }] : [she]
}

/** The twist the rules deal a coven woman who came without one (docs/foes.md, "The pane she gives you"): a mirror's before the pack
 * names her, and the deep's Queen. From the night's seed and her coven, so the same night always gives the same pane. */
export const dealtTwist = (seed: number, coven: Element): Twist =>
  TWISTS[(Math.imul((Math.abs(Math.trunc(seed)) ^ Math.imul(ELEMENTS.indexOf(coven) + 1, 0x27d4eb2d)) >>> 0, 0x9e3779b1) >>> 0) % TWISTS.length]!
/** What everyone you've freed in a fight gives you (HR29; docs/foes.md, "The pane she gives you"): each coven woman, named or not, her
 * own pane, her coven's rule turned round with her twist in it. Only a coven woman has masks. */
export const panesFreed = (foes: readonly Foe[], seed: number): HerPane[] =>
  foes.filter(foe => foe.masks).map(foe => { const coven = foe.masks![0]!.rule; return herPane(coven, foe.twist ?? dealtTwist(seed, coven)) })

/** The lead foe whose rule is on, if she's standing and that's her coven's. */
export const under = (fight: Fight, rule: Element): { foe: Foe; how: How } | undefined => {
  for (const foe of standing(fight.foes)) { const mask = foe.masks?.[foe.mask]; if (mask?.rule === rule) return { foe, how: mask.how } }
  return undefined
}
/** Whatever only stands because she does: the other two of her, and her roots. */
export const isHers = (foe: Foe) => foe.plan === 'double' || foe.plan === 'root'
/** Foes who have to go before a fight is won. */
export const counted = (fight: Fight) => standing(fight.foes).filter(foe => !isHers(foe))

/** What you can't be sure of right now. The lantern's one act this round brings it all back. */
export function unsure(fight: Fight): { aim: boolean; line: boolean; health: boolean; which: boolean } {
  const shade = !fight.lantern.used && under(fight, 'shade'), dream = !fight.lantern.used && under(fight, 'dream')
  return { aim: !!shade, line: !!shade && shade.how !== 'gentle', health: !!shade && shade.how === 'wild', which: !!dream && fight.foes.some(foe => foe.plan === 'double' && foe.health > 0) }
}
/** The one a double stands in for, so nothing about it looks any different. */
export const looksLike = (fight: Fight, foe: Foe): Foe => (foe.plan === 'double' && unsure(fight).which ? fight.foes.find(one => one.id === foe.id.split('~')[0]) ?? foe : foe)

const extra = (from: Foe, id: string, more: Partial<Foe>): Foe => ({ ...from, id, slot: undefined, masks: undefined, twist: undefined, turns: undefined, mask: 0, dazzled: false, wary: false, startled: false, swinging: false, states: {}, trouble: null, by: null, troubled: 0, spotted: null, stung: false, heat: 0, moves: 0, ...more }) as unknown as Foe
/** Two or three of her, in a new order, so nobody can follow the real one. */
export function shuffle(fight: Fight, foe: Foe, how: How): void {
  const wanted = how === 'gentle' ? 1 : 2, others = fight.foes.filter(one => !one.id.startsWith(`${foe.id}~`))
  const doubles = Array.from({ length: wanted }, (_, i) => extra(foe, `${foe.id}~${i + 1}`, { plan: 'double', health: 1, most: 1, power: 0 }))
  const at = Math.floor(roll(fight) * (wanted + 1)), mine = [...doubles.slice(0, at), foe, ...doubles.slice(at)]
  fight.foes = others.flatMap(one => (one === foe ? mine : [one])); fight.events.push({ is: 'faces', who: foe.id, count: wanted + 1 })
}
function grow(fight: Fight, foe: Foe, many: number): void {
  for (let n = 0; n < many; n++) {
    const up = standing(fight.foes).filter(one => one.plan === 'root')
    if (up.length >= L.thorn.most) return
    fight.foes = fight.foes.filter(one => one.plan !== 'root' || one.health > 0)
    const id = [1, 2, 3].map(i => `${foe.id}~root-${i}`).find(id => !up.some(one => one.id === id))!, health = Math.round(L.thorn.root * fight.gap)
    fight.foes = [...fight.foes, extra(foe, id, { plan: 'root', element: 'thorn', health, most: health, power: 0, pace: 1 })]
    fight.events.push({ is: 'root', who: id, by: foe.id })
  }
}
/** Which Heroine the light is on. */
function spotlight(fight: Fight, foe: Foe, not?: string | null): void {
  const up = standing(fight.heroes), others = up.filter(hero => hero.id !== not)
  fight.spot = pick(fight, others.length ? others : up).id; foe.aim = fight.spot
  fight.events.push({ is: 'spotlight', who: fight.spot, by: foe.id })
}

/** As a round begins, once its line is set: the tide, the locks, the faces, the light and the roots. */
export function beginRound(fight: Fight): void {
  const often = (how: How, gentle: number) => how !== 'gentle' || fight.round % gentle === 0
  fight.spot = null; fight.ebb = false
  const tide = under(fight, 'tide')
  if (tide) {
    fight.ebb = tide.how === 'wild' ? roll(fight) < 0.5 : fight.round % (tide.how === 'gentle' ? 3 : 2) === 0
    if (fight.ebb) fight.line.reverse()
    fight.events.push({ is: 'tide', low: fight.ebb })
  }
  const steel = under(fight, 'steel')
  if (steel && often(steel.how, 2)) for (let n = 0; n < (steel.how === 'wild' ? 2 : 1); n++) {
    const free = standing(fight.heroes).filter(hero => !fight.locked.includes(hero.id))
    if (free.length) { const who = pick(fight, free).id; fight.locked = [...fight.locked, who]; fight.events.push({ is: 'locked', who, by: steel.foe.id }) }
  }
  const dream = under(fight, 'dream'); if (dream) shuffle(fight, dream.foe, dream.how)
  const radiance = under(fight, 'radiance'); if (radiance && often(radiance.how, 2)) spotlight(fight, radiance.foe)
  const thorn = under(fight, 'thorn'); if (thorn && often(thorn.how, 2)) grow(fight, thorn.foe, thorn.how === 'wild' ? 2 : 1)
}
/** She's put on a mask, the first one or the next. */
export function putOn(fight: Fight, foe: Foe): void {
  const mask = foe.masks?.[foe.mask]
  if (!mask) return
  foe.heat = mask.rule === 'flame' && mask.how === 'wild' ? L.flame.hot : 0; foe.moves = 0; foe.footing = foe.twist === 'sure-footed' && foe.mask === 0; foe.sly = foe.twist === 'sly' && foe.mask === foe.masks!.length - 1
  if (foe.twist === 'quick') put(fight, foe.id, foe, 'swift'); if (foe.twist === 'veiled') put(fight, foe.id, foe, 'veiled', L.twists.veiled)
  // Whatever the last mask had done goes with it.
  fight.locked = []; fight.spot = null
  for (const hero of fight.heroes) hero.frozen = false
  fight.foes = fight.foes.filter(one => !one.id.startsWith(`${foe.id}~`))
  if (mask.rule === 'dream' && fight.round > 0) shuffle(fight, foe, mask.how)
}

/** How much harder she hits, and how much more she takes, by her own rule. */
export const heatOf = (foe: Foe) => foe.heat * L.flame.hit
export const openness = (foe: Foe) => 1 + foe.heat * L.flame.take
/** Whoever's in the spotlight hits harder too. */
export const inLight = (fight: Fight, hero: Hero) => (fight.spot === hero.id ? L.radiance.hers : 1)

/** Who a coven woman is, for counting how often she's beaten you: her slot once the pack names her, or her coven and how many masks
 * she wears (her rank) until then. */
export const bossKey = (foe: Pick<Foe, 'slot' | 'masks'>): string => foe.slot || `${foe.masks?.[0]?.rule ?? 'none'}:${foe.masks?.length ?? 0}`
/** A coven's rule works once, however many of its women are there (docs/foes.md, "Who meets whom"): her own hooks run for one of
 * them, the highest rank standing (the most masks), the first on a tie. */
export function holdsRule(fight: Fight, foe: Foe, rule: Element): boolean {
  const hers = standing(fight.foes).filter(one => one.masks?.[one.mask]?.rule === rule)
  return hers.reduce<Foe | undefined>((top, one) => (!top || one.masks!.length > top.masks!.length ? one : top), undefined) === foe
}
/** Flame: hotter each move, until she burns out. */
export function heatUp(fight: Fight, foe: Foe): void {
  const mask = foe.masks?.[foe.mask]
  if (mask?.rule !== 'flame' || !holdsRule(fight, foe, 'flame')) return
  foe.heat = foe.heat >= L.flame.most ? 0 : Math.min(L.flame.most, foe.heat + (mask.how === 'gentle' ? 1 : 2))
  fight.events.push({ is: 'heat', who: foe.id, heat: foe.heat })
}
/** Radiance, wild: the light moves on after each blow. Thorn: every root heals her as she moves. */
export function afterMove(fight: Fight, foe: Foe): void {
  const mask = foe.masks?.[foe.mask]
  if (mask?.rule === 'radiance' && mask.how === 'wild' && standing(fight.heroes).length && holdsRule(fight, foe, 'radiance')) spotlight(fight, foe, fight.spot)
  const roots = standing(fight.foes).filter(one => one.plan === 'root').length
  if (mask?.rule === 'thorn' && roots && foe.health < foe.most && holdsRule(fight, foe, 'thorn')) { const amount = Math.min(foe.most - foe.health, roots * L.thorn.heals); foe.health += amount; fight.events.push({ is: 'mended', who: foe.id, amount, left: foe.health }) }
}
/** Gale: a pass is a step up the line for her too. */
export function onPass(fight: Fight): void {
  const gale = under(fight, 'gale')
  if (!gale || (gale.how === 'gentle' && fight.chain.held.length % 2 === 0)) return
  const at = fight.line.indexOf(gale.foe.id), to = Math.max(0, at - (gale.how === 'wild' ? 2 : 1))
  if (at <= 0) return
  const line = [...fight.line]; line.splice(at, 1); line.splice(to, 0, gale.foe.id); fight.line = line
  fight.events.push({ is: 'gust', who: gale.foe.id })
}
const COUNTS = new Set<Move['do']>(['strike', 'colour', 'part', 'second', 'other', 'guard'])
/** Frost: the same thing twice running, and she's Slow, or frozen until she loses a turn. */
export function onRepeat(fight: Fight, hero: Hero, what: Move['do']): void {
  if (!COUNTS.has(what)) return
  const frost = under(fight, 'frost'), again = hero.last === what || (frost?.how === 'wild' && fight.lastDid !== null && fight.lastDid.who !== hero.id && fight.lastDid.what === what)
  hero.last = what; fight.lastDid = { who: hero.id, what }
  if (!frost || !again || hero.health <= 0) return
  hero.last = null; fight.events.push({ is: 'frozen', who: hero.id, slow: frost.how === 'gentle' })
  if (frost.how === 'gentle') put(fight, frost.foe.id, hero, 'slow', 2); else hero.frozen = true
}
/** Knock her down and everything she's bought comes back. */
export function unlock(fight: Fight, who?: string): void {
  const open = who ? fight.locked.filter(one => one === who) : fight.locked
  if (!open.length) return
  fight.locked = fight.locked.filter(one => !open.includes(one)); fight.events.push({ is: 'unlocked', who: open })
}
