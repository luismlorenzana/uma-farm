export const LANTERNWELL_VERSION = 1
export const LANTERNWELL_FILE = 'catalog.json'
export const LANTERNWELL_REHEARSAL_FILE = 'rehearsal.json'

export const AREA_KINDS = ['quarter', 'farms', 'house', 'city', 'hollow'] as const
export const CHAPTER_KINDS = ['bloom', 'gathering', 'strike', 'lost', 'lieutenant', 'reckoning', 'arrive', 'street',
  'op', 'base', 'evening', 'reveal', 'crossing', 'free', 'homecoming', 'node', 'court', 'ending'] as const

export interface LanternwellArea {
  id: string
  name: string
  kind: typeof AREA_KINDS[number]
  city?: string
  farm?: string
}

export interface LanternwellPlace {
  id: string
  name: string
  area: string
  kind: string
}

export interface LanternwellPerson {
  id: string
  name: string
  canonId?: string
  keywords?: readonly string[]
  quarter: string
  romance?: boolean
  team: number
}

export interface LanternwellTeam {
  number: number
  city: string
  leader: string
}

export interface LanternwellChapter {
  id: string
  order: number
  act: number
  kind: typeof CHAPTER_KINDS[number]
  area?: string
  team?: number
  leads: string[]
  cast: string[] | 'any'
  needs: string[]
  battles: number
}

export interface LanternwellCatalog {
  version: typeof LANTERNWELL_VERSION
  source: 'draft' | 'accepted' | 'rehearsal'
  areas: LanternwellArea[]
  places: LanternwellPlace[]
  people: LanternwellPerson[]
  teams: LanternwellTeam[]
  chapters: LanternwellChapter[]
}

type Row = Record<string, unknown>
const invalid = (part: string): never => { throw new Error('Invalid Lanternwell catalog: ' + part) }
const row = (value: unknown, part: string): Row =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Row : invalid(part)
const list = (value: unknown, part: string): unknown[] => Array.isArray(value) ? value : invalid(part)
const label = (value: unknown, part: string): string =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= 160 ? value : invalid(part)
const key = (value: unknown, part: string): string =>
  typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 128 ? value : invalid(part)
const integer = (value: unknown, min: number, part: string): number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= min ? value : invalid(part)
const oneOf = <T extends string>(value: unknown, options: readonly T[], part: string): T =>
  options.includes(value as T) ? value as T : invalid(part)
const keys = (value: unknown, part: string): string[] => list(value, part).map(item => key(item, part))
const unique = <T, K>(rows: readonly T[], identify: (item: T) => K, part: string): Map<K, T> => {
  const index = new Map<K, T>()
  for (const item of rows) {
    const id = identify(item)
    if (index.has(id)) invalid(part + ' ' + String(id))
    index.set(id, item)
  }
  return index
}

function parseArea(value: unknown): LanternwellArea {
  const a = row(value, 'area')
  return { id: key(a.id, 'area ID'), name: label(a.name, 'area name'), kind: oneOf(a.kind, AREA_KINDS, 'area kind'),
    ...(a.city === undefined ? {} : { city: key(a.city, 'mirror city') }),
    ...(a.farm === undefined ? {} : { farm: key(a.farm, 'quarter farm') }) }
}

function parsePlace(value: unknown): LanternwellPlace {
  const p = row(value, 'place')
  return { id: key(p.id, 'place ID'), name: label(p.name, 'place name'), area: key(p.area, 'place area'),
    kind: key(p.kind, 'place kind') }
}

function parsePerson(value: unknown): LanternwellPerson {
  const p = row(value, 'person')
  return { id: key(p.id, 'person ID'), name: label(p.name, 'person name'), quarter: key(p.quarter, 'person quarter'),
    team: integer(p.team, 1, 'person team'),
    ...(typeof p.romance === 'boolean' ? { romance: p.romance } : {}) }
}

function parseTeam(value: unknown): LanternwellTeam {
  const t = row(value, 'team')
  return { number: integer(t.number, 1, 'team number'), city: key(t.city, 'team city'), leader: key(t.leader, 'team leader') }
}

function parseChapter(value: unknown): LanternwellChapter {
  const c = row(value, 'chapter')
  const act = integer(c.act, 1, 'chapter act')
  if (act > 4) invalid('chapter act')
  return { id: key(c.id, 'chapter ID'), order: integer(c.order, 1, 'chapter order'), act,
    kind: oneOf(c.kind, CHAPTER_KINDS, 'chapter kind'), leads: keys(c.leads, 'chapter leads'),
    cast: c.cast === 'any' ? 'any' : keys(c.cast, 'chapter cast'), needs: keys(c.needs, 'chapter prerequisites'),
    battles: integer(c.battles, 0, 'chapter encounters'), ...(c.area === undefined ? {} : { area: key(c.area, 'chapter area') }),
    ...(c.team === undefined ? {} : { team: integer(c.team, 1, 'chapter team') }) }
}

function validateGraph(chapters: Map<string, LanternwellChapter>) {
  const pending = new Map<string, number>()
  const dependents = new Map<string, string[]>()
  const next: string[] = []
  for (const c of chapters.values()) {
    pending.set(c.id, c.needs.length)
    if (c.needs.length === 0) next.push(c.id)
    if (new Set(c.needs).size !== c.needs.length) invalid('duplicate prerequisite in ' + c.id)
    for (const need of c.needs) {
      if (!chapters.has(need)) invalid('unknown prerequisite ' + c.id + ' → ' + need)
      const group = dependents.get(need) ?? []
      group.push(c.id)
      dependents.set(need, group)
    }
  }
  for (const id of next) {
    for (const dependent of dependents.get(id) ?? []) {
      const left = pending.get(dependent)! - 1
      pending.set(dependent, left)
      if (left === 0) next.push(dependent)
    }
  }
  if (next.length !== chapters.size) invalid('cyclic prerequisites: ' + [...pending].filter(([, count]) => count > 0).map(([id]) => id).join(', '))
}

/** Verify the projected wire format and copy only fields the game uses. */
export function parseLanternwellCatalog(value: unknown): LanternwellCatalog {
  const data = row(value, 'root')
  if (data.version !== LANTERNWELL_VERSION) invalid('unsupported version')
  const source = oneOf(data.source, ['draft', 'accepted', 'rehearsal'], 'source')
  const areas = list(data.areas, 'areas').map(parseArea)
  const places = list(data.places, 'places').map(parsePlace)
  const people = list(data.people, 'people').map(parsePerson)
  const teams = list(data.teams, 'teams').map(parseTeam)
  const chapters = list(data.chapters, 'chapters').map(parseChapter).sort((a, b) => a.order - b.order)
  const areaIndex = unique(areas, a => a.id, 'duplicate area')
  const placeIndex = unique(places, p => p.id, 'duplicate place')
  const personIndex = unique(people, p => p.id, 'duplicate person')
  const teamIndex = unique(teams, t => t.number, 'duplicate team')
  const chapterIndex = unique(chapters, c => c.id, 'duplicate chapter')
  unique(chapters, c => c.order, 'duplicate chapter order')
  for (const a of areas) if (a.city && (a.kind !== 'hollow' || areaIndex.get(a.city)?.kind !== 'city')) invalid('mirror city ' + a.id + ' → ' + a.city)
  for (const area of areas) {
    if (area.farm && (area.kind !== 'quarter' || placeIndex.get(area.farm)?.kind !== 'farm')) invalid('quarter farm ' + area.id + ' → ' + area.farm)
  }
  for (const p of places) if (!areaIndex.has(p.area)) invalid('unknown place area ' + p.id + ' → ' + p.area)
  for (const p of people) {
    if (areaIndex.get(p.quarter)?.kind !== 'quarter') invalid('person quarter ' + p.id + ' → ' + p.quarter)
    if (!teamIndex.has(p.team)) invalid('person team ' + p.id + ' → ' + p.team)
  }
  for (const t of teams) {
    if (areaIndex.get(t.city)?.kind !== 'city') invalid('team city ' + t.number + ' → ' + t.city)
    if (personIndex.get(t.leader)?.team !== t.number) invalid('team leader ' + t.number + ' → ' + t.leader)
  }
  for (const c of chapters) {
    if (c.area && !areaIndex.has(c.area)) invalid('chapter area ' + c.id + ' → ' + c.area)
    if (c.team && !teamIndex.has(c.team)) invalid('chapter team ' + c.id + ' → ' + c.team)
    const actor = [...c.leads, ...(c.cast === 'any' ? [] : c.cast)].find(id => !personIndex.has(id))
    if (actor) invalid('unknown chapter actor ' + c.id + ' → ' + actor)
  }
  validateGraph(chapterIndex)
  return { version: LANTERNWELL_VERSION, source, areas, places, people, teams, chapters }
}
