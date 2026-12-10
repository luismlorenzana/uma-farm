// `/book`: the farm's book, the rail's ledger. First **the money**: the daily upkeep and tonight's food (the takeout the
// pantry and the cooks won't cover) beside an average night's income over the last seven nights (the nights as bars
// against the upkeep and food's line), what's left each night, what the upkeep counts, tonight's table (who eats, a staff
// meal served, from the pantry, takeout, and the kitchen a tap away: the Kitchen's sheet once it stands, else the
// farmhouse's), a short night's warning or half pace, and the loans with what's owed
// and when each clears. Then the cards,
// each a tap to its place: the gold (the bin), the Farm Rank (its sheet), the goods held (the Warehouse), who lives and
// is on the farm today (the People page's Work view) and what can be built now (the Diary's projects).
// Between them, the work board (`WorkBoard`): each farmhand's day and tasks. Its cards sit two to a row where they fit.
// Loaded on demand.
import {
  atHome, awayOn, averageIncome, binTotal, dateDayOf, farmProjects, farmRankOf, halfPace, INCOME_NIGHTS, isRegionalSave, knownRestaurantRecipes, loansOwed, onFarmToday, openRegionalSave, placeBuilt, regionalFarm, settleAccounts, stockTotal, tableTonight, TAKEOUT_PRICE, upkeepOf, worksOn, type FarmSave, type RegionTown, type StoryPack,
} from '@farm/domain'
import { withParam } from '@luismlorenzana/uma-kit/shell'
import { GuideButton } from '../guide/Guide'
import { lazy, Suspense, useMemo, type ReactNode } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { useGame, useLoopSave } from '../save/game'
import { useStory } from '../story/story'
import { isTownSector, storyInTown, TownPicker, townScope, useValley, withTownScope, type TownScope } from '../world/town-scope'
import { gold, loanWords, projectName, projectNames, upkeepLines } from '../loop/money-words'
import { useTalents } from '../loop/talents'
import { dateWords, plural } from '../loop/words'
import { WorkBoard } from './WorkBoard'
import { ValleyIcon, type ValleySymbol } from '../world/ValleyIcon'
import MealDishes from '../loop/MealDishes'

const WorkCalendar = lazy(() => import('./WorkCalendar'))
const StockTransfer = lazy(() => import('./StockTransfer'))

const n = (value: number): string => value.toLocaleString('en-US')
const summaryIcons: Record<string, ValleySymbol> = { gold: 'coins', bin: 'ship', rank: 'rank', goods: 'crate', work: 'farmhand', projects: 'hoe' }

export default function BookPage() {
  const save = useLoopSave()
  const source = useGame(state => state.save)
  const story = useStory()
  const valley = useValley()
  const location = useLocation()
  const [params, set] = useSearchParams()
  const scope = valley ? townScope(params.get('town'), valley.current, 'town-1') : null
  const sector = isTownSector(scope) ? scope : valley?.current ?? 'town-1'
  const farm = useMemo(() => source && isRegionalSave(source) && valley ? regionalFarm(openRegionalSave(source), sector) : save, [source, valley, sector, save])
  const local = useMemo(() => story && valley ? storyInTown(story, sector) : story, [story, valley, sector])
  if (!farm) return null
  const pickFarm = (next: TownScope) => {
    if (next === 'all') return
    const query = new URLSearchParams(params)
    query.set('town', next)
    for (const key of ['hand', 'task', 'order', 'festivalCrew']) query.delete(key)
    set(query, { replace: true, state: location.state })
  }
  return <Book save={farm} pack={local} regional={valley && source ? {
    sector, finances: source, current: valley.current === sector,
    select: <TownPicker names={valley.names} value={sector} all={false} farms label="Ledger farm" pick={pickFarm} />,
    calendarPicker: <TownPicker names={valley.names} value={sector} all={false} farms label="Work calendar farm" pick={pickFarm} />,
  } : undefined} />
}

/** One card: a heading, its figure and a line, the whole card a tap to its place. */
function Card({ to, title, figure, line, data }: { to?: string; title: string; figure: ReactNode; line: string; data: string }) {
  const style = 'flex min-h-[76px] items-center gap-2 rounded-md border border-hairline bg-panel px-3 py-2 shadow-1'
  const content = <><span className="valley-title"><ValleyIcon symbol={summaryIcons[data] ?? 'ledger'} size={24} /></span><span className="min-w-0 flex-1">
    <span className="text-micro block">{title}</span>
    <span className="font-display block text-[20px] font-bold text-ink tabular-nums" data-figure>{figure}</span>
    <span className="block truncate text-[12px] text-ink-soft" data-line>{line}</span>
  </span></>
  return (
    <li>
      {to ? <Link to={to} state={{ back: true }} className={style} data-book={data}>{content}<span aria-hidden className="shrink-0 text-ink-faint">›</span></Link>
        : <div className={style} data-book={data}>{content}</div>}
    </li>
  )
}

function Book({ save, pack, regional }: { save: FarmSave; pack: StoryPack | null; regional?: {
  sector: RegionTown; select: ReactNode; calendarPicker: ReactNode; finances: FarmSave; current: boolean
} }) {
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const workOnly = params.get('view') === 'work'
  const rank = farmRankOf(save.farm.points)
  const goods = stockTotal(save.items)
  const canEdit = !regional || regional.current
  // On the farm today: the spouses in their rooms, and the farmhands on their farm day.
  const here = Object.keys(save.roster).filter(id => pack ? onFarmToday(save, pack, id)
    : !awayOn(save, id, save.calendar.day) && (atHome(save, id) || worksOn(save, null, id))).length
  const met = Object.keys(save.roster).length
  const now = farmProjects(save).now.length
  return (
    <main className="@container absolute inset-0 space-y-3 overflow-y-auto overscroll-contain p-4" data-page="book" data-ledger-town={regional?.sector}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="valley-title font-display text-[22px] font-bold text-ink"><ValleyIcon symbol="ledger" size={22} />{regional ? 'Ledger' : 'Farm Book'}</h1>
        {regional?.select}
        <Link to={withTownScope(workOnly ? '/book' : '/book?view=work', regional?.sector)} className="ml-auto inline-flex min-h-11 items-center rounded-md border border-hairline px-3 text-[13px] font-semibold">
          <ValleyIcon symbol={workOnly ? 'ledger' : 'work'} /> {workOnly ? 'Accounts' : 'Work board'}
        </Link>
        {(workOnly || regional) && <Link to={withParam(location, 'workCalendar', '1')} state={{ back: true }}
          className="inline-flex min-h-11 items-center gap-1 rounded-md border border-hairline px-3 text-[13px] font-semibold"><ValleyIcon symbol="calendar" /> Work calendar</Link>}
        {!workOnly && regional && canEdit && <Link to={withParam(location, 'transfer', '1')} state={{ back: true }}
          className="inline-flex min-h-11 items-center gap-1 rounded-md border border-hairline px-3 text-[13px] font-semibold"><ValleyIcon symbol="transfer" /> Send goods</Link>}
        <GuideButton topic="staff" title="The farm’s book" label="About the book">
          <p>The farm’s accounts at a glance: its money, the work board, its gold, its Farm Rank, what it holds, who’s on it today and what you can build.</p>
          <p>Each night, after the bin pays, the farm pays its upkeep: a little for each place and house you’ve built, and each spouse living on the farm. A farmhand costs her meals on her farm days.</p>
          <p>Everyone who eats on the farm eats twice a night, from the pantry first. What it’s short is takeout, {gold(TAKEOUT_PRICE)} a meal, paid with the upkeep. Cook in the farmhouse kitchen, or set a farmhand to Cook.</p>
          <p>Short of it, the rest is owed. The first short night warns you; from the second, the farmhands work at half pace until it’s paid. Nobody leaves, and nothing is lost.</p>
          <p>The mayor’s office quotes projects, gold, and supplies. New loans share 20% of sales left after bills.</p>
          <p>Tap a card to open its place.</p>
        </GuideButton>
      </div>
      {!workOnly && (regional ? <ValleyAccounts save={regional.finances} /> : <Money save={save} />)}
      {!workOnly && canEdit && (save.eventJournal?.results?.length ?? 0) > 0 && <Link to="/book?sheet=events&eventView=results" state={{ back: true }}
        className="flex min-h-11 items-center justify-between rounded-md border border-hairline bg-panel px-3 text-[13px] font-semibold">
        Festival prizes <span>{gold(save.eventJournal!.results!.reduce((sum, row) => sum + row.gold, 0))} ›</span>
      </Link>}
      {!canEdit && <p className="rounded-md border border-hairline p-2 text-[13px]" data-work-planning>{save.today.crew ? 'Morning work is complete. Edits apply on the next shift.' : 'Planning for this farm’s next shift.'}</p>}
      <WorkBoard key={regional?.sector} save={save} story={pack} planning={!canEdit} />
      {params.has('workCalendar') && <Suspense fallback={null}><WorkCalendar save={save}
        town={regional?.sector} townPicker={regional?.calendarPicker} pack={pack} readOnly={!canEdit} /></Suspense>}
      {regional && params.has('transfer') && <Suspense fallback={null}><StockTransfer /></Suspense>}
      {!workOnly && <ul className="grid gap-2 @lg:grid-cols-2 @3xl:grid-cols-3" data-book-cards>
        <Card to={canEdit ? withParam(location, 'sheet', 'bin') : undefined} title={regional ? 'Shipping bin' : 'Gold'}
          figure={`${n(regional ? binTotal(save.bin, dateDayOf(save.calendar.day, save.calendar), save.farm.market) : save.gold)}g`} line="The bin pays tonight" data="gold" />
        <Card to={canEdit ? withParam(location, 'sheet', 'rank') : undefined} title="Farm Rank" figure={rank} line={`${n(save.farm.points)} points`} data="rank" />
        <Card to={withTownScope('/warehouse', regional?.sector)} title="Goods" figure={n(goods)} line="In the Warehouse" data="goods" />
        <Card to={regional ? withTownScope('/book?view=work', regional.sector) : '/hearts?view=work'} title="On the farm today" figure={here} line={`${n(met)} met`} data="work" />
        <Card to={regional || canEdit ? withTownScope('/diary', regional?.sector) : undefined} title="To build" figure={now} line="At this Farm Rank" data="projects" />
      </ul>}
    </main>
  )
}

function ValleyAccounts({ save }: { save: FarmSave }) {
  return <section className="space-y-2 rounded-md border border-hairline bg-panel p-3" aria-label="Valley accounts" data-valley-accounts>
    <h2 className="font-display text-[18px] font-bold">Valley accounts</h2>
    <div className="grid grid-cols-3 gap-2 text-[13px]">
      <p>Cash <b className="block tabular-nums">{gold(save.gold)}</b></p>
      <p>Arrears <b className="block tabular-nums">{gold(save.farm.owed)}</b></p>
      <p>Loans <b className="block tabular-nums">{gold(loansOwed(save))}</b></p>
    </div>
    <Accounts save={save} />
  </section>
}

/** One of the money's three figures. */
function Figure({ title, figure, line, tone, data }: { title: string; figure: string; line: string; tone?: 'good' | 'bad'; data: string }) {
  return (
    <div className="min-w-0" data-money={data}>
      <span className="text-micro block">{title}</span>
      <span className={`font-display block text-[22px] leading-tight font-bold tabular-nums ${tone === 'bad' ? 'text-danger' : tone === 'good' ? 'text-success' : 'text-ink'}`} data-figure>{figure}</span>
      <span className="block truncate text-[12px] text-ink-soft" data-line>{line}</span>
    </div>
  )
}

/** The money: the daily upkeep beside an average night's income, what's left, the upkeep's parts, the last seven
 * nights against the upkeep, a short night's state and the loans. */
function Money({ save }: { save: FarmSave }) {
  const pack = useStory()
  const talents = useTalents()
  const location = useLocation()
  const names = projectNames(pack, save)
  const upkeep = upkeepOf(save)
  const table = tableTonight(save, talents.of, pack)
  const income = averageIncome(save)
  const nights = save.farm.income.length
  const shipping = binTotal(save.bin, dateDayOf(save.calendar.day, save.calendar), save.farm.market)
  const service = save.workshops.restaurant?.last
  const dining = service?.day === save.calendar.day ? service.sales + service.tips : 0
  const settlement = settleAccounts({ ...save, gold: save.gold + shipping }, shipping + dining, {
    pantry: table.pantry, spoiled: 0, fed: table.fed, takeout: table.takeout,
  }, dining).save
  const projection = settlement.farm.accounts!.at(-1)!
  const obligations = upkeep.gold + save.farm.owed + table.gold
  const parts = upkeepLines(upkeep)
  const owed = loansOwed(save)
  return (
    <section aria-label="The money" className="space-y-2 rounded-md border border-hairline bg-panel px-3 py-2 shadow-1" data-book="money">
      <h2 className="font-display text-[18px] font-bold">Tonight’s forecast</h2>
      <div className="grid grid-cols-2 gap-3 @lg:grid-cols-4">
        <Figure title="In the bin" figure={gold(shipping)} line={`Cash now · ${gold(save.gold)}`} data="shipping" />
        <Figure title="Food tonight" figure={gold(table.gold)} line={table.takeout > 0 ? `Takeout · ${plural(table.takeout, 'meal')}` : 'From the pantry'} tone={table.takeout > 0 ? undefined : 'good'} data="food" />
        <Figure title="Bills due" figure={gold(obligations)} line={`Food + upkeep${save.farm.owed ? ' + arrears' : ''}`} data="bills" />
        <Figure title="Cash after bills" figure={gold(settlement.gold)} line={projection.owed ? `${gold(projection.owed)} still owed`
          : projection.loans ? `Includes ${gold(projection.loans)} repaid` : 'From shipping and tonight’s bills'}
          tone={projection.owed > 0 ? 'bad' : 'good'} data="closing" />
      </div>
      <div className="grid gap-x-4 gap-y-2 @lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-[13px] text-ink-soft"><strong className="text-ink">Sales average · {gold(income)}</strong> {nights > 0 ? `over ${plural(Math.min(nights, INCOME_NIGHTS), 'night')}` : 'once the bin pays'}</p>
          <Nights save={save} upkeep={upkeep.gold + table.gold} />
        </div>
        <div className="space-y-1">
          {parts.length > 0 && (
            <ul className="text-[13px]" aria-label="What the upkeep counts" data-upkeep-parts>
              {parts.map((p) => (
                <li key={p.key} className="flex min-h-6 items-center justify-between gap-2" data-part={p.key}>
                  <span className="truncate text-ink-soft">{p.text}</span><span className="font-semibold tabular-nums">{gold(p.gold)}</span>
                </li>
              ))}
            </ul>
          )}
          <Link to={withParam(location, 'sheet', placeBuilt(save, 'kitchen') ? 'kitchen' : 'homestead')} state={{ back: true }} className="flex min-h-11 items-center justify-between gap-2 text-[13px]"
            data-table={table.mouths}>
            <span className="min-w-0 text-ink-soft">
              {table.mouths} at the table · {save.today.staff ? `staff meal for ${Math.min(save.today.staff.mouths, table.mouths)} · ` : ''}{plural(table.pantry + table.takeout, 'meal')} · {table.pantry} from the pantry{table.cooked > 0 ? ` (${table.cooked} cooked tonight)` : ''}
            </span>
            <span className="shrink-0 font-semibold">Kitchen ›</span>
          </Link>
          <MealDishes save={save} />
          {placeBuilt(save, 'restaurant') && <Link to={withParam(location, 'sheet', 'restaurant')}
            className="flex min-h-11 items-center justify-between gap-2 text-[13px]">
            <span className="text-ink-soft">{knownRestaurantRecipes(save).length}/120 recipes learned</span>
            <span className="font-semibold">Restaurant ›</span>
          </Link>}
        </div>
      </div>
      {save.farm.owed > 0 && (
        <p role="status" className="rounded-md bg-danger/15 px-3 py-2 text-[13px] font-semibold text-danger" data-short={save.farm.short}>
          Short of upkeep · {gold(save.farm.owed)} owed{halfPace(save) ? ' · farmhands at half pace until it’s paid' : ' · half pace from a second short night'}
        </p>
      )}
      <Accounts save={save} />
      {!!save.farm.financeLog?.length && <details className="space-y-1 text-[13px]">
        <summary className="min-h-11 cursor-pointer font-semibold">Recent purchases and loan activity</summary>
        {save.farm.financeLog.slice(-12).reverse().map((row, index) => <p key={`${row.day}:${index}`}>
          {row.title} · {gold(row.amount)} · {row.kind === 'cleared' ? 'Paid off' : row.kind === 'borrowed' ? 'Borrowed' : row.kind === 'purchase' ? 'Purchased' : 'Repaid'}
        </p>)}
      </details>}
      <div data-loans={save.farm.loans.length}>
        <h2 className="valley-title text-micro"><ValleyIcon symbol="loan" /> Loans{owed > 0 ? ` · ${gold(owed)} owed` : ''}</h2>
        {save.farm.loans.length === 0 ? (
          <p className="text-[13px] text-ink-soft" data-no-loans>None. The mayor’s office in town shows project and supply quotes.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {save.farm.loans.map((loan) => (
              <li key={loan.for} className="flex min-h-11 flex-col justify-center py-1" data-loan={loan.for}>
                <span className="text-[14px] font-semibold">{loan.credit?.title ?? projectName(loan.for, names)}</span>
                <span className="text-[12px] text-ink-soft">{loanWords(save, loan)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}

/** The last seven nights' income as bars, oldest first, with tonight's upkeep and food as a line across them. */
function Accounts({ save }: { save: FarmSave }) {
  const entries = save.farm.accounts ?? []
  return <section aria-label="Recent nightly accounts" className="space-y-1 border-t border-hairline pt-2" data-accounts={entries.length}>
    <h3 className="font-semibold">Recent nights</h3>
    {entries.length === 0 ? <p className="text-[13px] text-ink-soft">Food, upkeep and loan payments appear after your next night.</p>
      : <table className="w-full text-left text-[12px] tabular-nums">
        <thead><tr className="text-ink-soft">{['Night', 'Sales', 'Food', 'Upkeep', 'Loans', 'Net'].map(label =>
          <th key={label} scope="col" className="px-1 py-1 font-semibold">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-hairline">{[...entries].reverse().map(entry => {
          const delta = entry.shipping + (entry.restaurant ?? 0) + (entry.townOrders ?? 0) - entry.food - entry.upkeep - entry.loans
          return <tr key={entry.day} data-account-day={entry.day}>
            <th scope="row" className="px-1 py-2 font-medium">{dateWords(entry.day, save.calendar)}
              {entry.owed > 0 && <span className="block text-danger">{gold(entry.owed)} owed</span>}</th>
            <td className="px-1">{gold(entry.shipping)} bin{entry.restaurant ? <span className="block">{gold(entry.restaurant)} restaurant</span> : null}{entry.townOrders ? <span className="block">{gold(entry.townOrders)} town orders</span> : null}</td><td className="px-1">{gold(entry.food)}</td>
            <td className="px-1">{gold(entry.upkeep)}</td><td className="px-1">{gold(entry.loans)}</td>
            <td className={`px-1 font-semibold ${delta < 0 ? 'text-danger' : 'text-success'}`}>{delta < 0 ? '−' : '+'}{gold(Math.abs(delta))}</td>
          </tr>
        })}</tbody>
      </table>}
  </section>
}

function Nights({ save, upkeep }: { save: FarmSave; upkeep: number }) {
  const nights = save.farm.income
  if (nights.length === 0) return <p className="text-[13px] text-ink-soft" data-nights={0}>Each night’s income shows here after the bin pays.</p>
  const top = Math.max(upkeep, ...nights, 1)
  const label = `The last ${nights.length === 1 ? 'night' : `${nights.length} nights`}: ${nights.map(gold).join(', ')}, against ${gold(upkeep)} of upkeep and food`
  return (
    <figure className="m-0" data-nights={nights.length}>
      <div className="relative flex h-14 items-end gap-1 border-b border-hairline" role="img" aria-label={label}>
        {nights.map((night, i) => (
          <span key={i} className={`min-w-0 flex-1 rounded-t-sm ${night >= upkeep ? 'bg-accent' : 'bg-danger/60'}`} style={{ height: `${Math.max(2, (night / top) * 100)}%` }}
            title={gold(night)} data-night={night} />
        ))}
        {upkeep > 0 && <span aria-hidden className="absolute inset-x-0 border-t-2 border-dashed border-ink-soft" style={{ bottom: `${(upkeep / top) * 100}%` }} data-upkeep-line />}
      </div>
      <figcaption className="flex justify-between pt-0.5 text-[11px] text-ink-faint">
        <span>{nights.length > 1 ? `${nights.length} nights ago` : ''}</span>
        <span>{upkeep > 0 ? '- - upkeep and food' : ''}</span>
        <span>Last night</span>
      </figcaption>
    </figure>
  )
}
