import type { LanternwellArea, LanternwellCatalog, LanternwellChapter, LanternwellPlace } from '@farm/domain'

export const BASE = '/lanternwell'
export const TABS = ['home', 'road', 'chapters', 'people', 'menu'] as const
export const LEGACY_TRAIL_KEY = 'farm.lanternwell.trail.v1'

export type Tab = typeof TABS[number]
export type MapTab = 'home' | 'road'

export const isHomeArea = (area: LanternwellArea) => area.kind !== 'city' && area.kind !== 'hollow'
export const tabHref = (tab: Tab) => BASE + '/' + tab
export const areaHref = (area: LanternwellArea, place?: string, district?: string) =>
  tabHref(isHomeArea(area) ? 'home' : 'road') + '/' + area.id + (place ? '/' + place : '') +
  (district ? '?district=' + encodeURIComponent(district) : '')
export const chapterHref = (id: string, search = '') => tabHref('chapters') + '/' + id + search
export const personHref = (id: string, search = '') => tabHref('people') + '/' + id + search
export const chapterFilter = (key: string, value: string | number) => tabHref('chapters') + '?' + key + '=' + encodeURIComponent(value)
export const peopleFilter = (key: string, value: string | number) => tabHref('people') + '?' + key + '=' + encodeURIComponent(value)

export const cityOf = (area?: LanternwellArea) => area?.kind === 'city' ? area.id : area?.city

export const kindTitles: Record<LanternwellChapter['kind'], string> = {
  bloom: 'Bloom', gathering: 'Gathering', strike: 'Strike', lost: 'The lost', lieutenant: 'Lieutenant',
  reckoning: 'Reckoning', arrive: 'Arrival', street: 'Street route', op: 'Hollow operation', base: 'Base',
  evening: 'Team evening', reveal: 'Reveal', crossing: 'Crossing', free: 'Break free', homecoming: 'Homecoming',
  node: 'Hollow node', court: 'Court', ending: 'Ending',
}

export function indexCatalog(catalog: LanternwellCatalog) {
  const areas = new Map(catalog.areas.map(area => [area.id, area]))
  const places = new Map(catalog.places.map(place => [place.id, place]))
  const people = new Map(catalog.people.map(person => [person.id, person]))
  const teams = new Map(catalog.teams.map(team => [team.number, team]))
  const chapters = new Map(catalog.chapters.map(chapter => [chapter.id, chapter]))
  const steps = new Map<string, number>()
  const streetNumber = new Map<string, number>()
  for (const chapter of catalog.chapters) {
    if (chapter.kind !== 'street') continue
    const scope = chapter.area ?? ''
    const next = (steps.get(scope) ?? 0) + 1
    steps.set(scope, next)
    streetNumber.set(chapter.id, next)
  }
  return { areas, places, people, teams, chapters, streetNumber }
}

export type CatalogIndex = ReturnType<typeof indexCatalog>

export function chapterTitle(chapter: LanternwellChapter, index: CatalogIndex) {
  const street = index.streetNumber.get(chapter.id)
  const location = chapter.area ? index.areas.get(chapter.area)?.name : undefined
  const firstLead = chapter.leads[0]
  const solo = chapter.leads.length === 1 && firstLead ? index.people.get(firstLead)?.name : undefined
  const subject = solo ?? location ?? (chapter.team ? 'Team ' + chapter.team : undefined)
  return kindTitles[chapter.kind] + (street ? ' ' + street : '') + (subject ? ' · ' + subject : '')
}

/** Foundation cards expose the declared information without inferring completion or playable scenes. */
export function chapterStatus(chapter: LanternwellChapter) {
  return chapter.needs.length ? 'Needs chapters' : 'Planned'
}

interface ChapterFilters {
  act: string
  city: string
  team: string
  person: string
  area: string
  nearby: boolean
  query: string
}

export function filterChapters(chapters: readonly LanternwellChapter[], index: CatalogIndex, filters: ChapterFilters, here?: string) {
  const query = filters.query.trim().toLocaleLowerCase()
  return chapters.filter(chapter => {
    if (filters.act && String(chapter.act) !== filters.act) return false
    if (filters.area && chapter.area !== filters.area) return false
    if (filters.nearby && (!here || chapter.area !== here)) return false
    const city = cityOf(chapter.area ? index.areas.get(chapter.area) : undefined) ??
      (chapter.team ? index.teams.get(chapter.team)?.city : undefined)
    if (filters.city && city !== filters.city) return false
    const cast = chapter.cast === 'any' ? [] : chapter.cast
    if (filters.team && String(chapter.team ?? '') !== filters.team &&
      !cast.some(id => String(index.people.get(id)?.team ?? '') === filters.team)) return false
    if (filters.person && !chapter.leads.includes(filters.person) && !cast.includes(filters.person)) return false
    return !query || (chapterTitle(chapter, index) + ' ' + chapter.id + ' ' + chapter.leads
      .map(id => index.people.get(id)?.name ?? '').join(' ')).toLocaleLowerCase().includes(query)
  })
}

const archivedCityIds: Readonly<Record<string, string>> = {
  highbridge: 'silverbank', solmere: 'amberdune', greenhallow: 'fernbrook', wintercrown: 'whitepeak', tidecross: 'harbourlight',
}
export const currentCity = (id: string) => Object.hasOwn(archivedCityIds, id) ? archivedCityIds[id]! : id

type District = { id: string; title: string; places: readonly string[] }
const CITY_DISTRICTS: Record<string, readonly District[]> = {
  silverbank: [
    { id: 'heights', title: 'Copper Heights', places: ['copper-height-tower', 'margin-rooms', 'ledger-steps', 'span-overlook'] },
    { id: 'gantry', title: 'Gantry District', places: ['rook-bolt-garage', 'bellweight-gym', 'sidebell-arena', 'span-workers-hall', 'gantry-walk', 'rivet-corner'] },
  ],
  amberdune: [
    { id: 'foundry', title: 'Foundry Quarter', places: ['kiln-stack-tower', 'hearth-exchange', 'ochre-foundry', 'ash-tram-yard', 'dune-rail-promenade'] },
    { id: 'night', title: 'Night District', places: ['flint-arcade', 'evening-glass', 'stillroom-wing', 'silicate-pool', 'saffron-court', 'shadecloth-lane'] },
  ],
  fernbrook: [
    { id: 'relay', title: 'Relay Paths', places: ['relay-square', 'pack-exchange', 'long-grass-courts', 'tulip-steps', 'leafhook-lane'] },
    { id: 'gardens', title: 'Garden District', places: ['crown-glass-gardens', 'seed-registry', 'sprig-house', 'common-root-park', 'moss-gate'] },
  ],
  whitepeak: [
    { id: 'pass', title: 'North Pass', places: ['north-key-hall', 'fir-snow-depot', 'pass-safety-cabin', 'frost-court-rooms', 'plough-terrace', 'granite-walk'] },
    { id: 'lower', title: 'Lower Bell', places: ['night-cut-works', 'lower-bell-junction', 'low-note-club', 'old-cable-steps'] },
  ],
  harbourlight: [
    { id: 'waterfront', title: 'Waterfront', places: ['ledger-pier', 'hush-quay', 'salt-apron', 'morning-jetty'] },
    { id: 'theatre', title: 'Theatre District', places: ['harbour-chord-rooms', 'echoline-theatre', 'mirror-ticket-agency', 'glass-fitting-rooms', 'finch-lane'] },
  ],
}

export interface PlaceGroup {
  id: string
  title: string
  places: LanternwellPlace[]
}

export function cityGroups(city: string, places: LanternwellPlace[]): PlaceGroup[] {
  const knownDistricts = CITY_DISTRICTS[currentCity(city)] ?? []
  const arrival = places.filter(p => ['east-jetty-station', 'seagate-ferry-hall'].includes(p.id) ||
    (p.kind === 'station' && !knownDistricts.some(group => group.places.includes(p.id))))
  const base = places.filter(p => p.kind === 'base')
  const knownPlaces = new Set([...arrival.map(p => p.id), ...base.map(p => p.id), ...knownDistricts.flatMap(group => group.places)])
  return [
    { id: 'arrival', title: 'Arrivals', places: arrival },
    ...knownDistricts.map(group => ({ ...group, places: places.filter(p => group.places.includes(p.id)) })),
    { id: 'other', title: 'Other stops', places: places.filter(p => !knownPlaces.has(p.id)) },
    { id: 'base', title: 'Base', places: base },
  ].filter(group => group.places.length)
}
