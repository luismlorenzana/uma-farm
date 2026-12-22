// Every number that decides how hard the Hollow is. Change it here and nowhere else; battle.test.ts says what must stay true.

export const NUMBERS = {
  /** What a Heroine starts with. */
  hero: { health: 52, power: 11, pace: 12, breath: 30 },
  /** Her colour costs Breath and a plain hit gives some back. */
  colourCost: 4, strikeBreath: 2,
  colour: 1.5, weakness: 1.5, ownColour: 0.5, dazzledTarget: 1.25,
  /** Damage varies by this much either way. Nothing misses. */
  spread: 0.05,
  /** Spark spent by everyone who fought. */
  spark: { fight: 2 },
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
  small: { health: 60, power: 8, pace: 14 },
  big: { health: 90, power: 32, pace: 7 },
} as const
