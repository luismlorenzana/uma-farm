// Simple players in code, from somebody who only taps Strike to somebody who uses everything. They read what a screen shows and
// nothing else: never the dice, and never what a foe will do before it shows.
import { aimOf, canDuo, colourNow, costOf, helpers, holder, missing, standing, whyNot, wouldDazzle, type Fight, type Foe, type Hero, type Move, type Skill } from '../battle/battle'
import { cutOf, elementOf } from '../battle/glass'
import { counted, under, unsure } from '../battle/covens'
import { DROP_OF, LIFT_OF, MOODS, OPPOSITE, TROUBLES, troubleOf } from '../battle/elements'

export type Player = (fight: Fight) => Move
const least = <T extends { health: number }>(list: readonly T[]): T => [...list].sort((a, b) => a.health - b.health)[0]!
const can = (fight: Fight, move: Move) => whyNot(fight, move) === null

/** Only ever strikes. */
export const strikes: Player = fight => (fight.deal !== null ? { do: 'refuse' } : fight.offer ? { do: 'hold' } : { do: 'strike', at: standing(fight.foes)[0]!.id })

/** Hits the weaknesses her own colour holds, and nothing else. `glass` shines panes, `cover` stands in front of the lantern. */
export const colours = ({ glass = false, cover = false } = {}): Player => fight => {
  // Steel can buy her colour and lock it: the screen shows it, so she doesn't reach for it.
  const hero = holder(fight)!, able = hero.breath >= costOf(fight, 'colour') && !fight.locked.includes(hero.id), open = standing(fight.foes).filter(foe => wouldDazzle(fight, hero, foe)), weakest = least(standing(fight.foes))
  if (fight.deal !== null) return { do: 'refuse' }
  if (fight.offer) return { do: 'bloom' }
  if (able && open.length) return { do: 'colour', at: (open.find(foe => foe.swinging) ?? open[0]!).id }
  if (fight.again && helpers(fight).length && (glass || cover)) return { do: 'pass', at: helpers(fight)[0]!.id }
  const pane = missing(fight)
  if (glass && able && pane && !fight.tint && !fight.wash && can(fight, { do: 'shine', pane })) return { do: 'shine', pane }
  if (cover && hero.part === 'guard' && standing(fight.foes).some(foe => foe.swinging)) return { do: 'guard', at: 'lantern' }
  return able && hero.breath > 12 ? { do: 'colour', at: weakest.id } : { do: 'strike', at: weakest.id }
}

/** `pass: false` never passes the light, and `guard: false` never has her Guard stand in front of anybody: HR32's "need it". */
interface Style { glass?: boolean; talk?: 'guess' | 'read'; parts?: boolean; pass?: boolean; guard?: boolean }
/** Thinks: rescues, passes, shines, covers whoever's hurt, heals, and keeps her Breath for what counts. With `parts`, everybody
 * also uses what her part does: troubles that a friend can open, drops, lifts and the heavy hit. */
export const careful = (style: Style = {}): Player => fight => {
  const move = think(style)(fight), hero = holder(fight), frost = under(fight, 'frost')
  // Vary what you do, when it would freeze her.
  if (!frost || !hero || (move.do !== hero.last && !(frost.how === 'wild' && fight.lastDid?.what === move.do)) || !['strike', 'colour', 'part', 'second', 'guard'].includes(move.do)) return move
  const at = frost.foe.id, hurt = least(standing(fight.heroes)).id, stale = (what: Move['do']) => what === hero.last || (frost.how === 'wild' && fight.lastDid?.what === what)
  const instead: Move[] = [{ do: 'colour', at }, { do: 'strike', at }, { do: 'part', at: hero.part === 'guard' || hero.part === 'support' ? hurt : at }, { do: 'guard', at: lookedAt(fight) ?? hurt }]
  return instead.find(one => !stale(one.do) && can(fight, one)) ?? move
}
const think = ({ glass = true, talk, parts = false, pass = true, guard = true }: Style): Player => fight => {
  const hero = holder(fight)!, all = standing(fight.foes), up = standing(fight.heroes), hurt = least(up), roots = all.filter(foe => foe.plan === 'root'), foes = roots.length > 1 ? [...roots, ...counted(fight)] : seen(fight), boss = roots.length > 1 ? undefined : foes.find(foe => foe.masks)
  if (fight.deal !== null) return { do: fight.noticed ? 'know' : fight.deal === 1 && fight.light.now < 34 ? 'take' : 'refuse' }
  if (fight.asking?.step === 'talk') return { do: 'answer', how: talk === 'read' ? MOODS[foes.find(foe => foe.id === fight.asking!.foe)!.mood] : (['kind', 'cheeky', 'plain'] as const)[fight.rolls % 3]! }
  if (fight.asking) return { do: 'thanks', pick: 'light' }
  if (fight.offer) return talk && can(fight, { do: 'ask', at: foes[0]!.id }) ? { do: 'ask', at: foes[0]!.id } : { do: 'bloom' }
  const first = boss ?? least(foes)
  // What you can't see, the lantern shows, for nothing. And a colour that's been bought comes back.
  const dark = unsure(fight)
  if ((dark.which || (dark.aim && hero.part === 'guard')) && can(fight, { do: 'draw' })) return { do: 'draw' }
  if (fight.locked.includes(hero.id) && fight.light.now > 30 && can(fight, { do: 'buy', at: hero.id })) return { do: 'buy', at: hero.id }
  if (canDuo(hero) && !first.wary) return { do: 'duo', at: first.id }
  const out = fight.heroes.find(one => one.health <= 0)
  if (out && fight.light.now > 24 && can(fight, { do: 'rekindle', at: out.id })) return { do: 'rekindle', at: out.id }
  const prey = foes.filter(foe => wouldDazzle(fight, hero, foe)), target = prey.find(foe => foe.swinging) ?? prey[0]
  if (target && can(fight, { do: 'colour', at: target.id })) return { do: parts && hero.part === 'striker' && hero.breath > 14 && can(fight, { do: 'part', at: target.id }) ? 'part' : 'colour', at: target.id }
  if (pass && fight.again && helpers(fight).length) return { do: 'pass', at: helpers(fight)[0]!.id }
  const sold = fight.locked.includes(hero.id)
  const pane = glass && !sold && hero.breath >= costOf(fight, 'colour') && !fight.tint && !fight.wash ? fight.panes.find(one => cutOf(one) !== 'ward' && foes.some(foe => !foe.wary && !foe.dazzled && OPPOSITE[foe.element] === elementOf(one)) && can(fight, { do: 'shine', pane: one })) : undefined
  if (pane) return { do: 'shine', pane }
  const opening = parts && foes.find(foe => foe.trouble && !foe.wary && !foe.dazzled && (TROUBLES[foe.trouble].opens === hero.style || TROUBLES[foe.trouble].opens === 'any'))
  if (opening) return { do: !sold && hero.breath >= costOf(fight, 'colour') + 4 && opening.element !== colourNow(fight, hero) ? 'colour' : 'strike', at: opening.id }
  if (guard && hero.part === 'guard') { const at = (unsure(fight).aim ? undefined : lookedAt(fight)) ?? hurt.id; if (can(fight, { do: 'part', at })) return { do: 'part', at } }
  if (hero.part === 'support' && hurt.health < hurt.most.health * 0.55 && can(fight, { do: 'part', at: hurt.id })) return { do: 'part', at: hurt.id }
  const useful = parts && helpful(fight, hero, first)
  if (useful) return useful
  return !sold && hero.breath > 4 + costOf(fight, 'colour') && first.element !== colourNow(fight, hero) ? { do: 'colour', at: first.id } : { do: 'strike', at: first.id }
}
/** The foes as they look: when two of her aren't real, any of the three could be. */
function seen(fight: Fight): Foe[] {
  const up = standing(fight.foes)
  if (!unsure(fight).which) return counted(fight)
  const faces = up.filter(foe => foe.masks || foe.plan === 'double'), one = faces[(fight.round * 7 + fight.rolls) % faces.length]!
  return [one, ...up.filter(foe => !faces.includes(foe))]
}
/** Whoever's about to take the most: the screen shows who each foe is looking at. */
function lookedAt(fight: Fight): string | undefined {
  const due = new Map<string, number>()
  for (const foe of standing(fight.foes)) if (!foe.dazzled && (foe.plan !== 'swing' || foe.swinging)) due.set(foe.aim, (due.get(foe.aim) ?? 0) + foe.power)
  return [...due].sort((a, b) => b[1] - a[1])[0]?.[0]
}
/** What her part is for, when there's nothing to knock down. */
function helpful(fight: Fight, hero: Hero, first: Foe): Move | null {
  const spare = (how: Skill) => hero.breath >= costOf(fight, how) + 6, up = standing(fight.heroes), foes = standing(fight.foes)
  const move = (how: Skill, at: string): Move | null => (spare(how) && can(fight, { do: how, at }) ? { do: how, at } : null)
  switch (hero.part) {
    case 'striker': { const down = foes.find(foe => foe.dazzled); return (down && move('second', down.id)) ?? (first.element !== colourNow(fight, hero) ? move('part', first.id) : null) }
    case 'trickster': { const opens = TROUBLES[troubleOf(colourNow(fight, hero))].opens; return !first.trouble && !first.wary && up.some(one => one !== hero && (opens === 'any' || one.style === opens)) ? move('part', first.id) : null }
    case 'blaster': return first.states[DROP_OF[hero.style]] ? null : move(foes.length > 1 && spare('other') && aimOf(hero, 'second') === 'all' ? 'second' : 'part', first.id)
    case 'support': { const lift = LIFT_OF[hero.style], who = up.filter(one => one.part === 'striker' || one.part === 'blaster').find(one => !one.states[lift]); return who ? move('second', who.id) : null }
    default: return null
  }
}
