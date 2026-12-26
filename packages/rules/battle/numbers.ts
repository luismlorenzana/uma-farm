// Every number that decides how hard the Hollow is. Change it here and nowhere else; the tests say what must stay true.

export const NUMBERS = {
  /** What a Heroine alone starts with, in her opening. */
  hero: { health: 52, power: 11, pace: 12, breath: 30 },
  /** Her body and her speed come from her part. */
  parts: {
    star: { health: 52, power: 11, pace: 12 }, trickster: { health: 46, power: 10, pace: 14 }, shield: { health: 66, power: 8, pace: 8 },
    healer: { health: 48, power: 8, pace: 9 }, muse: { health: 46, power: 9, pace: 11 },
  },
  /** What each thing costs in Breath, and what a plain hit and a guard give back. */
  colourCost: 4, partCost: 6, strikeBreath: 2, guardBreath: 4,
  /** How hard her colour hits by how she fights: one foe, one foe twice, or all of them. */
  colour: { blade: 1.5, shot: 0.85, spell: 0.8 },
  weakness: 1.5, ownColour: 0.5, dazzledTarget: 1.25,
  /** Damage varies by this much either way. Nothing misses. */
  spread: 0.05,
  /** Each pass makes the next hit stronger and gives some Breath. After the fourth, her skill is free. */
  pass: { step: 0.2, breath: 3, free: 4 },
  star: { hit: 1.9, chain: 0.35 }, heal: 26, bright: { more: 0.3, turns: 3 }, trouble: 0.9, crack: 5,
  /** Taking a hit for somebody, or with her feet planted. */
  guard: 0.5,
  /** The lantern's acts, in Light. Drawn in, it takes half. */
  shine: 4, rekindle: 12, drawn: 0.5,
  /** Everybody down at once: the dark closes in. */
  dark: 20,
  /** Her Colour fills by this much each time she's herself. Full, her next skill is free and half as hard again. */
  ring: { step: 34, more: 1.5 },
  /** What a lit bond does (HR27): a friend's extra hit, two steps in the chain, a lift, and the strike with your lantern. */
  bonds: { follow: 0.8, trusted: 2, radiant: 1.15, duo: 5 },
  /** Spark spent by everyone who fought, and by whoever struck with you. */
  spark: { fight: 2, boss: 10, duo: 20 },
  /** Walking the streets, in steps of about a metre and seconds. A raised lantern shows more and is seen from further (HR2). */
  streets: {
    speed: 4.4, stroll: 1.2, chase: 3.8, body: 0.3, back: -3.2, front: 4,
    notice: { lowered: 2.2, raised: 6 }, cone: 0.35, flash: 3.4, touch: 0.95, reach: { lowered: 3, raised: 6.8 },
    /** How near the shy one lets you, how long it takes to come out, and how far a bell carries. */
    shy: 3.4, coax: 2.2, bell: 16,
    rest: 1.4, alert: 0.55, lost: 1.6, giveUp: 8.5, pick: 1.1, lamp: 1.7, herald: 3.2,
  },
  /** What a lost thing leaves you if you answer it well, and how many panes your lantern can hold. */
  ask: { light: 10, panes: 6 },
  /** What flourishes do: Breath for whoever's covered, and how much more a heal does with the lantern nearly out. */
  flourish: { feeds: 6, lowlight: 0.8 },
  /** What petals do to a skill, by name. */
  petal: { through: 0.5, thrift: 2, focus: 1.5, warm: 3, long: 0.5, steady: 2.3, deep: 4, thorns: 2, all: 0.45, lift: 2 },
  /** What a coven woman gives when you take her offer, and how far her mask cracks if you say what she lost. */
  offer: { light: 30, health: 0.6, breath: 6, known: 0.35 },
} as const

/** A night out (HR3, HR5, HR7): how much Light you carry, and what everything on the way costs or gives. */
export const NIGHT = {
  light: 100,
  /** A flash that startles them, and being caught from behind. */
  flash: 2, caught: 10,
  /** What a lamp gives back, once a night each. */
  lamp: { light: 12, health: 0.4, breath: 12 },
  /** What the shy one leaves you. */
  shy: 8,
  /** Whoever was out stands up after the fight with this much of her health. */
  stands: 0.25,
  /** Beaten, you wake at the last lamp with at least this much Light. */
  wake: 45,
} as const

/** What each setting does to the foes and to the lantern. */
export const DIFFICULTY = {
  stroll: { foeHealth: 0.8, foePower: 0.7, light: 1 },
  normal: { foeHealth: 1, foePower: 1, light: 1 },
  hard: { foeHealth: 1.15, foePower: 1.15, light: 0.9 },
} as const
export type Difficulty = keyof typeof DIFFICULTY

/** The first fight: losable, and won by knocking the big one down before it lands. */
export const FIRST_FIGHT = {
  light: 40,
  small: { health: 60, power: 8, pace: 14, greed: 0.5 },
  big: { health: 90, power: 32, pace: 7, greed: 1 },
} as const
/** The first fight with all five: one foe for the chain, one nobody can answer without glass, and one that hunts. There are
 * two good ways through: glass, which is quick, and covering the lantern, which isn't. */
export const FIVE_FIGHT = {
  light: 60,
  small: { health: 110, power: 15, pace: 13, greed: 0.5 },
  big: { health: 190, power: 25, pace: 7, greed: 1 },
  hunter: { health: 120, power: 18, pace: 10, greed: 0.3 },
} as const
/** The streets' ordinary fights. Everything's lighter than the first fight with all five, because there are six in a night. */
export const STREET_FIGHTS = {
  small: { health: 74, power: 10, pace: 13, greed: 0.45 },
  hunter: { health: 86, power: 12, pace: 10, greed: 0.35 },
  big: { health: 125, power: 16, pace: 7, greed: 1 },
} as const
/** A Herald and her three masks. She moves twice a round: lightning for whoever last held the light, then a blow. */
export const MASKS_FIGHT = {
  light: 80,
  herald: { pace: 13, greed: 0.4 },
  masks: [{ health: 160, power: 20, bolt: 24 }, { health: 175, power: 27, bolt: 42 }, { health: 165, power: 33, bolt: 36 }],
} as const
