// A small model of the battle in definition.md, to check its numbers before the game is built: `node docs/rpg/model.mjs`.
// It isn't the game. Milestone 2's rules replace it, with replay tests. Nothing here reads a save or original-game content.
const OPPOSITE = { flame: 'frost', frost: 'flame', radiance: 'shade', shade: 'radiance', storm: 'tide', tide: 'storm', gale: 'thorn', thorn: 'gale', steel: 'dream', dream: 'steel' }
const ELEMENTS = Object.keys(OPPOSITE)

/** Seeded randomness (mulberry32), so every run prints the same table. */
function seeded(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const pick = (random, list) => list[Math.floor(random() * list.length)]
const shuffled = (random, list) => list.map(value => [random(), value]).sort((a, b) => a[0] - b[0]).map(pair => pair[1])

export const NUMBERS = {
  light: 100, breath: 30, strikeBreath: 2, skillCost: 4, healCost: 5,
  weakness: 1.5, resisted: 0.5, dazzledTarget: 1.25, chainStep: 0.2, fullBloom: 1, passBreath: 3,
  tintLight: 4, rekindleLight: 12, lanternHit: 0.7, guard: 0.5, lampLight: 12, lampHealth: 0.4, lampBreath: 12,
  foeHealth: 70, foePower: 16, maskHealth: 190, bossPower: 19,
}
const N = NUMBERS

const PARTS = [
  { part: 'star', style: 'blade', hp: 52, power: 11, pace: 12 },
  { part: 'trickster', style: 'shot', hp: 46, power: 10, pace: 14 },
  { part: 'shield', style: 'blade', hp: 66, power: 8, pace: 7 },
  { part: 'healer', style: 'spell', hp: 48, power: 8, pace: 9 },
  { part: 'muse', style: 'spell', hp: 46, power: 9, pace: 11 },
]
const party = random => {
  const elements = shuffled(random, ELEMENTS)
  return PARTS.map((part, seat) => ({ ...part, id: 'h' + seat, side: 'team', element: elements[seat], health: part.hp, breath: N.breath }))
}
const ordinary = (random, count) => Array.from({ length: count }, (_, seat) => ({
  id: 'f' + seat, side: 'foe', element: pick(random, ELEMENTS), hp: N.foeHealth, health: N.foeHealth, power: N.foePower, pace: 6 + Math.floor(random() * 8), turns: 1,
}))
const lieutenant = random => [{ id: 'boss', side: 'foe', element: pick(random, ELEMENTS), hp: N.maskHealth, health: N.maskHealth, masks: 3, power: N.bossPower, pace: 10, turns: 2 }]

/** One fight. `skill`: 'plain' hits weaknesses it holds and never passes; 'good' passes, tints and guards. */
function fight(team, foes, dive, { skill, glass, wary = true }, random) {
  const stats = { rounds: 0, kindles: 0, passes: 0, fullBlooms: 0, tints: 0, turns: 0, foeTurns: 0 }
  const up = list => list.filter(unit => unit.health > 0)
  const strike = (hero, foe, { free, tint, chain }) => {
    const element = free ? null : tint ?? hero.element
    const weak = element && OPPOSITE[foe.element] === element
    const base = hero.power * (free ? 1 : 1.5) * (weak ? N.weakness : element === foe.element ? N.resisted : 1)
    foe.health -= Math.round(base * (foe.dazzled ? N.dazzledTarget : 1) * (1 + N.chainStep * chain) * (0.95 + random() * 0.1))
    if (free) hero.breath = Math.min(N.breath, hero.breath + N.strikeBreath); else hero.breath -= N.skillCost
    if (weak && !foe.dazzled && !foe.wary && foe.health > 0) { foe.dazzled = true; return true }
    if (weak && !foe.dazzled && foe.health <= 0 && !foe.wary) return true
    return false
  }
  const together = () => Math.round(up(team).reduce((sum, hero) => sum + hero.power, 0) * N.fullBloom)
  const crack = () => { // a boss's mask cracks: the team strikes together into the next one, and she stands up in it
    for (const foe of foes) if (foe.health <= 0 && foe.masks > 1) {
      foe.masks--; foe.health = foe.hp - together(); foe.element = pick(random, ELEMENTS); foe.power += 1
      delete foe.dazzled; foe.wary = wary; stats.fullBlooms++
    }
  }
  const bloom = () => {
    const down = up(foes)
    if (!down.length || down.some(foe => foe.masks || !foe.dazzled) || up(team).length < 2) return
    for (const foe of down) { foe.health -= together(); delete foe.dazzled; foe.wary = wary }
    stats.fullBlooms++
  }
  while (up(foes).length && up(team).length && dive.light > 0 && stats.rounds < 40) {
    stats.rounds++
    let lantern = true
    const line = [...up(team), ...up(foes).flatMap(foe => Array.from({ length: foe.turns }, (_, n) => Object.assign(Object.create(foe), { unit: foe, pace: foe.pace - n * 5 })))]
      .sort((a, b) => b.pace - a.pace)
    for (const slot of line) {
      const unit = slot.unit ?? slot
      if (unit.health <= 0 || !up(foes).length || dive.light <= 0) continue
      if (unit.side === 'foe') {
        stats.foeTurns++
        if (unit.dazzled) { delete unit.dazzled; unit.wary = wary; continue }
        delete unit.wary
        const standing = up(team)
        if (!standing.length) break
        const hit = unit.power * (0.9 + random() * 0.2)
        if (random() < 0.35) dive.light -= Math.round(hit * N.lanternHit * (standing.some(hero => hero.cover) ? N.guard : 1))
        else {
          const target = pick(random, standing)
          target.health -= Math.round(hit * (target.element === OPPOSITE[unit.element] ? 1.5 : 1) * (target.cover ? N.guard : 1))
          if (target.health < 0) target.health = 0
        }
        continue
      }
      delete unit.cover
      let hero = unit, chain = 0, again = true
      const held = new Set([hero.id])
      while (again && up(foes).length) {
        again = false; stats.turns++
        const targets = up(foes), open = targets.filter(foe => !foe.dazzled && !foe.wary)
        const hurt = up(team).filter(one => one.health < one.hp * 0.5)
        const boss = targets.some(foe => foe.masks)
        if (skill === 'good' && lantern && dive.light > 45 && team.some(one => one.health <= 0)) {
          const fallen = team.find(one => one.health <= 0)
          fallen.health = Math.round(fallen.hp / 2); dive.light -= N.rekindleLight; lantern = false
        }
        if (hero.part === 'healer' && hurt.length && hero.breath >= N.healCost) {
          for (const one of hurt.slice(0, 2)) one.health = Math.min(one.hp, one.health + 18)
          hero.breath -= N.healCost; break
        }
        const known = open.find(foe => OPPOSITE[foe.element] === hero.element)
        let tint
        if (skill === 'good' && glass && !known && open.length && lantern && hero.breath >= N.skillCost && dive.light > 25 && (boss || targets.length > 1)) {
          tint = OPPOSITE[open[0].element]; dive.light -= N.tintLight; lantern = false; stats.tints++
        }
        const target = known ?? (tint ? open[0] : targets.slice().sort((a, b) => a.health - b.health)[0])
        const free = hero.breath < N.skillCost || (!known && !tint && (hero.element === target.element || hero.breath < 14))
        if (skill === 'good' && boss && hero.part === 'shield' && !known && !tint) { hero.cover = true; hero.breath = Math.min(N.breath, hero.breath + 4); break }
        const kindled = strike(hero, target, { free, tint, chain })
        crack()
        if (!kindled) break
        stats.kindles++; again = true
        bloom()
        if (skill === 'good') {
          const left = up(foes).filter(foe => !foe.dazzled && !foe.wary)
          const next = up(team).filter(one => !held.has(one.id) && one.breath >= N.skillCost)
            .sort((a, b) => Number(left.some(foe => OPPOSITE[foe.element] === b.element)) - Number(left.some(foe => OPPOSITE[foe.element] === a.element)) || b.power - a.power)[0]
          if (next) { hero = next; held.add(next.id); chain++; next.breath = Math.min(N.breath, next.breath + N.passBreath); stats.passes++ }
        }
      }
    }
  }
  return { won: !up(foes).length, ...stats }
}

/** A dive: three streets of two fights with a lamp after each, then a Lieutenant. */
function dive(options, seed) {
  const random = seeded(seed)
  const team = party(random), state = { light: N.light }
  const fights = []
  for (let street = 0; street < 3; street++) {
    for (let n = 0; n < 2; n++) {
      const result = fight(team, ordinary(random, 2 + Math.floor(random() * 3)), state, options, random)
      fights.push({ ...result, light: state.light })
      if (!result.won) return { fights, reached: false }
      for (const hero of team) if (hero.health <= 0) hero.health = Math.round(hero.hp / 4)
    }
    state.light = Math.min(N.light, state.light + N.lampLight)
    for (const hero of team) { hero.health = Math.min(hero.hp, Math.round(hero.health + hero.hp * N.lampHealth)); hero.breath = Math.min(N.breath, hero.breath + N.lampBreath) }
  }
  const before = state.light
  const boss = fight(team, lieutenant(random), state, options, random)
  return { fights, reached: true, before, boss: { ...boss, light: state.light } }
}

export function report(runs = 2000) {
  const mean = list => list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0
  const cases = [
    ['Plain play, no glass', { skill: 'plain', glass: false }],
    ['Good play, no glass', { skill: 'good', glass: false }],
    ['Good play, with glass', { skill: 'good', glass: true }],
    ['Good play, with glass, no Wary', { skill: 'good', glass: true, wary: false }],
  ]
  return cases.map(([name, options]) => {
    const dives = Array.from({ length: runs }, (_, seed) => dive(options, seed + 1))
    const fights = dives.flatMap(one => one.fights), bosses = dives.filter(one => one.reached).map(one => one.boss)
    const f = value => Number(value.toFixed(2))
    return {
      name, fightsWon: f(mean(fights.map(x => Number(x.won)))), rounds: f(mean(fights.map(x => x.rounds))), turns: f(mean(fights.map(x => x.turns))),
      passes: f(mean(fights.map(x => x.passes))), fullBloom: f(mean(fights.map(x => Number(x.fullBlooms > 0)))),
      reachesBoss: f(mean(dives.map(x => Number(x.reached)))), lightAtBoss: f(mean(dives.filter(x => x.reached).map(x => x.before))),
      beatsBoss: f(mean(bosses.map(x => Number(x.won)))), bossRounds: f(mean(bosses.map(x => x.rounds))), bossBlooms: f(mean(bosses.map(x => x.fullBlooms))),
      lightAfterBoss: f(mean(bosses.filter(x => x.won).map(x => x.light))),
    }
  })
}

/**
 * The first fight: one Heroine and your lantern, against two lost things of her opposite colour. The small one nips. The
 * big one takes a turn to swing back, then hits the lantern hard. Knock it down in between and the blow never lands.
 */
export const FIRST = { light: 40, health: 52, power: 11, small: { health: 60, power: 8 }, big: { health: 90, power: 32 } }
export function firstFight(player, seed) {
  const random = seeded(seed)
  const small = { ...FIRST.small }, big = { ...FIRST.big, swing: false }
  const up = () => [small, big].filter(foe => foe.health > 0)
  let light = FIRST.light, health = FIRST.health, breath = N.breath, rounds = 0, actions = 0
  const move = foe => {
    if (foe.health <= 0) return
    if (foe.dazzled) { foe.dazzled = false; foe.wary = true; foe.swing = false; return }
    foe.wary = false
    if (foe === small) { if (random() < 0.5) light -= foe.power; else health -= foe.power }
    else { if (foe.swing) light -= foe.power; foe.swing = !foe.swing }
  }
  while (up().length && light > 0 && health > 0 && rounds < 30) {
    rounds++
    move(small)
    for (let again = light > 0; again && up().length;) {
      again = false; actions++
      const [foe, skill] = player({ up: up(), open: up().filter(one => !one.dazzled && !one.wary), big, random })
      const colour = skill && breath >= N.skillCost
      breath = colour ? breath - N.skillCost : Math.min(N.breath, breath + N.strikeBreath)
      foe.health -= Math.round(FIRST.power * (colour ? 1.5 * N.weakness : 1) * (foe.dazzled ? N.dazzledTarget : 1))
      if (colour && !foe.dazzled && !foe.wary) { foe.dazzled = true; again = true }
    }
    if (light > 0) move(big)
  }
  return { won: !up().length && light > 0 && health > 0, rounds, actions, light: Math.max(0, light) }
}
export const FIRST_PLAYERS = {
  'Only strikes': ({ up }) => [up[0], false],
  'Taps anything': ({ up, random }) => [pick(random, up), random() < 0.5],
  'Her colour, on the nearest foe': ({ up }) => [up[0], true],
  'Her colour, on anyone': ({ up, random }) => [pick(random, up), true],
  'Knocks both down': ({ up, open, big }) => [open.includes(big) ? big : open[0] ?? up[0], true],
}
export function firstReport(runs = 2000) {
  return Object.fromEntries(Object.entries(FIRST_PLAYERS).map(([name, player]) => {
    const all = Array.from({ length: runs }, (_, seed) => firstFight(player, seed + 1)), won = all.filter(one => one.won)
    const mean = (list, key) => list.length ? Number((list.reduce((sum, one) => sum + one[key], 0) / list.length).toFixed(1)) : '-'
    return [name, { won: won.length / runs, rounds: mean(all, 'rounds'), actions: mean(all, 'actions'), lightLeft: mean(won, 'light') }]
  }))
}

if (process.argv[1]?.endsWith('model.mjs')) console.table(firstReport())
if (process.argv[1]?.endsWith('model.mjs')) console.table(Object.fromEntries(report().map(({ name, ...row }) => [name, row])))
