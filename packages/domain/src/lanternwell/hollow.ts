export const STYLES = ['blade', 'spell', 'shot'] as const
export type Style = typeof STYLES[number]

export interface FighterSpec {
  id: string
  style: Style
  hp: number
  power: number
  guard: number
}

export interface EnemySpec {
  id: string
  name: string
  hp: number
  shield: number
  weak: Style
  power: number
}

export interface HollowInput {
  fighters: FighterSpec[]
  enemies: EnemySpec[]
  lantern: number
  focus: number
  ration: boolean
}

type Fighter = FighterSpec & { health: number; ward: number; acted: boolean }
type Enemy = EnemySpec & { health: number; barrier: number }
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
}

export type HollowAction =
  | { kind: 'light' }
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
  if (foe.health <= 0 || foe.barrier === 0) return null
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
  const actor = state.fighters.find(f => f.id === action.actor && f.health > 0 && !f.acted)
  if (!actor) throw new Error('Choose a fighter who can act.')
  const ally = state.fighters.find(f => f.id === action.target && f.health > 0)
  const foe = state.enemies.find(e => e.id === action.target && e.health > 0)
  switch (action.kind) {
    case 'strike':
    case 'technique': {
      if (!foe) throw new Error('Choose a standing enemy.')
      const technique = action.kind === 'technique'
      if (technique && state.focus < 1) throw new Error('Technique needs 1 Focus.')
      if (technique) state.focus--
      const weakness = foe.weak === actor.style
      const damage = actor.power + (technique ? 2 : 0) + (foe.barrier === 0 ? 2 : 0)
      foe.health = Math.max(0, foe.health - damage)
      foe.barrier = Math.max(0, foe.barrier - (weakness ? technique ? 2 : 1 : 0))
      state.last = foe.health === 0 ? 'Enemy defeated.' : foe.barrier === 0 ? 'Break. This enemy misses its action.' : 'The strike landed.'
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
      ally.health = Math.min(ally.hp, ally.health + 6)
      state.ration = false
      state.last = 'The fighter recovered up to 6 HP.'
      break
    default: throw new Error('Unknown battle command.')
  }
  actor.acted = true
  if (state.enemies.every(e => e.health === 0)) {
    state.result = 'victory'
    state.last = 'The Hollow fell quiet.'
  } else if (state.fighters.every(f => f.acted || f.health === 0)) enemyRound(state)
  return state
}
