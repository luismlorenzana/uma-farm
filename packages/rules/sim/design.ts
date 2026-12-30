// Uma Design's numbers for the Farm (uma-platform's docs/platform-app/README.md, "Uma Design"): every chart the design page
// draws for this game, computed here from the real rules and the simulator, never typed by hand. `pnpm design:export` writes
// it as JSON to .cache/design/design.json, which uma-platform's tools/design/sync.mjs reads. Numbers and the rules' own
// words only: no story text and no names. Each chart names the spec page its numbers come from.
import { DEFAULT_TUNING, type Tuning } from '@luismlorenzana/uma-life'
import { gapOf } from '../battle/battle'
import { PARTS } from '../battle/elements'
import { toNext } from '../battle/module'
import { NUMBERS as N } from '../battle/numbers'
import { CONTEST } from '../contest'
import { FARM_TUNING } from '../world/spark'
import { GATHER, ribbonCost, SHORT, STORES, UPKEEP, type Store } from '../world/upkeep'
import { best, byPart, contestOdds, opOdds } from './bigger'
import { campaign } from './campaign'
import { deskSeason, playedYear } from './place'
import { careful, colours, strikes } from './players'
import { rate } from './run'

export type Pillar = 'bonds' | 'place' | 'fight' | 'bigger'
export interface Chart {
  /** Stable across exports, so the page can set the three games' charts of one id side by side. */
  id: string
  pillar: Pillar
  title: string
  kind: 'bar' | 'line'
  /** The page in this repo the numbers come from, and the part of it. */
  spec: { path: string; label: string }
  x: { label: string; values: (string | number)[] }
  y: { label: string; unit?: string }
  series: { id: string; label: string; values: (number | null)[] }[]
  /** Each series in its own small chart, on its own scale (for series measured in different things). */
  facet?: boolean
  note?: string
}
export interface DesignExport {
  schema: 1
  game: 'farm'
  builtAt: string
  charts: Chart[]
  /** Life's tuning as this game plays it (the shared table, with whatever it passes to `tuneLife` over it): uma-platform draws
   * what time together fills, her road's pace and Life's simulator from it. */
  life: { tuning: Tuning; spec: { path: string; label: string } }
  /** The game's stores (uma-life's `stores()`, docs/city.md, "Upkeep" and "Gathering"): each store, the dials that settle them,
   * and their season as somebody plays it. */
  stores: { spec: { path: string; label: string }; stores: { id: Store; label: string; start: number; cap: number }[]; dials: Record<string, Partial<Record<Store, number>>>; season: { days: number[]; have: Record<Store, number[]> } }
}

const SPEC = 'docs/rpg/definition.md', CITY_SPEC = 'docs/city.md', OP_SPEC = 'docs/op.md', CONTEST_SPEC = 'docs/contests.md', LIFE_SPEC = 'docs/life.md'
const STORE_WORD: Record<Store, string> = { power: 'Power', fuel: 'Lamp fuel', budget: 'The budget' }
/** The Farm's own Life table: the shared one, with what the game passes to `tuneLife` over it. */
const farmTuning = (): Tuning => ({ ...DEFAULT_TUNING, ...FARM_TUNING, bar: { ...DEFAULT_TUNING.bar, ...FARM_TUNING.bar } })
const round = (n: number, places = 1) => Math.round(n * 10 ** places) / 10 ** places
const PART_WORD: Record<(typeof PARTS)[number], string> = { striker: 'Striker', guard: 'Guard', blaster: 'Blaster', support: 'Support', trickster: 'Trickster' }

/** The fight: her part's body, what her skills cost, and how often each way of playing wins. */
function fight(runs: number): Chart[] {
  const parts = PARTS.map(p => N.parts[p])
  const five = [['Only Strike', strikes], ['Everyone’s colours', colours()], ['Pass, shine, strike together', colours({ glass: true })], ['Keep the lantern covered', colours({ cover: true })], ['A careful player', careful()]] as const
  const tallies = five.map(([, player]) => rate(player, 'five', runs))
  return [
    { id: 'fight.parts', pillar: 'fight', title: 'Her part: health, power and pace', kind: 'bar', spec: { path: SPEC, label: 'HR22, her sheet' }, facet: true,
      x: { label: 'Part', values: PARTS.map(p => PART_WORD[p]) }, y: { label: 'Points' },
      series: [{ id: 'health', label: 'Health', values: parts.map(p => p.health) }, { id: 'power', label: 'Power', values: parts.map(p => p.power) }, { id: 'pace', label: 'Pace', values: parts.map(p => p.pace) }] },
    { id: 'fight.costs', pillar: 'fight', title: 'What a skill costs, and what gives Breath back', kind: 'bar', spec: { path: SPEC, label: 'HR8 to HR21, Breath' },
      x: { label: 'Act', values: ['Her colour', 'Her part’s first', 'Her part’s second', 'Her colour the other way', 'A plain strike gives', 'A guard gives', 'A pass gives'] }, y: { label: 'Breath' },
      series: [{ id: 'breath', label: 'Breath', values: [N.cost.colour, N.cost.part, N.cost.second, N.cost.other, N.strikeBreath, N.guardBreath, N.pass.breath] }],
      note: `She starts a fight with ${N.hero.breath} Breath.` },
    { id: 'fight.winrate', pillar: 'fight', title: 'How often a five wins at the well, by how it plays', kind: 'bar', spec: { path: SPEC, label: 'The simulator’s odds' },
      x: { label: 'How it plays', values: five.map(([word]) => word) }, y: { label: 'Fights won', unit: '%' },
      series: [{ id: 'won', label: 'Won', values: tallies.map(t => round(t.won * 100)) }, { id: 'rounds', label: 'Rounds to win', values: tallies.map(t => (t.won ? round(t.rounds) : null)) }], facet: true,
      note: `${runs} seeded fights each, played with the real rules.` },
  ]
}

/** Growing: the lantern's rank by night across a campaign, what a rank gap does to a fight, and points to each rank. */
function growth(seeds: number): Chart[] {
  const runs = Array.from({ length: seeds }, (_, i) => campaign(i + 1))
  const nights = Math.max(...runs.map(r => r.nights))
  const rankOn = (reached: Record<number, number>, night: number) => Math.max(1, ...Object.entries(reached).filter(([, n]) => n <= night).map(([rank]) => Number(rank)))
  const byNight = Array.from({ length: nights }, (_, i) => round(runs.reduce((sum, r) => sum + rankOn(r.reached, i + 1), 0) / runs.length))
  const gaps = Array.from({ length: 41 }, (_, i) => i - 20)
  const ranks = Array.from({ length: N.rank.most - 1 }, (_, i) => i + 1)
  return [
    { id: 'growth.rank', pillar: 'fight', title: 'The lantern’s rank, night by night, across the campaign', kind: 'line', spec: { path: SPEC, label: 'HR24, growing' },
      x: { label: 'Night', values: byNight.map((_, i) => i + 1) }, y: { label: 'Rank' },
      series: [{ id: 'rank', label: 'Rank', values: byNight }], note: `A careful player, one night a day, the mean of ${seeds} seeded campaigns.` },
    { id: 'growth.gap', pillar: 'fight', title: 'What a rank gap does to a fight', kind: 'line', spec: { path: SPEC, label: 'HR24, the gap' },
      x: { label: 'Region rank minus your lantern’s, at rank 20', values: gaps }, y: { label: 'Foes’ strength', unit: '×' },
      series: [{ id: 'gap', label: 'Strength', values: gaps.map(g => round(gapOf(20, 20 + g), 3)) }] },
    { id: 'growth.next', pillar: 'fight', title: 'Points to the next rank', kind: 'line', spec: { path: SPEC, label: 'HR24, ranks' },
      x: { label: 'Rank', values: ranks }, y: { label: 'Points' },
      series: [{ id: 'points', label: 'Points', values: ranks.map(toNext) }], note: `A fight gives ${N.rank.gives.fight}, a boss ${N.rank.gives.boss}.` },
  ]
}

/** Bonds: what a night spends of her Spark, and what time together fills it by, on the Farm's own table beside Life's shared one. */
function bonds(): Chart[] {
  const farm = farmTuning(), times = [['A talk', 'talk'], ['A meal', 'eat'], ['Supper at the long table', 'supper'], ['A festival', 'festival'], ['An evening out', 'out']] as const
  return [
    { id: 'bonds.spend', pillar: 'bonds', title: 'What a night spends of her Spark', kind: 'bar', spec: { path: SPEC, label: 'HR28' },
      x: { label: 'In the Hollow', values: ['A fight', 'A boss', 'A Duo Bloom'] }, y: { label: 'Spark' },
      series: [{ id: 'spark', label: 'Spark', values: [N.spark.fight, N.spark.boss, N.spark.duo] }] },
    { id: 'bonds.fill', pillar: 'bonds', title: 'What time together fills her Spark by: the Farm beside Life’s shared table', kind: 'bar', spec: { path: LIFE_SPEC, label: 'The Farm’s own Spark pace' },
      x: { label: 'Time together', values: times.map(([word]) => word) }, y: { label: 'Spark' },
      series: [{ id: 'farm', label: 'The Farm', values: times.map(([, key]) => farm.bar[key]) }, { id: 'shared', label: 'Life’s shared table', values: times.map(([, key]) => DEFAULT_TUNING.bar[key]) }],
      note: 'Food from the farms carries real colour, so a meal and a supper fill more, and a festival is all colour. Her Ember night fills to full in both.' },
  ]
}

/** The place you run: the city's stores over a year as somebody plays it, the projects a season at the desk opens with the council
 * voting, and what the budget pays and earns. */
function place(seeds: number): Chart[] {
  const year = playedYear(), open = Array.from({ length: seeds }, (_, i) => deskSeason(60, i + 1)), days = open[0]!.map((_, i) => i + 1)
  return [
    { id: 'place.stores', pillar: 'place', title: 'The city’s three stores over a year, as somebody plays it', kind: 'line', spec: { path: CITY_SPEC, label: 'Gathering, the pace' }, facet: true,
      x: { label: 'Day', values: year.days }, y: { label: 'In store' },
      series: STORES.map((store) => ({ id: store, label: STORE_WORD[store], values: year.have[store] })),
      note: `Four nights a week, three meals a week from the garden menu, a shift a week, gathering every four days, the ribbons and the market as they come, the dial weekly. Never short; caps ${STORES.map((store) => `${STORE_WORD[store].toLowerCase()} ${UPKEEP.stores[store].cap}`).join(', ')}.` },
    { id: 'place.projects', pillar: 'place', title: 'The city’s projects open, a season at the desk with the council voting', kind: 'line', spec: { path: CITY_SPEC, label: 'The council’s pace' },
      x: { label: 'Day', values: days }, y: { label: 'Projects open' },
      series: [{ id: 'open', label: 'Open', values: days.map((_, i) => round(open.reduce((sum, one) => sum + one[i]!, 0) / open.length)) }],
      note: `Somebody who answers every day, sides with the quarter that’s behind and cuts every ribbon the day it’s ready; the mean of ${seeds} saves. Fifteen public works in all, her projects besides.` },
    { id: 'place.budget', pillar: 'place', title: 'What the budget pays for, and what brings it in', kind: 'bar', spec: { path: CITY_SPEC, label: 'Gathering' },
      x: { label: 'Each', values: ['A first-rank ribbon', 'A second-rank ribbon', 'A third-rank ribbon', 'Her project’s ribbon', 'The gardens, once', 'A lot at the market, dearest', 'A shift', 'A trade run', 'The gardens, a day', 'The shops, a day', 'The steady dial, a day'] }, y: { label: 'The budget' },
      series: [
        { id: 'pays', label: 'Pays', values: [ribbonCost({ rank: 1 }), ribbonCost({ rank: 2 }), ribbonCost({ rank: 3 }), ribbonCost({}), GATHER.gardens.setup, GATHER.market.lot * GATHER.market.high, null, null, null, null, null] },
        { id: 'brings', label: 'Brings', values: [null, null, null, null, null, null, GATHER.shift.budget, UPKEEP.runs.trade.brings.budget, UPKEEP.sources.gardens.daily.budget, UPKEEP.sources.shops.daily.budget, UPKEEP.orders.steady.budget] },
      ] },
  ]
}

/** The bigger mode: how often a festival contest is won by how you seat it, and how often a careful player frees a city's op by the
 * Light the city's readiness starts it on. */
function bigger(tries: number, seeds: number): Chart[] {
  const ways = [['By part alone', byPart, 0], ['Planning', best, 0], ['Planning, the city cheering once', best, 1], ['Planning, the city cheering twice', best, 3]] as const
  const kept = [0, 1, 2, 3], lights = kept.map((n) => N.op.light + n * SHORT.op.light)
  return [
    { id: 'bigger.contest', pillar: 'bigger', title: 'How often a festival contest is won, by how you seat your five', kind: 'bar', spec: { path: CONTEST_SPEC, label: 'How hard it is' },
      x: { label: 'How you seat them', values: ways.map(([word]) => word) }, y: { label: 'Contests won', unit: '%' },
      series: [{ id: 'won', label: 'Won', values: ways.map(([, play, city]) => round(contestOdds(play, city, tries) * 100)) }],
      note: `${tries} festivals each, five events against two of the quarters’ clubs; a cheer is worth ${CONTEST.cheer}, and more with the city behind it.` },
    { id: 'bigger.op', pillar: 'bigger', title: 'How often a careful player frees a city’s op, by the city’s readiness', kind: 'bar', spec: { path: OP_SPEC, label: 'The op, and the city’s readiness' },
      x: { label: 'Stores kept up before the op', values: kept.map((n, i) => `${n} of 3 · ${lights[i]} Light`) }, y: { label: 'Ops freed', unit: '%' },
      series: [{ id: 'won', label: 'Freed', values: lights.map((light) => round(opOdds(light, seeds) * 100)) }],
      note: `Three teams on the second front, held first; ${seeds} seeded ops each. Each store kept up adds ${SHORT.op.light} to the op’s one Light.` },
  ]
}

/** Everything the design page reads for the Farm. `runs` and `seeds` keep the test quick; the export plays more. */
export function designExport({ runs = 200, seeds = 5, builtAt = new Date().toISOString() } = {}): DesignExport {
  const year = playedYear()
  return {
    schema: 1, game: 'farm', builtAt,
    charts: [...fight(runs), ...growth(seeds), ...bigger(runs * 3, seeds * 8), ...bonds(), ...place(Math.max(2, seeds))],
    life: { tuning: farmTuning(), spec: { path: LIFE_SPEC, label: 'The Farm’s own Spark pace' } },
    stores: { spec: { path: CITY_SPEC, label: 'Upkeep and gathering' }, stores: STORES.map((id) => ({ id, label: STORE_WORD[id], ...UPKEEP.stores[id] })), dials: UPKEEP.orders, season: { days: year.days, have: year.have } },
  }
}
