import { type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { chapterAccess, heroineStartChapter, lanternwellReturnPath, type LanternwellCatalog, type LanternwellChapter } from '@farm/domain'
import { StopList } from './Atlas'
import { areaHref, chapterFilter, chapterHref, chapterStatus, chapterTitle, filterChapters,
  peopleFilter, personHref, tabHref, type CatalogIndex } from './model'

import { PlayChapter } from './ChapterPlay'
import { useLanternwellGame } from './GameContext'
import { ResidentVisit } from './HomePlay'
import { FirstMorningReplay } from './HomeStoryPlay'

const PAGE_SIZE = 12
const ACTS = ['I', 'II', 'III', 'IV']

function paginate({ search, total, base }: { search: URLSearchParams; total: number; base: string }) {
  const requested = Number(search.get('page'))
  const last = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Number.isSafeInteger(requested) ? Math.max(1, Math.min(requested, last)) : 1
  const href = (next: number) => {
    const params = new URLSearchParams(search)
    if (next === 1) params.delete('page')
    else params.set('page', String(next))
    return base + (params.size ? '?' + params.toString() : '')
  }
  return {
    start: (page - 1) * PAGE_SIZE,
    controls: <nav className="lw-pagination" aria-label="Pages">
      {page > 1 && <Link to={href(page - 1)}>‹ Previous</Link>}
      <span>{page} / {last}</span>
      {page < last && <Link to={href(page + 1)}>Next ›</Link>}
    </nav>,
  }
}

function Filter({ label, value, onChange, children }: {
  label: string; value: string; onChange: (value: string) => void; children: ReactNode
}) {
  return <label className="lw-filter">{label}<select value={value} onChange={event => onChange(event.target.value)}>
    <option value="">All</option>{children}
  </select></label>
}

interface BoardProps {
  catalog: LanternwellCatalog
  index: CatalogIndex
  selected?: string
}

function useFilters() {
  const [search, setSearch] = useSearchParams()
  const { state } = useLocation()
  return {
    search,
    set(key: string, value: string, clear?: string) {
      const next = new URLSearchParams(search)
      next.delete('page')
      if (clear) next.delete(clear)
      if (value) next.set(key, value)
      else next.delete(key)
      setSearch(next, { replace: true, state })
    },
  }
}

function ChapterBrief({ chapter, index }: { chapter: LanternwellChapter; index: CatalogIndex }) {
  const { search } = useLocation()
  const game = useLanternwellGame()
  const area = chapter.area ? index.areas.get(chapter.area) : undefined
  const needs = chapter.needs.flatMap(id => {
    const target = index.chapters.get(id)
    return target ? [{ id, name: chapterTitle(target, index), to: chapterHref(id, search) }] : []
  })
  const roles = chapter.leads.flatMap(id => {
    const actor = index.people.get(id)
    return actor ? [{ id, name: actor.name, to: personHref(id) }] : []
  })
  const support = (chapter.cast === 'any' ? [] : chapter.cast).filter(id => !chapter.leads.includes(id)).flatMap(id => {
    const actor = index.people.get(id)
    return actor ? [{ id, name: actor.name, to: personHref(id) }] : []
  })
  return <>
    <div className="lw-crumb"><Link to={tabHref('chapters') + search}>‹ Chapter board</Link></div>
    <header className="lw-title"><h1>{chapterTitle(chapter, index)}</h1><p>Act {ACTS[chapter.act - 1]} · {game ? chapterAccess(game.rules, game.play, chapter) : chapterStatus(chapter)}</p></header>
    <div className="lw-chapter-meta">
      {area && <Link to={areaHref(area)}>Open {area.name} map ›</Link>}
      {chapter.team && <Link to={chapterFilter('team', chapter.team)}>Team {chapter.team} ›</Link>}
      {chapter.battles > 0 && <span>{chapter.battles} {chapter.battles === 1 ? 'encounter' : 'encounters'}</span>}
    </div>
    <PlayChapter chapter={chapter} index={index} />
    {needs.length > 0 && <section className="lw-board-section"><h2>Prerequisites</h2><StopList stops={needs} name="Prerequisite chapters" /></section>}
    {roles.length > 0 && <section className="lw-board-section"><h2>Leads</h2><StopList stops={roles} name="Chapter leads" /></section>}
    {chapter.cast === 'any' && <p className="lw-note">Open cast</p>}
    {support.length > 0 && <section className="lw-board-section"><h2>Cast</h2><StopList stops={support} name="Chapter cast" /></section>}
  </>
}

function HeroineStart({ actor, from }: { actor: string; from: string }) {
  const game = useLanternwellGame()
  const chapter = game?.identity && heroineStartChapter(game.rules, actor)
  if (!chapter || !game) return null
  const access = chapterAccess(game.rules, game.play, chapter)
  const opening = game.rules.scripts.get(chapter.id)?.heroineOpening
  const label = access === 'Continue' ? 'Continue her chapter' : access === 'Completed' ? 'Replay her chapter' :
    opening ? 'Start her chapter' : 'First Bloom'
  return <div className="lw-chapter-meta">
    <Link to={chapterHref(chapter.id)} state={{ from }}>{label}</Link>
    {access !== 'Continue' && access !== 'Completed' && access !== 'Ready here' && <span>{access}</span>}
  </div>
}

export function ChapterBoard({ catalog, index, selected, here }: BoardProps & { here?: string }) {
  const { search, set } = useFilters()
  const game = useLanternwellGame()
  const { pathname, search: suffix, state } = useLocation()
  const from = lanternwellReturnPath((state as { from?: unknown } | null)?.from) ?? pathname + suffix
  const chapter = selected ? index.chapters.get(selected) : undefined
  if (chapter && (!game?.identity || game.rules.scripts.has(chapter.id))) return <ChapterBrief chapter={chapter} index={index} />
  if (selected) return <div className="lw-empty"><h1>Chapter unavailable</h1><Link to={tabHref('chapters') + suffix}>Back to chapters</Link></div>
  const filters = {
    act: search.get('act') ?? '', city: search.get('city') ?? '', team: search.get('team') ?? '',
    person: search.get('person') ?? '', area: search.get('area') ?? '',
    nearby: search.get('nearby') === '1', query: search.get('q') ?? '',
  }
  const journal = search.get('view') === 'journal'
  const status = (chapter: LanternwellChapter) => game ? chapterAccess(game.rules, game.play, chapter) : chapterStatus(chapter)
  const ranks: Record<string, number> = { Continue: 0, 'Ready here': 1, 'Travel required': 2, 'Needs chapters': 3, 'Meet her first': 3, Planned: 4, Completed: 5 }
  const pool = game?.identity ? catalog.chapters.filter(chapter => game.rules.scripts.has(chapter.id)) : catalog.chapters
  const entryArea = game?.identity ? (id: string) => {
    const entry = game.rules.scripts.get(id)?.entry
    return entry ? index.places.get(entry)?.area : undefined
  } : undefined
  const chapters = filterChapters(pool, index, filters, here, entryArea)
    .filter(chapter => !journal || status(chapter) === 'Completed')
    .sort((left, right) => (ranks[status(left)] ?? 4) - (ranks[status(right)] ?? 4))
  const pager = paginate({ search, total: chapters.length, base: tabHref('chapters') })
  const namedArea = index.areas.get(filters.area)?.name
  const person = index.people.get(filters.person)?.name
  const nearby = here ? index.areas.get(here)?.name : undefined
  return <>
    <header className="lw-title"><h1>{journal ? 'Journal' : 'Chapters'}</h1><p role="status">{chapters.length} {chapters.length === 1 ? 'chapter' : 'chapters'}</p></header>
    {journal && game?.identity && <FirstMorningReplay />}
    <div className="lw-filters">
      <label className="lw-filter lw-search">Search<input type="search" value={filters.query} onChange={event => set('q', event.target.value)} /></label>
      <Filter label="Act" value={filters.act} onChange={value => set('act', value)}>
        {ACTS.map((act, i) => <option key={act} value={i + 1}>{act}</option>)}
      </Filter>
      <Filter label="City" value={filters.city} onChange={value => set('city', value)}>
        {catalog.areas.filter(a => a.kind === 'city').map(area => <option key={area.id} value={area.id}>{area.name}</option>)}
      </Filter>
      <Filter label={game?.identity ? 'Party' : 'Team'} value={filters.team} onChange={value => set('team', value, 'person')}>
        {catalog.teams.map(team => <option key={team.number} value={team.number}>
          {game?.identity ? 'Team ' + team.number : team.number}
        </option>)}
      </Filter>
      <Filter label={game?.identity ? 'Heroine' : 'Personal'} value={filters.person} onChange={value => set('person', value)}>
        {catalog.people.filter(actor => !game?.identity || !filters.team || String(actor.team) === filters.team)
          .map(actor => <option key={actor.id} value={actor.id}>{actor.name}</option>)}
      </Filter>
    </div>
    <div className="lw-chapter-meta">
      {game?.play.active && <Link to={chapterHref(game.play.active.chapter)}>Continue</Link>}
      {game && <button type="button" aria-pressed={journal} onClick={() => set('view', journal ? '' : 'journal')}>Journal</button>}
      {nearby && <button type="button" aria-pressed={filters.nearby} onClick={() => set('nearby', filters.nearby ? '' : '1')}>Nearby · {nearby}</button>}
      {namedArea && <button type="button" onClick={() => set('area', '')}>{namedArea} ×</button>}
      {person && <button type="button" onClick={() => set('person', '')}>{person} ×</button>}
      {search.size > (search.has('page') ? 1 : 0) && <Link to={tabHref('chapters')}>Clear filters</Link>}
    </div>
    {!journal && filters.person && <HeroineStart actor={filters.person} from={from} />}
    {chapters.length === 0 ? <p className="lw-note">No chapters match.</p> : <>
      <div className="lw-two"><StopList name="Chapter results" stops={chapters.slice(pager.start, pager.start + PAGE_SIZE).map(chapter => ({
        id: chapter.id, name: chapterTitle(chapter, index), to: chapterHref(chapter.id, suffix), state: { from },
        detail: 'Act ' + ACTS[chapter.act - 1] + ' · ' + status(chapter),
      }))} /></div>
      {chapters.length > PAGE_SIZE && pager.controls}
    </>}
  </>
}

export function People({ catalog, index, selected }: BoardProps) {
  const { search, set } = useFilters()
  const game = useLanternwellGame()
  const title = game?.identity ? 'Heroines' : 'People'
  const { pathname, search: suffix } = useLocation()
  const person = selected ? index.people.get(selected) : undefined
  const quarter = person && index.areas.get(person.quarter)
  const team = person && index.teams.get(person.team)
  const city = team && index.areas.get(team.city)
  const at = game?.identity ? index.places.get(search.get('at') ?? '') : undefined
  const venue = at && index.areas.get(at.area)
  if (person && quarter) return <>
    <div className="lw-crumb">{at && venue ? <Link to={areaHref(venue, at.id)}>‹ {at.name}</Link> :
      <Link to={tabHref('people') + suffix}>‹ {title}</Link>}</div>
    <header className="lw-title"><h1 data-canon-id={person.canonId}>{person.name}</h1><p>{quarter.name} · Team {person.team}</p>{person.keywords && <p>{person.keywords.join(' · ')}</p>}</header>
    <HeroineStart actor={person.id} from={pathname + suffix} />
    {game && <ResidentVisit person={person} />}
    <StopList name="Person links" stops={[
      { id: 'personal', name: 'Personal chapters', to: chapterFilter('person', person.id), state: { from: pathname + suffix } },
      { id: 'home', name: quarter.name, to: areaHref(quarter) },
      ...(city ? [{ id: 'road', name: city.name, to: areaHref(city) }] : []),
      { id: 'team', name: 'Team ' + person.team, to: peopleFilter('team', person.team) },
    ]} />
  </>
  if (selected) return <div className="lw-empty"><h1>{game?.identity ? 'Heroine unavailable' : 'Person unavailable'}</h1><Link to={tabHref('people') + suffix}>Back to {title}</Link></div>
  const q = search.get('q') ?? ''
  const home = search.get('quarter') ?? ''
  const teamNumber = search.get('team') ?? ''
  const people = catalog.people.filter(actor => (!home || actor.quarter === home) &&
    (!teamNumber || String(actor.team) === teamNumber) && actor.name.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()))
  const pager = paginate({ search, total: people.length, base: tabHref('people') })
  return <>
    <header className="lw-title"><h1>{title}</h1><p role="status">{people.length} {game?.identity ? people.length === 1 ? 'heroine' : 'heroines' : people.length === 1 ? 'person' : 'people'}</p></header>
    <div className="lw-filters">
      <label className="lw-filter lw-search">Search<input type="search" value={q} onChange={event => set('q', event.target.value)} /></label>
      <Filter label="Home quarter" value={home} onChange={value => set('quarter', value)}>
        {catalog.areas.filter(a => a.kind === 'quarter').map(area => <option key={area.id} value={area.id}>{area.name}</option>)}
      </Filter>
      <Filter label="Team" value={teamNumber} onChange={value => set('team', value)}>
        {catalog.teams.map(group => <option key={group.number} value={group.number}>{group.number}</option>)}
      </Filter>
    </div>
    {people.length === 0 ? <p className="lw-note">No {title.toLowerCase()} match.</p> : <>
      <div className="lw-two"><StopList name={title + ' results'} stops={people.slice(pager.start, pager.start + PAGE_SIZE).map(actor => ({
        id: actor.id, name: actor.name, to: personHref(actor.id, suffix), detail: index.areas.get(actor.quarter)?.name,
      }))} /></div>
      {people.length > PAGE_SIZE && pager.controls}
    </>}
  </>
}
