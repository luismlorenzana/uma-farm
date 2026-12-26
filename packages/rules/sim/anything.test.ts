// Any five, with everything they could have, making any move the rules allow. Nothing breaks, nothing leaves its limits, the
// state before a move is never touched, and the same moves always give the same fight.
import { expect, it } from 'vitest'
import { prepare, skillsOf, standing, step, whyNot, type Fight, type HeroSpec, type Move, type Order } from '../battle/battle'
import { ELEMENTS, KEEPSAKES, TWISTS } from '../battle/elements'
import { RANKS, type Lead } from '../battle/covens'
import { HER_PANES, PANES } from '../battle/glass'
import { fighterOf } from '../battle/sheets'
import { bond, cast, seeded, shuffled } from './five'

const { sheets, teams } = cast(7)
function given(seed: number): Order {
  const random = seeded(seed), team = teams[seed % teams.length]!, coin = () => (random() < 0.5 ? 0 : 1) as 0 | 1, charms = shuffled(random, KEEPSAKES)
  const heroes: HeroSpec[] = team.map((id, i) => fighterOf(id, sheets[id]!, { petals: Array.from({ length: Math.floor(random() * 6) }, coin), keepsakes: charms.slice(i * 2, i * 2 + 2) }))
  // Every third fight is against one of the ninety, and some of those bring two more.
  const lead = (n: number): Lead => ({ slot: `slot-${n}`, coven: shuffled(random, ELEMENTS)[0]!, rank: RANKS[Math.floor(random() * 3)]!, twist: shuffled(random, TWISTS)[0]!, other: shuffled(random, ELEMENTS)[0]!, ...(n && { back: true }) })
  const leads = seed % 3 ? [] : random() < 0.3 ? [lead(0), lead(1), lead(2)] : [lead(0)]
  const encounter = (['five', 'masks', 'chain', 'quick', 'glass', 'hunt'] as const)[seed % 6]!, rank = 1 + Math.floor(random() * 50)
  return {
    party: team, heroes, encounter, seed, bonds: team.map(id => bond(id, Math.floor(random() * 5))), panes: shuffled(random, [...PANES, ...HER_PANES]).slice(0, 6), rank, depth: Math.max(1, Math.min(50, rank + Math.floor(random() * 17) - 8)),
    noticed: random() < 0.5, leads, difficulty: (['stroll', 'normal', 'hard'] as const)[seed % 3]!, ...(random() < 0.3 && { start: random() < 0.5 ? 'flash' : 'caught' }),
  }
}
/** Every move there is right now, by asking the rules. */
function allowed(fight: Fight): Move[] {
  const at = [...fight.heroes.map(one => one.id), ...fight.foes.map(one => one.id), 'lantern']
  const moves: Move[] = [
    ...(['strike', ...skillsOf(fight), 'duo', 'guard', 'pass', 'rekindle', 'ask', 'buy'] as const).flatMap(what => at.map(who => ({ do: what, at: who }) as Move)), ...fight.panes.map(pane => ({ do: 'shine', pane }) as Move),
    ...(['draw', 'bloom', 'hold', 'take', 'refuse', 'know'] as const).map(what => ({ do: what })), ...(['kind', 'cheeky', 'plain'] as const).map(how => ({ do: 'answer', how }) as Move), { do: 'thanks', pick: 'glass' }, { do: 'thanks', pick: 'light' },
  ]
  return moves.filter(move => whyNot(fight, move) === null)
}

it('holds for 900 fights nobody would ever play', () => {
  let ended = 0
  for (let seed = 1; seed <= 900; seed++) {
    const start = given(seed), random = seeded(seed * 31), moves: Move[] = []
    let fight = prepare(start)
    while (!fight.over && moves.length < 500) {
      const can = allowed(fight), what = `seed ${seed}, move ${moves.length}`
      expect(can.length, what).toBeGreaterThan(0)
      const move = can[Math.floor(random() * can.length)]!, before = JSON.stringify(fight), next = step(fight, move)
      expect(JSON.stringify(fight), what).toBe(before)
      moves.push(move); fight = next
      expect(fight.light.now >= 0 && fight.light.now <= fight.light.most, what).toBe(true)
      for (const one of [...fight.heroes.map(hero => ({ ...hero, top: hero.most.health })), ...fight.foes.map(foe => ({ ...foe, top: foe.most }))]) {
        expect(Number.isInteger(one.health) && one.health >= 0 && one.health <= one.top, `${what}: ${one.id} has ${one.health} of ${one.top}`).toBe(true)
        expect(Object.values(one.states).every(left => left > 0), what).toBe(true)
        expect(!(one.states.bright && one.states.dim) && !(one.states.swift && one.states.slow) && !(one.states.veiled && one.states.bare), what).toBe(true)
      }
      for (const hero of fight.heroes) expect(hero.breath >= 0 && hero.breath <= hero.most.breath && hero.ring >= 0 && hero.ring <= 100, `${what}: ${hero.id}`).toBe(true)
      if (!fight.over) expect(standing(fight.heroes).some(one => one.id === fight.turn), what).toBe(true)
    }
    if (fight.over) ended++
    if (seed % 10 === 0) expect(moves.reduce(step, prepare(JSON.parse(JSON.stringify(start)) as Order)), `seed ${seed} replays`).toEqual(JSON.parse(JSON.stringify(fight)))
  }
  expect(ended).toBeGreaterThan(885)
}, 120_000)
