// Uma Design's numbers for the Farm (uma-platform's docs/platform-app/README.md, "Uma Design"): every chart the design page
// draws for this game, computed here from the real rules and the simulator, never typed by hand. `pnpm design:export` writes
// it as JSON to .cache/design/design.json, which uma-platform's tools/design/sync.mjs reads. Numbers and the rules' own
// words only: no story text and no names. Each chart names the spec page its numbers come from.
import { TUNINGS, type Tuning } from '@luismlorenzana/uma-life'
import { gapOf } from '../battle/battle'
import { PARTS } from '../battle/elements'
import { toNext } from '../battle/module'
import { NUMBERS as N } from '../battle/numbers'
import { campaign } from './campaign'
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
  /** Life's tuning as this game plays it (the shared table, with whatever it passes to `tuneLife` over it), for Life's
   * simulator in uma-platform. */
  life: { tuning: Tuning; spec: { path: string; label: string } }
  /** The game's stores, once it has them (uma-life's `stores()`); null until then. */
  stores: null
}

const SPEC = 'docs/rpg/definition.md'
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
      series: [{ id: 'won', label: 'Won', values: tallies.map(t => round(t.won * 100)) }, { id: 'rounds', label: 'Rounds to win', values: tallies.map(t => round(t.rounds)) }], facet: true,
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

const BAR_WORD: Record<keyof Tuning['bar'], string> = {
  talk: 'A talk', hand: 'A hand', eat: 'A meal', outing: 'An outing', introduce: 'An introduction', road: 'The road', lands: 'A way that lands',
  supper: 'Supper', out: 'A night out', festival: 'A festival', birthday: 'Her birthday', notTonight: 'Not tonight',
}
/** Bonds: what time together fills, the pace of her road, and what the night spends. */
function bonds(tuning: Tuning): Chart[] {
  const bar = Object.entries(tuning.bar) as [keyof Tuning['bar'], number][]
  const steps = Object.entries(tuning.pace).filter(([step]) => step !== 'met' && step !== 'ending')
  return [
    { id: 'bonds.fill', pillar: 'bonds', title: 'What time together fills her bar with', kind: 'bar', spec: { path: 'docs/life.md', label: 'The Farm’s own Spark pace' },
      x: { label: 'Time together', values: bar.map(([k]) => BAR_WORD[k]) }, y: { label: 'Points' }, series: [{ id: 'points', label: 'Points', values: bar.map(([, n]) => n) }] },
    { id: 'bonds.pace', pillar: 'bonds', title: 'Her road: time together before each step', kind: 'bar', spec: { path: 'docs/life.md', label: 'The shared calendar' },
      x: { label: 'Step', values: steps.map(([step]) => step) }, y: { label: 'Times together' },
      series: [{ id: 'together', label: 'Times together', values: steps.map(([, p]) => p.together) }, { id: 'dates', label: 'Dates', values: steps.map(([, p]) => p.dates ?? 0) }] },
    { id: 'bonds.spend', pillar: 'bonds', title: 'What a night spends of her Spark', kind: 'bar', spec: { path: SPEC, label: 'HR28' },
      x: { label: 'In the Hollow', values: ['A fight', 'A boss', 'A Duo Bloom'] }, y: { label: 'Spark' },
      series: [{ id: 'spark', label: 'Spark', values: [N.spark.fight, N.spark.boss, N.spark.duo] }] },
  ]
}

/** Everything the design page reads for the Farm. `runs` and `seeds` keep the test quick; the export plays more. */
export function designExport({ runs = 200, seeds = 5, builtAt = new Date().toISOString() } = {}): DesignExport {
  const tuning = TUNINGS.farm
  return {
    schema: 1, game: 'farm', builtAt,
    charts: [...fight(runs), ...growth(seeds), ...bonds(tuning)],
    life: { tuning, spec: { path: 'docs/life.md', label: 'The Farm’s own Spark pace' } },
    stores: null,
  }
}
