// The picture catches up with the rules one event at a time. When every event of a step has landed, what's on the screen has to be
// what the rules say, or somebody's health would jump as her turn begins.
import * as rpg from '@farm/rules/battle'
import { describe, expect, it } from 'vitest'
import { cast, seeded } from '../../../../packages/rules/sim/five'
import { careful, type Player } from '../../../../packages/rules/sim/players'
import { reflect } from './reflect'

/** What the screen shows of a fight, for everybody still in it. A lift or a drop that has run out goes without an event, as her next
 * turn begins, so those may still be there: `kept` is the rules' own fight. */
function shown(fight: rpg.Fight, kept: rpg.Fight = fight) {
  const left = (id: string, states: rpg.States) => Object.keys(states).filter((state) => state in (kept.heroes.find((one) => one.id === id)?.states ?? {})).sort()
  return {
    round: fight.round, light: fight.light.now, panes: fight.panes, locked: [...fight.locked].sort(), spot: fight.spot, ebb: fight.ebb, over: fight.over !== null,
    heroes: Object.fromEntries(fight.heroes.map((one) => [one.id, { health: one.health, dazzled: one.dazzled, frozen: one.frozen, states: left(one.id, one.states) }])),
    foes: Object.fromEntries(rpg.standing(fight.foes).map((one) => [one.id, { health: one.health, dazzled: one.dazzled, wary: one.wary, swinging: one.swinging, element: one.element, mask: one.mask, heat: one.heat }])),
  }
}
const { sheets, teams } = cast(4), heroes = teams.slice(0, 20).map((team, i) => team.map((id) => rpg.fighterOf(id, sheets[id]!, { petals: [0, 1, 0, 1, 0].slice(0, i % 6) as rpg.Petals, keepsakes: rpg.KEEPSAKES.slice(i % 10, i % 10 + 2) })))
/** Whatever's allowed, by chance, half the time. Somebody who thinks, the rest of it. */
const wanders = (random: () => number): Player => (fight) => {
  if (random() < 0.5) return careful({ parts: true, talk: 'guess' })(fight)
  const foes = rpg.standing(fight.foes), all: rpg.Move[] = [...fight.panes.map((pane): rpg.Move => ({ do: 'shine', pane })), { do: 'draw' }, { do: 'hold' }, { do: 'bloom' }, { do: 'take' }, { do: 'refuse' }, ...(['colour', 'part', 'second', 'other', 'strike', 'duo', 'ask'] as const).flatMap((how) => foes.map((foe): rpg.Move => ({ do: how, at: foe.id }))), ...(['guard', 'pass', 'part', 'second', 'rekindle', 'buy'] as const).flatMap((how) => fight.heroes.map((one): rpg.Move => ({ do: how, at: one.id })))]
  const can = all.filter((move) => rpg.whyNot(fight, move) === null)
  return can[Math.floor(random() * can.length)] ?? careful()(fight)
}

describe('the picture', () => {
  // Each region's street fights, with its own kinds of lost thing (docs/foes.md, "The kinds").
  const regions = rpg.REGION_IDS.flatMap((region): [string, Partial<rpg.Order>][] => (['chain', 'glass'] as const).map((id) => [`${region} ${id}`, { encounter: id, region }]))
  const fights: [string, Partial<rpg.Order>][] = [['five', {}], ['chain', {}], ['hunt', {}], ...regions, ...rpg.ELEMENTS.flatMap((coven): [string, Partial<rpg.Order>][] => (['lieutenant', 'herald'] as const).map((rank, i) => [`${coven} ${rank}`, { leads: [{ slot: 'x', coven, rank, twist: rpg.TWISTS[(rpg.ELEMENTS.indexOf(coven) + i) % rpg.TWISTS.length]! }] }]))]
  it.each(fights)('ends each step where the rules do: %s', (name, more) => {
    const seen = new Set<string>()
    for (let run = 0; run < 14; run++) {
      const five = heroes[run % heroes.length]!, random = seeded(run + 1), player = wanders(random), panes = rpg.PANES.filter((_, i) => (i + run) % 9 === 0)
      const bonds = five.map((one, i): rpg.BondView => { const lit = (i + run) % 5, perks = { friend: lit > 0, trusted: lit > 1, dating: lit > 2, trueLove: lit > 3 }; return { heroine: one.id, tier: 'friend', bar: 100, lights: 4, earned: perks, perks, ties: [] } })
      const order: rpg.Order = { party: five.map((one) => one.id), bonds, encounter: name, seed: run + 1, heroes: five, panes, rank: 10, ...more }
      let before = rpg.lineUp(order), now = rpg.prepare(order)
      for (let n = 0; n < 60; n++) {
        let view = before
        for (const event of now.events) { view = reflect(view, event, now); seen.add(event.is) }
        const got = shown({ ...view, over: now.over }, now), want = shown(now)
        expect(got, `${name}, try ${run + 1}, step ${n}: ${now.events.map((event) => event.is).join(' ')}`).toEqual(want)
        if (now.over) break
        before = now; now = rpg.step(now, player(now))
      }
    }
    expect(seen.size).toBeGreaterThan(8)
  })
})
