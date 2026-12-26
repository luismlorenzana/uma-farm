// One new idea a fight, and never a lesson (docs/rpg/definition.md, HR32). A button is there from the first time it's useful, and
// then always. What an idea is gets said once, by whoever it helps, and the save remembers.
import * as rpg from '@farm/rules/battle'
import type { Idea } from './words'

/** What she can be asked to do, by its button. `lantern` is its one act a round, and `ask` is talking to one of them. */
export type Button = 'strike' | rpg.Skill | 'duo' | 'guard' | 'lantern' | 'ask'
/** Full Blooms before a lost thing speaks up. */
const BLOOMS = 3

/** The buttons there are now. `before` is what had been met when this fight began, and `met` what has been by now: a skill comes a
 * fight after the one before it, and anything that could save them comes as it's needed. */
export function buttons(fight: rpg.Fight, before: readonly string[], met: readonly string[], blooms: number): Set<Button> {
  const on = new Set<Button>(['strike', 'colour']), hero = rpg.holder(fight)
  if (hero && rpg.canDuo(hero)) on.add('duo')
  if (fight.gentle) return on
  const skills = rpg.skillsOf(fight), boss = fight.foes.some((foe) => foe.masks), hurt = fight.heroes.some((one) => one.health < one.most.health * 0.55 || one.dazzled)
  if (met.includes('guard') || boss || hurt || fight.foes.some((foe) => foe.health > 0 && foe.swinging)) on.add('guard')
  if (met.includes('lantern') || boss || before.includes('pass') || rpg.missing(fight) !== undefined || fight.heroes.some((one) => one.health <= 0)) on.add('lantern')
  // Passing the light is the first thing a team learns. What each of them is for comes after it, then the bigger version.
  if (met.includes('part') || boss || before.includes('pass')) on.add('part')
  if (met.includes('second') || before.includes('part')) on.add('second')
  if (skills.includes('other') && (met.includes('other') || before.includes('second'))) on.add('other')
  if (rpg.canAsk(fight) && (met.includes('ask') || blooms >= BLOOMS)) on.add('ask')
  return on
}

/** What's worth saying now that it's her turn to choose, and who says it. The first that hasn't been said is. */
export function worthSaying(fight: rpg.Fight): { idea: Idea; by: string }[] {
  const hero = rpg.holder(fight), out: { idea: Idea; by: string }[] = []
  if (!hero || fight.deal !== null || fight.asking || fight.gentle) return out
  const friend = fight.again ? rpg.helpers(fight)[0] : undefined, up = rpg.standing(fight.foes), other = rpg.standing(fight.heroes).find((one) => one !== hero) ?? hero
  if (fight.offer) out.push({ idea: 'bloom', by: other.id })
  else if (friend) out.push({ idea: 'pass', by: friend.id })
  else if (rpg.missing(fight) !== undefined && !fight.tint && !fight.lantern.used) out.push({ idea: 'glass', by: hero.id })
  if (rpg.canDuo(hero)) out.push({ idea: 'duo', by: hero.id })
  else if (rpg.inFullColour(hero)) out.push({ idea: 'ring', by: hero.id })
  if (up.filter((foe) => foe.swinging && !foe.dazzled).length > 1) out.push({ idea: 'guard', by: (fight.heroes.find((one) => one.part === 'guard' && one.health > 0) ?? hero).id })
  if (up.some((foe) => foe.trouble && !foe.wary && !foe.dazzled && (rpg.TROUBLES[foe.trouble].opens === hero.style || rpg.TROUBLES[foe.trouble].opens === 'any'))) out.push({ idea: 'trouble', by: hero.id })
  return out
}

/** Which coven's rule an event shows at work. */
export function ruleOf(event: rpg.FightEvent): rpg.Element | null {
  switch (event.is) {
    case 'bolt': return 'storm'
    case 'locked': return 'steel'
    case 'tide': return event.low ? 'tide' : null
    case 'faces': return 'dream'
    case 'heat': return event.heat > 1 ? 'flame' : null
    case 'spotlight': return 'radiance'
    case 'frozen': return 'frost'
    case 'gust': return 'gale'
    case 'root': return 'thorn'
    default: return null
  }
}
