// Every number that decides how hard the Hollow is. Change it here and nowhere else; the tests say what must stay true.
import type { Element } from './elements'

export const NUMBERS = {
  /** What a Heroine alone starts with, in her opening. */
  hero: { health: 52, power: 11, pace: 12, breath: 30 },
  /** Her body and her speed come from her part. */
  parts: {
    striker: { health: 52, power: 11, pace: 12 }, trickster: { health: 46, power: 10, pace: 14 }, guard: { health: 66, power: 8, pace: 8 },
    support: { health: 48, power: 8, pace: 9 }, blaster: { health: 46, power: 9, pace: 11 },
  },
  /** What each skill costs in Breath: her colour, her part's two, and her colour the other way. And what a plain hit and a
   * guard give back. */
  cost: { colour: 4, part: 6, second: 8, other: 10 }, strikeBreath: 2, guardBreath: 4,
  /** How hard her colour hits by how she fights: one foe, one foe twice, or all of them. */
  colour: { blade: 1.5, shot: 0.85, spell: 0.8 },
  /** Her colour the other way: on all of them if she usually hits one, on one if she usually hits all. */
  other: { blade: 0.7, shot: 0.7, spell: 1.7 },
  weakness: 1.5, ownColour: 0.5, dazzledTarget: 1.25,
  /** Damage varies by this much either way. Nothing misses. */
  spread: 0.05,
  /** Each pass makes the next hit stronger and gives some Breath. After the fourth, her skill is free. */
  pass: { step: 0.2, breath: 3, free: 4 },
  /** A Striker's heavy hit, more for each link of the chain, and on a passed turn. Then her second: a plain one that finds
   * whoever's down. */
  striker: { hit: 1.9, chain: 0.35, passed: 1.1, second: 1.1, down: 1.8 },
  /** A Blaster's shot, and her volley. Both leave her drop. */
  blaster: { hit: 1, volley: 0.45 },
  heal: 26, trouble: 0.9, crack: 5,
  /** Lifts and drops last three of her own turns: a third more or less, and this far up or down the line. */
  states: { turns: 3, hit: 0.3, take: 0.3, pace: 6 },
  /** Taking a hit for somebody, or with her feet planted. */
  guard: 0.5,
  /** The lantern's acts, in Light. Drawn in, it takes half. A wide pane is weaker than a clear one. */
  shine: { clear: 4, wide: 8, ward: 6, deep: 6, hers: 6 }, wide: 0.7, rekindle: 12, drawn: 0.5,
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
  /** What a lost thing leaves you if you answer it well. */
  ask: { light: 10, /** And what it leaves besides, by its mood. */ proud: 2, shy: 3, cross: 2, wistful: 5 },
  /** The lantern's rank (HR24): from 1 to 50, by what you've done down there. The gap between it and where you are is all that
   * changes a fight, so numbers on the screen never grow. */
  rank: {
    most: 50, next: { from: 20, each: 4 }, gives: { fight: 10, boss: 60, lost: 5 },
    /** How much stronger one rank is, and how far a gap can go either way. */
    step: 0.04, gap: { least: 0.6, most: 1.7 },
    /** The rank each pane is carried from, her fourth skill, and the third keepsake. */
    panes: [1, 1, 1, 10, 20, 30], other: 10, charm: 15,
    /** This far below your lantern, a flash frees them on the spot, and a fight can rush itself. */
    far: 8,
  },
  charm: { few: 2, more: 3 },
  /** Days between keepsakes made at your workbench (docs/night.md, "The night's extras"). */
  make: 7,
  /** Nights down with you before each of her first three petals opens. The other two open in her own story. */
  petals: { nights: [1, 4, 9], tiers: ['friend', 'trusted'] },
  /** What flourishes do. The ones that aren't here need no number: `finisher`, `exposes`, `revives`, `jumps` and `keeps` among them. */
  flourish: {
    /** Strikers: a second hit from this link on, more for each friend who's out, on her first hit, against the last one left,
     * Breath for hitting whoever's down, a free heavy hit below this much health, and on whoever's swinging back. */
    encore: { from: 2, hit: 0.5 }, avenger: 0.15, opener: 1.4, duel: 1.1, breathes: 2, reckless: 0.5, 'cut-in': 1.3,
    /** Guards: Breath for whoever's covered, the lantern this full keeps her up, health for whoever's
     * covered, and what a blow on the lantern still does while she's in front of anybody. */
    feeds: 6, anchored: 0.7, shelters: 4, rampart: 0.85,
    /** Blasters: more for each foe standing, a sting at the start of each move, more from the next friend, and on whoever's
     * looking at the lantern. */
    scatters: 0.06, stings: 3, spots: 1.2, longshot: 1.2,
    /** Supports: more in the dark, health on top, a friend's lift for this long, a turn longer, Light, and Breath. */
    lowlight: 0.8, overflows: 10, pairs: 1, lingers: 1, hums: 2, steadies: 3,
    /** Tricksters: Light for an opening, how much softer her troubled hit, and a move longer. */
    pickpocket: 2, confuses: 0.85, outlasts: 1,
  },
  /** What petals do to a skill, by name. The first side of each leaves a fight about as hard as it was. */
  petal: {
    through: 0.15, thrift: 1, split: 1, focus: 0.9, warm: 1, long: 0.45, steady: 2.1, thorns: 1.1, hushed: 3, stains: 1, presses: 1.25, lift: 1, all: 0.4, deep: 1,
    catch: 1, pry: 1, share: 2, answer: 0.5, glow: 2, keep: 34,
  },
  /** What keepsakes do, for the ones with a number. */
  keepsake: { kindled: 34, breather: 4, lamplight: 1, patience: 1.2, farewell: 2, borrow: 2 },
  /** What a coven woman gives when you take her offer, and how far her mask cracks if you say what she lost. */
  offer: { light: 30, health: 0.6, breath: 6, known: 0.35 },
  /** A city's op on two fronts (docs/op.md): the Light both share, how much of her mask each foe sent home on the second front
   * takes, whether a crack on the first knocks the second down, what the second front faces, and whether losing it cuts the glass. */
  op: { light: 80, home: 0.15, crack: true, second: 'chain', cut: true },
} as const

/** A night out (HR3, HR5, HR7): how much Light you carry, and what everything on the way costs or gives. */
export const NIGHT = {
  light: 100,
  /** A flash that startles them, and being caught from behind. */
  flash: 2, caught: 10,
  /** What a lost thing far below your lantern leaves when a flash sends it home. */
  freed: 4,
  /** What a lamp gives back, once a night each. */
  lamp: { light: 12, health: 0.4, breath: 12 },
  /** A supper the café packed: what it gives the lantern, and how many you carry (HR5). */
  supper: { light: 15, carried: 3 },
  /** What the shy one leaves you. */
  shy: 8,
  /** Whoever was out stands up after the fight with this much of her health. */
  stands: 0.25,
  /** Beaten, you wake at the last lamp with at least this much Light. */
  wake: 45,
  /** The well's square (docs/night.md, "The well's square, and the run"): she's a Herald from this lantern rank, a Lieutenant before. */
  square: { herald: 10 },
  /** The run (HR6): a thing on tonight's list brings the lantern this many more rank points for each lamp lit before it was found. */
  run: 5,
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
/** The coven women (docs/foes.md). A mask is her rank's health and power, times the mask's, times her coven's. */
export const LEADS = {
  light: 80,
  she: { health: 165, power: 24, pace: 13, greed: 0.4 },
  /** What each mask is worth, and Storm's lightning against her own blow. */
  masks: { gentle: { health: 0.97, power: 0.833, bolt: 1.2 }, full: { health: 1.06, power: 1.125, bolt: 1.556 }, wild: { health: 1, power: 1.375, bolt: 1.09 } },
  /** How strong each of them is, on her health and her blows: a Lieutenant, a Herald, a Queen. Fitted so a team that plays well
   * beats each about three times in four. */
  covens: {
    storm: [1.3, 1, 0.87], steel: [1.2, 0.91, 0.81], tide: [1.27, 0.94, 0.86], dream: [1.4, 1.1, 0.92], flame: [1.4, 1.02, 0.91],
    radiance: [1.85, 1.28, 1.05], shade: [1.35, 0.99, 0.83], frost: [1.07, 0.8, 0.74], gale: [1.38, 1.01, 0.84], thorn: [1.17, 0.89, 0.81],
  } as Record<Element, readonly [number, number, number]>,
  /** A Lieutenant who's back beside her Herald, with one face left. And the Herald, who isn't alone. */
  back: { health: 0.3, power: 0.35, beside: 0.9 },
  /** Light to buy back what Steel has bought. */
  steel: { price: 6 },
  /** Each step of heat: how much harder she hits, how much more she takes, where she burns out, and where she starts behind her
   * own face. */
  flame: { hit: 0.1, take: 0.14, most: 4, hot: 2 },
  /** In the spotlight: her blows on whoever's in it, and the hits of whoever's in it. */
  radiance: { foe: 1.5, hers: 2 },
  /** A root's health, what each heals her by as she moves, and how many there can be. */
  thorn: { root: 16, heals: 6, most: 3 },
  /** Twists with a number: how much oftener she goes for the lantern, how long she's Veiled, every which move is a heavy one and
   * how hard, how long whoever cracks her mask is Dim, and who comes with her. */
  twists: { hungry: 0.25, veiled: 1, heavy: { every: 3, hit: 1.4 }, spite: 2, company: { health: 45, power: 7, pace: 11, greed: 0.4 } },
} satisfies Record<string, unknown>
/** What a freed woman's pane does, for the ones with a number: Storm's second bolt, how hot Flame makes her, how bright Radiance
 * does, and what Thorn mends. Then what her twist adds: health on top, Light off the price, and Breath for a friend. */
export const HERS = { storm: 0.8, flame: 1.4, radiance: 1.5, thorn: 6, footing: 8, hungry: 3, company: 3 } as const
/** What a lost thing does besides hitting: Breath a sapper takes and how softly it hits, and what a mender gives. */
export const PLANS = { sap: { breath: 5, hit: 0.6 }, mend: 16, shelter: 0.5 } as const
/** Each coven's rule in its half of its city's mirror (docs/night.md, "The covens' halves"), one knob each, in seconds, steps of
 * about a metre and Light. Storm: how long a raised lantern may stay up, and what the lightning costs. Shade: how far the
 * lantern reaches. Steel: the price of a find or a lamp. Tide: how often it turns. Dream: reflections for each walker. Flame:
 * how often the street heats, and how much further they notice you each time. Radiance: how long the spotlight takes to cross,
 * and how wide it is. Frost: how long you may stand still, and how long you're frozen. Gale: how often a gust comes, how far it
 * pushes, and how slow walking into it is. Thorn: how near a raised lantern withers a root. */
export const HALVES = {
  storm: { hold: 6, light: 5 }, shade: { reach: 0.5 }, steel: { price: 5 }, tide: { every: 20 }, dream: { reflections: 2 },
  flame: { every: 15, step: 1 }, radiance: { sweep: 12, wide: 2.2 }, frost: { still: 3, frozen: 2 }, gale: { every: 4, push: 1, against: 0.5 },
  thorn: { wither: 1.6 },
} as const
/** What a kind's habit does, for the ones with a number (docs/foes.md, "The kinds"): how much harder each move in time, for at
 * most how many; the Light a drain takes each move; how much harder on whoever it's called; each half of a hit that spreads;
 * and how long what it leaves on somebody lasts. */
export const KIND_HABITS = { rhythm: 0.1, beats: 4, drain: 2, calls: 1.5, spreads: 0.6, turns: 2 } as const
