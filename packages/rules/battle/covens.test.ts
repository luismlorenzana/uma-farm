// The coven women (docs/foes.md): each of the ten rules behind each kind of mask, each twist, and how one of them goes home. And
// the lost things: what each plan does, and what asking leaves you.
import { describe, expect, it } from 'vitest'
import { at, FIVE, foe, hits, one, order, said } from '../sim/five'
import { careful } from '../sim/players'
import { play } from '../sim/run'
import { prepare, result, standing, step, whyNot, wouldDazzle, type Fight, type Foe, type Move, type Order } from './battle'
import { counted, leadProblem, RANKS, unsure, type How, type Lead, type Rank } from './covens'
import { ELEMENTS, MOODS, OPPOSITE, TWISTS, type Element, type Mood, type Twist } from './elements'
import type { Plan } from './encounters'
import { HER_PANES, herPane, isPane, melt, twistOf } from './glass'
import { applyRpg, startRpg } from './module'
import { HERS, LEADS as L, NUMBERS as N, PLANS } from './numbers'

const lead = (coven: Element, rank: Rank = 'herald', more: Partial<Lead> = {}): Lead => ({ slot: `${coven}-${rank}`, coven, rank, ...more })
const fightOf = (coven: Element, more: Partial<Lead> = {}, given: Partial<Order> = {}) => order('chapter', { leads: [lead(coven, more.rank, more)], ...given })
/** Her fight, calm, behind the mask that has this much of the rule. */
const behind = (coven: Element, how: How, turn: string, change: (fight: Fight, she: Foe) => void = () => undefined, more: Partial<Lead> = {}): Fight =>
  at(turn, fight => { fight.foes = fight.foes.filter(one => !one.id.includes('~')); const she = foe(fight, 'lead'), n = she.masks!.findIndex(mask => mask.how === how); Object.assign(she, { mask: n, element: she.masks![n]!.element, most: she.masks![n]!.health, health: she.masks![n]!.health, power: she.masks![n]!.power, heat: 0, moves: 0, bolt: true }); Object.assign(fight, { round: 1, locked: [], spot: null, ebb: false }); change(fight, she) }, fightOf(coven, more))
/** Ends the round, so the next one begins. */
const round = (fight: Fight, move: Move = { do: 'strike', at: 'lead' }) => step({ ...fight, line: [] }, move)
const rounds = (coven: Element, how: How, count: number, is: string) => { let fight = behind(coven, how, 'gale', (_, she) => { she.health = she.most = 9999; she.power = 0 }), seen = 0; for (let n = 0; n < count; n++) { fight = round({ ...fight, turn: 'gale' }); seen += fight.events.filter(event => event.is === is).length } return seen }

describe('who she is', () => {
  it('has as many masks as her rank, in her coven\'s colour first, and moves twice', () => {
    for (const coven of ELEMENTS) for (const [i, rank] of RANKS.entries()) {
      const she = prepare(fightOf(coven, { rank, other: OPPOSITE[coven] })).foes.find(one => one.masks)!
      expect(she.masks).toHaveLength(i + 2); expect(she).toMatchObject({ element: coven, turns: 2, slot: `${coven}-${rank}` }); expect(she.masks!.map(mask => mask.how)).toEqual([['gentle', 'wild'], ['gentle', 'full', 'wild'], ['gentle', 'full', 'full', 'wild']][i])
    }
    expect(prepare(fightOf('storm', { rank: 'queen', other: 'steel' })).foes[0]!.masks!.map(mask => mask.rule)).toEqual(['storm', 'storm', 'steel', 'storm'])
  })
  it('comes from the pack, and says what\'s wrong when it can\'t be read', () => {
    expect(leadProblem({ coven: 'storm', rank: 'herald', twist: 'spite' })).toBeNull(); expect(leadProblem({ coven: 'jam', rank: 'herald' })).toContain('coven'); expect(leadProblem({ coven: 'storm', rank: 'boss' })).toContain('rank')
    expect(leadProblem({ coven: 'storm', rank: 'herald', twist: 'rude' })).toContain('twist'); expect(leadProblem({ coven: 'storm', rank: 'queen' })).toContain('other')
  })
  it('can be back, beside her Herald, with only her own face', () => {
    const fight = prepare(order('chapter', { leads: [lead('storm'), lead('storm', 'lieutenant', { slot: 'a', back: true }), lead('steel', 'lieutenant', { slot: 'b', back: true })] }))
    expect(fight.foes.filter(one => one.masks).map(one => [one.id, one.masks!.length, one.turns])).toEqual([['lead', 3, 2], ['lead-2', 1, undefined], ['lead-3', 1, undefined]])
  })
  it('is freed and never killed, and the save knows who', () => {
    let won: Fight | undefined
    for (let seed = 1; seed < 40 && !won; seed++) { const fight = play(careful({ parts: true }), { ...fightOf('storm', { rank: 'lieutenant' }), seed }); if (fight.over === 'won') won = fight }
    expect(result(won!)).toMatchObject({ won: true, freed: ['storm-lieutenant'], barSpent: { gale: N.spark.boss } }); expect(won!.moments).toContainEqual(expect.objectContaining({ kind: 'freed' }))
  })
})

describe('Steel', () => {
  it('buys a colour, and it\'s locked until she\'s knocked down or you buy it back', () => {
    const fight = round(behind('steel', 'full', 'gale')), who = fight.locked[0]!; expect(fight.locked).toHaveLength(1); expect(said(fight)).toContain('locked')
    const hers = { ...fight, turn: who }; expect(whyNot(hers, { do: 'colour', at: 'lead' })).toContain('bought'); expect(whyNot(hers, { do: 'buy', at: 'nobody' })).not.toBeNull()
    const back = step(hers, { do: 'buy', at: who }); expect(back).toMatchObject({ locked: [], light: { now: hers.light.now - L.steel.price }, turn: who }); expect(whyNot(back, { do: 'colour', at: 'lead' })).toBeNull()
    const down = step(behind('steel', 'gentle', 'gale', now => { now.locked = ['sun', 'frost']; now.tint = 'dream'; now.line = ['sun'] }), { do: 'colour', at: 'lead' }); expect(foe(down, 'lead').dazzled).toBe(true); expect(down.locked).toEqual([])
  })
  it('buys every other round, every round, then two at once', () => { expect([rounds('steel', 'gentle', 4, 'locked'), rounds('steel', 'full', 4, 'locked'), rounds('steel', 'wild', 2, 'locked')]).toEqual([2, 4, 4]) })
})
describe('Tide', () => {
  it('runs the line backwards at low tide, slowest first', () => {
    const fight = round(behind('tide', 'full', 'gale')); expect(fight.ebb).toBe(true); expect(fight.events).toContainEqual({ is: 'tide', low: true }); expect([fight.turn, ...fight.line].filter(id => id !== 'lead')).toEqual(['sun', 'frost', 'flame', 'gale', 'storm'].slice(0))
    expect(round({ ...fight, turn: 'gale' }).ebb).toBe(false)
  })
  it('turns every third round while she\'s only teaching', () => { let fight = behind('tide', 'gentle', 'gale', (_, she) => { she.power = 0; she.health = she.most = 9999 }); const low = Array.from({ length: 6 }, () => { fight = round({ ...fight, turn: 'gale' }); return fight.ebb }); expect(low).toEqual([false, true, false, false, true, false]) })
})
describe('Dream', () => {
  it('is one of two, then one of three, and nothing gives the real one away', () => {
    for (const [how, faces] of [['gentle', 2], ['full', 3], ['wild', 3]] as const) {
      const fight = round(behind('dream', how, 'gale', now => { now.line = [] })), all = fight.foes, pane = OPPOSITE[foe(fight, 'lead').element]; expect(all).toHaveLength(faces); expect(unsure(fight).which).toBe(true); expect(counted(fight)).toHaveLength(1)
      const lit = step({ ...fight, turn: 'gale', panes: [pane] }, { do: 'shine', pane }); expect(all.map(one => wouldDazzle({ ...fight, turn: 'gale', tint: pane }, one_(fight), one))).toEqual(all.map(() => true))
      // The lantern has done something, so now you know.
      expect(unsure(lit).which).toBe(false); expect(lit.foes.filter(one => wouldDazzle(lit, one_(lit), one)).map(one => one.id)).toEqual(['lead'])
    }
  })
  it('wastes a hit on one that isn\'t her, and a Spell finds them all', () => {
    const fight = round(behind('dream', 'full', 'gale')), wrong = step({ ...fight, turn: 'gale', line: ['sun'] }, { do: 'strike', at: 'lead~1' }); expect(said(wrong)).toContain('popped'); expect(foe(wrong, 'lead').health).toBe(foe(fight, 'lead').health)
    const spell = step({ ...fight, turn: 'frost', line: ['sun'] }, { do: 'colour', at: 'lead~1' }); expect(standing(spell.foes).map(one => one.id)).toEqual(['lead']); expect(foe(spell, 'lead').health).toBeLessThan(foe(fight, 'lead').health)
  })
  it('changes places after every hit, behind her own face', () => { const fight = round(behind('dream', 'wild', 'gale')); expect(said(step({ ...fight, turn: 'gale', line: ['sun'] }, { do: 'strike', at: 'lead~1' }))).toContain('faces') })
})
describe('Flame', () => {
  const heats = (how: How, moves: number, from = 0) => { let fight = behind('flame', how, 'gale', (_, she) => { she.heat = from; she.power = 0 }); return Array.from({ length: moves }, () => { fight = step({ ...fight, turn: 'gale', line: ['lead', 'gale'] }, { do: 'guard', at: 'gale' }); return foe(fight, 'lead').heat }) }
  it('heats up a step a move, twice as fast behind the pact mask, and burns out', () => { expect(heats('gentle', 6)).toEqual([1, 2, 3, 4, 0, 1]); expect(heats('full', 4)).toEqual([2, 4, 0, 2]) })
  it('hits harder and guards less the hotter she is', () => {
    const blow = (heat: number) => 60 - step(behind('flame', 'full', 'gale', (now, she) => { she.heat = heat; now.line = ['lead', 'sun'] }), { do: 'strike', at: 'lead' }).light.now, hit = (heat: number) => hits(step(behind('flame', 'full', 'gale', (now, she) => { she.heat = heat; now.line = ['sun'] }), { do: 'strike', at: 'lead' }))[0]!.amount
    expect(blow(4) / blow(0)).toBeCloseTo(1 + 4 * L.flame.hit, 1); expect(hit(4) / hit(0)).toBeGreaterThan(1.3)
  })
  it('starts hot behind her own face', () => { const cracked = step(behind('flame', 'full', 'gale', (now, she) => { she.health = 1; now.line = ['sun'] }), { do: 'strike', at: 'lead' }); expect(foe(cracked, 'lead')).toMatchObject({ mask: 2, heat: L.flame.hot }) })
})
describe('Radiance', () => {
  it('puts a light on one of them: every blow comes to her, and she hits harder', () => {
    const fight = round(behind('radiance', 'full', 'gale')), who = fight.spot!; expect(who).not.toBeNull(); expect(foe(fight, 'lead').aim).toBe(who)
    const hit = (turn: string) => hits(step({ ...fight, turn, spot: 'gale', line: ['sun'] }, { do: 'strike', at: 'lead' }))[0]!.amount / one(fight, turn).power; expect(hit('gale') / hit('storm')).toBeGreaterThan(L.radiance.hers * 0.88)
  })
  it('moves on after each blow, behind her own face', () => { const fight = step(behind('radiance', 'wild', 'gale', now => { now.spot = 'storm'; foe(now, 'lead').aim = 'storm'; now.line = ['lead', 'sun'] }), { do: 'strike', at: 'lead' }); expect(fight.events.find(event => event.is === 'nip')).toMatchObject({ at: 'storm' }); expect(fight.spot).not.toBe('storm') })
})
describe('Shade', () => {
  it('hides who she\'s looking at, then the line, then her health, until the lantern does something', () => {
    const dark = (how: How) => unsure(behind('shade', how, 'gale')); expect(dark('gentle')).toEqual({ aim: true, line: false, health: false, which: false }); expect(dark('full')).toMatchObject({ aim: true, line: true, health: false }); expect(dark('wild')).toMatchObject({ line: true, health: true })
    expect(unsure(step(behind('shade', 'wild', 'gale'), { do: 'draw' }))).toEqual({ aim: false, line: false, health: false, which: false }); expect(unsure(behind('storm', 'full', 'gale')).aim).toBe(false)
  })
})
describe('Frost', () => {
  const twice = (how: How, second: Move['do'] = 'strike') => { const fight = step(behind('frost', how, 'gale', now => { one(now, 'gale').last = 'strike'; now.line = ['sun', 'gale'] }), { do: second, at: second === 'guard' ? 'gale' : 'lead' } as Move); return { fight, gale: one(fight, 'gale') } }
  it('slows whoever does the same thing twice, then freezes her for a turn', () => {
    expect(twice('gentle').gale.states).toHaveProperty('slow'); expect(twice('full').gale.frozen).toBe(true); expect(twice('full', 'guard').gale).toMatchObject({ frozen: false, last: 'guard' })
    const thawed = step(twice('full').fight, { do: 'guard', at: 'sun' }); expect(said(thawed)).toContain('thaw'); expect(one(thawed, 'gale').frozen).toBe(false); expect(thawed.turn).not.toBe('gale')
  })
  it('counts what the last Heroine did, behind her own face', () => { const copied = (how: How) => one(step(behind('frost', how, 'gale', now => { now.lastDid = { who: 'storm', what: 'strike' }; now.line = ['sun'] }), { do: 'strike', at: 'lead' }), 'gale').frozen; expect([copied('full'), copied('wild')]).toEqual([false, true]) })
  it('doesn\'t mind the lantern, or passing', () => { const fight = step(behind('frost', 'full', 'gale', now => { one(now, 'gale').last = 'strike' }), { do: 'draw' }); expect(one(fight, 'gale').last).toBe('strike') })
})
describe('Gale', () => {
  const passes = (how: How, held: string[] = ['gale']) => step(behind('gale', how, 'gale', now => { now.again = true; now.chain.held = [...held]; now.line = ['sun', 'frost', 'flame', 'lead'] }), { do: 'pass', at: 'storm' }).line.indexOf('lead')
  it('steps up the line with every pass you make', () => { expect(passes('full')).toBe(2); expect(passes('wild')).toBe(1); expect([passes('gentle'), passes('gentle', ['x', 'gale'])]).toEqual([3, 2]) })
})
describe('Thorn', () => {
  it('grows roots, up to three, and each one heals her', () => {
    expect(foe(round(behind('thorn', 'full', 'gale')), 'lead~root-1')).toMatchObject({ element: 'thorn', plan: 'root' }); expect(counted(round(behind('thorn', 'wild', 'gale')))).toHaveLength(1)
    let fight = behind('thorn', 'wild', 'gale', (_, she) => { she.power = 0; she.health = she.most = 9999 }); for (let n = 0; n < 5; n++) fight = round({ ...fight, turn: 'gale' }); expect(fight.foes.filter(one => one.plan === 'root')).toHaveLength(L.thorn.most)
    const healed = step({ ...fight, turn: 'sun', foes: fight.foes.map(one => (one.id === 'lead' ? { ...one, health: 100, most: 200 } : one)), line: ['lead', 'gale'] }, { do: 'guard', at: 'sun' }); expect(foe(healed, 'lead').health).toBe(100 + L.thorn.most * L.thorn.heals)
  })
  it('gives a Kindle for each one you knock down, and they go when she does', () => {
    const fight = round(behind('thorn', 'full', 'gale')); expect(step({ ...fight, turn: 'gale', line: ['sun'] }, { do: 'colour', at: 'lead~root-1' }).again).toBe(true)
    const last = step(behind('thorn', 'wild', 'gale', (now, she) => { she.health = 1; now.foes = [...now.foes, { ...she, id: 'lead~root-1', plan: 'root', masks: undefined, health: 9 } as unknown as Foe] }), { do: 'strike', at: 'lead' }); expect(last.over).toBe('won')
  })
})
function one_(fight: Fight) { return one(fight, 'gale') }

describe('her twist', () => {
  const tried = new Set<Twist>(), with_ = (twist: Twist, how: How = 'gentle', turn = 'gale', change?: (fight: Fight, she: Foe) => void) => { tried.add(twist); return behind('storm', how, turn, change, { twist }) }
  const begins = (twist: Twist) => { tried.add(twist); return prepare(fightOf('storm', { twist, rank: 'lieutenant' })) }
  it('quick, veiled: she puts each mask on that way', () => {
    const cracked = (twist: Twist) => foe(step(with_(twist, 'gentle', 'gale', (now, she) => { she.health = 1; now.line = ['sun'] }), { do: 'strike', at: 'lead' }), 'lead').states; expect(cracked('quick')).toHaveProperty('swift'); expect(cracked('veiled')).toHaveProperty('veiled')
  })
  it('sure-footed: the first thing that would knock her down doesn\'t', () => {
    const shone = (now: Fight) => { now.tint = 'tide'; now.line = ['sun'] }, start = with_('sure-footed', 'gentle', 'gale', (now, she) => { she.footing = true; shone(now) }), first = step(start, { do: 'colour', at: 'lead' }); expect(foe(first, 'lead')).toMatchObject({ dazzled: false, footing: false }); expect(said(first)).toContain('footing')
    expect(foe(step({ ...first, turn: 'gale', tint: 'tide', line: ['sun'] }, { do: 'colour', at: 'lead' }), 'lead').dazzled).toBe(true); expect(begins('sure-footed').foes[0]!.footing).toBe(true)
  })
  it('sly: once, behind her own face, she looks past whoever\'s in front', () => {
    const past = (sly: boolean) => step(with_('sly', 'wild', 'sun', (now, she) => { Object.assign(she, { sly, bolt: false, aim: 'storm' }); now.line = ['lead', 'gale'] }), { do: 'guard', at: 'storm' }); expect(past(true).events.find(event => event.is === 'nip')).not.toMatchObject({ at: 'storm' }); expect(foe(past(true), 'lead').sly).toBe(false); expect(past(false).events.find(event => event.is === 'nip')).toMatchObject({ at: 'storm', on: 'sun' })
  })
  it('hungry: she goes for the lantern more often', () => { expect(begins('hungry').foes[0]!.greed).toBeCloseTo(L.she.greed + L.twists.hungry) })
  it('heavy: every third move she winds up at the lantern, and knocking her down stops it', () => {
    const wound = step(with_('heavy', 'gentle', 'gale', (now, she) => { she.moves = 2; now.line = ['lead', 'sun', 'lead', 'frost'] }), { do: 'strike', at: 'lead' }); expect(foe(wound, 'lead')).toMatchObject({ swinging: true, aim: 'lantern' }); expect(said(step(wound, { do: 'strike', at: 'lead' }))).toContain('blow')
    expect(foe(step({ ...wound, tint: 'tide' }, { do: 'colour', at: 'lead' }), 'lead')).toMatchObject({ swinging: false, dazzled: true })
  })
  it('company: she brings a lost thing, and it has to go too', () => { const { foes } = begins('company'); expect(foes.map(one => one.plan)).toEqual(['lead', 'nip']); expect(foes[1]!.element).toBe(OPPOSITE.storm) })
  it('spite: whoever cracks her mask is Dim', () => { const fight = step(with_('spite', 'gentle', 'gale', (now, she) => { she.health = 1; now.line = ['sun'] }), { do: 'strike', at: 'lead' }); expect(one(fight, 'gale').states).toHaveProperty('dim'); expect(said(fight)).toContain('spite'); expect([...tried].sort()).toEqual([...TWISTS].sort()) })
})

describe('the pane she gives you', () => {
  const shine = (coven: Element, twist?: Twist, change: (fight: Fight) => void = () => undefined) => step(at('sun', now => { now.line = ['small', 'gale', 'hunter', 'storm']; change(now) }, order('five', { panes: [herPane(coven, twist)] })), { do: 'shine', pane: herPane(coven, twist) })
  /** A hit with her glass on it, against the same hit with a clear pane of that colour. */
  const beside = (coven: Element) => { const clear = step(at('sun', now => { now.line = ['gale'] }, order('five', { panes: [coven] })), { do: 'shine', pane: coven }); return [clear, { ...shine(coven), line: ['gale'] }].map(fight => step(fight, { do: 'colour', at: 'big' })) as [Fight, Fight] }
  it('is one of ninety names, and won by freeing her', () => {
    expect(HER_PANES).toHaveLength(90); expect(HER_PANES.every(isPane)).toBe(true); expect(twistOf('storm-hers-sure-footed')).toBe('sure-footed'); expect(twistOf('storm')).toBeUndefined(); expect(() => melt(['storm-hers', 'flame'], ['storm-hers', 'flame'], 'wide')).toThrow('isn\'t for melting')
    const given = fightOf('steel', { twist: 'spite', rank: 'lieutenant' }), nearly = { ...prepare(given), turn: 'gale', again: false, deal: null }, last = { ...nearly, foes: nearly.foes.map(foe => ({ ...foe, mask: foe.masks ? foe.masks.length - 1 : 0, health: 1 })) }
    expect(applyRpg({ ...startRpg(), fight: { order: given, now: last, moves: [], tries: 1 } }, { type: 'rpg/move', move: { do: 'strike', at: 'lead' } }).glass).toEqual(['steel-hers-spite'])
  })
  it('colours her next hit, for six Light', () => { for (const coven of ELEMENTS) { const fight = shine(coven); expect(fight.light.now).toBe(60 - N.shine.hers); expect(hits(step({ ...fight, turn: 'sun', line: ['gale'] }, { do: 'colour', at: 'big' }))[0]!.element).toBe(coven) } })
  it('turns her coven\'s rule round for your side', () => {
    expect(hits(beside('storm')[0]).length + 1).toBe(hits(beside('storm')[1]).length)
    expect(shine('steel').line).toEqual(['gale', 'hunter', 'storm']); expect(shine('tide').line).toEqual(['storm', 'hunter', 'gale', 'small']); expect(shine('gale').line).toEqual(['gale', 'storm', 'small', 'hunter'])
    for (const [coven, times] of [['flame', HERS.flame], ['radiance', HERS.radiance]] as const) { const [clear, hers] = beside(coven); expect(hits(hers)[0]!.amount / hits(clear)[0]!.amount).toBeGreaterThan(times - 0.15) }
    expect(one(shine('flame'), 'sun').states).toHaveProperty('bare'); expect(shine('radiance').foes.map(foe => foe.aim)).toEqual(['sun', 'sun', 'sun']); expect(foe(beside('frost')[1], 'big').states).toEqual({ slow: 3, dim: 3 })
    expect(one(shine('thorn', undefined, now => { one(now, 'storm').health = 10 }), 'storm').health).toBe(10 + HERS.thorn)
  })
  it('hides her, or the lantern, from the next blow', () => {
    const after = (coven: Element, aim: string) => step(shine(coven, undefined, now => { foe(now, 'small').aim = aim; now.line = ['small', 'gale'] }), { do: 'strike', at: 'big' })
    expect(said(after('dream', 'sun'))).toContain('nobody'); expect(one(after('dream', 'sun'), 'sun')).toMatchObject({ double: false, health: one(at('sun'), 'sun').health }); expect(after('shade', 'lantern').light.now).toBe(60 - N.shine.hers); expect(after('steel', 'lantern').light.now).toBe(60 - N.shine.hers)
    expect(step({ ...after('shade', 'lantern'), line: [] }, { do: 'strike', at: 'big' }).unlit).toBe(false)
  })
  it('has her twist in it', () => {
    const with_ = (twist: Twist, change?: (fight: Fight) => void) => shine('steel', twist, change)
    expect(one(with_('quick'), 'sun').states).toEqual({ swift: 3 }); expect(one(with_('veiled'), 'sun').states).toEqual({ veiled: 2 }); expect(one(with_('heavy'), 'sun').states).toEqual({ bright: 1 }); expect(one(with_('sure-footed'), 'sun').shield).toBe(HERS.footing)
    expect(with_('hungry').light.now).toBe(60 - N.shine.hers + HERS.hungry); expect(with_('spite').foes.every(foe => foe.states.dim === 1)).toBe(true); expect(one(with_('company', now => { one(now, 'storm').breath = 5 }), 'storm').breath).toBe(5 + HERS.company)
    expect(with_('sly').foes.filter(foe => foe.plan !== 'swing').every(foe => foe.aim !== 'lantern')).toBe(true)
  })
})

describe('lost things', () => {
  const acts = (plan: Plan, change: (fight: Fight) => void = () => undefined) => step(at('sun', now => { Object.assign(foe(now, 'hunter'), { plan, aim: 'storm' }); now.line = ['hunter', 'gale']; change(now) }), { do: 'strike', at: 'big' })
  it('sap: a soft hit that takes Breath', () => { const fight = acts('sap'), nipped = acts('nip'); expect(one(fight, 'storm').breath).toBe(N.hero.breath - PLANS.sap.breath); expect(one(fight, 'storm').health).toBeGreaterThan(one(nipped, 'storm').health) })
  it('mend: some health for the most hurt of the others, or a hit when nobody is', () => { expect(foe(acts('mend', now => { foe(now, 'small').health = 10 }), 'small').health).toBe(10 + PLANS.mend); expect(said(step(at('sun', now => { Object.assign(foe(now, 'hunter'), { plan: 'mend' }); now.line = ['hunter', 'gale'] }), { do: 'guard', at: 'sun' }))).toContain('nip') })
  it('shelter: it stands in front of the weakest and takes half', () => {
    const fight = acts('shelter', now => { foe(now, 'small').health = 60 }); expect(foe(fight, 'hunter').covers).toBe('small')
    const hit = step(fight, { do: 'strike', at: 'small' }), alone = step({ ...fight, foes: fight.foes.map(one => ({ ...one, covers: null })) }, { do: 'strike', at: 'small' }); expect(hits(hit).map(one => one.at)).toEqual(['small', 'hunter']); expect(hits(hit)[0]!.amount / hits(alone)[0]!.amount).toBeCloseTo(PLANS.shelter, 0)
  })
  it('leaves one more thing by its mood, if you answer it well', () => {
    const left = (mood: Mood) => { const fight = at('gale', now => { Object.assign(now, { again: true, offer: true, line: ['sun'] }); for (const one of now.foes) Object.assign(one, { dazzled: true, mood }); for (const hero of now.heroes) Object.assign(hero, { health: 20, breath: 10 }) }); return step(step(step(fight, { do: 'ask', at: 'big' }), { do: 'answer', how: MOODS[mood] }), { do: 'thanks', pick: 'light' }) }
    expect(one(left('proud'), 'gale').states).toEqual({ bright: N.ask.proud }); expect(one(left('shy'), 'storm').breath).toBe(10 + N.ask.shy); expect(standing(left('cross').foes).every(one => one.states.dim)).toBe(true); expect(one(left('wistful'), 'storm').health).toBe(20 + N.ask.wistful)
  })
})
it('knows its five', () => { expect(FIVE).toHaveLength(5) })
