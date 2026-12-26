// Five invented Heroines for the tests and the simulations, one for each part, and a way to set a fight up by hand.
import { lineUp, prepare, type Fight, type Foe, type Hero, type HeroSpec, type Order } from '../battle/battle'
import type { BondView } from '../battle/contracts'
import { ELEMENTS, FLOURISHES, OPPOSITE, HABITS, PARTS, STYLES, type Element, type Habit, type Part, type Style } from '../battle/elements'
import { castProblems, fighterOf, type HeroineSheet } from '../battle/sheets'

const sheet = (element: Element, style: Style, part: Part, habit: Habit): HeroineSheet => ({ element, style, part, habit, flourish: FLOURISHES[part][0] })
/** Without their flourishes, so a fight shows the rules everybody shares. */
const plain = (id: string, ...from: Parameters<typeof sheet>): HeroSpec => { const { flourish: _, ...one } = fighterOf(id, sheet(...from)); return one }
export const FIVE: readonly HeroSpec[] = [
  plain('gale', 'gale', 'blade', 'striker', 'held'), plain('storm', 'storm', 'shot', 'trickster', 'weak'), plain('flame', 'flame', 'spell', 'blaster', 'trouble'),
  plain('sun', 'radiance', 'blade', 'guard', 'cover'), plain('frost', 'frost', 'spell', 'support', 'heal'),
]
export const PANES = ['dream', 'tide', 'thorn'] as const

/** Her bond, with this many of her four perks lit. */
export const bond = (heroine: string, lit: number): BondView => {
  const perks = { friend: lit > 0, trusted: lit > 1, dating: lit > 2, trueLove: lit > 3 }
  return { heroine, tier: (['met', 'friend', 'trusted', 'dating', 'true-love'] as const)[lit]!, bar: 100, lights: 4, earned: perks, perks, ties: [] }
}
export const order = (encounter: string, more: Partial<Order> = {}): Order => {
  const heroes = more.heroes ?? [...FIVE]
  return { party: heroes.map(one => one.id), bonds: [], encounter, seed: 1, panes: [...PANES], ...more, heroes }
}

/** A fight with everything calm: it's `turn`'s go, nobody else is waiting, and every foe looks at the lantern. */
export function at(turn: string, change: (fight: Fight) => void = () => undefined, given: Order = order('five')): Fight {
  const fight = structuredClone(prepare(given))
  Object.assign(fight, { turn, marked: turn, chain: { count: 0, held: [turn] }, again: false, offer: false, line: [], events: [], light: { now: 60, most: fight.light.most } })
  for (const one of fight.foes) Object.assign(one, { health: one.most, dazzled: false, wary: false, startled: false, swinging: false, aim: 'lantern', bolt: true, trouble: null, by: null, states: {} } satisfies Partial<Foe>)
  for (const one of fight.heroes) Object.assign(one, { health: one.most.health, breath: one.most.breath, dazzled: false, guards: [], answers: 0, once: [], states: {} } satisfies Partial<Hero>)
  change(fight)
  return fight
}
/** The five with one of them changed. */
export const withOne = (id: string, change: Partial<HeroSpec>): HeroSpec[] => FIVE.map(one => (one.id === id ? { ...one, ...change } : one))
export const one = (fight: Fight, id: string): Hero => fight.heroes.find(hero => hero.id === id)!
export const foe = (fight: Fight, id: string): Foe => fight.foes.find(foe => foe.id === id)!
export const said = (fight: Fight) => fight.events.map(event => event.is)
export const hits = (fight: Fight) => fight.events.filter((event): event is Extract<Fight['events'][number], { is: 'hit' }> => event.is === 'hit')
export const everyone = (given: Order) => lineUp(given).heroes

/** Seeded, so every run prints the same table. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
export const shuffled = <T,>(random: () => number, list: readonly T[]): T[] => list.map(one => [random(), one] as const).sort((a, b) => a[0] - b[0]).map(([, one]) => one)

/** Three panes nobody in these five covers, with what these foes are weak to first. The Herald on the streets is Storm. */
export const panesFor = (heroes: readonly HeroSpec[], against: readonly Element[] = ['storm']): Element[] => {
  const wanted = against.map(element => OPPOSITE[element])
  return ELEMENTS.filter(element => !heroes.some(one => one.element === element)).sort((a, b) => Number(wanted.includes(b)) - Number(wanted.includes(a))).slice(0, 3)
}
/** A made-up cast of 200 in forty teams, shaped like the real one: five elements and all five parts in each team. */
export function cast(seed = 1): { sheets: Record<string, HeroineSheet>; teams: string[][] } {
  const random = seeded(seed), sheets: Record<string, HeroineSheet> = {}, teams: string[][] = [], taken = new Set<string>()
  for (let team = 0; team < 40; team++) {
    const elements = shuffled(random, ELEMENTS)
    teams.push(PARTS.map((part, seat) => {
      const id = `h${team * 5 + seat}`, element = elements[seat]!, flourish = shuffled(random, FLOURISHES[part]), styles = shuffled(random, STYLES)
      const [style, own] = styles.flatMap(style => flourish.map(one => [style, one] as const)).find(([style, one]) => !taken.has([element, style, one].join()))!
      taken.add([element, style, own].join())
      sheets[id] = { element, style, part, habit: HABITS[Math.floor(random() * HABITS.length)]!, flourish: own }
      return id
    }))
  }
  const wrong = castProblems(sheets, teams)
  if (wrong.length) throw new Error(wrong.join('\n'))
  return { sheets, teams }
}
