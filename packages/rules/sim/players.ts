// Simple players in code, from somebody who only taps Strike to somebody who uses everything. They read what a screen shows and
// nothing else: never the dice, and never what a foe will do before it shows.
import { aimOf, canDuo, colourNow, costOf, helpers, holder, missing, standing, whyNot, wouldDazzle, type Fight, type Foe, type Hero, type Move, type Skill } from '../battle/battle'
import { cutOf, elementOf } from '../battle/glass'
import { DROP_OF, LIFT_OF, MOODS, OPPOSITE, TROUBLES, troubleOf } from '../battle/elements'

export type Player = (fight: Fight) => Move
const least = <T extends { health: number }>(list: readonly T[]): T => [...list].sort((a, b) => a.health - b.health)[0]!
const can = (fight: Fight, move: Move) => whyNot(fight, move) === null

/** Only ever strikes. */
export const strikes: Player = fight => (fight.deal !== null ? { do: 'refuse' } : fight.offer ? { do: 'hold' } : { do: 'strike', at: standing(fight.foes)[0]!.id })

/** Hits the weaknesses her own colour holds, and nothing else. `glass` shines panes, `cover` stands in front of the lantern. */
export const colours = ({ glass = false, cover = false } = {}): Player => fight => {
  const hero = holder(fight)!, able = hero.breath >= costOf(fight, 'colour'), open = standing(fight.foes).filter(foe => wouldDazzle(fight, hero, foe)), weakest = least(standing(fight.foes))
  if (fight.deal !== null) return { do: 'refuse' }
  if (fight.offer) return { do: 'bloom' }
  if (able && open.length) return { do: 'colour', at: (open.find(foe => foe.swinging) ?? open[0]!).id }
  if (fight.again && helpers(fight).length && (glass || cover)) return { do: 'pass', at: helpers(fight)[0]!.id }
  const pane = missing(fight)
  if (glass && able && pane && !fight.tint && !fight.wash && can(fight, { do: 'shine', pane })) return { do: 'shine', pane }
  if (cover && hero.part === 'guard' && standing(fight.foes).some(foe => foe.swinging)) return { do: 'guard', at: 'lantern' }
  return able && hero.breath > 12 ? { do: 'colour', at: weakest.id } : { do: 'strike', at: weakest.id }
}

interface Style { glass?: boolean; talk?: 'guess' | 'read'; parts?: boolean }
/** Thinks: rescues, passes, shines, covers whoever's hurt, heals, and keeps her Breath for what counts. With `parts`, everybody
 * also uses what her part does: troubles that a friend can open, drops, lifts and the heavy hit. */
export const careful = ({ glass = true, talk, parts = false }: Style = {}): Player => fight => {
  const hero = holder(fight)!, foes = standing(fight.foes), up = standing(fight.heroes), hurt = least(up), boss = foes[0]!.masks ? foes[0]! : undefined
  if (fight.deal !== null) return { do: fight.noticed ? 'know' : fight.deal === 1 && fight.light.now < 34 ? 'take' : 'refuse' }
  if (fight.asking?.step === 'talk') return { do: 'answer', how: talk === 'read' ? MOODS[foes.find(foe => foe.id === fight.asking!.foe)!.mood] : (['kind', 'cheeky', 'plain'] as const)[fight.rolls % 3]! }
  if (fight.asking) return { do: 'thanks', pick: 'light' }
  if (fight.offer) return talk && can(fight, { do: 'ask', at: foes[0]!.id }) ? { do: 'ask', at: foes[0]!.id } : { do: 'bloom' }
  const first = boss ?? least(foes)
  if (canDuo(hero) && !first.wary) return { do: 'duo', at: first.id }
  const out = fight.heroes.find(one => one.health <= 0)
  if (out && fight.light.now > 24 && can(fight, { do: 'rekindle', at: out.id })) return { do: 'rekindle', at: out.id }
  const prey = foes.filter(foe => wouldDazzle(fight, hero, foe)), target = prey.find(foe => foe.swinging) ?? prey[0]
  if (target && can(fight, { do: 'colour', at: target.id })) return { do: parts && hero.part === 'striker' && hero.breath > 14 && can(fight, { do: 'part', at: target.id }) ? 'part' : 'colour', at: target.id }
  if (fight.again && helpers(fight).length) return { do: 'pass', at: helpers(fight)[0]!.id }
  const pane = glass && hero.breath >= costOf(fight, 'colour') && !fight.tint && !fight.wash ? fight.panes.find(one => cutOf(one) !== 'ward' && foes.some(foe => !foe.wary && !foe.dazzled && OPPOSITE[foe.element] === elementOf(one)) && can(fight, { do: 'shine', pane: one })) : undefined
  if (pane) return { do: 'shine', pane }
  const opening = parts && foes.find(foe => foe.trouble && !foe.wary && !foe.dazzled && (TROUBLES[foe.trouble].opens === hero.style || TROUBLES[foe.trouble].opens === 'any'))
  if (opening) return { do: hero.breath >= costOf(fight, 'colour') + 4 && opening.element !== colourNow(fight, hero) ? 'colour' : 'strike', at: opening.id }
  if (hero.part === 'guard') { const at = lookedAt(fight) ?? hurt.id; if (can(fight, { do: 'part', at })) return { do: 'part', at } }
  if (hero.part === 'support' && hurt.health < hurt.most.health * 0.55 && can(fight, { do: 'part', at: hurt.id })) return { do: 'part', at: hurt.id }
  const useful = parts && helpful(fight, hero, first)
  if (useful) return useful
  return hero.breath > 4 + costOf(fight, 'colour') && first.element !== colourNow(fight, hero) ? { do: 'colour', at: first.id } : { do: 'strike', at: first.id }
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
