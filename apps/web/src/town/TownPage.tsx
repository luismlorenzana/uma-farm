// The illustrated town and its People list. Walking and entering town are free.
// Doors open a distinct destination with its services and the people on site.
// Town conversations, shop sheets and authored location links use the same URL and story pack.
import { agendaLink, CAST, festivalOn, festivalsOf, HARBOUR_INN, districtOf, placeBuilt, placeNameOf, publicTownPlace, talkedToday, TOWN_DISTRICTS, townOf, type SaveV4, type StoryPack, type TownDay } from '@farm/domain'
import { PlaceHeader, useLeave, withParam } from '@luismlorenzana/uma-kit/shell'
import { Chip, Tabs } from '@luismlorenzana/uma-kit/ui'
import { PEOPLE_FILTERS, peopleFilters, type PeopleFilter } from '../loop/people-filters'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { talentsFor } from '../loop/talents'
import { Avatar } from '../dialogue/Avatar'
import { relationshipLabel } from '../dialogue/UmaIdentity'
import { GuideButton, GuideContent } from '../guide/Guide'
import { MasterGate } from '../master/MasterGate'
import type { MasterView } from '../master/master'
import { useLoopSave } from '../save/game'
import { namer } from '../story/people'
import { storyReady, useStory } from '../story/story'
import { IntoTown } from '../loop/GoodsSheets'
import { intoTown } from '../loop/actions'
import { HerMenu } from './HerMenu'
import { WorldPlate } from '../world/WorldPlate'
import { currentTownDay, townRoom } from '../world/town-places'
import { sceneCoversWorld } from '../world/scene-cover'
import { isTownSector, regionalHref, storyInTown, TownPicker, townScope, useFarmScope, useValley, withTownScope } from '../world/town-scope'
import { relationshipSymbol, ValleyIcon } from '../world/ValleyIcon'
import innLobby from './art/inn-lobby.jpg'
import { TownMap } from './TownMap'
import { roomTownService, ServiceSheet, TownServices } from './TownServices'

const ExpeditionSheet = lazy(() => import('./ExpeditionSheet'))
const MayorSheet = lazy(() => import('./MayorSheet'))
const RancherSheet = lazy(() => import('./RancherSheet'))
import { findPeople, locationViews, peopleRows, PEOPLE_SORTS, postMenu, sortPeople, type LocationView, type PeopleSort } from './town-view'

type View = 'map' | 'people'

/** The location with these params set (or removed, for null). */
function paramsTo(location: { pathname: string; search: string }, set: Readonly<Record<string, string | null>>): string {
  const next = new URLSearchParams(location.search)
  for (const [key, value] of Object.entries(set)) {
    if (value === null) next.delete(key)
    else next.set(key, value)
  }
  const search = next.toString()
  return `${location.pathname}${search ? `?${search}` : ''}`
}
import { RelationshipCredits } from '../library/RelationshipCredits'

type NameOf = (id: string) => string

export default function TownPage() {
  const activeSave = useLoopSave()
  const pack = useStory()
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const leave = useLeave()
  const valley = useValley()
  const scope = valley ? townScope(params.get('town'), valley.current) : undefined
  const farm = useFarmScope('town-1')
  const view: View = params.get('view') === 'people' ? 'people' : 'map'
  const save = valley && view === 'map' && !farm.active ? farm.farm : activeSave
  useEffect(() => void storyReady().catch(() => undefined), [])
  const arrived = activeSave?.today.town
  const day = activeSave?.calendar.day
  const [tryArrival, setTryArrival] = useState(false)
  useEffect(() => {
    if (arrived !== false || (valley && (!valley.current || (isTownSector(scope) && scope !== valley.current)))) return
    setTryArrival(false)
    void intoTown().catch(() => setTryArrival(true))
  }, [arrived, day, scope, valley?.current])
  if (!save || !activeSave) return null
  // The view rides in the URL; replacing keeps Back's way to the farm.
  const candidate = params.get('uma') ?? params.get('talk')
  const talking = Boolean(candidate && pack && (pack.cast.umas.some(member => member.characterId === candidate) || townOf(pack).byId.has(candidate)))
  const setView = (next: View) => navigate(valley && next === 'map' ? regionalHref('town', isTownSector(scope) ? scope : valley.current)
    : withParam(location, 'view', next === 'people' ? 'people' : null), { replace: true, state: location.state })
  const mapCanvas = view === 'map' && (save.today.town || !!valley)
  return (
    <div className={'absolute inset-0 flex '+(mapCanvas?'flex-row':'flex-col')} data-page="town" data-view={view}>
      {mapCanvas && !valley && !talking && !sceneCoversWorld(params) && <aside className="town-map-sidebar" aria-label="Town controls">
        <button type="button" onClick={()=>leave('/')} aria-label="Back to the farm">‹ Farm</button>
        {params.has('district') && !params.has('at') && <button type="button" data-town-overview onClick={()=>navigate(paramsTo(location,{district:null}),{state:{back:true}})}>All town</button>}
        <button type="button" onClick={()=>setView('people')}>People</button>
        {import.meta.env.DEV && <Link to="/region">Region playtest</Link>}
        <Link to={withParam(location,'sheet','shop')} state={{back:true}} data-action="shop">Shop</Link>
        <GuideButton topic="town" label="About the town" />
      </aside>}
      {!mapCanvas && !talking && !sceneCoversWorld(params) && <PlaceHeader title={valley && view === 'people' ? 'People' : farm.name?.name ?? placeNameOf(pack, 'town')}
        onBack={() => leave(valley ? regionalHref('town', isTownSector(scope) ? scope : valley.current) : '/')}
        about={<About />} words={{ back: valley ? 'Back to town map' : 'Back to the farm', about: 'About the town' }}>
        {(save.today.town || (valley && view === 'people')) && (
          <span className="flex items-center gap-2">
            {!valley && <Tabs label="Views" value={view} onChange={setView} options={[{ value: 'map', label: 'Map' }, { value: 'people', label: 'People' }]} />}
            {(!valley || (valley.current && (scope === 'all' || scope === valley.current))) && <Link to={withParam(location, 'sheet', 'shop')} state={{ back: true }} className="flex min-h-11 shrink-0 items-center rounded-md border border-hairline-strong px-3 text-[14px] font-semibold" data-action="shop">Shop</Link>}
          </span>
        )}
      </PlaceHeader>}
      <main className="min-h-0 min-w-0 flex-1" data-town-scroll>
        {save.today.town || valley ? (
          <MasterGate>{(master) => (pack ? <Town save={save} social={activeSave} pack={storyInTown(pack, scope)} master={master} view={view} /> : <p className="p-4 text-ink-soft">Loading…</p>)}</MasterGate>
        ) : (
          <div className="mx-auto max-w-sm px-4 pt-3">
            {tryArrival ? <IntoTown line="The town couldn’t open." /> : <p className="text-ink-soft" role="status">Opening town…</p>}
          </div>
        )}
      </main>
    </div>
  )
}

function About() {
  return (
    <GuideContent topic="town">
      <p>Tap a district, then a building to open its services and see who’s there. Walking is free. Umas live at the Harbour Inn until they move into a farm room. Her profile shows her town and farm shifts.</p>
      <p>Tap an Uma for what you can do with her, each an action: introduce yourself (that’s how you meet her), talk, give a gift, ask her out (two actions, one evening a day), and her event when it’s ready.</p>
      <p>Umas staff the shops on their town shifts. You can shop on days off. The mayor’s office takes build orders and lends toward them.</p>
    </GuideContent>
  )
}

function Town({ save, social, pack, master, view }: { save: SaveV4; social: SaveV4; pack: StoryPack; master: MasterView; view: View }) {
  const festival = festivalOn(save.calendar.day, festivalsOf(pack), save.calendar)
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const leave = useLeave()
  const nameOf = useMemo(() => namer(master, pack), [master, pack])
  const day = useMemo(() => currentTownDay(save, pack), [save, pack])
  const views = useMemo(() => locationViews(day, pack, save), [day, pack, save])
  const asked = params.get('at')
  const at = asked ? publicTownPlace(pack, asked) : null
  const chosenDistrict = params.get('district')
  const district = TOWN_DISTRICTS.find(entry => entry.id === chosenDistrict) ?? (at ? districtOf(at) : undefined)
  const here = views.find((v) => v.loc.id === at)
  const room = here ? townRoom(here.loc) : undefined
  const service = here ? roomTownService(here.loc.id, location) : undefined
  const candidate = params.get('uma') ?? params.get('talk')
  const uma = candidate && (pack.cast.umas.some(member => member.characterId === candidate) || townOf(pack).byId.has(candidate)) ? candidate : null
  // Walking between places is free: replacing keeps Back's way to the farm.
  const go = (at: string) => navigate(paramsTo(location, { at, district: null }), { state: { back:true } })
  const goDistrict = (id: string | null) => {
    if (save.farmScope) {
      navigate(regionalHref('town', save.farmScope), { state: { back: true } })
      return
    }
    const next = TOWN_DISTRICTS.find(entry => entry.id === id)
    navigate(paramsTo(location, { district: next?.id ?? null, at: null }), { state: { back:true } })
  }
  const covered = sceneCoversWorld(params)
  const services = params.get('service') ?? (['inn', 'town-guide', 'town-garage'].includes(params.get('sheet') ?? '') ? params.get('sheet') : null)
  const local = params.get('town')
  const valley = useValley()
  const canBuy = !valley || !!valley.current && (!isTownSector(local) || local === valley.current)
  const counter = params.get('sheet')
  // Her menu over the town: at her place when she's out (so Back returns there), else over where you are.
  const open = (id: string, at?: string | null) => navigate(paramsTo(location, { ...(at ? { at, district: null } : {}), uma: id }), { state: { back: true } })
  return (
    <>
      {view === 'map' ? (!uma && !covered && (
        <div className={'flex h-full min-h-0 flex-col '+(here?'gap-1 px-3 pt-1 pb-2':'')} data-town-today={day.where.size}>
          {here ? <>
            <div className="flex min-h-11 shrink-0 items-center gap-2">
              <button type="button" onClick={() => goDistrict(district?.id ?? null)} className="min-h-11 rounded-md border border-hairline px-2 text-xs font-semibold" data-town-district-back>‹ {valley ? 'Town map' : district?.label ?? 'Town map'}</button>
              <h2 className="font-display min-w-0 flex-1 truncate text-lg font-bold" data-place-name>{here.loc.name}</h2>
              {festival && <Link to={withTownScope(agendaLink(save.calendar.day, '/town'), save.farmScope)} state={{ back: true }} className="min-h-11 inline-flex items-center px-1 text-sm font-semibold text-accent" data-town-festival>🏆 {festival.name}</Link>}
              {valley ? <Link to={withTownScope('/town?view=people', save.farmScope)} className="flex min-h-11 items-center px-2 text-xs font-semibold" state={{ back: true }}>People</Link>
                : <button type="button" onClick={() => goDistrict(null)} className="min-h-11 px-2 text-xs font-semibold" data-town-overview>All town</button>}
            </div>
            <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,2.9fr)_minmax(150px,1fr)] gap-2" data-town-destination={here.loc.id} data-place-kind={room ? 'interior' : 'outdoor'}>
              <WorldPlate active={!params.has('sheet')&&!params.has('service')} save={save} place={here.loc.id} room={room} service={service} {...(here.loc.id === HARBOUR_INN ? { art:innLobby } : {})}
                cast={[...new Set([...here.here,...(here.keeper ? [here.keeper.characterId] : [])])].map(id => ({ id, name:nameOf(id), outfit:'spring' }))}
                open={id => open(id)} />
              <Place key={here.loc.id} view={here} save={save} pack={pack} nameOf={nameOf} onOpen={id => open(id)} />
            </div>
          </> : <div className="relative h-full min-h-0">
            <TownMap district={district} views={views} onDistrict={goDistrict} onGo={go} />
            {festival && <Link to={withTownScope(agendaLink(save.calendar.day, '/town'), save.farmScope)} state={{ back: true }} data-town-festival
              className="absolute bottom-2 right-2 inline-flex min-h-11 items-center rounded-md bg-panel px-2.5 text-sm font-semibold text-accent shadow-2">🏆 {festival.name} ›</Link>}
          </div>}
        </div>
      )) : (
        <div className="h-full overflow-y-auto overscroll-contain px-4 pt-3 pb-6" hidden={Boolean(uma) || covered}>
          <People save={save} pack={pack} day={day} nameOf={nameOf} onOpen={(id, at) => open(id, at)} />
        </div>
      )}
      {uma && (
        <HerMenu key={uma} id={uma} save={social} pack={pack} master={master} day={day} nameOf={nameOf}
          onClose={() => leave(paramsTo(location, { uma: null, talk: null }))} />
      )}
      {services && <ServiceSheet key={services} id={services} save={save} pack={pack} day={day} nameOf={nameOf}
        close={() => leave(paramsTo(location, { service: null, sheet: null }))} />}
      {!canBuy && ['expeditions', 'mayor', 'rancher'].includes(counter ?? '') && <p role="status" className="absolute bottom-2 left-3 rounded bg-panel p-2">This counter opens during its town’s daytime pass.</p>}
      {canBuy && counter === 'expeditions' && (
        <Suspense fallback={null}>
          <ExpeditionSheet save={save} nameOf={nameOf} talentOf={talentsFor(master)} onClose={() => leave(paramsTo(location, { sheet: null }))} />
        </Suspense>
      )}
      {canBuy && counter === 'mayor' && (
        <Suspense fallback={null}>
          <MayorSheet title={views.find((v) => v.loc.id === 'mayor')?.loc.name ?? 'The Mayor’s Office'} onClose={() => leave(paramsTo(location, { sheet: null }))} />
        </Suspense>
      )}
      {canBuy && counter === 'rancher' && (
        <Suspense fallback={null}>
          <RancherSheet title={views.find((v) => v.loc.id === 'rancher')?.loc.name ?? 'The Rancher’s'} onClose={() => leave(paramsTo(location, { sheet: null }))} />
        </Suspense>
      )}
    </>
  )
}

/** A face that loads once it scrolls into view (or at once, where the browser can't tell). */
export function Face({ id, size, name }: { id: string; size: number; name: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    const el = ref.current
    if (seen || !el) return
    const watch = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setSeen(true)
        watch.disconnect()
      }
    }, { rootMargin: '160px' })
    watch.observe(el)
    return () => watch.disconnect()
  }, [seen])
  return (
    <span ref={ref} className="rounded-avatar block shrink-0 bg-sunken" style={{ width: size, height: size }} data-face={seen ? 'shown' : 'waiting'}>
      {seen && <Avatar id={id} size={size} label={name} />}
    </span>
  )
}

// --- Where you are ----------------------------------------------------------------------------------------------------

/** The destination's services and people. */
function Place({ view, save, pack, nameOf, onOpen }: { view: LocationView; save: SaveV4; pack: StoryPack; nameOf: NameOf; onOpen: (id: string) => void }) {
  const location = useLocation()
  const { loc, here, keeper } = view
  const menu = loc.group === 'shop' ? postMenu(loc.id as Parameters<typeof postMenu>[0]) : []
  return (
    <section aria-label={loc.name} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain" data-place-panel={loc.id}>
      {loc.line && <p className="text-[13px] text-ink-soft">{loc.line}</p>}
      {loc.id === 'expeditions' && (
        <Link to={placeBuilt(save, 'expeditions') ? withParam(location, 'sheet', 'expeditions') : '/?peek=expeditions'} state={{ back: true }}
          className="mt-2 grid min-h-11 place-items-center rounded-md bg-accent font-semibold text-accent-ink">{placeBuilt(save, 'expeditions') ? 'Open post' : 'Post requirements'} ›</Link>
      )}
      <TownServices at={loc.id} pack={pack} save={save} nameOf={nameOf} />
      <h3 className="text-micro pt-2 pb-1">Here now · {here.length}</h3>
      {here.length === 0 ? <p className="text-[13px] text-ink-soft" data-nobody>No one’s here now.</p> : (
        <ul className="grid grid-cols-4 gap-1" data-here={here.length}>
          {here.map((id) => {
            const talked = talkedToday(save, id)
            return (
              <li key={id}>
                <button type="button" onClick={() => onOpen(id)} className="flex min-h-11 w-full flex-col items-center gap-0.5 rounded-md py-1" aria-label={`${nameOf(id)}${save.roster[id] ? ', met' : ''}`}
                  data-person={id} data-met={save.roster[id] ? true : undefined} data-talked={talked || undefined}>
                  <span className="relative">
                    <Face id={id} size={48} name={nameOf(id)} />
                    {save.roster[id] && <span aria-hidden className="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-full bg-[#c2385e] text-[11px] text-white">♥</span>}
                    {talked && <span aria-hidden className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-success text-[11px] font-bold text-white">✓</span>}
                  </span>
                  <span className="w-full truncate text-center text-[12px] font-semibold">{nameOf(id)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {(keeper || menu.length > 0) && (
        <div className="mt-2 space-y-1.5 border-t border-hairline pt-2" data-post={loc.id}>
          {view.selfService && <p className="text-[13px] text-ink-soft" data-self-service>Self-service today</p>}
          {keeper && (
            <button type="button" onClick={() => onOpen(keeper.characterId)} className="flex min-h-11 w-full items-center gap-2 text-left" data-keeper={keeper.characterId}>
              <Face id={keeper.characterId} size={32} name={nameOf(keeper.characterId)} />
              <span className="min-w-0 flex-1 truncate text-[13px]"><span className="font-semibold">{nameOf(keeper.characterId)}</span>
                <span className="text-ink-soft"> · {keeper.role ? CAST[keeper.role].role : keeper.does}</span></span>
            </button>
          )}
          {menu.map((m) => (m.to ? (
            <Link key={m.key} to={withParam(location, 'sheet', m.to)} state={{ back: true }} data-post-item={m.key}
              className="font-display grid min-h-11 place-items-center rounded-md bg-accent text-[15px] font-bold text-accent-ink">{m.label} ›</Link>
          ) : (
            <p key={m.key} className="flex min-h-11 items-center justify-between gap-2 rounded-md border border-hairline px-3 text-[14px]" data-post-item={m.key} data-why={m.why}>
              <span className="font-semibold text-ink-soft">{m.label}</span><span className="text-[12px] text-ink-faint">{m.why}</span>
            </p>
          )))}
        </div>
      )}
    </section>
  )
}

// --- People -----------------------------------------------------------------------------------------------------------

function People({ save, pack, day, nameOf, onOpen }: { save: SaveV4; pack: StoryPack; day: TownDay; nameOf: NameOf; onOpen: (id: string, at: string | null) => void }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const valley = useValley()
  const scope = valley ? townScope(params.get('town'), valley.current) : undefined
  const selected = params.get('filter')
  const filter = PEOPLE_FILTERS.find(chip => chip.key === selected)?.key
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<PeopleSort>('relationship')
  const all = useMemo(() => peopleRows(save, pack, day, nameOf).filter(row => {
    if (!valley) return true
    const home = valley.region.homeTown[row.id]
    return !!home && (scope === 'all' || scope === home || (scope === valley.current && day.where.has(row.id)))
  }), [save, pack, day, nameOf, valley, scope])
  const visitors = valley && isTownSector(scope) ? all.filter(row => valley.region.homeTown[row.id] !== scope).length : 0
  const count = valley ? `${all.length - visitors} residents${visitors ? ` · ${visitors} visiting` : ''}` : `${all.length} people`
  const matching = useMemo(() => findPeople(all, query).map(row => ({ ...row, filters: peopleFilters(save, row.id) })), [all, query, save])
  const rows = useMemo(() => sortPeople(filter ? matching.filter(row => row.filters.includes(filter)) : matching, sort, save), [filter, matching, sort, save])
  const pickFilter = (key: PeopleFilter) => navigate(withParam(location, 'filter', key !== filter ? key : null),
    { replace: true, state: location.state })
  return (
    <div className="@container space-y-2" data-people={all.length} data-people-town={scope}>
      <div className="flex flex-wrap items-center gap-2">
        {valley && scope && <TownPicker names={valley.names} value={scope} label="People town"
          pick={next => navigate(paramsTo(location, { town: next, uma: null, talk: null, at: null }), { replace: true, state: location.state })} />}
        <RelationshipCredits key={scope} pack={pack} nameOf={nameOf} scope={scope} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find by name" aria-label="Find by name" enterKeyHint="search"
          className="h-11 min-w-0 flex-1 rounded-md border border-hairline bg-panel px-3 text-[16px] text-ink placeholder:text-ink-faint" data-search />
        <Tabs label="Sort" value={sort} onChange={setSort} options={PEOPLE_SORTS} />
      </div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Relationship filters" data-town-people-filters>
        {PEOPLE_FILTERS.map(({ key, label, full }) => {
          const count = matching.filter(row => row.filters.includes(key)).length
          return <Chip key={key} selected={filter === key} aria-label={full + ', ' + count} data-filter={key}
            className="min-h-11! shrink-0 px-2.5!" onClick={() => pickFilter(key)}>
            <ValleyIcon symbol={relationshipSymbol(key)} size={14} />
            {label}{count > 0 && <span className="tabular-nums">{count}</span>}
          </Chip>
        })}
      </div>
      <p className="text-[12px] text-ink-soft tabular-nums" data-found={rows.length}>{query.trim() || filter ? `${rows.length} of ${all.length}` : count}</p>
      {rows.length === 0 ? <p className="text-[14px] text-ink-soft" data-none>{filter ? 'No one matches this filter.' : 'No one by that name.'}</p> : (
        <ul className="grid gap-x-4 border-t border-hairline @xl:grid-cols-2">
          {rows.map((r) => {
            const home = valley?.region.homeTown[r.id]
            const visiting = !!home && home !== valley?.current && !!r.at
            const local = !valley || (!!valley.current && (home === valley.current || visiting))
            const homeLabel = valley?.names.find(town => town.id === home)?.name
            const className = 'flex min-h-14 w-full items-center gap-3 px-3 py-1.5 text-left'
            const content = <>
              <Face id={r.id} size={40} name={r.name} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{r.name}</span>
                <span className="block truncate text-[12px] text-ink-soft">{local ? r.where : homeLabel}{r.role ? ` · ${r.role}` : ''}{visiting ? ` · From ${homeLabel}` : ''}</span>
              </span>
              {r.met && <span className="shrink-0 rounded-full bg-[#e0567a]/12 px-2 text-[11px] font-semibold text-[#c2385e]" data-met>♥ {relationshipLabel(save, r.id)}</span>}
                {r.today && <span className="shrink-0 text-[13px] font-bold text-success" aria-label="Talked today">✓</span>}
            </>
            return (
            <li key={r.id} className="border-b border-hairline">
              {local || r.met ? <button type="button" onClick={() => onOpen(r.id, r.farm && !visiting ? null : r.at)} className={className}
                data-person-row={r.id} data-where={r.farm && !visiting ? 'farm' : r.at ?? 'home'}>{content}</button>
                : <div className={className} data-person-row={r.id}>{content}</div>}
            </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
