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
  /** What a coven woman gives when you take her offer, and how far her mask cracks if you say what she lost. */
  offer: { light: 30, health: 0.6, breath: 6, known: 0.35 },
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
/** A Herald and her three masks. She moves twice a round: lightning for whoever last held the light, then a blow. */
export const MASKS_FIGHT = {
  light: 80,
  herald: { pace: 13, greed: 0.4 },
  masks: [{ health: 160, power: 20, bolt: 24 }, { health: 175, power: 27, bolt: 42 }, { health: 165, power: 33, bolt: 36 }],
} as const
