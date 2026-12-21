import { regionalPhaseKey } from '../region/turn'
import { chapterCity, playableScripts, type ChapterNode, type ChapterScript, type LanternwellEdition, type Stance } from './campaign'
import type { LanternwellChapter } from './catalog'
import { LANTERNWELL_COMMAND_VERSION, LANTERNWELL_DAILY_COMMAND_VERSION, LANTERNWELL_HOME_STORY_COMMAND_VERSION, LANTERNWELL_LEGACY_COMMAND_VERSION, LANTERNWELL_ROUTE_COMMAND_VERSION } from './release'
import { homeIntroductionComplete, homeStoryOptions, settleHomeStory, type HomeStoryCommand } from './home-story-play'
import { bondReadiness, settleHomeSocial, type HomeSocialCommand } from './social'
import { beginHollow, hollowStep, type HollowAction, type HollowInput, type HollowState } from './hollow'
import { advanceHome, bondBonus, EMPTY_BOND, farmWork, lotId, newLanternwellHome, reserveHomeLot, setCrewJob, takeHomeLot,
  visitHome, type CrewJob, type FarmJob, type HomeGrade, type LanternwellHome, type HomeVisit } from './home'

export const LANTERNWELL_SAVE_VERSION = 2

interface Checkpoint {
  surface: 'home' | 'road'
  place: string
  phase: string
  spent: number
  returnTo?: string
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
  | HomeSocialCommand
  | HomeStoryCommand
  | { kind: 'open-route'; chapter: string; returnTo?: string }
  | { kind: 'enter-front'; node: string; fighters: string[]; fitting?: FrontFitting; ration?: FrontRation }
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

interface FrontFitting { actor: string; lot: string; gear: 'blade' | 'charm' }
interface FrontRation { lot: string; grade: HomeGrade }
type Encounter = Extract<ChapterNode, { kind: 'encounter' }>

export function makeLanternwellRules(edition: LanternwellEdition, commandVersion = LANTERNWELL_LEGACY_COMMAND_VERSION, family?: 'canon') {
  return { edition, commandVersion, family, scripts: playableScripts(edition), chapters: new Map(edition.chapters.map(chapter => [chapter.id, chapter])),
    places: new Map(edition.places.map(place => [place.id, place])), people: new Map(edition.people.map(person => [person.id, person])),
    cities: new Set(edition.areas.filter(area => area.kind === 'city').map(area => area.id)),
    teams: new Map(edition.teams.map(team => [team.number, team])) }
}

export type LanternwellRules = ReturnType<typeof makeLanternwellRules>

export function heroineStartChapter(rules: LanternwellRules, actor: string) {
  if (rules.family !== 'canon') return
  const authored = [...rules.scripts.values()].find(script => script.heroineOpening?.actor === actor)
  if (authored) return rules.chapters.get(authored.chapter)
  const person = rules.people.get(actor)
  if (!person || (person.team !== 1 && person.team !== 2)) return
  return rules.edition.chapters.find(chapter => chapter.act === 1 && chapter.kind === 'bloom' &&
    chapter.leads.length === 1 && chapter.leads[0] === actor && rules.scripts.has(chapter.id))
}

export function newLanternwellPlay(rules: LanternwellRules): LanternwellPlay {
  return { home: newLanternwellHome(rules.edition), road: { opened: {}, delivered: {} }, journal: {}, fittings: 1, gear: {} }
}

const lwReturnPath = /^\/lanternwell\/(home|road|chapters|people)(?:\/[a-z0-9-]+){0,2}(?:\?[a-zA-Z0-9%+&=._~-]*)?$/
export const lanternwellReturnPath = (value: unknown) =>
  typeof value === 'string' && value.length <= 768 && lwReturnPath.test(value) ? value : undefined

export function chapterPrerequisites(play: LanternwellPlay, chapter: LanternwellChapter) {
  return chapter.needs.filter(need => !Object.hasOwn(play.journal, need))
}

export type ChapterAccess = 'Finish the Lantern House opening' | 'Planned' | 'Meet her first' | 'Needs chapters' | 'Travel required' | 'Ready here' | 'Continue' | 'Other chapter active' | 'Completed'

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
  if (rules.family === 'canon' && script.heroineOpening &&
    !rules.edition.campaign?.opening?.every(scene => play.home.storyLog?.some(row => row.event === 'opening' && row.scene === scene.id))) {
    return 'Finish the Lantern House opening'
  }
  if (rules.family === 'canon' && chapter.kind === 'bloom' && !script.heroineOpening && chapter.leads.some(actor =>
    !homeIntroductionComplete(play.home, actor))) return 'Meet her first'
  if (chapterPrerequisites(play, chapter).length > 0) return 'Needs chapters'
  if (play.active) return 'Other chapter active'
  return atEntrance(rules, play, chapter, script) ? 'Ready here' : 'Travel required'
}

export function roadCityReleased(rules: LanternwellRules, city: string) {
  return rules.family !== 'canon' || rules.edition.chapters.some(chapter =>
    chapter.act >= 2 && rules.scripts.has(chapter.id) && chapterCity(rules.edition, chapter) === city)
}

export function activeNode(rules: LanternwellRules, run: ChapterRun) {
  return rules.scripts.get(run.chapter)?.nodes.find(node => node.id === run.node)
}

function go(run: ChapterRun, node: string): ChapterRun {
  return { ...run, node, line: 0, seen: [...run.seen, node], battle: undefined }
}

function beginChapter(play: LanternwellPlay, rules: LanternwellRules, id: string, returnTo?: string): LanternwellPlay {
  const chapter = rules.chapters.get(id)
  const script = rules.scripts.get(id)
  const access = chapter && chapterAccess(rules, play, chapter)
  if (access === 'Finish the Lantern House opening') throw new Error(access + '.')
  if (access === 'Meet her first') throw new Error('Finish her introduction in Lanternwell before her Bloom.')
  if (!chapter || !script || access !== 'Ready here') throw new Error('This chapter cannot start here.')
  const surface = chapterCity(rules.edition, chapter) ? 'road' : 'home'
  const entry: Checkpoint = { surface, place: surface === 'road' ? play.road.stop ?? script.entry : script.entry,
    phase: regionalPhaseKey(play.home.turn), spent: play.home.turn.spent, ...(returnTo && { returnTo }) }
  const active: ChapterRun = { chapter: id, node: script.start, line: 0, entry, seen: [script.start], choices: {}, stance: 'guard', fronts: [] }
  return { ...play, active: resolveConditions(rules, play, active) }
}

export function fighterPreview(play: LanternwellPlay, node: Extract<ChapterNode, { kind: 'encounter' }>) {
  return node.fighters.map(fighter => {
    const bonus = bondBonus(Object.hasOwn(play.home.bonds, fighter.id) ? play.home.bonds[fighter.id]! : EMPTY_BOND)
    const gear = Object.hasOwn(play.gear, fighter.id) ? play.gear[fighter.id] : undefined
    return { ...fighter, hp: 14 + bonus.hp, power: 3 + (gear?.blade ? 1 : 0), guard: bonus.guard + (gear?.charm ? 1 : 0) }
  })
}

export function frontReadiness(play: LanternwellPlay, front: Encounter) {
  return front.fighters.map(fighter => ({
    ...fighter, ...bondReadiness(Object.hasOwn(play.home.bonds, fighter.id) ? play.home.bonds[fighter.id]! : EMPTY_BOND),
  }))
}

export const frontSeats = (front: Encounter) => front.seats ?? front.fighters.length

function requireCurrentRules(rules: LanternwellRules) {
  if (rules.commandVersion < LANTERNWELL_COMMAND_VERSION) throw new Error('This command requires current Lanternwell rules.')
}

function openFront(play: LanternwellPlay, run: ChapterRun, front: Encounter,
  command: Extract<LanternwellCommand, { kind: 'enter-front' }>): LanternwellPlay {
  const selected = new Set(command.fighters)
  const readiness = frontReadiness(play, front).filter(fighter => selected.has(fighter.id))
  if (command.fighters.length !== frontSeats(front) || selected.size !== command.fighters.length || readiness.length !== selected.size) {
    throw new Error('Choose eligible fighters for every seat.')
  }
  let home = play.home
  let gear = play.gear
  let fittings = play.fittings
  const preparation: NonNullable<HollowInput['preparation']> = { spark: {}, gear: {} }
  if (command.fitting) {
    const fitting = command.fitting
    const grade = fitting.gear === 'blade' ? 1 : 2
    if ((fitting.gear !== 'blade' && fitting.gear !== 'charm') || !selected.has(fitting.actor) ||
      fittings < 1 || gear[fitting.actor]?.[fitting.gear]) throw new Error('Choose a deployed fighter and an available fitting.')
    home = takeHomeLot(home, fitting.lot, 'iron', grade)
    gear = { ...gear, [fitting.actor]: { ...gear[fitting.actor], [fitting.gear]: true } }
    fittings--
    preparation.fitting = { ...fitting, grade }
  }
  if (command.ration) {
    const { lot, grade } = command.ration
    if ((grade !== 1 && grade !== 2) || (front.rationGrade !== undefined && grade !== front.rationGrade)) {
      throw new Error('This ration needs the specified grade.')
    }
    home = takeHomeLot(home, lot, 'ration', grade)
    preparation.ration = { lot, grade }
  }
  const fighters = readiness.map(fighter => {
    const owned = Object.hasOwn(gear, fighter.id) ? gear[fighter.id] : undefined
    const equipped: ('blade' | 'charm')[] = []
    if (owned?.blade) equipped.push('blade')
    if (owned?.charm) equipped.push('charm')
    preparation.gear[fighter.id] = equipped
    preparation.spark[fighter.id] = fighter.cost
    if (fighter.cost) {
      const bond = home.bonds[fighter.id]!
      home = { ...home, bonds: { ...home.bonds, [fighter.id]: { ...bond, spark: fighter.spark - fighter.cost } } }
    }
    return { id: fighter.id, style: fighter.style, ...(fighter.element && { element: fighter.element }),
      ...(fighter.cost && fighter.rank === 'top' && { duo: true as const }), hp: 14 + fighter.hp,
      power: 3 + (owned?.blade ? 1 : 0), guard: fighter.guard + (owned?.charm ? 1 : 0) }
  })
  const input: HollowInput = { fighters, enemies: front.enemies, ration: !!preparation.ration, preparation,
    lantern: run.stance === 'guard' ? 15 : 12, focus: run.stance === 'focus' ? 2 : 1 }
  const active = run.node === front.id ? run : go(run, front.id)
  return { ...play, home, gear, fittings, active: { ...active, battle: { input, actions: [], state: beginHollow(input) } } }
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
function resolveConditions(rules: LanternwellRules, play: LanternwellPlay, run: ChapterRun): ChapterRun {
  let step = activeNode(rules, run)
  while (step?.kind === 'condition') {
    const flag = step.flag
    const source = flag.split(':')[0]!
    const choices = source === run.chapter ? run.choices : play.journal[source]?.choices
    const earned = choices && rules.scripts.get(source)?.nodes.some(node => node.kind === 'choice' &&
      node.options.some(option => option.id === choices[node.id] && option.flag === flag))
    run = go(run, earned ? step.yes : step.no)
    step = activeNode(rules, run)
  }
  return run
}

function advanceChapter(rules: LanternwellRules, play: LanternwellPlay, command: ChapterCommand): LanternwellPlay {
  const run = play.active
  const node = run && activeNode(rules, run)
  if (!run || !node || node.id !== command.node) throw new Error('That chapter step already changed.')
  const next = (active: ChapterRun): LanternwellPlay => ({ ...play, active: resolveConditions(rules, play, active) })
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
    case 'enter-front': {
      requireCurrentRules(rules)
      const front = node.kind === 'camp' ? rules.scripts.get(run.chapter)?.nodes.find(step => step.id === node.next) : node
      if (front?.kind !== 'encounter' || run.battle) break
      return openFront(play, run, front, command)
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
        choices: run.choices, fronts: run.fronts, ending: node.text ?? '', followup: chapter.battles ? chapter.leads[0] : undefined }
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
  if ((command.kind === 'choose-home-date' || command.kind === 'book-date') && command.calendar !== undefined &&
    (command.calendar !== 2 || rules.family !== 'canon' || rules.commandVersion < LANTERNWELL_DAILY_COMMAND_VERSION)) {
    throw new Error('This book cannot run daily dates.')
  }
  if (command.kind === 'choose-home-date' || command.kind === 'start-home-story' || command.kind === 'next-home-story' || command.kind === 'answer-home-story') {
    if (rules.commandVersion < LANTERNWELL_HOME_STORY_COMMAND_VERSION) throw new Error('This book cannot run authored Home scenes.')
    if (rules.family === 'canon' && command.kind === 'start-home-story') {
      const first = homeStoryOptions(rules.edition, play.home, command.actor, true).find(option => option.event === 'first' && option.scene.id === command.scene)
      if (first && command.place !== first.scene.place) throw new Error('Open the introduction at her meeting place.')
    }
    return { ...play, home: settleHomeStory(rules.edition, play.home, command, rules.family === 'canon') }
  }
  if (rules.family === 'canon' && (command.kind === 'spark-visit' || command.kind === 'visit') &&
    !homeIntroductionComplete(play.home, command.actor)) throw new Error('Finish her introduction before another visit.')
  if (play.home.activeStory?.booking && (command.kind === 'work' || command.kind === 'spark-visit' ||
    command.kind === 'visit' || command.kind === 'followup')) throw new Error('Finish the open date before spending more Home actions.')
  switch (command.kind) {
    case 'home-advance':
      if (play.home.activeStory) throw new Error('Finish the open Home scene first.')
      if (play.home.activeDate) throw new Error('Finish the open date first.')
      return settleOrders(play, advanceHome(rules.edition, play.home, command.phase))
    case 'cancel-date': {
      if (rules.family !== 'canon' || rules.commandVersion < LANTERNWELL_DAILY_COMMAND_VERSION) {
        throw new Error('This book cannot cancel daily date reservations.')
      }
      return { ...play, home: settleHomeSocial(rules.edition, play.home, command, true) }
    }
    case 'book-date': case 'start-date': case 'answer-date': case 'spark-visit': {
      if (play.home.activeStory && command.kind !== 'book-date') throw new Error('Finish the open Home scene first.')
      requireCurrentRules(rules)
      if (command.kind === 'book-date' && command.route !== undefined && rules.commandVersion < LANTERNWELL_ROUTE_COMMAND_VERSION) {
        throw new Error('Named dates require current Lanternwell rules.')
      }
      if (command.kind === 'spark-visit' && command.base) {
        const person = rules.people.get(command.actor)
        const city = person && rules.teams.get(person.team)?.city
        if (city !== command.base || !Object.hasOwn(play.road.opened, city)) throw new Error('This base cannot host the visit.')
      }
      return { ...play, home: settleHomeSocial(rules.edition, play.home, command, rules.family === 'canon') }
    }
    case 'work': return { ...play, home: farmWork(rules.edition, play.home, command.phase, command.farm, command.job, command.lot) }
    case 'crew': return { ...play, home: setCrewJob(play.home, command.farm, command.job) }
    case 'reserve': return { ...play, home: reserveHomeLot(play.home, command.lot, command.count) }
    case 'visit': {
      if (play.home.activeStory) throw new Error('Finish the open Home scene first.')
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
      if (play.home.activeStory) throw new Error('Finish the open Home scene first.')
      const result = Object.hasOwn(play.journal, command.chapter) ? play.journal[command.chapter] : undefined
      if (!result?.followup || result.visited) throw new Error('This story visit is already recorded or unavailable.')
      const home = visitHome(rules.edition, play.home, command.phase, result.followup, 'talk')
      return { ...play, home, journal: { ...play.journal, [result.chapter]: { ...result, visited: true } } }
    }
    case 'travel': {
      const place = rules.places.get(command.place)
      if (!place || !rules.cities.has(place.area) || !roadCityReleased(rules, place.area)) throw new Error('Choose an open Road stop.')
      return { ...play, road: { ...play.road, stop: place.id } }
    }
    case 'start': return beginChapter(play, rules, command.chapter)
    case 'open-route':
      requireCurrentRules(rules)
      return beginChapter(play, rules, command.chapter, lanternwellReturnPath(command.returnTo))
    case 'next': case 'skip': case 'choose': case 'craft': case 'deploy': case 'enter-front': case 'fight': case 'retry': case 'advance-front': case 'finish':
      return advanceChapter(rules, play, command)
    default: throw new Error('Unknown saved action.')
  }
}
