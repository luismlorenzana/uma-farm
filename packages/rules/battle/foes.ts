// What a foe does with her move: who she looks at, how she hits, and who stands in the way.
import { afterMove, heatOf, heatUp, isHers, under } from './covens'
import { fits, flair, hitting, pick, put, roll, spend, standing, taking, tick, type Fight, type Foe, type Hero } from './fight'
import { fell, fill, gutter, land } from './hits'
import { KIND_HABITS as HABITS, LEADS, NUMBERS as N, PLANS } from './numbers'

const F = N.flourish

/** Who she'll go for next: the lantern, the Heroine her colour hurts most, or anybody. Never `not`, if she has a choice. */
export function look(fight: Fight, foe: Foe, not?: string): string {
  if (fight.spot && foe.masks && standing(fight.heroes).some(hero => hero.id === fight.spot)) return fight.spot
  if (foe.plan === 'swing' || foe.swinging) return 'lantern'
  // A kind that keeps on at one of them: whoever it's called, or whoever's at the head.
  const fixed = foe.habit === 'calls' ? foe.called : foe.habit === 'leader' ? fight.marked : null
  if (fixed && fixed !== not && standing(fight.heroes).some(hero => hero.id === fixed)) return fixed
  if (roll(fight) < foe.greed) return 'lantern'
  const all = standing(fight.heroes).filter(hero => hero.id !== not), seen = all.filter(hero => hero.flourish !== 'unseen'), up = seen.length ? seen : all, prey = up.find(hero => fits(foe.element, hero))
  return prey && !fight.gentle && roll(fight) < 0.5 ? prey.id : up.length ? pick(fight, up).id : 'lantern'
}

export function act(fight: Fight, foe: Foe): void {
  if (isHers(foe)) { foe.dazzled = false; return }
  foe.startled = false; foe.spotted = null; foe.covers = null
  if (foe.dazzled) { foe.dazzled = false; foe.wary = true; if (foe.habit === 'rhythm') foe.moves = 0; fight.events.push({ is: 'rise', who: foe.id }); return }
  if (foe.wary) { foe.wary = false; fight.events.push({ is: 'open', who: foe.id }) }
  if (foe.trouble === 'dozing') { foe.trouble = foe.by = null; fight.events.push({ is: 'doze', who: foe.id }); return }
  const hurt = (foe.trouble === 'cracked' ? N.crack : 0) + (foe.stung && Object.keys(foe.states).length ? F.stings : 0)
  if (hurt) {
    foe.health = Math.max(0, foe.health - hurt); fight.events.push({ is: 'crack', who: foe.id, amount: hurt, left: foe.health })
    if (!foe.health) { fell(fight, foe); return }
  }
  if (foe.trouble === 'blinded' && foe.plan !== 'swing') foe.aim = pick(fight, ['lantern', ...standing(fight.heroes).map(hero => hero.id)])
  const others = standing(fight.foes).filter(one => one !== foe && !isHers(one)), hurtOne = others.filter(one => one.health < one.most).sort((a, b) => a.health / a.most - b.health / b.most)[0], mask = foe.masks?.[foe.mask]
  foe.moves++
  // A kind that waits for a gap is always looking past whoever's in front. One that calls picks one of them, and keeps on.
  if (foe.habit === 'gap') foe.sly = true
  if (foe.habit === 'calls' && !foe.called && foe.aim !== 'lantern' && foe.plan === 'nip') { foe.called = foe.aim; fight.events.push({ is: 'called', who: foe.id, at: foe.aim }) }
  const heavy = foe.twist === 'heavy' && (foe.swinging || foe.moves % LEADS.twists.heavy.every === 0)
  if (foe.plan === 'mend' && hurtOne) {
    const amount = Math.min(PLANS.mend, hurtOne.most - hurtOne.health); hurtOne.health += amount; fight.events.push({ is: 'mended', who: hurtOne.id, amount, left: hurtOne.health })
  } else if (foe.plan === 'shelter' && others.length) {
    foe.covers = [...others].sort((a, b) => a.health - b.health)[0]!.id; fight.events.push({ is: 'shelter', who: foe.id, whom: foe.covers })
  } else if (foe.plan === 'swing' || heavy) {
    if (heavy) foe.aim = 'lantern'
    foe.swinging = !foe.swinging
    if (foe.swinging) fight.events.push({ is: 'swing', by: foe.id })
    else { fight.tally.blows++; reach(fight, foe, 'blow') }
  } else if (mask?.rule === 'storm' && foe.bolt && under(fight, 'storm')?.foe === foe) {
    // Lightning for whoever last held the light. Behind her last mask it's wild, and finds somebody else too.
    const first = standing(fight.heroes).find(hero => hero.id === fight.marked) ?? pick(fight, standing(fight.heroes)), friends = standing(fight.heroes).filter(hero => hero !== first)
    for (const at of mask.how === 'wild' && friends.length ? [first, pick(fight, friends)] : [first]) if (at.health > 0 && foe.health > 0) { foe.aim = at.id; reach(fight, foe, 'bolt') }
  } else {
    pastGuard(fight, foe)
    const was = foe.aim, floored = reach(fight, foe, 'nip')
    // One that swings round a group catches somebody else too.
    if (foe.habit === 'spreads' && foe.health > 0 && fight.light.now > 0) { const other = standing(fight.heroes).find(hero => hero.id !== was); if (other) { foe.aim = other.id; reach(fight, foe, 'nip') } }
    if (floored && fight.light.now > 0 && standing(fight.heroes).length && foe.health > 0) {
      // She knocked somebody down through her weakness, so she goes again too, for somebody else.
      fight.events.push({ is: 'foe-again', who: foe.id }); foe.aim = look(fight, foe, was); reach(fight, foe, 'nip')
    }
  }
  if (foe.health > 0) habitAfter(fight, foe)
  if (mask?.rule === 'storm') foe.bolt = !foe.bolt
  if (foe.health > 0) { heatUp(fight, foe); afterMove(fight, foe) }
  if (foe.trouble && --foe.troubled <= 0) foe.trouble = foe.by = null
  tick(foe); if (!Object.keys(foe.states).length) foe.stung = false
  foe.aim = look(fight, foe)
}

/** What a kind's habit does once it's moved (docs/foes.md, "The kinds"): it hands its turn on, or it takes some Light. */
function habitAfter(fight: Fight, foe: Foe): void {
  if (foe.habit === 'handoff') {
    const others = standing(fight.foes).filter(one => one !== foe && !isHers(one)), next = fight.line.map(id => others.find(one => one.id === id)).find(one => one) ?? others[0]
    if (next) put(fight, foe.id, next, 'swift', 1)
  }
  if (foe.habit === 'drain' && fight.light.now > 0) {
    const amount = Math.min(HABITS.drain, fight.light.now)
    fight.light.now -= amount; fight.events.push({ is: 'drain', by: foe.id, amount, left: fight.light.now })
  }
}
/** Once, behind her own face, a sly one looks past whoever's in front, at somebody nobody's covering. */
function pastGuard(fight: Fight, foe: Foe): void {
  const up = standing(fight.heroes), covered = (id: string) => up.some(hero => hero.guards.includes(id))
  if (!foe.sly || !covered(foe.aim)) return
  const open = ['lantern', ...up.map(hero => hero.id)].filter(id => !covered(id))
  if (!open.length) return
  foe.sly = false; foe.aim = pick(fight, open); fight.events.push({ is: 'sly', who: foe.id, at: foe.aim })
}
/** One attack: whoever stands in front takes half. True when it knocked a Heroine down. */
function reach(fight: Fight, foe: Foe, is: 'nip' | 'blow' | 'bolt'): boolean {
  if (fight.ward === foe.element) { fight.ward = null; fight.events.push({ is: 'ward', by: foe.id, element: foe.element }); return false }
  // One of her that isn't her, or a lantern nobody can find.
  const decoy = fight.heroes.find(hero => hero.id === foe.aim && hero.double && hero.health > 0)
  if (decoy || (foe.aim === 'lantern' && fight.unlit)) { if (decoy) decoy.double = false; fight.events.push({ is: 'nobody', by: foe.id, at: foe.aim }); return false }
  const up = standing(fight.heroes), from = foe.trouble && fight.heroes.find(hero => hero.id === foe.by)
  const power = (is === 'bolt' ? foe.masks![foe.mask]!.bolt : foe.power) * hitting(foe) * (1 + heatOf(foe)) * (foe.plan === 'sap' ? PLANS.sap.hit : 1) * (is === 'blow' && foe.twist === 'heavy' ? LEADS.twists.heavy.hit : 1) * (fight.spot && fight.spot === foe.aim && under(fight, 'radiance')?.foe === foe ? LEADS.radiance.foe : 1) * (from && flair(fight, from, 'confuses', foe) ? F.confuses : 1) * (foe.habit === 'rhythm' ? 1 + HABITS.rhythm * Math.min(HABITS.beats, Math.max(0, foe.moves - 1)) : foe.habit === 'spreads' ? HABITS.spreads : 1)
  if (foe.aim !== 'lantern' && !up.some(hero => hero.id === foe.aim)) foe.aim = 'lantern'
  const at = foe.aim, aimed = up.find(one => one.id === at), guard = aimed?.guards.includes(at) ? aimed : up.find(hero => hero.guards.includes(at))
  const tell = (on: string, amount: number, left: number) => fight.events.push(is === 'blow' ? { is, by: foe.id, on, amount, left } : { is, by: foe.id, at, on, amount, left })
  if (!guard && !aimed) {
    const wall = up.find(hero => hero.guards.length && hero.flourish === 'rampart')
    if (wall) flair(fight, wall, 'rampart')
    const amount = Math.round(power * (fight.lantern.drawn ? N.drawn : 1) * (wall ? F.rampart : 1))
    fight.light.now = Math.max(0, fight.light.now - amount); tell('lantern', amount, fight.light.now)
    return false
  }
  // Whoever it's called takes it harder, unless somebody's in front of her.
  const called = foe.habit === 'calls' && !!foe.called && at === foe.called
  const weak = !guard && !fight.gentle && fits(foe.element, aimed!), full = Math.round(power * (weak ? N.weakness : 1) * (guard ? 1 : taking(aimed!)) * (called && !guard ? HABITS.calls : 1))
  // Somebody who loves her won't watch her go out: once a fight she takes the blow herself.
  const saver = !guard && full >= aimed!.health + aimed!.shield ? up.find(one => one !== aimed && !one.dazzled && !one.did.save && (one.flourish === 'steps-in' || (one.perks.friend && (one.part === 'guard' || one.part === 'support')))) : undefined
  if (saver) { saver.did.save = true; flair(fight, saver, 'steps-in', aimed); fight.events.push({ is: 'saved', who: at, by: saver.id }); fight.moments.push({ kind: 'saved-her', by: saver.id, whom: at }) }
  const hero = guard ?? saver ?? aimed!, amount = guard || (saver && saver.flourish !== 'steps-in') ? Math.round(power * N.guard * taking(hero)) : saver ? Math.round(power * taking(saver)) : full
  hurt(fight, hero, amount, left => tell(hero.id, amount, left))
  if (foe.plan === 'sap' && hero.health > 0) { const taken = Math.min(hero.breath, PLANS.sap.breath); hero.breath -= taken; fight.events.push({ is: 'sapped', who: hero.id, amount: taken }) }
  if (is === 'bolt' && !guard) fight.tally.bolts++
  if (guard) standsBefore(fight, guard, aimed, foe)
  let floored = false
  // Some kinds leave something on whoever they hit.
  const leaves = foe.habit === 'slows' ? 'slow' : foe.habit === 'bares' ? 'bare' : foe.habit === 'dims' ? 'dim' : null
  if (leaves && hero.health > 0 && (is !== 'blow' || foe.habit === 'bares')) put(fight, foe.id, hero, leaves, HABITS.turns)
  if (!hero.health) { gutter(fight, hero); for (const one of standing(fight.foes)) if (one.aim === hero.id) one.aim = look(fight, one) }
  else if (weak && !saver && !hero.dazzled && !spend(fight, hero, 'footing')) { hero.dazzled = floored = true; hero.guards = []; fight.events.push({ is: 'floored', who: hero.id }) }
  if (guard?.answers && guard.health > 0) { land(fight, guard, foe, guard.answers, 'answer', null); if (foe.health > 0 && !guard.once.includes('exposes') && flair(fight, guard, 'exposes', foe)) { guard.once.push('exposes'); put(fight, guard.id, foe, 'bare', 2) } }
  const left = standing(fight.heroes)
  if (floored && left.length > 1 && left.every(one => one.dazzled)) { fight.light.now = Math.max(0, fight.light.now - N.dark); fight.events.push({ is: 'dark', amount: N.dark, left: fight.light.now }) }
  return floored
}

/** She takes it: what's on top of her health first. Some of them won't go out the first time. */
function hurt(fight: Fight, hero: Hero, amount: number, tell: (left: number) => void): void {
  const soaked = Math.min(hero.shield, amount)
  hero.shield -= soaked
  const left = Math.max(0, hero.health - (amount - soaked))
  const stays = left === 0 && ((fight.light.now > fight.light.most * F.anchored && flair(fight, hero, 'anchored')) || spend(fight, hero, 'clings'))
  hero.health = stays ? 1 : left
  tell(hero.health); fill(fight, hero, 'hurt')
}
/** What standing in front does for whoever's behind her. */
function standsBefore(fight: Fight, guard: Hero, aimed: Hero | undefined, foe: Foe): void {
  fill(fight, guard, 'cover')
  if (aimed && aimed !== guard) {
    if (flair(fight, guard, 'feeds', aimed)) aimed.breath = Math.min(aimed.most.breath, aimed.breath + F.feeds)
    if (flair(fight, guard, 'shelters', aimed)) aimed.health = Math.min(aimed.most.health, aimed.health + F.shelters)
  }
  if (aimed !== guard) fight.moments.push(aimed ? { kind: 'covered', by: guard.id, whom: aimed.id } : { kind: 'covered', by: guard.id, foe: foe.thing })
}
