// Every number the city's defence uses (docs/defence.md, "Cheap to change"). Distances are metres, one tile of a quarter's
// layout each; times are seconds of the fight, played in steps of `tick`.
export const DEFENCE = {
  /** One step of the fight, in seconds. The screen plays ten a second, twenty at double speed. */
  tick: 0.1,
  /** The quarter's light at its heart: a shadow that reaches it takes its bite, and at nothing the quarter's lost. */
  hold: 20,
  /** Waves a breach comes in, the seconds before the first and between the others, and between shadows of a wave. */
  waves: 5, first: 10, gap: 8, spawn: 1.1,
  /** Shadows in wave n (from 0): `base + more × n`, on top of the coven woman in the last. */
  count: { base: 6, more: 2 },
  /** A shadow: health in wave n is `health + perWave × n`, times its plan's; its speed in metres a second; what it bites off the
   * heart. Each season of the year past the first adds `season` to its health, four at most (docs/defence.md, "Shadows"). */
  shadow: { health: 34, perWave: 10, speed: 1.3, bite: 1, season: 0.15, seasons: 4 },
  /** What each plan of the sixteen kinds makes of a shadow: its speed and health against the plain one, and its trick. */
  plans: {
    nip: { speed: 1.25, health: 0.8 },
    swing: { speed: 0.8, health: 1.7 },
    shelter: { speed: 0.85, health: 1.2, armour: 0.5 },
    sap: { speed: 1, health: 1, sap: 1 },
    mend: { speed: 0.95, health: 1, mend: 2 },
  },
  /** How near a sapper hurts a tower, and a mender mends the others. */
  near: { sap: 1.6, mend: 2.5 },
  /** Her bite takes this, a pair's second comes with it, a drainer's bite is doubled. */
  drain: 2,
  /** The coven woman at the last wave's heart: health by rank (0, 1, 2), speed and bite. */
  coven: { health: 600, perRank: 140, speed: 0.55, bite: 8 },
  /** Light, spent on upgrades: what you start with, what each shadow sent home brings, and the two upgrades' costs. */
  light: { start: 30, home: 3, upgrade: [25, 45] },
  /** Each level of a tower against the first: its hit, its reach. */
  levels: { hit: [1, 1.5, 2.1], reach: [1, 1.15, 1.3] },
  /** A tower's health, and what a repair between waves gives back (all of it). */
  health: 10,
  /** The towers: reach, hit, seconds between, and their tricks. `lamp` and `substation` are the city's own; the rest come from
   * active facilities, one each, by the effect each gives (docs/city.md, "Facilities"). */
  towers: {
    lamp: { reach: 3.5, hit: 5, every: 1.2 },
    substation: { reach: 4, hit: 4, every: 4, slow: 0.4, slowFor: 2 },
    lamps: { reach: 4.5, hit: 11, every: 1.6 },
    ways: { reach: 3.2, hit: 0, every: 0.5, slow: 0.5, slowFor: 0.6 },
    suppers: { reach: 0, hit: 0, every: 10, mends: 1 },
    bench: { reach: 4, hit: 3, every: 1, repairs: 1, repairEvery: 3 },
    camp: { reach: 0, hit: 0, every: 6, light: 2 },
    cheer: { reach: 4, hit: 0, every: 1, lift: 0.3 },
  },
  /** Your five: her reach by her way of fighting, seconds between hits as `pace ÷ cooldown`, her hit from her part's power, what a
   * lit lamp under her adds, and what she does to the shadow she's meant to answer. */
  heroes: {
    reach: { blade: 2.4, spell: 3.6, shot: 5 },
    cooldown: 12,
    lit: 1.25,
    answer: 2,
    /** Her part's own: a striker's finish below half health, a guard's slow in her reach, a blaster's splash, a support's quicker
     * neighbours, and a trickster's push back every so many hits. */
    striker: 1.5, guard: 0.35, blaster: { share: 0.5, near: 1.5 }, support: { quicker: 0.8, near: 3.5 }, trickster: { every: 4, back: 2 },
  },
  /** Before the fight (docs/defence.md, "The ledger"): power a facility's tower and the substation draw, fuel a lamp, and a repair. */
  ledger: { power: 1, substation: 2, fuel: 1, repair: 2 },
  /** When breaches come: the first day, then every so many days, and not within `lull` days of the last for a shortfall. */
  schedule: { first: 8, every: 5, lull: 2 },
  /** Holding gladdens the quarter; losing dims it for so many days. */
  held: { standing: 1 }, lost: { days: 3 },
} as const
