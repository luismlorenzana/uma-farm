import { describe, expect, it } from 'vitest'
import { costOf, forAll, prepare, step, type Fight, type HeroSpec, type Move, type Order } from './battle'
import { PETALS, petalsOf, type Element, type Flourish, type Habit, type Part, type Petal, type Style } from './elements'
import { applyRpg, startRpg } from './module'
import { NUMBERS as N } from './numbers'

const hero = (id: string, element: Element, style: Style, part: Part, habit: Habit): HeroSpec => ({ id, element, style, part, habit, breath: N.hero.breath, ...N.parts[part] })
const FIVE = [hero('gale', 'gale', 'blade', 'star', 'held'), hero('storm', 'storm', 'shot', 'trickster', 'weak'), hero('flame', 'flame', 'spell', 'muse', 'lift'), hero('sun', 'radiance', 'blade', 'shield', 'cover'), hero('frost', 'frost', 'spell', 'healer', 'heal')]
type Extra = { flourish?: Flourish; petals?: Petal[] }
/** One of them's turn, with everything else calm. */
const at = (turn: string, extra: Extra = {}, change: (fight: Fight) => void = () => undefined): Fight => {
  const order: Order = { party: FIVE.map(one => one.id), bonds: [], encounter: 'five', seed: 1, heroes: FIVE.map(one => (one.id === turn ? { ...one, ...extra } : one)), panes: ['dream'] }, fight = structuredClone(prepare(order)) as Fight
  Object.assign(fight, { turn, marked: turn, chain: { count: 0, held: [turn] }, again: false, line: [], events: [] }); fight.light.now = 60
  for (const foe of fight.foes) Object.assign(foe, { health: foe.most, dazzled: false, wary: true, swinging: false, aim: 'lantern' })
  for (const one of fight.heroes) Object.assign(one, { health: one.most.health, dazzled: false })
  change(fight); return fight
}
const hits = (fight: Fight) => fight.events.filter(event => event.is === 'hit') as Extract<Fight['events'][number], { is: 'hit' }>[]
const play = (turn: string, extra: Extra, move: Move, change?: (fight: Fight) => void) => step(at(turn, extra, change), move)
const one = (fight: Fight, id: string) => fight.heroes.find(hero => hero.id === id)!
/** A hit's number, without the few points of luck in it. */
const about = (a: number, b: number) => expect(Math.abs(a / b - 1)).toBeLessThan(0.13)

describe('flourishes', () => {
  it('gives a Star another go for sending one home', () => {
    const weak = (fight: Fight) => { fight.foes[0]!.health = 1 }
    const again = play('gale', { flourish: 'finisher' }, { do: 'strike', at: 'small' }, weak)
    expect(again).toMatchObject({ again: true, turn: 'gale' }); expect(again.events).toContainEqual({ is: 'flourish', who: 'gale', which: 'finisher' })
    expect(play('gale', {}, { do: 'strike', at: 'small' }, weak).again).toBe(false)
  })
  it('doesn\'t give her one when there\'s nobody left', () => {
    const last = play('gale', { flourish: 'finisher' }, { do: 'strike', at: 'small' }, fight => { for (const foe of fight.foes) foe.health = foe.id === 'small' ? 1 : 0 })
    expect(last.over).toBe('won'); expect(last.events.some(event => event.is === 'flourish')).toBe(false)
  })
  it('passes a Trickster\'s trouble on when its foe goes home', () => {
    const jump = (flourish?: Flourish) => play('storm', flourish ? { flourish } : {}, { do: 'strike', at: 'small' }, fight => { Object.assign(fight.foes[0]!, { health: 1, trouble: 'drenched', troubled: 2 }) }).foes.filter(foe => foe.health > 0 && foe.trouble)
    expect(jump('jumps')).toHaveLength(1); expect(jump()).toHaveLength(0)
  })
  it('lifts whoever a Muse passes to, for that turn', () => {
    const passed = play('flame', { flourish: 'lends' }, { do: 'pass', at: 'gale' }, fight => { fight.again = true })
    expect(one(passed, 'gale').bright).toBe(1); expect(one(step(passed, { do: 'strike', at: 'small' }), 'gale').bright).toBe(0)
  })
  it('gives Breath to whoever a Shield covers', () => {
    const cover = (flourish?: Flourish) => one(play('sun', flourish ? { flourish } : {}, { do: 'part', at: 'storm' }, fight => { one(fight, 'storm').breath = 4; fight.line = ['small', 'gale']; fight.foes[0]!.aim = 'storm' }), 'storm').breath
    expect(cover('feeds')).toBe(4 + N.flourish.feeds); expect(cover()).toBe(4)
  })
  it('makes a Healer better the darker it gets', () => {
    const heal = (light: number, flourish: Flourish | undefined) => one(play('frost', flourish ? { flourish } : {}, { do: 'part', at: 'sun' }, fight => { fight.light.now = light; one(fight, 'sun').health = 1; fight.line = ['gale'] }), 'sun').health
    expect(heal(6, 'lowlight')).toBeGreaterThan(heal(6, undefined) * 1.5); expect(heal(60, 'lowlight')).toBe(heal(60, undefined))
  })
})

describe('petals', () => {
  it('are two choices for every way of fighting and every part', () => {
    for (const pair of Object.values(PETALS)) expect(new Set(pair).size).toBe(2)
    expect(petalsOf('blade', 'star')).toEqual(['through', 'long']); expect(petalsOf('spell', 'healer', [1, 1])).toEqual(['warm', 'all'])
  })
  it('cut through to a second, or cost less', () => {
    expect(hits(play('gale', { petals: ['through'] }, { do: 'colour', at: 'small' })).map(hit => [hit.at, hit.how])).toEqual([['small', 'colour'], ['big', 'through']])
    expect(costOf(at('gale', { petals: ['thrift'] }), 'colour')).toBe(N.colourCost - N.petal.thrift); expect(costOf(at('gale'), 'colour')).toBe(N.colourCost)
  })
  it('send her second arrow at somebody it would knock down', () => {
    const split = play('storm', { petals: ['split'] }, { do: 'colour', at: 'big' }, fight => { fight.foes.find(foe => foe.element === 'tide')!.wary = false })
    expect(hits(split).map(hit => hit.at)).toEqual(['big', 'small']); expect(split.foes.find(foe => foe.id === 'small')!.dazzled).toBe(true)
    expect(hits(play('storm', { petals: ['split'] }, { do: 'colour', at: 'big' }, fight => { for (const foe of fight.foes) if (foe.id !== 'big') foe.health = 0 })).map(hit => hit.at)).toEqual(['big', 'big'])
  })
  it('put a Spell all on one, or warm everybody', () => {
    const alone = (petals: Petal[]) => hits(play('frost', { petals }, { do: 'colour', at: 'big' }, fight => { for (const foe of fight.foes) if (foe.id !== 'big') foe.health = 0 }))[0]!.amount
    about(alone(['focus']) / alone([]), N.petal.focus / N.colour.spell)
    const warm = play('frost', { petals: ['warm'] }, { do: 'colour', at: 'big' }, fight => { for (const hero of fight.heroes) hero.health = 20; one(fight, 'sun').health = 0; fight.line = ['gale'] })
    expect(warm.heroes.map(hero => hero.health)).toEqual([23, 23, 23, 0, 23])
  })
  it('make a Star\'s hit about the chain, or not', () => {
    const hit = (petals: Petal[], count: number) => hits(play('gale', { petals }, { do: 'part', at: 'big' }, fight => { fight.chain.count = count }))[0]!.amount
    expect(hit(['steady'], 0)).toBeGreaterThan(hit(['long'], 0)); expect(hit(['long'], 3)).toBeGreaterThan(hit(['steady'], 3))
  })
  it('leave a trouble on two, or for longer', () => {
    const leave = (petals: Petal[]) => play('storm', { petals }, { do: 'part', at: 'hunter' }, fight => { fight.line = ['gale'] }).foes.filter(foe => foe.trouble)
    expect(leave(['spread'])).toHaveLength(2); expect(leave(['deep'])[0]!.troubled).toBe(N.petal.deep)
  })
  it('let a Shield cover everybody, or hit back twice as hard', () => {
    const wall = play('sun', { petals: ['wall'] }, { do: 'part', at: 'sun' }, fight => { fight.line = ['gale'] })
    expect(one(wall, 'sun').guards).toEqual(['sun', 'gale', 'storm', 'flame', 'frost', 'lantern']); expect(one(wall, 'sun').answers).toBe(false); expect(forAll(one(wall, 'sun'))).toBe(true)
    const answer = (petals: Petal[]) => hits(play('sun', { petals }, { do: 'part', at: 'sun' }, fight => { fight.line = ['big', 'gale']; fight.foes[1]!.swinging = true }))[0]!.amount
    about(answer(['thorns']) / answer([]), N.petal.thorns)
  })
  it('heal everybody a little, or lift whoever\'s healed', () => {
    const hurt = (fight: Fight) => { for (const hero of fight.heroes) hero.health = 10; fight.line = ['gale'] }, all = play('frost', { petals: ['all'] }, { do: 'part', at: 'gale' }, hurt)
    expect(all.heroes.every(hero => hero.health === 10 + Math.round(N.heal * N.petal.all))).toBe(true)
    expect(one(play('frost', { petals: ['lift'] }, { do: 'part', at: 'storm' }, hurt), 'storm').bright).toBe(N.petal.lift)
  })
  it('lift the Muse too, or send her friend next', () => {
    expect(play('flame', { petals: ['two'] }, { do: 'part', at: 'gale' }, fight => { fight.line = ['sun'] }).heroes.filter(hero => hero.bright).map(hero => hero.id)).toEqual(['gale', 'flame'])
    expect(play('flame', { petals: ['swift'] }, { do: 'part', at: 'frost' }, fight => { fight.line = ['small', 'sun', 'frost'] }).turn).toBe('frost')
  })
  it('are turned over at home, and not down there', () => {
    const turned = applyRpg(startRpg(), { type: 'rpg/petal', who: 'gale', petals: [1, 0] })
    expect(turned.petals).toEqual({ gale: [1, 0] })
    const out = applyRpg(turned, { type: 'rpg/night', order: { party: ['gale'], bonds: [], seed: 1, heroes: FIVE } })
    expect(() => applyRpg(out, { type: 'rpg/petal', who: 'gale', petals: [0, 0] })).toThrow('at home')
  })
})
