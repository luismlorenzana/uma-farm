import {
  archivedDiscoveries, atHome, awayOn, bookDiscoveries, bookHistory, bookMilestones, bookProgress, dateOf, festivalsOf, gradeOf,
  GRADE_NAMES, greaterLoveOf, handsTonight, LAUNCH_CAST, levelWords, libraryEntryName, longGameEnabled, NO_BIRTHDAYS, SEASON_NAMES, TOOL_NAMES, toolTierName, TRUE_LOVE,
  FARM_TIERS, type FarmSave, type SpecialDays, type StoryPack,
} from '@farm/domain'
import { GuideButton } from '../guide/Guide'
import { lazy, Suspense, useMemo, useRef, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { ItemIcon } from '../items/ItemIcon'
import { Avatar } from '../dialogue/Avatar'
import { ProfileChapters, ProfileDetails, TownCard } from '../loop/HeartProfile'
import { nextCard, profileLine } from '../loop/hearts-view'
import { LoveActs } from '../loop/Love'
import { byRelationship } from '../loop/relationship-order'
import { PEOPLE_FILTERS, peopleFilters } from '../loop/people-filters'
import { umaRows } from '../loop/roster-view'
import { WorkFacts, WorkSide } from '../loop/RosterAlbum'
import { talentTable, useTalents } from '../loop/talents'
import { useMaster, type MasterView } from '../master/master'
import { useLoopSave } from '../save/game'
import { namer } from '../story/people'
import { useSpecialDays, useStory } from '../story/story'
import { isTownSector, storyInTown, TownPicker, townScope, useValley, withTownScope, type TownScope } from '../world/town-scope'
import { ValleyIcon } from '../world/ValleyIcon'
import { MarriedLife } from './MarriedLife'
import { Jewelry } from './Jewelry'
import { RelationshipPage } from './RelationshipPage'
import { LibraryWardrobe } from './LibraryWardrobe'
import './library.css'

const GalleryPage = lazy(() => import('./LibraryScenes'))
const PER_TIER = 10
const BOOK_PAGES = [['relationship', 'Relationship'], ['profile', 'Profile'], ['abilities', 'Abilities'], ['chapters', 'Chapters'], ['scenes', 'Scenes'], ['history', 'Our Story'], ['married', 'Married Life'], ['jewelry', 'Jewelry']] as const
export const libraryDate = (day: number | null, clock?: FarmSave['calendar']) => {
  if (day === null) return 'Date unknown'
  const { year, season, day: d } = dateOf(day, clock)
  return `Y${year} · ${SEASON_NAMES[season]} ${d}`
}
export const libraryHref = (uma: string, page = 'relationship') => `/library?uma=${encodeURIComponent(uma)}&page=${page}`
const button = 'lib-button'

interface Shelf { name: string; ids: (string | null)[] }
type ShelfOrder = 'relationship' | 'cast' | 'name' | 'tier'
const SHELF_ORDERS: readonly [ShelfOrder, string][] = [
  ['relationship', 'Relationship'], ['cast', 'Cast order'], ['name', 'Name (A–Z)'], ['tier', 'By tier'],
]
function collectionShelves(save: FarmSave, pack: StoryPack): Shelf[] {
  const cast = new Set(pack.cast.umas.map(uma => uma.characterId))
  const core = pack.coreCast ?? LAUNCH_CAST
  const known = new Set(core)
  const shelves: Shelf[] = []
  for (let at = 0; at < core.length; at += PER_TIER) {
    const tier = core.slice(at, at + PER_TIER)
    if (!tier.some(id => cast.has(id))) continue
    shelves.push({ name: `Tier ${at / PER_TIER + 1}`, ids: tier.map(id => cast.has(id) ? id : null) })
  }
  const extra = [...cast].filter(id => !known.has(id))
  for (let at = 0; at < extra.length; at += PER_TIER) shelves.push({ name: `Shelf ${shelves.length + 1}`, ids: extra.slice(at, at + PER_TIER) })
  const others = Object.keys(save.roster).filter(id => !cast.has(id)).sort((a, b) => save.roster[a]!.joined - save.roster[b]!.joined || a.localeCompare(b))
  for (let at = 0; at < others.length; at += PER_TIER) shelves.push({ name: 'Earlier cast', ids: others.slice(at, at + PER_TIER) })
  return shelves
}

function townShelves(valley: NonNullable<ReturnType<typeof useValley>>, scope: TownScope): Shelf[] {
  return FARM_TIERS.flatMap(tier => valley.names.flatMap(({ id, name }) => {
    if (scope !== 'all' && id !== scope) return []
    const members = valley.members.filter(member => member.tier === tier && valley.region.homeTown[member.storyId] === id)
      .sort((a, b) => a.slot - b.slot)
    return members.length ? [{ name: `${scope === 'all' ? `${name} · ` : ''}Tier ${FARM_TIERS.indexOf(tier) + 1}`, ids: members.map(member => member.storyId) }] : []
  }))
}

function shelvesFor(tiers: Shelf[], save: FarmSave, pack: StoryPack, order: ShelfOrder, master: MasterView | null, status: string | null): Shelf[] {
  const matches = (id: string): boolean => !!save.roster[id] && (!status || peopleFilters(save, id).some(filter => filter === status))
  if (order === 'tier') return !status ? tiers : tiers.map(shelf => ({
    ...shelf, ids: shelf.ids.map(id => id && matches(id) ? id : null),
  })).filter(shelf => shelf.ids.some(Boolean))
  const ids = tiers.flatMap(shelf => shelf.ids.filter((id): id is string => !!id && matches(id)))
  if (order === 'relationship') ids.sort(byRelationship(save))
  if (order === 'name') {
    const nameOf = namer(master, pack)
    ids.sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
  }
  return Array.from({ length: Math.ceil(ids.length / PER_TIER) }, (_, i) => ({
    name: `Shelf ${i + 1}`, ids: ids.slice(i * PER_TIER, (i + 1) * PER_TIER),
  }))
}

function libraryContext(to: string, params: URLSearchParams, scope?: TownScope): string {
  const next = new URLSearchParams(to.split('?')[1])
  for (const key of ['town', 'sort', 'shelf', 'bookStatus']) {
    const value = key === 'town' && scope ? scope : params.get(key)
    if (value && !next.has(key)) next.set(key, value)
  }
  return next.size ? `/library?${next}` : '/library'
}

export default function LibraryPage() {
  const save = useLoopSave()
  const pack = useStory()
  const master = useMaster()
  const special = useSpecialDays()
  const [params, set] = useSearchParams()
  const valley = useValley()
  const id = params.get('uma')
  const home = id ? valley?.region.homeTown[id] : undefined
  const scope = valley ? townScope(params.get('town'), home ?? valley.current) : undefined
  const order = SHELF_ORDERS.find(([value]) => value === params.get('sort'))?.[0] ?? 'relationship'
  const status = PEOPLE_FILTERS.find(filter => filter.key === params.get('bookStatus'))?.key ?? null
  const view = master.status === 'ready' ? master.view : null
  const days = useMemo(() => special ?? { festivals: festivalsOf(pack), birthdays: NO_BIRTHDAYS }, [special, pack])
  const collection = useMemo(() => valley && scope ? townShelves(valley, scope) : save && pack ? collectionShelves(save, pack) : [], [valley, scope, save, pack])
  const shelves = useMemo(() => save && pack ? shelvesFor(collection, save, pack, order, view, status) : [], [collection, save, pack, order, view, status])
  if (!save || !pack) return null
  const ids = new Set(collection.flatMap(shelf => shelf.ids.flatMap(actor => actor ? [actor] : [])))
  const update = (key: string, value: string | null, resetShelf = true) => {
    const query = new URLSearchParams(params)
    if (value) query.set(key, value)
    else query.delete(key)
    if (resetShelf) query.delete('shelf')
    set(query, { replace: true })
  }
  const setScope = (next: TownScope) => {
    const query = new URLSearchParams({ town: next })
    for (const key of ['sort', 'bookStatus']) {
      const value = params.get(key)
      if (value) query.set(key, value)
    }
    set(query, { replace: true })
  }
  return <main className="uma-library absolute inset-0 overflow-y-auto overscroll-contain" data-page="library" data-library-town={scope}>
    {id && save.roster[id] && save.love[id]
      ? <OpenBook key={id} save={save} pack={pack} days={days} id={id} master={view} params={params} shelves={shelves}
          scope={scope} home={valley?.names.find(row => row.id === home)}
          townPicker={valley && scope && <TownPicker names={valley.names} value={scope} pick={setScope} label="Library town" />} />
      : <ShelfView save={save} pack={pack} days={days} master={view} params={params} shelves={shelves} order={order}
          met={[...ids].filter(actor => !!save.roster[actor]).length} total={ids.size} scope={scope} valley={valley} status={status}
          setScope={setScope} setStatus={next => update('bookStatus', next)}
          setOrder={next => update('sort', next)} setShelf={shelf => update('shelf', String(shelf + 1), false)} />}
  </main>
}

type Base = { save: FarmSave; pack: StoryPack; days: SpecialDays; master: MasterView | null }

function ShelfView({ save, pack, days, master, params, shelves, order, setOrder, setShelf, met, total, scope, valley, status, setScope, setStatus }: Base & {
  params: URLSearchParams; shelves: Shelf[]; order: ShelfOrder; setOrder: (order: ShelfOrder) => void; setShelf: (shelf: number) => void
  met: number; total: number; scope?: TownScope; valley: ReturnType<typeof useValley>; status: string | null
  setScope(scope: TownScope): void; setStatus(status: string | null): void
}) {
  const index = Number(params.get('shelf') ?? 0) - 1
  const start = Math.max(0, shelves.findIndex(shelf => shelf.ids.some(id => id && save.roster[id])))
  const shown = Number.isInteger(index) && shelves[index] ? index : start
  const shelf = shelves[shown]
  const touch = useRef<[number, number] | null>(null)
  const nameOf = namer(master, pack)
  const people = withTownScope('/town?view=people', scope)
  return <>
    <header className="lib-head">
      <div><h1 className="valley-title"><ValleyIcon symbol="shelf" size={22} /> Uma Library</h1><p>{met} of {total} met</p></div>
      {shelf && shelves.length > 1 && <nav aria-label="Shelves" className="lib-pagination">
        <button type="button" className={button} disabled={!shelves[shown - 1]} onClick={() => setShelf(shown - 1)} aria-label="Previous shelf">‹</button>
        <span aria-live="polite">{order === 'tier' ? `${shelf.name} · ` : ''}{shown + 1}/{shelves.length}</span>
        <button type="button" className={button} disabled={!shelves[shown + 1]} onClick={() => setShelf(shown + 1)} aria-label="Next shelf">›</button>
      </nav>}
      <div className="lib-actions">
        {valley && scope && <TownPicker names={valley.names} value={scope} pick={setScope} label="Library town" />}
        {met > 0 && <select className={button} aria-label="Sort books" value={order} onChange={e => setOrder(e.target.value as ShelfOrder)}>
          {SHELF_ORDERS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>}
        {valley && met > 0 && <select className={button} aria-label="Filter books" value={status ?? ''} onChange={e => setStatus(e.target.value || null)}>
          <option value="">All books</option>
          {PEOPLE_FILTERS.map(({ key, full }) => <option key={key} value={key}>{full.split(' · ')[0]}</option>)}
        </select>}
        <Link className={`${button} valley-title`} to={valley ? people : '/hearts'} state={{ back: true }}><ValleyIcon symbol="friends" /> {valley ? 'People' : 'People & work'}</Link>
        <GuideButton topic="library" title="Uma Library" label="About the Library">
          <p>Meet an Uma to place her book on the shelf. Playing her scenes, learning her tastes and reaching milestones fills the book.</p>
          <p>Open a book, read a page or replay a scene for free.</p>
        </GuideButton>
      </div>
    </header>
    {met === 0 ? <div className="lib-empty"><p>Meet someone to add her book.</p><Link className={button} to={people}>People ›</Link></div>
      : !shelf ? <div className="lib-empty"><p>No books match.</p><button type="button" className={button} onClick={() => setStatus(null)}>Show all books</button></div>
      : <>
        <div className="lib-shelves" data-shelf={shown + 1}
          onTouchStart={e => { const first = e.touches[0]; if (first) touch.current = [first.clientX, first.clientY] }}
          onTouchEnd={e => {
            const origin = touch.current
            const end = e.changedTouches[0]
            touch.current = null
            if (!origin || !end) return
            const x = end.clientX - origin[0]
            if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(end.clientY - origin[1])) {
              const step = shown + (x < 0 ? 1 : -1)
              if (shelves[step]) setShelf(step)
            }
          }}>
          {[0, 5].map(from => <div key={from} className="lib-row">
            {Array.from({ length: 5 }, (_, offset) => {
              const id = shelf.ids[from + offset]
              if (!id || !save.roster[id]) return <span key={offset} className="lib-spacer" aria-hidden="true" />
              const name = nameOf(id)
              const progress = bookProgress(save, pack, id, days)
              const full = progress.available > 0 && progress.filled === progress.available
              const love = save.love[id]!
              const standing = levelWords(love, true)
              const greater = love.stage === 'spouse' && longGameEnabled(save, pack) ? greaterLoveOf(save, id).points : null
              const married = greater === null ? null : greater >= TRUE_LOVE ? 'True Love' : `Greater Love ${greater}/${TRUE_LOVE}`
              return <Link key={id} className="lib-cover" data-book-cover={id} data-tone={(from + offset) % 5} data-completed={full || undefined}
                to={libraryContext(libraryHref(id), params, scope)} state={{ back: true }} aria-label={`Open ${name}’s book, ${standing}${married ? `, ${married}` : ''}, ${progress.filled} of ${progress.available} filled`}>
                <Avatar id={id} size={52} label={name} />
                <strong>{name}</strong>
                <span className="lib-cover-standing">{standing}</span>
                {married && <span className="lib-cover-greater">{married}</span>}
                <small className="tabular-nums">{full ? '✓ ' : ''}{progress.filled}/{progress.available}</small>
              </Link>
            })}
          </div>)}
        </div>
      </>}
  </>
}

function OpenBook({ save, pack, days, master, id, params, shelves, scope, home, townPicker }: Base & {
  id: string; params: URLSearchParams; shelves: Shelf[]; scope?: TownScope
  home?: NonNullable<ReturnType<typeof useValley>>['names'][number]
  townPicker?: ReactNode
}) {
  const love = save.love[id]!
  const pages = BOOK_PAGES.filter(([key]) => {
    if (key === 'married') return love.stage === 'spouse' && longGameEnabled(save, pack)
    if (key === 'jewelry') return ['proposal', 'wedding', 'spouse'].includes(love.stage) || love.ring !== undefined
    return true
  })
  const page = pages.find(([key]) => key === params.get('page')) ?? BOOK_PAGES[0]
  const nameOf = namer(master, pack)
  const name = nameOf(id)
  const index = shelves.findIndex(shelf => shelf.ids.includes(id))
  const shelfNumber = params.get('shelf') ?? String(Math.max(1, index + 1))
  const toShelf = libraryContext(`/library?shelf=${shelfNumber}`, params, scope)
  const progress = useMemo(() => bookProgress(save, pack, id, days), [save, pack, id, days])
  const complete = progress.available > 0 && progress.filled === progress.available
  return <div data-open-book={id}>
    <header className="lib-head lib-book-head">
      <Link to={toShelf} className={button}>‹ Shelves</Link>
      <div><h1>{name}</h1>{home && <p data-book-town={home.id}>{home.name}</p>}</div>
      {townPicker}
      <p className="tabular-nums" data-book-progress={`${progress.filled}/${progress.available}`}>{complete ? 'Complete · ' : ''}{progress.filled}/{progress.available}</p>
    </header>
    <div className="lib-spread">
      <aside className="lib-binding">
        <div className="lib-portrait"><Avatar id={id} size={48} label={name} /><span>{levelWords(love, longGameEnabled(save, pack))}</span></div>
        <nav aria-label="Book pages" className="lib-tabs">{pages.map(([key, label]) =>
          <Link className={button} aria-current={key === page[0] ? 'page' : undefined} key={key} to={libraryContext(libraryHref(id, key), params, scope)} replace>{label}</Link>)}</nav>
        <ul className="lib-counts">
          {Object.entries({ Scenes: progress.scenes, Discoveries: progress.facts, Milestones: progress.milestones }).map(([label, value]) =>
            <li key={label}>{label} <b>{value.filled}/{value.available}</b></li>)}
        </ul>
      </aside>
      <article className="lib-paper" aria-label={page[1]} data-library-page={page[0]}>
        {page[0] === 'relationship' && <RelationshipPage save={save} pack={pack} days={days} id={id} nameOf={nameOf}
          homePack={isTownSector(home?.id) ? storyInTown(pack, home.id) : undefined} />}
        {page[0] === 'profile' && <BookProfile save={save} pack={storyInTown(pack, home?.id)} days={days} id={id} nameOf={nameOf} archived={params.get('facts') === 'archive'} />}
        {page[0] === 'abilities' && <Abilities save={save} pack={pack} id={id} master={master} />}
        {page[0] === 'chapters' && <>
          <h2>Chapters</h2>
          {master && <LoveActs save={save} pack={pack} id={id} name={name} temperament={talentTable(master).get(id)?.temperament ?? null} master={master} onPaid={() => undefined} />}
          <ProfileChapters save={save} pack={pack} id={id} card={nextCard(save, pack, id, nameOf)} nameOf={nameOf} />
        </>}
        {page[0] === 'scenes' && <Suspense fallback={<p>Loading scenes…</p>}><GalleryPage save={save} pack={pack} days={days} id={id} master={master} /></Suspense>}
        {page[0] === 'history' && <History save={save} pack={pack} id={id} tab={params.get('journal')} />}
        {page[0] === 'jewelry' && <Jewelry save={save} pack={pack} id={id} />}
        {page[0] === 'married' && <MarriedLife save={save} pack={pack} id={id} nameOf={nameOf} />}
      </article>
    </div>
  </div>
}

function BookProfile({ save, pack, days, id, nameOf, archived }: Omit<Base, 'master'> & { id: string; nameOf: (id: string) => string; archived: boolean }) {
  const params = new URLSearchParams(useLocation().search)
  const facts = bookDiscoveries(save, pack, id, days)
  const archive = archivedDiscoveries(save, id, facts)
  return <>
    <h2>Profile</h2>
    <p>{profileLine(save, pack, id, days.birthdays).join(' · ')}</p>
    <LibraryWardrobe id={id} name={nameOf(id)} />
    {(!atHome(save, id) || pack.town?.professions?.length || awayOn(save, id, save.calendar.day)) && <TownCard save={save} pack={pack} id={id} />}
    <div className="lib-head"><h3>Discoveries</h3>{archive.length > 0 && <Link className={button} replace
      to={libraryContext(libraryHref(id, 'profile') + (archived ? '' : '&facts=archive'), params)}>{archived ? 'Current' : 'Archive'}</Link>}</div>
    <ul className="lib-lines">{(archived ? archive : facts).map(fact =>
      <li key={fact.key} data-discovery={fact.value === null ? 'unknown' : 'known'}>
        <span>{fact.title}</span>
        <strong>{fact.value ?? (archived ? 'Previously discovered' : 'Undiscovered')}</strong>
        {fact.day !== null && <small>{libraryDate(fact.day, save.calendar)}</small>}
      </li>)}</ul>
    <ProfileDetails save={save} pack={pack} id={id} nameOf={nameOf} showRing={false} />
  </>
}

function Abilities({ save, pack, id, master }: Pick<Base, 'save' | 'pack' | 'master'> & { id: string }) {
  const row = umaRows(save, [id], master?.album ?? new Map(), master ? talentTable(master) : null, pack)[0]
  return <>
    <div className="lib-head"><h2>Abilities</h2>{row && row.farmhand !== null && <Link className={button} to={`/book?hand=${id}`}>Work orders ›</Link>}</div>
    {row?.farmhand != null && <ShiftEquipment save={save} pack={pack} id={id} />}
    {row && <><WorkFacts row={row} /><WorkSide row={row} /></>}
  </>
}

function ShiftEquipment({ save, pack, id }: Pick<Base, 'save' | 'pack'> & { id: string }) {
  const { of } = useTalents()
  const shift = useMemo(() => save.forge?.rack?.length ? handsTonight(save, save, of, pack) : null, [save, of, pack])
  const onShift = shift?.lines.some(line => line.id === id)
  const slots = [...new Set(shift?.jobs?.filter(job => job.id === id).flatMap(job => job.rackSlot ?? []) ?? [])]
  return <section>
    <div className="lib-head"><h3>Shift tools</h3><Link className={button} to="/?sheet=forge" state={{ back: true }}>Tool Rack ›</Link></div>
    {slots.length ? <ul className="lib-lines" data-shift-tools={save.today.crew ? 'actual' : 'forecast'}>
      {slots.map(slot => {
        const copy = save.forge?.rack?.[slot]
        return copy && <li key={slot}>
          <ItemIcon id={`tool/${copy.tool}/tier-${copy.tier}`} size={24} />
          <span>{toolTierName(copy.tier)} {TOOL_NAMES[copy.tool]}</span>
          <small>{save.today.crew ? 'Used today' : 'Forecast today'}</small>
        </li>
      })}
    </ul> : <p>{shift && !onShift ? 'Off shift today.' : 'No rack copies assigned today.'}</p>}
  </section>
}

function History({ save, pack, id, tab }: Pick<Base, 'save' | 'pack'> & { id: string; tab: string | null }) {
  const params = new URLSearchParams(useLocation().search)
  const history = bookHistory(save, id)
  const progress = bookMilestones(save, id, pack).filter(row => row.earned)
  const completed = save.library?.[id]?.complete
  const recorded = completed === undefined ? progress : [...progress, { key: 'complete', title: 'Completed her book', day: completed, earned: true }]
  const moments = [...recorded].sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity))
  const recent = tab === 'recent'
  return <>
    <h2>Our Story</h2>
    <nav aria-label="Journal" className="lib-actions">
      <Link to={libraryContext(libraryHref(id, 'history'), params)} className={button} aria-current={!recent ? 'page' : undefined} replace>Milestones</Link>
      <Link to={libraryContext(libraryHref(id, 'history') + '&journal=recent', params)} className={button} aria-current={recent ? 'page' : undefined} replace>Recent outings</Link>
    </nav>
    {recent ? <>
      {!history.recent.length && <p>{history.lastEvening ? `Last evening · ${libraryDate(history.lastEvening, save.calendar)}` : 'No outings yet.'}</p>}
      <ol className="lib-lines">{history.recent.map(([day, entry, score], at) => {
        const [family, kind] = entry.split(':')
        const current = kind && (kind === 'cooking-contest' ? save.calendar.day === day
          : Object.entries(save.workshops.festival?.last ?? {}).some(([id, card]) => id === kind && card.day === day))
        return <li key={`${day}:${entry}:${at}`} data-journal-entry={entry}>
        <small>{libraryDate(day, save.calendar)}</small><strong>{libraryEntryName(entry, pack)}</strong>
        {score !== null && <span>{entry.startsWith('evening:') ? GRADE_NAMES[gradeOf(score)] : `${score} pts`}</span>}
        {family === 'evening' && <Link className={button} to={libraryContext(libraryHref(id, 'scenes') + `&group=outings&tile=evening:${kind}`, params)}>Scene ›</Link>}
        {family === 'festival' && <Link className={button} to={!current ? '/diary' : kind === 'cooking-contest' ? '/?sheet=kitchen' : `/?sheet=festival&contest=${kind}`}>Result ›</Link>}
        {family === 'expedition' && <Link className={button} to="/?peek=expeditions">Expedition post ›</Link>}
      </li>})}</ol>
      {Object.keys(history.totals).length > 0 && <><h3>Lifetime</h3><ul className="lib-lines">
        {Object.entries(history.totals).map(([kind, [count, first, latest, best]]) => <li key={kind}>
          <strong>{libraryEntryName(kind, pack)}</strong><span>{count} · First {libraryDate(first, save.calendar)} · Latest {libraryDate(latest, save.calendar)}</span>
          {best !== null && <span>Best {kind.startsWith('evening:') ? GRADE_NAMES[gradeOf(best)] : `${best} pts`}</span>}
        </li>)}
      </ul></>}
    </> : <ol className="lib-lines">{moments.map(moment => <li key={moment.key} data-milestone={moment.key}>
      <small>{libraryDate(moment.day, save.calendar)}</small><strong>{moment.title}</strong>
      {moment.key === 'proposal' || moment.key === 'wedding' || moment.key === 'confession' || moment.key === 'met'
        ? <Link className={button} to={libraryContext(libraryHref(id, 'scenes') + `&group=route&tile=route:${moment.key === 'met' ? 'arrival' : moment.key}`, params)}>Scene ›</Link> : null}
    </li>)}</ol>}
    <Link className={button} to="/diary">Farm Diary ›</Link>
  </>
}
