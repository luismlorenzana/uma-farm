// What a Heroine does to a foe, and everything that follows from it: her weakness, an opening, a friend joining in, a mask
// cracking, somebody going home.
import { DROP_OF, TROUBLES, troubleOf, type Element, type Flourish, type Habit } from './elements'
import { counted, inLight, openness, putOn, unlock } from './covens'
import { cutOf, elementOf } from './glass'
import { fits, flair, has, isOpen, keeps, liftsOf, powerOf, put, roll, spend, standing, taking, together, type Blow, type Fight, type Foe, type Hero } from './fight'
import { HERS, KIND_HABITS as HABITS, LEADS, NUMBERS as N, PLANS } from './numbers'

const F = N.flourish

/** Her Colour fills when she's being herself. Alone in her opening, there's only one thing to learn. */
export function fill(fight: Fight, hero: Hero, habit: Habit): void {
  if (fight.gentle || hero.habit !== habit) return
  hero.ring = Math.min(100, hero.ring + (habit === 'alone' ? 100 : N.ring.step))
}

/** What her own rules add to a hit. Each that counts is said once, as the hit lands. */
function more(fight: Fight, hero: Hero, foe: Foe, how: Blow, reach: number): number {
  let by = how === 'part' && hero.part === 'striker' && fight.chain.count > 0 ? N.striker.passed : 1
  const own = (which: Flourish, when: boolean, times: number) => { if (when && flair(fight, hero, which)) by *= times }
  const out = fight.heroes.length - standing(fight.heroes).length, up = counted(fight).length
  // With a freed woman's pane on her: Flame's heat, or Radiance's light, on every hit she makes this turn.
  const lit = fight.tint && cutOf(fight.tint) === 'hers' ? elementOf(fight.tint) : fight.heat?.who === hero.id ? fight.heat.coven : null
  if (lit === 'flame' || lit === 'radiance') by *= HERS[lit]
  own('avenger', out > 0, 1 + F.avenger * out)
  if (hero.flourish === 'opener' && !hero.once.includes('opener')) { hero.once.push('opener'); own('opener', true, F.opener) }
  own('duel', up === 1 && !fight.gentle, F.duel)
  own('cut-in', foe.swinging, F['cut-in'])
  own('scatters', reach > 1, 1 + F.scatters * up)
  own('longshot', foe.aim === 'lantern' && !foe.dazzled, F.longshot)
  if (has(hero, 'presses') && how === 'part' && Object.keys(foe.states).length) by *= N.petal.presses
  // Last to move this round.
  if (keeps(hero, 'patience') && !fight.line.some(id => fight.heroes.some(one => one.id === id))) by *= N.keepsake.patience
  if (foe.spotted && foe.spotted !== hero.id) { by *= F.spots; foe.spotted = null }
  return by
}

/** Lands one hit. True when it knocked her down, through her weakness or through a trouble this way of fighting opens. `reach`
 * is how many foes this blow lands on. */
export function land(fight: Fight, hero: Hero, foe: Foe, times: number, how: Blow, element: Element | null, reach = 1): boolean {
  const extra = how === 'answer' || how === 'follow' || how === 'through' || how === 'encore'
  // A second arrow for somebody who went with the last mask finds nobody.
  if (!fight.foes.includes(foe)) return false
  // One of her that isn't her: it's gone, and so is the hit.
  if (foe.plan === 'double') { if (foe.health > 0) { foe.health = 0; fight.events.push({ is: 'popped', who: foe.id }) } return false }
  const weak = (element !== null && fits(element, foe)) || (foe.startled && isOpen(foe))
  const opens = foe.trouble && !extra ? TROUBLES[foe.trouble].opens : null, pried = how === 'strike' && has(hero, 'pry')
  const opened = opens !== null && (opens === 'any' || opens === hero.style || pried) && isOpen(foe)
  const own = element === foe.element && !(foe.states.bare && standing(fight.heroes).some(one => one.flourish === 'strips')) ? N.ownColour : 1
  const wall = standing(fight.foes).find(one => one.covers === foe.id && one !== foe && !one.dazzled)
  const base = powerOf(hero) * inLight(fight, hero) * times * (weak ? N.weakness : own) * (1 + N.pass.step * fight.chain.count) * (extra ? 1 : more(fight, hero, foe, how, reach))
  const amount = Math.round(base * (foe.dazzled ? N.dazzledTarget : 1) * taking(foe) * openness(foe) * (wall ? PLANS.shelter : 1) * (1 - N.spread + roll(fight) * N.spread * 2)), firm = (weak || opened) && isOpen(foe) && foe.footing, down = (weak || opened) && isOpen(foe) && !firm
  if (weak && !isOpen(foe)) fight.tally.wasted++
  foe.health = Math.max(0, foe.health - amount); foe.startled = false
  fight.events.push({ is: 'hit', by: hero.id, at: foe.id, how, element, amount, weak, left: foe.health })
  if (foe.dazzled && !extra && flair(fight, hero, 'breathes')) hero.breath = Math.min(hero.most.breath, hero.breath + F.breathes)
  if (!extra && hero.flourish === 'spots') foe.spotted = hero.id
  if (wall) { wall.health = Math.max(0, wall.health - amount); fight.events.push({ is: 'hit', by: hero.id, at: wall.id, how, element, amount, weak: false, left: wall.health }); if (!wall.health) fell(fight, wall) }
  if (firm) { foe.footing = false; fight.events.push({ is: 'footing', who: foe.id }) }
  if (opened) open(fight, hero, foe)
  if (down && foe.health > 0) {
    foe.dazzled = true
    fight.events.push({ is: 'dazzled', who: foe.id, stopped: foe.swinging })
    if (foe.swinging) fight.moments.push({ kind: 'saved-lantern', by: hero.id, foe: foe.thing })
    foe.swinging = false; foe.covers = null
    if (foe.masks?.[foe.mask]?.rule === 'steel') unlock(fight)
    // They come in twos: knock one down, and the other's Bright (docs/foes.md, "The kinds").
    if (foe.habit === 'pairs') for (const other of standing(fight.foes)) if (other !== foe && other.habit === 'pairs') put(fight, foe.id, other, 'bright', HABITS.turns)
  }
  if (down && !extra) {
    fill(fight, hero, 'weak')
    if (keeps(hero, 'lamplight') && fight.light.now < fight.light.most) { fight.light.now = Math.min(fight.light.most, fight.light.now + N.keepsake.lamplight); fight.events.push({ is: 'keepsake', who: hero.id, which: 'lamplight' }) }
    // A friend who's quick to join in adds a hit, once a round.
    const friend = foe.health > 0 && fight.heroes.find(one => one !== hero && one.health > 0 && !one.dazzled && one.perks.friend && !one.did.follow && one.part !== 'guard' && one.part !== 'support')
    if (friend) { friend.did.follow = true; fight.moments.push({ kind: 'followed-up', by: friend.id, whom: hero.id }); land(fight, friend, foe, N.bonds.follow, 'follow', null) }
  }
  if (!extra && foe.health > 0 && fight.chain.count >= F.encore.from && flair(fight, hero, 'encore')) land(fight, hero, foe, F.encore.hit, 'encore', null)
  if (foe.health === 0 && !fight.events.some(event => event.is === 'home' && event.who === foe.id)) { if (!extra) fill(fight, hero, 'finish'); fell(fight, foe) }
  // Sending one home is as good as knocking one down, for her.
  return down || (!extra && foe.health === 0 && !foe.masks && counted(fight).length > 0 && flair(fight, hero, 'finisher'))
}
/** Her way of fighting finds what was stuck to the foe. It's used up, unless one of them knows how to keep it. */
function open(fight: Fight, hero: Hero, foe: Foe): void {
  const trouble = foe.trouble!, from = fight.heroes.find(one => one.id === foe.by)
  fight.events.push({ is: 'opened', who: foe.id, trouble })
  fill(fight, hero, 'open')
  if (flair(fight, hero, 'pickpocket')) fight.light.now = Math.min(fight.light.most, fight.light.now + F.pickpocket)
  if (from && from !== hero && from.health > 0 && flair(fight, from, 'echoes', hero)) from.ring = Math.min(100, from.ring + N.ring.step)
  if (!flair(fight, hero, 'keeps', foe) && !(trouble === 'dozing' && flair(fight, hero, 'lullaby', foe))) foe.trouble = foe.by = null
}

/** Leaves her trouble on a foe, for two of its moves. */
/** Leaves a trouble on a foe. On a Drenched foe it runs off onto whoever's beside her too (HR15: her troubles spread), once a move:
 * what spreads doesn't spread again. */
export function stick(fight: Fight, hero: Hero, foe: Foe, element: Element, spread = true): void {
  const drenched = foe.trouble === 'drenched' && foe.troubled > 0
  foe.trouble = troubleOf(element); foe.by = hero.id
  foe.troubled = 2 + (has(hero, 'deep') ? N.petal.deep : 0) + (flair(fight, hero, 'outlasts', foe) ? F.outlasts : 0)
  fight.events.push({ is: 'trouble', who: foe.id, trouble: foe.trouble })
  if (!spread || !drenched) return
  const at = standing(fight.foes), here = at.indexOf(foe), beside = at[here + 1] ?? at[here - 1]
  if (beside && beside !== foe) stick(fight, hero, beside, element, false)
}
/** Leaves a Blaster's drop on a foe: longer on a passed turn, and by the first side of her petal. */
export function stain(fight: Fight, hero: Hero, foe: Foe, full: boolean): void {
  const drop = DROP_OF[hero.style], turns = N.states.turns + (fight.chain.count > 0 ? 1 : 0) + (has(hero, 'stains') ? N.petal.stains : 0)
  const lift = liftsOf(foe)[0]
  if (lift && flair(fight, hero, 'steals', foe)) { const { [lift]: _, ...rest } = foe.states; foe.states = rest; put(fight, hero.id, hero, lift) }
  put(fight, hero.id, foe, drop, turns)
  if (full && flair(fight, hero, 'overheats', foe)) put(fight, hero.id, foe, drop === 'dim' ? 'bare' : 'dim', turns)
  if (hero.flourish === 'stings') foe.stung = true
}

/** Nothing left. A mask cracks, everybody strikes into the next one, and she makes you an offer; or she goes home. */
export function fell(fight: Fight, foe: Foe): void {
  const next = foe.masks?.[foe.mask + 1]
  if (!next && foe.trouble) {
    // Hers jumps to somebody else, and only hers.
    const heir = standing(fight.foes).find(one => !one.trouble), hers = standing(fight.heroes).find(one => one.id === foe.by)
    if (heir && hers && flair(fight, hers, 'jumps', heir)) { heir.trouble = foe.trouble; heir.by = hers.id; heir.troubled = 2; fight.events.push({ is: 'trouble', who: heir.id, trouble: foe.trouble }) }
  }
  if (!next && foe.masks) { fight.foes = fight.foes.filter(one => !one.id.startsWith(`${foe.id}~`)); fight.locked = []; fight.spot = null; for (const hero of fight.heroes) hero.frozen = false }
  if (!next) { fight.events.push({ is: 'home', who: foe.id }); foe.covers = null; if (foe.masks) fight.moments.push({ kind: 'freed', by: fight.turn ?? fight.heroes[0]!.id, foe: foe.thing }); return }
  const amount = together(fight), stays = standing(fight.heroes).find(one => one.flourish === 'sticks' && Object.keys(foe.states).length)
  if (stays) flair(fight, stays, 'sticks', foe); else foe.states = {}
  Object.assign(foe, { mask: foe.mask + 1, element: next.element, most: next.health, health: next.health - amount, power: next.power, dazzled: false, wary: true, trouble: null, by: null, bolt: true })
  fight.events.push({ is: 'mask', who: foe.id, mask: foe.mask, element: foe.element, amount, left: foe.health })
  if (foe.twist === 'spite') { const who = standing(fight.heroes).find(hero => hero.id === fight.turn); fight.events.push({ is: 'spite', who: foe.id }); if (who) put(fight, foe.id, who, 'dim', LEADS.twists.spite) }
  putOn(fight, foe)
  if (fight.turn) { fight.deal = foe.mask; fight.dealer = foe.id }
}

/** Gives somebody health back. What's over can become a little on top, and whoever's down gets up. */
export function mend(fight: Fight, by: Hero, at: Hero, much: number): void {
  const amount = Math.min(Math.round(much), at.most.health - at.health), over = Math.round(much) - amount
  at.health += amount; at.dazzled = false
  fight.events.push({ is: 'heal', by: by.id, at: at.id, amount, left: at.health })
  if (over > 0 && flair(fight, by, 'overflows', at)) at.shield = Math.min(F.overflows, at.shield + over)
}
/** Everybody standing gets some back at once. */
export function warm(fight: Fight, hero: Hero, amount: number): void {
  for (const one of standing(fight.heroes)) one.health = Math.min(one.most.health, one.health + amount)
  fight.events.push({ is: 'warm', by: hero.id, left: Object.fromEntries(fight.heroes.map(one => [one.id, one.health])) })
}
/** She goes out. Her light can lift the others on its way. */
export function gutter(fight: Fight, hero: Hero): void {
  hero.guards = []; hero.dazzled = false; hero.states = {}; hero.answers = 0
  fight.events.push({ is: 'guttered', who: hero.id }); fight.moments.push({ kind: 'guttered', by: hero.id })
  if (spend(fight, hero, 'farewell')) for (const one of standing(fight.heroes)) put(fight, hero.id, one, 'bright', N.keepsake.farewell)
}
