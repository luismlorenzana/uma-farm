// What's hers alone: each of the forty flourishes, both sides of every petal, every keepsake, and every habit (HR22–HR26).
import { describe, expect, it } from 'vitest'
import { at, FIVE, foe, hits, one, order, said, withOne } from '../sim/five'
import { costOf, prepare, priceOf, skillsOf, step, whisper, whyNot, type Fight, type HeroSpec, type Move } from './battle'
import { FLOURISHES, HABITS, KEEPSAKES, PETALS, petalsOf, type Flourish, type Habit, type Keepsake, type Petal } from './elements'
import { NUMBERS as N } from './numbers'

const F = N.flourish
type Change = (fight: Fight) => void
const none: Change = () => undefined
/** The same move twice: by her as she is, and by her with this one thing. */
const both = (id: string, extra: Partial<HeroSpec>, move: Move, change: Change = none, encounter = 'five', base: Partial<HeroSpec> = {}) =>
  [{}, extra].map(more => step(at(id, change, order(encounter, { heroes: withOne(id, { ...base, ...more }), rank: 10 })), move)) as [Fight, Fight]
const first = (fight: Fight) => hits(fight)[0]!.amount
/** How much harder her first hit is, without the few points of luck in it: both roll the same. */
const times = ([without, having]: [Fight, Fight]) => first(having) / first(without)
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(0.1)
/** Room for the lantern to brighten. */
const dimmer = (fight: Fight) => { fight.light.now = 40 }
const crowd: Change = fight => { fight.line = ['sun', 'gale'] }

const tried = new Set<string>()
const own = (which: Flourish) => { tried.add(which); return { flourish: which } }

describe('a Striker\'s flourish', () => {
  it('finisher: sending one home is as good as knocking one down', () => {
    const [without, having] = both('gale', own('finisher'), { do: 'strike', at: 'small' }, now => { foe(now, 'small').health = 1; crowd(now) })
    expect(without.again).toBe(false); expect(having).toMatchObject({ again: true, turn: 'gale' })
    expect(step(at('gale', now => { for (const one of now.foes) one.health = one.id === 'small' ? 1 : 0 }, order('five', { heroes: withOne('gale', { flourish: 'finisher' }) })), { do: 'strike', at: 'small' })).toMatchObject({ over: 'won', again: false })
  })
  it('encore: late in a chain, her hit lands twice', () => {
    const [without, having] = both('gale', own('encore'), { do: 'colour', at: 'big' }, now => { now.chain.count = F.encore.from; crowd(now) })
    expect(hits(without)).toHaveLength(1); expect(hits(having).map(hit => hit.how)).toEqual(['colour', 'encore'])
  })
  it('avenger: harder for each friend who\'s out', () => { close(times(both('gale', own('avenger'), { do: 'strike', at: 'big' }, now => { one(now, 'sun').health = one(now, 'frost').health = 0 })), 1 + 2 * F.avenger) })
  it('opener: her first hit of the fight, once', () => {
    const [without, having] = both('gale', own('opener'), { do: 'strike', at: 'big' }, now => { now.line = ['gale'] }); close(first(having) / first(without), F.opener)
    close(first(step(having, { do: 'strike', at: 'big' })) / first(step(without, { do: 'strike', at: 'big' })), 1)
  })
  it('duel: harder when there\'s one foe left', () => { close(times(both('gale', own('duel'), { do: 'strike', at: 'big' }, now => { foe(now, 'small').health = foe(now, 'hunter').health = 0 })), F.duel) })
  it('breathes: Breath for hitting whoever\'s down', () => {
    const [without, having] = both('gale', own('breathes'), { do: 'strike', at: 'big' }, now => { foe(now, 'big').dazzled = true; one(now, 'gale').breath = 5; crowd(now) })
    expect(one(having, 'gale').breath - one(without, 'gale').breath).toBe(F.breathes)
  })
  it('reckless: a free heavy hit when she\'s hurt', () => {
    const cost = (health: number) => costOf(at('gale', now => { one(now, 'gale').health = health }, order('five', { heroes: withOne('gale', own('reckless')) })), 'part')
    expect([cost(50), cost(10)]).toEqual([N.cost.part, 0])
  })
  it('cut-in: harder on whoever\'s winding up', () => { close(times(both('gale', own('cut-in'), { do: 'strike', at: 'big' }, now => { foe(now, 'big').swinging = true })), F['cut-in']) })
})

describe('a Guard\'s flourish', () => {
  /** She covers somebody, and then somebody hits. */
  const covered = (which: Flourish, change: Change = none, move: Move = { do: 'part', at: 'storm' }) => both('sun', own(which), move, now => { foe(now, 'hunter').aim = 'storm'; now.line = ['hunter', 'gale']; Object.assign(one(now, 'storm'), { health: 20, breath: 4 }); change(now) })
  it('feeds: Breath for whoever she covers', () => { const [a, b] = covered('feeds'); expect(one(b, 'storm').breath - one(a, 'storm').breath).toBe(F.feeds) })
  it('shelters: health for whoever she covers', () => { const [a, b] = covered('shelters'); expect(one(b, 'storm').health - one(a, 'storm').health).toBe(F.shelters) })
  it('anchored: she can\'t go out while the lantern\'s bright', () => {
    const dim = (light: number) => covered('anchored', now => { one(now, 'sun').health = 1; now.light = { now: light, most: 100 } }).map(fight => one(fight, 'sun').health)
    expect(dim(90)).toEqual([0, 1]); expect(dim(30)).toEqual([0, 0])
  })
  it('exposes: the first foe she hits back is Bare', () => { const [a, b] = covered('exposes'); expect(foe(a, 'hunter').states).toEqual({}); expect(foe(b, 'hunter').states).toHaveProperty('bare') })
  it('paned: the next pane is free when she covers the lantern', () => {
    const [a, b] = both('sun', own('paned'), { do: 'guard', at: 'lantern' }, crowd)
    expect([priceOf(a, 'dream'), priceOf(b, 'dream')]).toEqual([N.shine.clear, 0]); expect(priceOf(step(b, { do: 'shine', pane: 'dream' }), 'dream')).toBe(N.shine.clear)
  })
  it('ready: she starts in front of the lantern', () => {
    const before = (flourish?: Flourish) => prepare(order('masks', { heroes: withOne('sun', flourish ? own(flourish) : {}), start: 'caught' }))
    expect(said(before('ready'))).toContain('flourish'); expect(before('ready').light.now).toBeGreaterThanOrEqual(before().light.now)
  })
  it('steps-in: once a fight she takes a blow that would put a friend out, whole', () => {
    const [a, b] = both('sun', own('steps-in'), { do: 'strike', at: 'small' }, now => { foe(now, 'hunter').aim = 'storm'; one(now, 'storm').health = 1; now.line = ['hunter', 'gale'] })
    expect(one(a, 'storm').health).toBe(0); expect(one(b, 'storm').health).toBe(1); expect(one(b, 'sun')).toMatchObject({ health: FIVE[3]!.health - foe(b, 'hunter').power, did: { save: true } })
  })
  it('rampart: a blow on the lantern does less while she\'s in front of anybody', () => {
    const [a, b] = both('sun', own('rampart'), { do: 'guard', at: 'storm' }, now => { foe(now, 'big').swinging = true; now.line = ['big', 'gale'] })
    close((60 - b.light.now) / (60 - a.light.now), F.rampart)
  })
})

describe('a Blaster\'s flourish', () => {
  it('sticks: her drops stay when a mask cracks', () => {
    const [a, b] = both('flame', own('sticks'), { do: 'strike', at: 'herald' }, now => { Object.assign(now.foes[0]!, { health: 1, states: { dim: 3 } }) }, 'masks')
    expect(a.foes[0]!.states).toEqual({}); expect(b.foes[0]).toMatchObject({ mask: 1, states: { dim: 3 } })
  })
  it('strips: nobody\'s colour is wasted on whoever\'s Bare', () => {
    const [a, b] = both('flame', own('strips'), { do: 'colour', at: 'big' }, now => { Object.assign(foe(now, 'small'), { element: 'flame', states: { bare: 2 } }) }); expect(times([a, b])).toBeGreaterThan(0.8 / N.ownColour)
  })
  it('steals: a lift goes from the foe to her', () => {
    const [a, b] = both('flame', own('steals'), { do: 'part', at: 'big' }, now => { foe(now, 'big').states = { bright: 3 }; crowd(now) })
    expect(foe(a, 'big').states).toEqual({}); expect(foe(b, 'big').states).toHaveProperty('dim'); expect(one(b, 'flame').states).toHaveProperty('bright')
  })
  it('scatters: harder on a crowd', () => { close(times(both('flame', own('scatters'), { do: 'colour', at: 'big' })), 1 + 3 * F.scatters) })
  it('stings: her drop hurts at the start of each move', () => {
    const [a, b] = both('flame', own('stings'), { do: 'part', at: 'hunter' }, now => { now.line = ['hunter', 'gale'] }); expect(foe(a, 'hunter').health - foe(b, 'hunter').health).toBe(F.stings); expect(said(b)).toContain('crack')
  })
  it('spots: the next friend hits it harder', () => {
    const [a, b] = both('flame', own('spots'), { do: 'strike', at: 'big' }, now => { now.line = ['gale', 'sun'] })
    close(times([step(a, { do: 'strike', at: 'big' }), step(b, { do: 'strike', at: 'big' })]), F.spots)
  })
  it('overheats: in full colour she leaves a second drop', () => {
    const [a, b] = both('flame', own('overheats'), { do: 'part', at: 'big' }, now => { one(now, 'flame').ring = 100; crowd(now) })
    expect(Object.keys(foe(a, 'big').states)).toEqual(['dim']); expect(Object.keys(foe(b, 'big').states)).toEqual(['dim', 'bare'])
  })
  it('longshot: harder on whoever\'s looking at the lantern', () => { close(times(both('flame', own('longshot'), { do: 'strike', at: 'big' })), F.longshot) })
})

describe('a Support\'s flourish', () => {
  const healed = (which: Flourish, change: Change = none) => both('frost', own(which), { do: 'part', at: 'storm' }, now => { Object.assign(one(now, 'storm'), { health: 5, breath: 4 }); crowd(now); change(now) })
  it('lowlight: she heals more the darker it gets', () => {
    const more = (light: number) => { const [a, b] = healed('lowlight', now => { now.light = { now: light, most: 100 }; one(now, 'storm').health = 1 }); return (one(b, 'storm').health - 1) / (one(a, 'storm').health - 1) }
    expect(more(5)).toBeGreaterThan(1.5); close(more(100), 1)
  })
  it('overflows: what\'s over becomes a little on top', () => {
    const [a, b] = healed('overflows', now => { one(now, 'storm').health = 40 }); expect([one(a, 'storm').shield, one(b, 'storm').shield]).toEqual([0, F.overflows])
    const hit = step({ ...b, turn: 'sun', line: ['hunter', 'gale'], foes: b.foes.map(one => ({ ...one, aim: 'storm' })) }, { do: 'strike', at: 'small' }); expect(one(hit, 'storm')).toMatchObject({ shield: 0, health: 46 - (foe(b, 'hunter').power - F.overflows) })
  })
  it('revives: once a fight her heal brings somebody back', () => {
    const out: Change = now => { one(now, 'storm').health = 0; crowd(now) }, move: Move = { do: 'part', at: 'storm' }, given = (flourish?: Flourish) => at('frost', out, order('five', { heroes: withOne('frost', flourish ? own(flourish) : {}) }))
    expect(whyNot(given(), move)).not.toBeNull(); const back = step(given('revives'), move); expect(one(back, 'storm').health).toBe(N.heal); expect(one(back, 'frost').once).toContain('revives')
  })
  it('lends: whoever she passes to is Bright for that turn', () => {
    const [a, b] = both('frost', own('lends'), { do: 'pass', at: 'gale' }, now => { now.again = true; crowd(now) }); expect(one(a, 'gale').states).toEqual({}); expect(one(b, 'gale').states).toEqual({ bright: 1 })
    expect(one(step(b, { do: 'strike', at: 'big' }), 'gale').states).toEqual({})
  })
  it('pairs: her lift reaches a second friend, for a turn', () => { const [a, b] = both('frost', own('pairs'), { do: 'second', at: 'gale' }, crowd); const lifted = (fight: Fight) => fight.heroes.filter(hero => hero.states.veiled).length; expect([lifted(a), lifted(b)]).toEqual([1, 2]) })
  it('lingers: her lifts last a turn longer', () => { const [a, b] = both('frost', own('lingers'), { do: 'second', at: 'gale' }, crowd); expect(one(b, 'gale').states.veiled! - one(a, 'gale').states.veiled!).toBe(F.lingers) })
  it('hums: Light for each heal', () => { const [a, b] = healed('hums', dimmer); expect(b.light.now - a.light.now).toBe(F.hums) })
  it('steadies: Breath with each heal', () => { const [a, b] = healed('steadies'); expect(one(b, 'storm').breath - one(a, 'storm').breath).toBe(F.steadies) })
})

describe('a Trickster\'s flourish', () => {
  const stuck: Change = now => { Object.assign(foe(now, 'big'), { trouble: 'blinded', by: 'storm', troubled: 2 }); crowd(now) }
  it('jumps: her trouble finds somebody else when its foe goes home, and only hers does', () => {
    const jump = (by: string) => both('storm', own('jumps'), { do: 'strike', at: 'big' }, now => { stuck(now); Object.assign(foe(now, 'big'), { health: 1, trouble: 'drenched', by }) }).map(fight => fight.foes.filter(one => one.health > 0 && one.trouble).length)
    expect(jump('storm')).toEqual([0, 1]); expect(jump('gale')).toEqual([0, 0])
  })
  it('keeps: she uses an opening without using it up', () => { const [a, b] = both('storm', own('keeps'), { do: 'strike', at: 'big' }, stuck); expect([foe(a, 'big'), foe(b, 'big')].map(one => [one.dazzled, one.trouble])).toEqual([[true, null], [true, 'blinded']]) })
  it('lullaby: a dozing foe sleeps through her', () => { const [a, b] = both('storm', own('lullaby'), { do: 'strike', at: 'big' }, now => { stuck(now); foe(now, 'big').trouble = 'dozing' }); expect([foe(a, 'big').trouble, foe(b, 'big').trouble]).toEqual([null, 'dozing']) })
  it('unseen: nobody looks at her while a friend\'s standing', () => {
    const looked = (flourish?: Flourish) => Array.from({ length: 40 }, (_, seed) => prepare(order('five', { seed, heroes: withOne('storm', flourish ? own(flourish) : {}) }))).filter(fight => fight.foes.some(one => one.aim === 'storm')).length
    expect(looked()).toBeGreaterThan(0); expect(looked('unseen')).toBe(0)
  })
  it('pickpocket: Light for every opening she finds', () => { const [a, b] = both('storm', own('pickpocket'), { do: 'strike', at: 'big' }, now => { stuck(now); dimmer(now) }); expect(b.light.now - a.light.now).toBe(F.pickpocket) })
  it('echoes: her Colour fills when a friend uses her trouble', () => {
    const ring = (flourish?: Flourish) => one(step(at('frost', now => { Object.assign(foe(now, 'big'), { trouble: 'drenched', by: 'storm', troubled: 2 }); crowd(now) }, order('five', { heroes: withOne('storm', flourish ? own(flourish) : {}) })), { do: 'colour', at: 'big' }), 'storm').ring
    expect([ring(), ring('echoes')]).toEqual([0, N.ring.step])
  })
  it('confuses: whoever has her trouble hits softer', () => {
    const [a, b] = both('storm', own('confuses'), { do: 'strike', at: 'small' }, now => { Object.assign(foe(now, 'big'), { swinging: true, trouble: 'drenched', by: 'storm', troubled: 2 }); now.line = ['big', 'gale'] }); close((60 - b.light.now) / (60 - a.light.now), F.confuses)
  })
  it('outlasts: her trouble stays a move longer', () => { const [a, b] = both('storm', own('outlasts'), { do: 'part', at: 'big' }, crowd); expect(foe(b, 'big').troubled - foe(a, 'big').troubled).toBe(F.outlasts) })
})
it('has tried every one of the forty', () => { expect([...tried].sort()).toEqual(Object.values(FLOURISHES).flat().sort()) })

describe('petals', () => {
  const having = (id: string, petal: Petal, move: Move, change?: Change, base?: Partial<HeroSpec>) => both(id, { petals: [petal] }, move, change, 'five', base)
  it('are two choices for each of the five things she does, and none before they open', () => {
    for (const pair of Object.values(PETALS)) expect(new Set(pair).size).toBe(2)
    expect(petalsOf('blade', 'striker')).toEqual([]); expect(petalsOf('blade', 'striker', [0, 0, 0, 0, 0])).toEqual(['thrift', 'long', 'catch', 'share', 'glow']); expect(petalsOf('spell', 'support', [1, 1])).toEqual(['warm', 'all'])
  })
  it('change her colour: cheaper, or through to a second', () => {
    expect(costOf(at('gale', none, order('five', { heroes: withOne('gale', { petals: ['thrift'] }) })), 'colour')).toBe(N.cost.colour - N.petal.thrift)
    expect(hits(having('gale', 'through', { do: 'colour', at: 'small' })[1]).map(hit => [hit.at, hit.how])).toEqual([['small', 'colour'], ['hunter', 'through']])
  })
  it('send her second arrow at somebody it would knock down', () => {
    const [a, b] = having('storm', 'split', { do: 'colour', at: 'big' }, crowd); expect(hits(a).map(hit => hit.at)).toEqual(['big', 'big']); expect(hits(b).map(hit => hit.at)).toEqual(['big', 'small']); expect(foe(b, 'small').dazzled).toBe(true)
  })
  it('put a Spell harder on whoever\'s alone, or warm everybody', () => {
    close(times(having('frost', 'focus', { do: 'colour', at: 'big' }, now => { foe(now, 'small').health = foe(now, 'hunter').health = 0 })), N.petal.focus / N.colour.spell)
    const [, warm] = having('frost', 'warm', { do: 'colour', at: 'big' }, now => { for (const hero of now.heroes) hero.health = 20; one(now, 'sun').health = 0; now.line = ['gale'] }); expect(warm.heroes.map(hero => hero.health)).toEqual([21, 21, 21, 0, 21])
  })
  it('make a Striker\'s heavy hit about the chain, or not', () => {
    const hit = (petal: Petal, count: number) => first(having('gale', petal, { do: 'part', at: 'big' }, now => { now.chain.count = count })[1])
    expect(hit('steady', 0)).toBeGreaterThan(hit('long', 0)); expect(hit('long', 4)).toBeGreaterThan(hit('steady', 4))
  })
  it('make a Guard\'s answer harder, or cost less and stay quiet', () => {
    const answered: Change = now => { foe(now, 'hunter').aim = 'storm'; now.line = ['hunter', 'gale'] }
    close(times(having('sun', 'thorns', { do: 'part', at: 'storm' }, answered)), N.petal.thorns)
    const [a, b] = having('sun', 'hushed', { do: 'part', at: 'storm' }, answered); expect(one(b, 'sun').breath - one(a, 'sun').breath).toBe(N.petal.hushed); expect(hits(b)).toHaveLength(0)
  })
  it('make a Blaster\'s drop last, or pay', () => {
    const [a, b] = having('flame', 'stains', { do: 'part', at: 'big' }, crowd); expect(foe(b, 'big').states.dim! - foe(a, 'big').states.dim!).toBe(N.petal.stains)
    close(times(having('flame', 'presses', { do: 'part', at: 'big' }, now => { foe(now, 'big').states = { slow: 2 } })), N.petal.presses)
  })
  it('make a Support\'s heal lift her, or reach everybody', () => {
    const hurt: Change = now => { for (const hero of now.heroes) hero.health = 10; now.line = ['gale'] }
    expect(one(having('frost', 'lift', { do: 'part', at: 'storm' }, hurt)[1], 'storm').states).toEqual({ bright: N.petal.lift })
    expect(having('frost', 'all', { do: 'part', at: 'storm' }, hurt)[1].heroes.map(hero => hero.health)).toEqual(Array(5).fill(10 + Math.round(N.heal * N.petal.all)))
  })
  it('leave a Trickster\'s trouble on two, or for longer', () => {
    const plain = { style: 'shot', element: 'gale' } as const, given = (petal: Petal) => having('storm', petal, { do: 'part', at: 'small' }, crowd, plain)
    expect(given('spread').map(fight => fight.foes.filter(one => one.trouble).length)).toEqual([1, 2]); const [a, b] = given('deep'); expect(foe(b, 'small').troubled - foe(a, 'small').troubled).toBe(N.petal.deep)
  })
  it('change her Strike: more Breath, or it opens anything', () => {
    const tired: Change = now => { one(now, 'gale').breath = 5; crowd(now) }, [a, b] = having('gale', 'catch', { do: 'strike', at: 'big' }, tired); expect(one(b, 'gale').breath - one(a, 'gale').breath).toBe(N.petal.catch)
    expect(having('gale', 'pry', { do: 'strike', at: 'big' }, now => { Object.assign(foe(now, 'big'), { trouble: 'blinded', by: 'storm', troubled: 2 }) }).map(fight => foe(fight, 'big').dazzled)).toEqual([false, true])
  })
  it('change her Guard: Breath for whoever\'s behind her, or she hits back', () => {
    const [a, b] = having('gale', 'share', { do: 'guard', at: 'storm' }, now => { one(now, 'storm').breath = 5; crowd(now) }); expect(one(b, 'storm').breath - one(a, 'storm').breath).toBe(N.petal.share)
    expect(having('gale', 'answer', { do: 'guard', at: 'storm' }, now => { foe(now, 'hunter').aim = 'storm'; now.line = ['hunter', 'sun'] }).map(fight => hits(fight).length)).toEqual([0, 1])
  })
  it('change what her full Colour leaves: a little for everybody, or some of itself', () => {
    const full: Change = now => { one(now, 'gale').ring = 100; for (const hero of now.heroes) hero.health = 20; now.line = ['sun'] }
    expect(having('gale', 'glow', { do: 'colour', at: 'big' }, full)[1].heroes.every(hero => hero.health === 20 + N.petal.glow)).toBe(true); expect(having('gale', 'keep', { do: 'colour', at: 'big' }, full).map(fight => one(fight, 'gale').ring)).toEqual([0, N.petal.keep])
  })
})

describe('keepsakes', () => {
  const seen = new Set<Keepsake>(), charm = (id: Keepsake) => { seen.add(id); return { keepsakes: [id] } }
  const wearing = (id: Keepsake, who: string, move: Move, change?: Change) => both(who, charm(id), move, change)
  const begins = (id?: Keepsake) => prepare(order('five', { heroes: withOne('frost', id ? charm(id) : {}) }))
  it('quick, kindled: she starts the fight Swift, or with some of her Colour', () => {
    expect(begins('quick').line.indexOf('frost')).toBeLessThan(begins().line.indexOf('frost')); expect([one(begins(), 'frost').ring, one(begins('kindled'), 'frost').ring]).toEqual([0, N.keepsake.kindled])
  })
  it('gift: her first skill on a passed light is free', () => {
    const [a, b] = wearing('gift', 'gale', { do: 'colour', at: 'big' }, now => { now.chain.count = 1; crowd(now) }); expect(one(b, 'gale').breath - one(a, 'gale').breath).toBe(N.cost.colour); expect(costOf({ ...b, turn: 'gale', chain: { count: 1, held: [] } }, 'colour')).toBe(N.cost.colour)
  })
  it('footing: the first time she\'d be knocked down, she isn\'t', () => {
    const hunted: Change = now => { foe(now, 'hunter').aim = 'gale'; now.line = ['hunter', 'sun'] }; expect(wearing('footing', 'gale', { do: 'strike', at: 'big' }, hunted).map(fight => one(fight, 'gale').dazzled)).toEqual([true, false])
  })
  it('clings, farewell: she hangs on once, or lifts the others as she goes', () => {
    const last: Change = now => { foe(now, 'hunter').aim = 'gale'; one(now, 'gale').health = 1; now.line = ['hunter', 'sun'] }
    expect(wearing('clings', 'gale', { do: 'strike', at: 'big' }, last).map(fight => one(fight, 'gale').health)).toEqual([0, 1]); expect(wearing('farewell', 'gale', { do: 'strike', at: 'big' }, last)[1].heroes.filter(hero => hero.states.bright)).toHaveLength(4)
  })
  it('breather: Breath for whoever she guards', () => { const [a, b] = wearing('breather', 'gale', { do: 'guard', at: 'storm' }, now => { one(now, 'storm').breath = 5; crowd(now) }); expect(one(b, 'storm').breath - one(a, 'storm').breath).toBe(N.keepsake.breather) })
  it('tinted: her first Strike carries her colour', () => { expect(wearing('tinted', 'gale', { do: 'strike', at: 'hunter' }).map(fight => foe(fight, 'hunter').dazzled)).toEqual([false, true]) })
  it('lamplight, borrow: Light when she knocks one down, and cheaper glass', () => {
    const [a, b] = wearing('lamplight', 'gale', { do: 'colour', at: 'hunter' }, now => { crowd(now); dimmer(now) }); expect(b.light.now - a.light.now).toBe(N.keepsake.lamplight)
    const [c, d] = wearing('borrow', 'gale', { do: 'shine', pane: 'dream' }); expect(d.light.now - c.light.now).toBe(N.keepsake.borrow)
  })
  it('patience: harder when she\'s last to move', () => { close(times(wearing('patience', 'gale', { do: 'strike', at: 'big' }, now => { now.line = ['big'] })), N.keepsake.patience); close(times(wearing('patience', 'gale', { do: 'strike', at: 'big' }, crowd)), 1) })
  it('whisper: she can tell what they\'d like to hear', () => {
    expect(wearing('whisper', 'gale', { do: 'ask', at: 'big' }, now => { now.offer = true; now.again = true }).map(fight => whisper(fight) !== null)).toEqual([false, true]); expect([...seen].sort()).toEqual([...KEEPSAKES].sort())
  })
})

describe('habits', () => {
  /** What each one is, as a move somebody makes. */
  const DOES: Record<Habit, [who: string, move: Move, change?: Change]> = {
    held: ['storm', { do: 'pass', at: 'gale' }, now => { now.again = true }], pass: ['gale', { do: 'pass', at: 'storm' }, now => { now.again = true }], weak: ['gale', { do: 'colour', at: 'hunter' }], finish: ['gale', { do: 'strike', at: 'small' }, now => { foe(now, 'small').health = 1 }],
    open: ['gale', { do: 'strike', at: 'big' }, now => { Object.assign(foe(now, 'big'), { trouble: 'cracked', by: 'storm', troubled: 2 }) }], trouble: ['flame', { do: 'part', at: 'big' }], lift: ['frost', { do: 'second', at: 'gale' }], heal: ['frost', { do: 'part', at: 'gale' }],
    cover: ['sun', { do: 'part', at: 'storm' }, now => { foe(now, 'hunter').aim = 'storm'; now.line = ['hunter', 'gale'] }], hurt: ['storm', { do: 'strike', at: 'big' }, now => { foe(now, 'hunter').aim = 'gale'; now.line = ['hunter', 'sun'] }], last: ['gale', { do: 'strike', at: 'big' }, now => { now.line = ['big'] }],
    alone: ['sun', { do: 'strike', at: 'big' }, now => { for (const hero of now.heroes) if (hero.id !== 'gale' && hero.id !== 'sun') hero.health = 0; Object.assign(one(now, 'sun'), { health: 1 }); foe(now, 'hunter').aim = 'sun'; now.line = ['hunter', 'gale'] }],
  }
  it.each(HABITS)('%s fills her ring, and nobody else\'s', habit => {
    const [who, move, change] = DOES[habit], her = ['trouble', 'lift', 'heal', 'cover'].includes(habit) ? who : 'gale'
    const ring = (mine: Habit) => one(step(at(who, now => { now.line = ['sun']; change?.(now) }, order('five', { heroes: withOne(her, { habit: mine }) })), move), her).ring
    expect(ring(habit)).toBe(habit === 'alone' ? 100 : N.ring.step)
    expect(ring(habit === 'alone' ? 'lift' : 'alone')).toBe(0)
  })
  it('leave her opening alone: there\'s one thing to learn', () => { const start = prepare(order('first', { heroes: [{ ...FIVE[0]!, habit: 'weak' }] })); expect(step(start, { do: 'colour', at: 'big' }).heroes[0]!.ring).toBe(0); expect(skillsOf(start)).toHaveLength(1) })
})
