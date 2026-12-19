import { regionalPhaseKey } from '../region/turn'
import { chapterCity, playableScripts, type ChapterNode, type ChapterScript, type LanternwellEdition, type Stance } from './campaign'
import type { LanternwellChapter } from './catalog'
import { beginHollow, hollowStep, type HollowAction, type HollowInput, type HollowState } from './hollow'
import { advanceHome, bondBonus, EMPTY_BOND, farmWork, lotId, newLanternwellHome, reserveHomeLot, setCrewJob, takeHomeLot,
  visitHome, type CrewJob, type FarmJob, type LanternwellHome, type HomeVisit } from './home'

export const LANTERNWELL_SAVE_VERSION = 2

interface Checkpoint {
  surface: 'home' | 'road'
  place: string
  phase: string
  spent: number
}
interface FrontRecord { input: HollowInput; actions: HollowAction[] }
export interface ChapterRun {
  chapter: string
  node: string
  line: number
  entry: Checkpoint
  seen: string[]
  choices: Record<string, string>
  stance: Stance
  fronts: FrontRecord[]
  battle?: FrontRecord & { state: HollowState }
}
export interface ChapterReceipt {
  chapter: string
  entry: Checkpoint
  seen: string[]
  choices: Record<string, string>
  fronts: FrontRecord[]
  ending: string
  followup?: string
  visited?: boolean
}
interface Gear { blade?: true; charm?: true }

export interface LanternwellPlay {
  home: LanternwellHome
  road: { stop?: string; opened: Record<string, string>; delivered: Record<string, number> }
  journal: Record<string, ChapterReceipt>
  gear: Record<string, Gear>
  fittings: number
  active?: ChapterRun
}

export type LanternwellCommand =
  | { kind: 'home-advance'; phase: string }
  | { kind: 'work'; phase: string; farm: string; job: FarmJob; lot?: string }
  | { kind: 'crew'; farm: string; job: CrewJob }
  | { kind: 'reserve'; lot: string; count: number }
  | { kind: 'visit'; phase: string; actor: string; visit: HomeVisit; base?: string }
  | { kind: 'order'; city: string; farm: string }
  | { kind: 'followup'; phase: string; chapter: string }
  | { kind: 'travel'; place: string }
  | { kind: 'start'; chapter: string }
  | { kind: 'next' | 'skip' | 'retry' | 'advance-front' | 'finish'; node: string }
  | { kind: 'choose'; node: string; option: string }
  | { kind: 'craft'; node: string; actor: string; lot: string; gear: 'blade' | 'charm' }
  | { kind: 'deploy'; node: string; ration?: string }
  | { kind: 'fight'; node: string; action: HollowAction }

export function makeLanternwellRules(edition: LanternwellEdition) {
  return { edition, scripts: playableScripts(edition), chapters: new Map(edition.chapters.map(chapter => [chapter.id, chapter])),
    places: new Map(edition.places.map(place => [place.id, place])), people: new Map(edition.people.map(person => [person.id, person])),
    cities: new Set(edition.areas.filter(area => area.kind === 'city').map(area => area.id)),
    teams: new Map(edition.teams.map(team => [team.number, team])) }
}

export type LanternwellRules = ReturnType<typeof makeLanternwellRules>

export function newLanternwellPlay(rules: LanternwellRules): LanternwellPlay {
  return { home: newLanternwellHome(rules.edition), road: { opened: {}, delivered: {} }, journal: {}, fittings: 1, gear: {} }
}

export type ChapterAccess = 'Planned' | 'Needs chapters' | 'Travel required' | 'Ready here' | 'Continue' | 'Other chapter active' | 'Completed'

function atEntrance(rules: LanternwellRules, play: LanternwellPlay, chapter: LanternwellChapter, script: ChapterScript) {
  const city = chapterCity(rules.edition, chapter)
  if (!city || script.entry === play.road.stop) return true
  const arrival = play.road.stop ? rules.places.get(play.road.stop) : undefined
  return chapter.kind === 'arrive' && arrival?.area === city && (arrival.kind === 'station' || arrival.id === 'seagate-ferry-hall')
}

export function chapterAccess(rules: LanternwellRules, play: LanternwellPlay, chapter: LanternwellChapter): ChapterAccess {
  if (Object.hasOwn(play.journal, chapter.id)) return 'Completed'
  if (play.active?.chapter === chapter.id) return 'Continue'
  const script = rules.scripts.get(chapter.id)
  if (!script) return 'Planned'
  if (chapter.needs.some(need => !Object.hasOwn(play.journal, need))) return 'Needs chapters'
  if (play.active) return 'Other chapter active'
  return atEntrance(rules, play, chapter, script) ? 'Ready here' : 'Travel required'
}

export function activeNode(rules: LanternwellRules, run: ChapterRun) {
  return rules.scripts.get(run.chapter)?.nodes.find(node => node.id === run.node)
}

function go(run: ChapterRun, node: string): ChapterRun {
  return { ...run, node, line: 0, seen: [...run.seen, node], battle: undefined }
}

function beginChapter(play: LanternwellPlay, rules: LanternwellRules, id: string): LanternwellPlay {
  const chapter = rules.chapters.get(id)
  const script = rules.scripts.get(id)
  if (!chapter || !script || chapterAccess(rules, play, chapter) !== 'Ready here') throw new Error('This chapter cannot start here.')
  const surface = chapterCity(rules.edition, chapter) ? 'road' : 'home'
  const entry: Checkpoint = { surface, place: surface === 'road' ? play.road.stop ?? script.entry : script.entry,
    phase: regionalPhaseKey(play.home.turn), spent: play.home.turn.spent }
  return { ...play, active: { chapter: id, node: script.start, line: 0, entry, seen: [script.start], choices: {}, stance: 'guard', fronts: [] } }
}

export function fighterPreview(play: LanternwellPlay, node: Extract<ChapterNode, { kind: 'encounter' }>) {
  return node.fighters.map(fighter => {
    const bonus = bondBonus(Object.hasOwn(play.home.bonds, fighter.id) ? play.home.bonds[fighter.id]! : EMPTY_BOND)
    const gear = Object.hasOwn(play.gear, fighter.id) ? play.gear[fighter.id] : undefined
    return { ...fighter, hp: 14 + bonus.hp, power: 3 + (gear?.blade ? 1 : 0), guard: bonus.guard + (gear?.charm ? 1 : 0) }
  })
}

function settleOrders(play: LanternwellPlay, home: LanternwellHome): LanternwellPlay {
  if (home.turn.day === play.home.turn.day) return { ...play, home }
  const pending = { ...home.orders }
  const delivered = { ...play.road.delivered }
  let fittings = play.fittings
  for (const order of Object.values(home.orders)) {
    const lot = home.lots[lotId(order.farm, 'ration', 1)]
    if (!lot || lot.quantity <= lot.reserved) continue
    home = takeHomeLot(home, lot.id, 'ration', 1)
    delivered[order.city] = (delivered[order.city] ?? 0) + 1
    delete pending[order.city]
    fittings++
  }
  return { ...play, home: { ...home, orders: pending }, road: { ...play.road, delivered }, fittings }
}

type ChapterCommand = Extract<LanternwellCommand, { node: string }>
function advanceChapter(rules: LanternwellRules, play: LanternwellPlay, command: ChapterCommand): LanternwellPlay {
  const run = play.active
  const node = run && activeNode(rules, run)
  if (!run || !node || node.id !== command.node) throw new Error('That chapter step already changed.')
  const next = (active: ChapterRun): LanternwellPlay => ({ ...play, active })
  switch (command.kind) {
    case 'next':
    case 'skip':
      if (node.kind !== 'scene') break
      return next(command.kind === 'next' && run.line + 1 < node.lines.length ? { ...run, line: run.line + 1 } : go(run, node.next))
    case 'choose': {
      if (node.kind !== 'choice') break
      const option = node.options.find(option => option.id === command.option)
      if (!option) break
      return next(go({ ...run, choices: { ...run.choices, [node.id]: option.id }, stance: option.stance }, option.next))
    }
    case 'craft': {
      if (node.kind !== 'camp' || !rules.people.has(command.actor) || (command.gear !== 'blade' && command.gear !== 'charm')) break
      const upcoming = rules.scripts.get(run.chapter)?.nodes.find(step => step.id === node.next)
      if (upcoming?.kind !== 'encounter' || !upcoming.fighters.some(f => f.id === command.actor)) throw new Error('Choose a fighter on the next front.')
      const before = Object.hasOwn(play.gear, command.actor) ? play.gear[command.actor] : undefined
      if (before?.[command.gear] || play.fittings < 1) throw new Error('This upgrade is owned or needs one fitting.')
      const home = takeHomeLot(play.home, command.lot, 'iron', command.gear === 'blade' ? 1 : 2)
      return { ...play, home, fittings: play.fittings - 1, gear: { ...play.gear, [command.actor]: { ...before, [command.gear]: true } } }
    }
    case 'deploy': {
      const front = node.kind === 'camp' ? rules.scripts.get(run.chapter)?.nodes.find(step => step.id === node.next) : node
      if (front?.kind !== 'encounter' || run.battle) break
      const home = command.ration ? takeHomeLot(play.home, command.ration, 'ration') : play.home
      const input: HollowInput = { fighters: fighterPreview(play, front), enemies: front.enemies, ration: !!command.ration,
        lantern: run.stance === 'guard' ? 15 : 12, focus: run.stance === 'focus' ? 2 : 1 }
      const active = node.kind === 'camp' ? go(run, front.id) : run
      return { ...play, home, active: { ...active, battle: { input, actions: [], state: beginHollow(input) } } }
    }
    case 'fight': {
      if (node.kind !== 'encounter' || !run.battle) break
      const battle = { ...run.battle, state: hollowStep(run.battle.state, command.action), actions: [...run.battle.actions, command.action] }
      return next({ ...run, battle })
    }
    case 'retry':
      if (node.kind !== 'encounter' || !run.battle || run.battle.state.result !== 'defeat') break
      return next({ ...run, battle: { input: run.battle.input, actions: [], state: beginHollow(run.battle.input) } })
    case 'advance-front':
      if (node.kind !== 'encounter' || !run.battle || run.battle.state.result !== 'victory') break
      return next(go({ ...run, fronts: [...run.fronts, { input: run.battle.input, actions: run.battle.actions }] }, node.next))
    case 'finish': {
      const chapter = rules.chapters.get(run.chapter)
      if (node.kind !== 'ending' || !chapter || run.fronts.length !== chapter.battles || Object.hasOwn(play.journal, run.chapter)) break
      const receipt: ChapterReceipt = { chapter: run.chapter, entry: run.entry, seen: run.seen,
        choices: run.choices, fronts: run.fronts, ending: node.text, followup: chapter.battles ? chapter.leads[0] : undefined }
      const city = chapter.kind === 'base' ? chapterCity(rules.edition, chapter) : undefined
      const opened = city ? { ...play.road.opened, [city]: run.chapter } : play.road.opened
      const stop = run.entry.surface === 'road' ? run.entry.place : play.road.stop
      return { ...play, road: { ...play.road, opened, stop }, active: undefined, fittings: play.fittings + (chapter.battles ? 1 : 0),
        journal: { ...play.journal, [run.chapter]: receipt } }
    }
  }
  throw new Error('That action is unavailable at this chapter step.')
}

export function reduceLanternwell(rules: LanternwellRules, play: LanternwellPlay, command: LanternwellCommand): LanternwellPlay {
  if (!command || typeof command !== 'object') throw new Error('Invalid saved command.')
  switch (command.kind) {
    case 'home-advance': return settleOrders(play, advanceHome(rules.edition, play.home, command.phase))
    case 'work': return { ...play, home: farmWork(rules.edition, play.home, command.phase, command.farm, command.job, command.lot) }
    case 'crew': return { ...play, home: setCrewJob(play.home, command.farm, command.job) }
    case 'reserve': return { ...play, home: reserveHomeLot(play.home, command.lot, command.count) }
    case 'visit': {
      if (command.base) {
        const actor = rules.people.get(command.actor)
        const city = actor && rules.teams.get(actor.team)?.city
        if (city !== command.base || !Object.hasOwn(play.road.opened, city)) throw new Error('This base cannot host the visit.')
      }
      return { ...play, home: visitHome(rules.edition, play.home, command.phase, command.actor, command.visit, !!command.base) }
    }
    case 'order': {
      if (!Object.hasOwn(play.road.opened, command.city) || !Object.hasOwn(play.home.farms, command.farm) ||
        Object.hasOwn(play.home.orders, command.city)) throw new Error('This base order is unavailable.')
      const order = { city: command.city, farm: command.farm, day: play.home.turn.day }
      return { ...play, home: { ...play.home, orders: { ...play.home.orders, [order.city]: order } } }
    }
    case 'followup': {
      const result = Object.hasOwn(play.journal, command.chapter) ? play.journal[command.chapter] : undefined
      if (!result?.followup || result.visited) throw new Error('This story visit is already recorded or unavailable.')
      const home = visitHome(rules.edition, play.home, command.phase, result.followup, 'talk')
      return { ...play, home, journal: { ...play.journal, [result.chapter]: { ...result, visited: true } } }
    }
    case 'travel': {
      const place = rules.places.get(command.place)
      if (!place || !rules.cities.has(place.area)) throw new Error('Choose a public Road stop.')
      return { ...play, road: { ...play.road, stop: place.id } }
    }
    case 'start': return beginChapter(play, rules, command.chapter)
    case 'next': case 'skip': case 'choose': case 'craft': case 'deploy': case 'fight': case 'retry': case 'advance-front': case 'finish':
      return advanceChapter(rules, play, command)
    default: throw new Error('Unknown saved action.')
  }
}
