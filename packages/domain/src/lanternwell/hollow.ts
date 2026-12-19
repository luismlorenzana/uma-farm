export const STYLES = ['blade', 'spell', 'shot'] as const
export type Style = typeof STYLES[number]
export const ELEMENTS = ['flame', 'frost', 'radiance', 'shade', 'storm', 'tide', 'gale', 'thorn', 'steel', 'dream'] as const
export type Element = typeof ELEMENTS[number]
export const OPPOSED_ELEMENT: Record<Element, Element> = {
  flame: 'frost', frost: 'flame', radiance: 'shade', shade: 'radiance', storm: 'tide', tide: 'storm',
  gale: 'thorn', thorn: 'gale', steel: 'dream', dream: 'steel',
}

export interface FighterSpec {
  id: string
  style: Style
  hp: number
  power: number
  guard: number
  element?: Element
  duo?: true
}

export interface EnemySpec {
  id: string
  name: string
  hp: number
  shield: number
  weak: Style
  element?: Element
  power: number
}

export interface HollowInput {
  fighters: FighterSpec[]
  enemies: EnemySpec[]
  lantern: number
  focus: number
  ration: boolean
  preparation?: {
    spark: Record<string, number>
    gear: Record<string, ('blade' | 'charm')[]>
    ration?: { lot: string; grade: 1 | 2 }
    fitting?: { actor: string; lot: string; grade: 1 | 2; gear: 'blade' | 'charm' }
  }
}

type Fighter = FighterSpec & { health: number; ward: number; acted: boolean; duoUsed?: true }
type Enemy = EnemySpec & { health: number; barrier: number; dazzled?: true }
export interface HollowState {
  input: HollowInput
  round: number
  focus: number
  lantern: { health: number; ward: number }
  lit: boolean
  ration: boolean
  fighters: Fighter[]
  enemies: Enemy[]
  result: 'active' | 'victory' | 'defeat'
  last: string
  relay?: string | null
  fullBloomUsed?: true
}

export type HollowAction =
  | { kind: 'light' }
  | { kind: 'kindle'; actor: string }
  | { kind: 'pass-light' | 'duo-bloom' | 'rekindle'; actor: string; target: string }
  | { kind: 'full-bloom'; actor: string }
  | { kind: 'strike' | 'technique' | 'guard' | 'ration'; actor: string; target: string }

export function beginHollow(input: HollowInput): HollowState {
  return {
    input, round: 1, focus: input.focus, lantern: { health: input.lantern, ward: 0 },
    lit: false, ration: input.ration,
    fighters: input.fighters.map(f => ({ ...f, health: f.hp, ward: f.guard, acted: false })),
    enemies: input.enemies.map(e => ({ ...e, health: e.hp, barrier: e.shield })),
    result: 'active', last: 'The Keeper can light the lantern.',
  }
}

export function hollowIntent(state: HollowState, foe: Enemy): string | null {
  if (foe.health <= 0 || foe.barrier === 0 || foe.dazzled) return null
  const seat = state.enemies.indexOf(foe)
  if ((seat + state.round) % 2 === 1) return 'lantern'
  const living = state.fighters.filter(actor => actor.health > 0)
  return living[(state.round + seat) % living.length]?.id ?? 'lantern'
}

function hurt(target: { health: number; ward: number }, amount: number) {
  target.health = Math.max(0, target.health - Math.max(0, amount - target.ward))
  target.ward = Math.max(0, target.ward - amount)
}

function enemyRound(state: HollowState) {
  const intents = state.enemies.map(foe => ({ foe, target: hollowIntent(state, foe) }))
  for (const { foe, target } of intents) {
    if (!target) {
      if (foe.health > 0) foe.barrier = foe.shield
      delete foe.dazzled
      continue
    }
    const fighter = state.fighters.find(person => person.id === target && person.health > 0)
    hurt(target === 'lantern' ? state.lantern : fighter ?? state.lantern, foe.power)
  }
  if (state.lantern.health === 0 || state.fighters.every(f => f.health === 0) || state.round >= 8) {
    state.result = 'defeat'
    state.last = 'The party fell back to the breach.'
    return
  }
  state.round++
  if (state.input.preparation) delete state.relay
  state.focus = Math.min(3, state.focus + 1)
  state.lantern.ward = 0
  for (const fighter of state.fighters) {
    fighter.ward = 0
    fighter.acted = false
  }
  state.last = 'The Hollow answered. Choose the next move.'
}

export function hollowStep(previous: HollowState, action: HollowAction): HollowState {
  if (previous.result !== 'active') throw new Error('This encounter has ended.')
  if (action.kind === 'light') {
    if (previous.lit) throw new Error('The lantern is already lit.')
    return { ...previous, lit: true, focus: Math.min(3, previous.focus + 1), last: 'The Keeper lit the lantern.' }
  }
  if (!previous.lit) throw new Error('Light the lantern first.')
  const state: HollowState = {
    ...previous, lantern: { ...previous.lantern }, fighters: previous.fighters.map(f => ({ ...f })),
    enemies: previous.enemies.map(e => ({ ...e })),
  }
  if (action.kind === 'kindle' || action.kind === 'pass-light') {
    const striker = state.fighters.find(f => f.id === action.actor && f.health > 0)
    const targetId = action.kind === 'kindle' ? action.actor : action.target
    const target = state.fighters.find(f => f.id === targetId && f.health > 0 && f.acted)
    if (!state.input.preparation || !striker || state.relay !== striker.id || !target ||
      (action.kind === 'pass-light' && target === striker)) throw new Error('The light cannot be passed there.')
    target.acted = false
    state.relay = null
    state.last = action.kind === 'kindle' ? 'Kindled. Act again.' : 'The light passed to a companion.'
    return state
  }
  const actor = state.fighters.find(f => f.id === action.actor && f.health > 0 && !f.acted)
  if (!actor) throw new Error('Choose a fighter who can act.')
  const targetId = 'target' in action ? action.target : undefined
  const ally = state.fighters.find(f => f.id === targetId && f.health > 0)
  const foe = state.enemies.find(e => e.id === targetId && e.health > 0)
  switch (action.kind) {
    case 'strike':
    case 'technique': {
      if (!foe) throw new Error('Choose a standing enemy.')
      const technique = action.kind === 'technique'
      if (technique && state.focus < 1) throw new Error('Technique needs 1 Focus.')
      if (technique) state.focus--
      const elemental = state.input.preparation && foe.element
      const weakness = elemental ? actor.element === OPPOSED_ELEMENT[elemental] : foe.weak === actor.style
      const damage = actor.power + (technique ? 2 : 0) + (foe.barrier === 0 ? 2 : 0)
      foe.health = Math.max(0, foe.health - damage)
      foe.barrier = Math.max(0, foe.barrier - (weakness ? technique ? 2 : 1 : 0))
      if (elemental && weakness && !foe.dazzled && foe.health > 0) {
        foe.dazzled = true
        if (state.relay === undefined) state.relay = actor.id
      }
      state.last = foe.health === 0 ? 'Enemy defeated.' : foe.dazzled ? 'Dazzled.' :
        foe.barrier === 0 ? 'Break. This enemy misses its action.' : 'The strike landed.'
      break
    }
    case 'guard': {
      const target = action.target === 'lantern' ? state.lantern : ally
      if (!target) throw new Error('Guard a fighter or the lantern.')
      target.ward += 4 + actor.guard
      state.last = 'Guard is ready for the next enemy action.'
      break
    }
    case 'ration':
      if (!state.ration || !ally) throw new Error('Choose a standing fighter and an available ration.')
      ally.health = Math.min(ally.hp, ally.health + (state.input.preparation?.ration?.grade === 2 ? 8 : 6))
      state.ration = false
      state.last = 'The fighter recovered up to 6 HP.'
      break
    case 'rekindle': {
      const fallen = state.fighters.find(f => f.id === action.target && f.health === 0)
      if (!state.input.preparation || !fallen || state.focus < 1) throw new Error('Choose a Guttered fighter and 1 Focus.')
      state.focus--
      fallen.health = Math.ceil(fallen.hp / 2)
      fallen.acted = true
      state.last = 'The lantern rekindled a companion.'
      break
    }
    case 'duo-bloom':
      if (!state.input.preparation || !actor.duo || actor.duoUsed || !foe || state.focus < 2) throw new Error('Duo Bloom is unavailable.')
      state.focus -= 2
      actor.duoUsed = true
      foe.health = Math.max(0, foe.health - actor.power - 6)
      state.last = 'Duo Bloom.'
      break
    case 'full-bloom':
      if (!canFullBloom(state)) throw new Error('Full Bloom is unavailable.')
      state.focus -= 2
      state.fullBloomUsed = true
      for (const enemy of state.enemies) enemy.health = Math.max(0, enemy.health - 5)
      state.last = 'Full Bloom.'
      break
    default: throw new Error('Unknown battle command.')
  }
  actor.acted = true
  if (state.enemies.every(e => e.health === 0)) {
    state.result = 'victory'
    state.last = 'The Hollow fell quiet.'
  } else if (state.fighters.every(f => f.acted || f.health === 0) && !state.relay) enemyRound(state)
  return state
}

export function canFullBloom(state: HollowState) {
  return Boolean(state.input.preparation && !state.fullBloomUsed && state.focus >= 2 &&
    state.fighters.filter(fighter => fighter.health > 0).length >= 2 &&
    state.enemies.some(enemy => enemy.health > 0) && state.enemies.every(enemy => enemy.health === 0 || enemy.dazzled))
}
