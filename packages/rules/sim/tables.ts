// Every table of odds in docs/rpg/definition.md and docs/foes.md, played with the real rules. tables.test.ts reads the page and holds it to
// these, and `pnpm --filter @farm/rules simulate` prints them.
import { costOf, standing, wouldDazzle, type Fight, type HeroSpec, type Move, type Order } from '../battle/battle'
import { RANKS, type Rank } from '../battle/covens'
import { ELEMENTS, FLOURISHES, PARTS, PETALS, type Element, type Petal } from '../battle/elements'
import { NUMBERS as N } from '../battle/numbers'
import { REGION_IDS, REGIONS, type RegionId } from '../battle/regions'
import { campaign } from './campaign'
import { fighterOf } from '../battle/sheets'
import { bond, cast, FIVE, order, panesFor, seeded } from './five'
import { careful, colours, strikes, type Player } from './players'
import { nights, play, rate, type Tally } from './run'

/** A table's rows, by the words in their first cell, with one number for each of its other columns. */
export type Table = Record<string, (number | null)[]>
const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0)
const pct = (n: number) => n * 100

/** Her opening: she's alone, and there are two buttons. */
function first(runs: number): Table {
  const alone = order('first', { heroes: [FIVE[0]!] }), up = (fight: Fight) => standing(fight.foes)
  const colour = (fight: Fight, at: string): Move => ({ do: fight.heroes[0]!.breath >= costOf(fight, 'colour') ? 'colour' : 'strike', at })
  const any = <T,>(list: T[], random: () => number) => list[Math.floor(random() * list.length)]!
  const row = (player: (fight: Fight, random: () => number) => Move) => {
    const all = Array.from({ length: runs }, (_, seed) => { const random = seeded(seed + 1); return play(fight => player(fight, random), { ...alone, seed: seed + 1 }) }), won = all.filter(one => one.over === 'won')
    return [pct(won.length / runs), won.length ? mean(won.map(one => one.light.now)) : null]
  }
  return {
    'Only Strike': row(fight => ({ do: 'strike', at: up(fight)[0]!.id })),
    'Tap anything': row((fight, random) => (random() < 0.5 ? colour(fight, any(up(fight), random).id) : { do: 'strike', at: any(up(fight), random).id })),
    'Use her colour, always on the nearest one': row(fight => colour(fight, up(fight)[0]!.id)),
    'Use her colour on either': row((fight, random) => colour(fight, any(up(fight), random).id)),
    'Knock both down': row(fight => { const open = up(fight).filter(foe => wouldDazzle(fight, fight.heroes[0]!, foe)); return colour(fight, (open.find(foe => foe.plan === 'swing') ?? open[0] ?? up(fight)[0]!).id) }),
  }
}
const wins = (one: Tally) => [pct(one.won), one.rounds]
const five = (runs: number): Table => ({
  'Only Strike': wins(rate(strikes, 'five', runs)),
  'Use everyone\'s colours, and nothing else': wins(rate(colours(), 'five', runs)),
  'Pass, shine the missing colour, strike together': wins(rate(colours({ glass: true }), 'five', runs)),
  'Keep the lantern covered': wins(rate(colours({ cover: true }), 'five', runs)),
})
const SUPPER = FIVE.map(one => bond(one.id, 2))
const evenings = (runs: number): Table => {
  const row = (more: Partial<Order>) => wins(rate(careful(), 'masks', runs, more))
  return {
    'None of it': row({}), 'You worked late': row({ noticed: true }), 'Supper for six': row({ bonds: SUPPER }),
    'An evening in with one of them': row({ bonds: FIVE.map(one => bond(one.id, one.id === 'gale' ? 4 : 1)) }),
  }
}
const talking = (runs: number): Table => {
  const row = (player: Player) => { const got = nights(player, runs); return [pct(got.reach), got.light, pct(got.heart)] }
  return { 'Always strike together': row(careful()), 'Always talk, and guess': row(careful({ talk: 'guess' })), 'Always talk, and read them right': row(careful({ talk: 'read' })) }
}
const night = (runs: number): Table => {
  const row = (player: Player, ...more: [Parameters<typeof nights>[2]?, Parameters<typeof nights>[3]?]) => { const got = nights(player, runs, ...more); return got.reach ? [pct(got.reach), got.light, pct(got.heart)] : [0, null, null] }
  return {
    'Only striking': row(strikes), 'Your five\'s own colours, no passing or glass': row(colours()),
    'Caught from behind four times in ten': row(careful(), n => (n % 5 < 2 ? 'caught' : 'met')), 'Meeting them head on': row(careful()),
    'The same, after working late': row(careful(), undefined, { noticed: true }), 'Flashing half of them': row(careful(), n => (n % 2 ? 'flash' : 'met')), 'Meeting them head on, after supper for six': row(careful(), undefined, { bonds: SUPPER }),
  }
}

/** Forty made-up teams, shaped like the real cast, with nothing of their own switched on yet. */
const TEAMS = (() => { const { sheets, teams } = cast(1); return teams.map(team => team.map(id => fighterOf(id, sheets[id]!))) })()
const plainly = ({ flourish: _, ...one }: HeroSpec): HeroSpec => one
const all = careful({ parts: true })
/** The same fights for all forty, with something changed about each woman: how often own colours win against three, and how
 * often a player who uses everything beats the Herald. */
export function across(change: (one: HeroSpec) => HeroSpec, runs: number): [number, number] {
  const rows = TEAMS.map(team => { const heroes = team.map(change), panes = panesFor(team); return [rate(colours(), 'five', runs, { heroes, panes }).won, rate(all, 'masks', runs, { heroes, panes }).won] as const })
  return [pct(mean(rows.map(([a]) => a))), pct(mean(rows.map(([, b]) => b)))]
}
const side = (one: HeroSpec, up: 0 | 1): Petal[] => [PETALS[one.style][up], PETALS[one.part][up], PETALS.strike[up], PETALS.stand[up], PETALS.full[up]]
const hers = (runs: number): Table => ({
  'Nothing of her own yet': across(plainly, runs), 'Her flourish': across(one => one, runs),
  'Every petal\'s first side': across(one => ({ ...plainly(one), petals: side(one, 0) }), runs), 'Every petal\'s second side': across(one => ({ ...plainly(one), petals: side(one, 1) }), runs),
})
const teams = (runs: number): Table => {
  const spread = (of: (heroes: HeroSpec[], panes: ReturnType<typeof panesFor>) => number) => { const list = TEAMS.map(team => pct(of(team, panesFor(team)))).sort((a, b) => a - b); return [list[3]!, mean(list), list[36]!] }
  return {
    'All five against three': spread((heroes, panes) => rate(careful(), 'five', runs, { heroes, panes }).won), 'The Herald': spread((heroes, panes) => rate(all, 'masks', runs, { heroes, panes }).won),
    'Reaching the square': spread((heroes, panes) => nights(all, Math.ceil(runs / 3), undefined, { heroes, panes }).reach),
  }
}

/** The two covens of each city, which a Queen's masks bring together. */
const CITY: Record<Element, Element> = { storm: 'steel', steel: 'storm', tide: 'dream', dream: 'tide', flame: 'radiance', radiance: 'flame', shade: 'frost', frost: 'shade', gale: 'thorn', thorn: 'gale' }
const covens = (runs: number): Table => Object.fromEntries(ELEMENTS.map(coven => [coven[0]!.toUpperCase() + coven.slice(1), RANKS.map((rank: Rank) => mean(TEAMS.map(heroes => {
  const other = rank === 'queen' ? CITY[coven] : undefined
  return pct(rate(all, 'lead', runs, { heroes, leads: [{ slot: coven, coven, rank, ...(other && { other }) }], panes: panesFor(heroes, [coven, ...(other ? [other] : [])]) }).won)
})))]))

/** Act III: a city's Herald with both Lieutenants back beside her. */
const beside = (runs: number): Table => Object.fromEntries((['storm', 'tide', 'flame', 'shade', 'gale'] as const).map(outer => {
  const inner = CITY[outer], name = (element: Element) => element[0]!.toUpperCase() + element.slice(1)
  return [`${name(outer)} and ${name(inner)}`, [mean(TEAMS.map(heroes => pct(rate(all, 'lead', runs, {
    heroes, panes: panesFor(heroes, [outer, inner]), leads: [{ slot: 'a', coven: outer, rank: 'herald' }, { slot: 'b', coven: outer, rank: 'lieutenant', back: true }, { slot: 'c', coven: inner, rank: 'lieutenant', back: true }],
  }).won)))]]
}))

/** How far each flourish moves the Herald's odds, in points, for the one woman in each team who can have it. */
export function flourishes(runs: number): Record<string, number> {
  const [, base] = across(plainly, runs)
  return Object.fromEntries(PARTS.flatMap(part => FLOURISHES[part].map(flourish => [flourish, across(one => (one.part === part ? { ...one, flourish } : plainly(one)), runs)[1] - base] as const)))
}

/** Each region's own kinds, a whole night through at its rank (docs/foes.md, "The kinds"): reaching its heart by care, the Light
 * that's left, and reaching it on the five's own colours alone. */
export const REGION_NAMES: Record<RegionId, string> = { well: 'The home crossing’s', 'storm-steel': 'Storm and Steel’s city', 'tide-dream': 'Tide and Dream’s city', 'flame-radiance': 'Flame and Radiance’s city', 'shade-frost': 'Shade and Frost’s city', 'gale-thorn': 'Gale and Thorn’s city', deep: 'The deep' }
const regions = (runs: number): Table => Object.fromEntries(REGION_IDS.map(region => {
  const kept = nights(careful(), runs, undefined, {}, region), own = nights(colours(), runs, undefined, {}, region)
  return [REGION_NAMES[region], [pct(kept.reach), kept.light, pct(own.reach)]]
}))

/** One save through a whole campaign (the battle spec, "Growing"): each region's rank, the night you first go down there, and
 * your lantern's rank as you do. */
const campaigns = (runs: number) => Array.from({ length: runs }, (_, seed) => campaign(seed + 1))
const campaignTable = (runs: number): Table => {
  const all = campaigns(runs)
  return Object.fromEntries(REGION_IDS.map(region => [REGION_NAMES[region], [REGIONS[region].rank, mean(all.map(one => one.arrive[region].night)), mean(all.map(one => one.arrive[region].rank))]]))
}
/** What each rank opens (HR24), and the night the same save gets there. Never, within the campaign, is left empty. */
export const GROWING: Record<string, number> = { 'A fourth pane, and everybody’s fourth skill': N.rank.other, 'The third keepsake': N.rank.charm, 'A fifth pane': N.rank.panes[4]!, 'A sixth pane': N.rank.panes[5]!, 'The top of the lantern': N.rank.most }
const growing = (runs: number): Table => {
  const all = campaigns(runs)
  return Object.fromEntries(Object.entries(GROWING).map(([row, rank]) => { const nights = all.map(one => one.reached[rank]).filter((night): night is number => night !== undefined); return [row, [rank, nights.length === all.length ? mean(nights) : null]] }))
}

/** What glass does for good play (HR18): how often a fight reaches a Full Bloom, played by somebody careful, with its glass and
 * without. A Full Bloom needs every foe knocked down at once, so a fight with a colour none of the five has needs a pane for it: the
 * sim's five can't answer two of the streets by themselves. */
function glass(runs: number): Table {
  const bloom = (encounters: readonly string[], glass: boolean) => pct(mean(encounters.map(id => rate(careful({ glass }), id, runs).blooms)))
  const row = (encounters: readonly string[]) => [bloom(encounters, true), bloom(encounters, false)]
  return { 'The five\'s first fight': row(['five']), 'A street the five can\'t answer by themselves': row(['glass', 'hunt']), 'A street the five can answer': row(['chain', 'quick']) }
}
/** HR32's "need it": each idea in the fight that teaches it, played without the idea and with it, by somebody who otherwise uses her
 * colours. Opposites in her opening, passing on her five's road, glass in their fight and guarding against two at the lantern. */
function need(runs: number): Table {
  const won = (player: Player, encounter: string) => pct(rate(player, encounter, runs).won), opening = first(runs)
  return {
    'Opposites: her opening, only striking': [opening['Only Strike']![0]!, opening['Knock both down']![0]!],
    'Passing: her five on the road, never passing': [won(colours(), 'chain'), won(colours({ glass: true }), 'chain')],
    'Glass: their fight, never shining': [won(colours(), 'five'), won(colours({ glass: true }), 'five')],
    'Guarding: two at the lantern at once, never guarding': [won(colours({ glass: true }), 'hunt'), won(colours({ glass: true, cover: true }), 'hunt')],
  }
}
export const TABLES = { first, five, evenings, talking, night, hers, teams, covens, beside, regions, campaign: campaignTable, growing, glass, need } satisfies Record<string, (runs: number) => Table>
/** How many times the page says each was tried. */
export const RUNS: Record<keyof typeof TABLES, number> = { first: 2000, five: 400, evenings: 250, talking: 150, night: 150, hers: 20, teams: 40, covens: 20, beside: 10, regions: 100, campaign: 6, growing: 6, glass: 100, need: 200 }
