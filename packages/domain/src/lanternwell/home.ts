import { REGION_TOWN_ORDER, finishRegionalPhase, regionalPhaseKey, spendRegionalActions, startRegionalTurn,
  townInPlay, type RegionalTurn } from '../region/turn'
import type { LanternwellCatalog, LanternwellPerson } from './catalog'
import type { DateBooking } from './social'
import type { HomeStoryReceipt, HomeStoryRun } from './home-story-play'

export type Material = 'ore' | 'iron' | 'greens' | 'ration'
export type HomeGrade = 1 | 2
export type CrewJob = 'gather' | 'tend' | 'rest'
export type FarmJob = 'gather' | 'plant' | 'tend' | 'harvest' | 'smelt' | 'cook'
export const COURTSHIP_UNAVAILABLE = 'Courtship is unavailable for this resident.'
export type HomeVisit = 'talk' | 'court' | 'date' | 'propose' | 'vows'
export interface HomeLot {
  id: string
  farm: string
  item: Material
  grade: HomeGrade
  quantity: number
  reserved: number
}

export interface HomeBond {
  trust: number
  romance: number
  spouse: number
  spark?: number
  wedding?: number
  marriedOn?: number
  movedIn?: true
  visited?: string
}
interface Crop { planted: number; tended: boolean }
interface HomeFarm { crew: CrewJob; shift: number; crop?: Crop }
export interface BaseOrder { city: string; farm: string; day: number }

export interface LanternwellHome {
  turn: RegionalTurn
  farms: Record<string, HomeFarm>
  lots: Record<string, HomeLot>
  bonds: Record<string, HomeBond>
  orders: Record<string, BaseOrder>
  dates?: Record<string, DateBooking>
  activeDate?: string
  dateSerial?: number
  activeStory?: HomeStoryRun
  storyLog?: HomeStoryReceipt[]
  homeParticipants?: string[]
}

export const EMPTY_BOND: HomeBond = { trust: 0, romance: 0, spouse: 0 }
export const lotId = (farm: string, item: Material, grade: HomeGrade) => [farm, item, grade].join(':')
export const freeLot = (lot: HomeLot) => lot.quantity - lot.reserved
const quarters = (catalog: LanternwellCatalog) => catalog.areas.filter(area => area.kind === 'quarter')
export const activeQuarter = (catalog: LanternwellCatalog, turn: RegionalTurn) =>
  townInPlay(turn) ? quarters(catalog)[turn.index]?.id : undefined

export function newLanternwellHome(catalog: LanternwellCatalog): LanternwellHome {
  const districts = quarters(catalog)
  if (districts.length !== REGION_TOWN_ORDER.length) throw new Error('Home needs five quarter passes.')
  return {
    turn: startRegionalTurn(1, REGION_TOWN_ORDER),
    farms: Object.fromEntries(districts.map(area => [area.id, { crew: 'gather', shift: 0 }])),
    lots: {}, bonds: {}, orders: {},
  }
}

function add(home: LanternwellHome, farm: string, item: Material, grade: HomeGrade, quantity: number): LanternwellHome {
  const id = lotId(farm, item, grade)
  const lot = home.lots[id] ?? { id, farm, item, grade, quantity: 0, reserved: 0 }
  return { ...home, lots: { ...home.lots, [id]: { ...lot, quantity: lot.quantity + quantity } } }
}

export function takeHomeLot(home: LanternwellHome, id: string, item: Material, grade?: HomeGrade): LanternwellHome {
  const lot = home.lots[id]
  if (!lot || lot.item !== item || (grade !== undefined && lot.grade !== grade) || freeLot(lot) < 1) {
    throw new Error('That exact lot has no free unit for this order.')
  }
  return { ...home, lots: { ...home.lots, [id]: { ...lot, quantity: lot.quantity - 1 } } }
}

export function reserveHomeLot(home: LanternwellHome, id: string, count: number) {
  const lot = home.lots[id]
  if (!lot || !Number.isSafeInteger(count) || count < 0 || count > lot.quantity) throw new Error('Choose a valid stock reserve.')
  return { ...home, lots: { ...home.lots, [id]: { ...lot, reserved: count } } }
}

function setFarm(home: LanternwellHome, farm: string, update: (before: HomeFarm) => HomeFarm): LanternwellHome {
  const current = home.farms[farm]
  if (!current) throw new Error('Choose a Home farm.')
  return { ...home, farms: { ...home.farms, [farm]: update(current) } }
}

export function setCrewJob(home: LanternwellHome, farm: string, job: CrewJob) {
  if (job !== 'gather' && job !== 'tend' && job !== 'rest') throw new Error('Unknown crew assignment.')
  return setFarm(home, farm, before => ({ ...before, crew: job }))
}

export function farmWork(catalog: LanternwellCatalog, home: LanternwellHome, phase: string, farm: string, job: FarmJob,
  supplied?: string): LanternwellHome {
  if (activeQuarter(catalog, home.turn) !== farm) throw new Error('Work belongs to the active quarter.')
  const field = home.farms[farm]
  if (!field) throw new Error('Choose a Home farm.')
  const turn = spendRegionalActions(home.turn, phase, 1)
  const day = turn.day
  const next = { ...home, turn }
  switch (job) {
    case 'gather': return add(next, farm, 'ore', turn.phase === 'morning' ? 2 : 1, 1)
    case 'plant':
      if (field.crop) throw new Error('Harvest the current crop first.')
      return setFarm(next, farm, current => ({ ...current, crop: { planted: day, tended: false } }))
    case 'tend': {
      if (!field.crop || field.crop.tended) throw new Error('There is no crop to tend.')
      const crop = { ...field.crop, tended: true }
      return setFarm(next, farm, current => ({ ...current, crop }))
    }
    case 'harvest': {
      if (!field.crop || field.crop.planted >= day) throw new Error('The greens will be ready tomorrow.')
      const harvested = setFarm(next, farm, current => ({ ...current, crop: undefined }))
      return add(harvested, farm, 'greens', field.crop.tended ? 2 : 1, 2)
    }
    case 'smelt':
    case 'cook': {
      const material = supplied ? next.lots[supplied] : undefined
      if (!material || material.farm !== farm) throw new Error('Choose an exact lot from this farm.')
      const consumed = takeHomeLot(next, material.id, job === 'smelt' ? 'ore' : 'greens', material.grade)
      return add(consumed, farm, job === 'smelt' ? 'iron' : 'ration', material.grade, 1)
    }
    default: throw new Error('Unknown farm job.')
  }
}

export function advanceHome(catalog: LanternwellCatalog, home: LanternwellHome, phase: string) {
  const farms = quarters(catalog)
  const advanced = finishRegionalPhase(home, home.turn, phase, {
    finishMorning(state, town) {
      const farm = farms[REGION_TOWN_ORDER.indexOf(town)]?.id
      const plot = farm ? state.farms[farm] : undefined
      if (!farm || !plot) throw new Error('The crew has no farm assigned.')
      const crop = plot.crew === 'tend' && plot.crop ? { ...plot.crop, tended: true } : plot.crop
      const next = setFarm(state, farm, before => ({ ...before, crop, shift: state.turn.day }))
      return plot.crew === 'gather' ? add(next, farm, 'ore', 1, 1) : next
    },
    settleFarm: state => state,
    advanceDate: state => state,
  })
  return { ...advanced.state, turn: advanced.turn }
}

export function visitHome(catalog: LanternwellCatalog, home: LanternwellHome, phase: string,
  actor: string, visit: HomeVisit, atBase = false): LanternwellHome {
  const person = catalog.people.find(row => row.id === actor)
  if (!person) throw new Error('This resident is unavailable.')
  const current = home.bonds[actor] ?? EMPTY_BOND
  const night = home.turn.phase === 'night'
  if (!atBase && !night && person.quarter !== activeQuarter(catalog, home.turn)) throw new Error('Visit her during her quarter pass.')
  if (night && current.trust === 0) throw new Error('Meet her during the day first.')
  if (current.visited === regionalPhaseKey(home.turn)) throw new Error('You already met this phase.')
  const bond = homeVisitBond(person, current, home.turn, phase, visit)
  const turn = spendRegionalActions(home.turn, phase, 1)
  return { ...home, turn, bonds: { ...home.bonds, [actor]: bond } }
}

export function homeVisitBond(person: LanternwellPerson, current: HomeBond, turn: RegionalTurn,
  phase: string, visit: HomeVisit): HomeBond {
  const night = turn.phase === 'night'
  if (visit !== 'talk' && person.romance !== true) throw new Error(COURTSHIP_UNAVAILABLE)
  const bond = { ...current, visited: phase }
  switch (visit) {
    case 'talk':
      bond.trust = Math.min(10, current.trust + 1)
      if (current.spouse > 0 && night) bond.spouse = Math.min(5, current.spouse + 1)
      break
    case 'court':
      if (current.trust < 3 || current.romance > 0) throw new Error('Courtship opens at Friendship 3.')
      bond.romance = 1
      break
    case 'date':
      if (current.romance < 1 || current.romance >= 10) throw new Error('Open courtship to date.')
      bond.romance++
      break
    case 'propose':
      if (current.romance < 5 || current.wedding !== undefined || current.spouse > 0) throw new Error('A proposal opens at Romance 5.')
      bond.wedding = turn.day + 2
      break
    case 'vows':
      if (!night || current.wedding === undefined || current.wedding > turn.day) throw new Error('Share vows on or after the booked night.')
      bond.spouse = 1
      bond.marriedOn = turn.day
      delete bond.wedding
      break
    default: throw new Error('Unknown visit.')
  }
  return bond
}

export function bondBonus(bond: HomeBond) {
  if (bond.spouse > 0) return { hp: bond.spouse >= 3 ? 6 : 4, guard: 3 }
  if (bond.romance > 0) return { hp: bond.romance >= 5 ? 4 : 2, guard: 2 }
  return { hp: 0, guard: bond.trust >= 3 ? 1 : 0 }
}
