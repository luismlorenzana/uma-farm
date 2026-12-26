import { describe, expect, it } from 'vitest'
import { nextUp, prepare, result, step, whatHappened, wouldDazzle, type Fight, type Move, type Order } from './battle'
import { ELEMENTS, OPPOSITE, type Element } from './elements'
import { applyRpg, startRpg } from './module'
import { NUMBERS } from './numbers'

const order = (seed = 1, element: Element = 'gale', difficulty?: Order['difficulty']): Order => ({
  party: ['reed'], bonds: [], encounter: 'first', seed, heroes: [{ id: 'reed', element, style: 'blade', part: 'striker', habit: 'held', ...NUMBERS.hero }], ...(difficulty && { difficulty }),
})
type Player = (fight: Fight, random: () => number) => Move
const lcg = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
const up = (fight: Fight) => fight.foes.filter(foe => foe.health > 0)
const any = <T,>(list: T[], random: () => number) => list[Math.floor(random() * list.length)]!
const colour = (fight: Fight, at: string): Move => ({ do: fight.heroes[0]!.breath >= NUMBERS.cost.colour ? 'colour' : 'strike', at })
const PLAYERS = {
  strikes: fight => ({ do: 'strike', at: up(fight)[0]!.id }),
  taps: (fight, random) => random() < 0.5 ? colour(fight, any(up(fight), random).id) : { do: 'strike', at: any(up(fight), random).id },
  nearest: fight => colour(fight, up(fight)[0]!.id),
  spreads: fight => {
    const open = up(fight).filter(foe => wouldDazzle(fight, fight.heroes[0]!, foe))
    return colour(fight, (open.find(foe => foe.plan === 'swing') ?? open[0] ?? up(fight)[0]!).id)
  },
} satisfies Record<string, Player>

function play(player: Player, start: Order) {
  const random = lcg(start.seed), moves: Move[] = []
  let fight = prepare(start)
  while (!fight.over && moves.length < 60) { const move = player(fight, random); moves.push(move); fight = step(fight, move) }
  return { fight, moves }
}
const rate = (player: Player, difficulty?: Order['difficulty'], runs = 400) =>
  Array.from({ length: runs }, (_, seed) => play(player, order(seed + 1, 'gale', difficulty)).fight).filter(fight => fight.over === 'won').length / runs

describe('the first fight', () => {
  it('can be lost, and is won by the trick', () => {
    expect(rate(PLAYERS.strikes)).toBe(0)
    expect(rate(PLAYERS.taps)).toBeLessThan(0.4)
    expect(rate(PLAYERS.nearest)).toBeGreaterThan(0.3)
    expect(rate(PLAYERS.nearest)).toBeLessThan(0.7)
    expect(rate(PLAYERS.spreads)).toBe(1)
  })

  it('gets easier on Stroll and never hands out a win on Hard', () => {
    expect(rate(PLAYERS.nearest, 'stroll')).toBeGreaterThan(rate(PLAYERS.nearest))
    expect(rate(PLAYERS.spreads, 'hard')).toBeGreaterThan(0.9)
    expect(rate(PLAYERS.nearest, 'hard')).toBeLessThan(0.3)
  })

  it('is over in about seven turns when it goes well', () => {
    const { moves, fight } = play(PLAYERS.spreads, order(7))
    expect(moves.length).toBeGreaterThanOrEqual(6)
    expect(moves.length).toBeLessThanOrEqual(9)
    expect(fight.round).toBeLessThanOrEqual(5)
  })

  it('works whoever opens the game', () => {
    for (const element of ELEMENTS) {
      const start = order(3, element)
      expect(prepare(start).foes.every(foe => OPPOSITE[foe.element] === element)).toBe(true)
      expect(play(PLAYERS.spreads, start).fight.over).toBe('won')
    }
  })
})

describe('the battle', () => {
  it('replays the same from its moves', () => {
    for (let seed = 1; seed < 40; seed++) {
      const { fight, moves } = play(PLAYERS.taps, order(seed))
      expect(moves.reduce(step, prepare(order(seed)))).toEqual(fight)
    }
  })

  it('stops a swing by knocking her down, and gives another turn', () => {
    let fight = step(prepare(order(1)), { do: 'strike', at: 'small' })
    expect(fight.foes[1]).toMatchObject({ swinging: true })
    const light = fight.light.now
    fight = step(fight, { do: 'colour', at: 'big' })
    expect(fight.events.map(event => event.is)).toEqual(['hit', 'dazzled', 'again'])
    expect(fight.events[1]).toMatchObject({ stopped: true })
    expect(fight.turn).toBe('reed')
    fight = step(fight, { do: 'colour', at: 'small' })
    expect(fight.turn).toBe('reed')
    fight = step(fight, { do: 'strike', at: 'small' })
    expect(fight.light.now).toBe(light)
    expect(fight.foes.every(foe => foe.wary)).toBe(true)
  })

  it('lets a Wary foe be hurt and not knocked down, until she has moved', () => {
    let fight = step(prepare(order(2)), { do: 'colour', at: 'big' })
    fight = step(fight, { do: 'strike', at: 'small' })
    expect(fight.foes[1]).toMatchObject({ dazzled: false, wary: true })
    const health = fight.foes[1]!.health
    fight = step(fight, { do: 'colour', at: 'big' })
    expect(fight.events.some(event => event.is === 'again')).toBe(false)
    expect(fight.foes[1]!.health).toBeLessThan(health)
    expect(fight.foes[1]!.wary).toBe(false)
  })

  it('refuses in plain words and changes nothing', () => {
    const fight = prepare(order())
    const before = JSON.stringify(fight)
    expect(() => step(fight, { do: 'colour', at: 'nobody' })).toThrow('still standing')
    const tired: Fight = { ...fight, heroes: fight.heroes.map(hero => ({ ...hero, breath: 1 })) }
    expect(() => step(tired, { do: 'colour', at: 'big' })).toThrow('out of Breath')
    step(fight, { do: 'colour', at: 'big' })
    expect(JSON.stringify(fight)).toBe(before)
  })

  it('says who moves next, what a loss was about, and what it cost her', () => {
    const fight = prepare(order())
    expect(nextUp(fight, 5)).toEqual(['reed', 'big', 'small', 'reed', 'big'])
    const lost = play(PLAYERS.strikes, order()).fight
    expect(whatHappened(lost)).toBe('no-colour')
    expect(result(fight)).toBeNull()
    expect(result(lost)).toMatchObject({ won: false, fought: ['reed'], barSpent: { reed: 2 } })
  })
})

describe('the save slice', () => {
  it('keeps a fight half-way, tries again from the start, and keeps the pane it won', () => {
    let state = applyRpg(startRpg(), { type: 'rpg/begin', order: order(5) })
    state = applyRpg(state, { type: 'rpg/move', move: { do: 'colour', at: 'big' } })
    state = JSON.parse(JSON.stringify(state)) as typeof state
    expect(state.fight!.now.foes[1]!.dazzled).toBe(true)
    expect(() => applyRpg(state, { type: 'rpg/again' })).toThrow('after a loss')
    while (!state.fight!.now.over) state = applyRpg(state, { type: 'rpg/move', move: { do: 'strike', at: up(state.fight!.now)[0]!.id } })
    expect(state.fight!.now.over).toBe('lost')
    state = applyRpg(state, { type: 'rpg/again' })
    expect(state.fight).toMatchObject({ tries: 2, moves: [], now: prepare(order(5)) })
    while (!state.fight!.now.over) state = applyRpg(state, { type: 'rpg/move', move: PLAYERS.spreads(state.fight!.now) })
    expect(state).toMatchObject({ won: { first: 1 }, glass: ['thorn'] })
    expect(applyRpg(state, { type: 'rpg/leave' }).fight).toBeUndefined()
  })
})
