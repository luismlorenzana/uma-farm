// docs/life.md and docs/city.md. The day and its overlays share Life's one clock.
import { hasTier } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { placeOf, plainName, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { DatePicker, useLife } from '@luismlorenzana/uma-life/react'
import { activeOf, BELT, carried, CITY, cropOf, darkOf, dealKind, DIALS, dimmed, drawOf, facilitiesOf, GATHER, isCouncilDay, keeperOf, keepersOf, onDuty, postOf, restingAt, lotCost, QUARTERS, resting, stepOf, ribbonCost, STORES, UPKEEP, votesOn, waiting, weekOf, WORK_EFFECTS, type Dial, type Effect, type FarmStoresCommand, type City, type Matter, type Project, type Quarter, type Store } from '@farm/rules/world'
import { ready, type StoresConfig, type StoresState } from '@luismlorenzana/uma-life'
import { useRef, useState } from 'react'
import { farmId, packId } from '../city/who'
import { AT_HOME, cityOf, deskMatter, KIND_WORDS, quarterOfHer, WORKS, type LookAfter, type Ribbon, type Sit, type Town } from './projects'
import { earlyDates } from './early'
import './town.css'

/** What a finished project changes, in the day's own words: nothing on a day screen names the night (docs/world.md). */
export const EFFECT_WORDS: Readonly<Record<Effect, string>> = { suppers: 'More suppers from the café', lamps: 'Better lamps', ways: 'Gates kept open', bench: 'Your bench, sooner', camp: 'More from the farms', cheer: 'A louder crowd' }
const STEP_WORDS = { door: 'At your desk', vote: 'Waiting for the council', build: 'Being built', ribbon: 'Ready', open: 'Open' } as const

/** A project's name: the pack's (`place/works/<quarter>/<n>`, or `place/<her>-project` for hers), or the game's plain words. */
export const projectName = (project: Pick<Project, 'quarter' | 'rank' | 'kind' | 'her'>, named?: (id: string) => { name: string } | undefined, her?: string): string => {
  const pack = named?.(project.rank ? `works/${project.quarter}/${project.rank}` : `${project.her}-project`)?.name
  return pack ?? (project.rank ? WORKS[project.quarter][project.rank - 1]![0] : `${KIND_WORDS[project.kind ?? 'shop']}${her ? ` · ${her}` : ''}`)
}
/** Standing as five pips, half a pip a point. */
const pips = (n: number) => '●'.repeat(Math.floor(n / 2)) + (n % 2 ? '◐' : '') + '○'.repeat(5 - Math.ceil(n / 2))

export function Desk({ life }: { life: LifeState }) {
  const { send, go, place, person } = useGame(), [why, setWhy] = useState<string>()
  const town = life as Town, city = cityOf(town), matter = deskMatter(town), answered = life.desk?.day === life.day
  const quarterName = (quarter: Quarter) => place(packId(quarter))?.name ?? plainName(packId(quarter))
  const herName = (id: string) => person(id)?.short ?? person(id)?.name ?? ''
  const choose = (choice: 0 | 1) => { const command: LifeCommand = { type: 'life/desk', matter: 0, choice }, reply = send(command); setWhy(reply.ok ? undefined : reply.reason) }
  const cut = (project: string) => { const command: Ribbon = { type: 'life/ribbon', project }, reply = send(command); setWhy(reply.ok ? undefined : reply.reason) }
  const { title, ask, answers, see } = matterWords(matter, quarterName, herName, place)
  const hand = city.projects.filter((one) => one.step !== 'open')
  return <section className="ue-pick fm-paper fm-desk">
    <header><button type="button" className="ue-button" onClick={() => go('home')}>Back</button><h2>Desk</h2></header>
    <article>
      <h2>{title}</h2>
      {answered ? <><p role="status">{answers[life.desk!.choice ?? 0]!.label}</p>
        <button className="ue-button" data-main onClick={() => go('city/' + see(life.desk!.choice ?? 0))}>See it</button></> :
        <><p>{ask}</p>
          {answers.map((one, i) => <button key={one.label} className="ue-button" data-do={`answer-${i}`} onClick={() => choose(i as 0 | 1)}>{one.label}{one.note && <small> · {one.note}</small>}</button>)}</>}
    </article>
    <aside className="fm-city" aria-label="The city">
      <ul className="fm-standing">{QUARTERS.map((quarter) => <li key={quarter}><span>{quarterName(quarter)}</span><b aria-label={`${city.standing[quarter]} of ${CITY.standing.most}`}>{pips(city.standing[quarter])}</b></li>)}</ul>
      {hand.length > 0 && <ul className="fm-hand">{hand.map((one) => { const step = stepOf(one, life.day); return <li key={one.id} data-quarter={one.quarter}>
        <span>{projectName(one, place, one.her && herName(one.her))}</span>
        {step === 'ribbon' ? <button type="button" className="ue-button" data-do="ribbon" onClick={() => cut(one.id)}>Cut the ribbon<small> · −{ribbonCost(one)} budget</small></button> : <small>{STEP_WORDS[step]}</small>}
      </li> })}</ul>}
      {why && <p role="alert">{why}</p>}
      <Facilities life={town} herName={herName} />
      <Upkeep life={town} quarterName={quarterName} />
      {isCouncilDay(life.day) && city.sat !== life.day && <Council life={town} quarterName={quarterName} herName={herName} />}
    </aside>
  </section>
}

/** How a facility stands today, in plain words (docs/city.md, "Facilities"). */
export function facilityState(city: City, one: Project, day: number, seed: number): { state: 'active' | 'dark' | 'resting' | 'soon' | 'nobody'; words: string } {
  const post = !one.her && city.posts?.[one.id]
  if (!keeperOf(city, one)) return { state: 'nobody', words: 'Nobody looks after it' }
  if (post && post.since > day) return { state: 'soon', words: 'Starts tomorrow' }
  if (restingAt(city, one, day, seed)) return { state: 'resting', words: 'Resting today' }
  if (activeOf(city, day).some((other) => other.id === one.id)) return { state: 'active', words: one.her ? 'Her own · no power' : `Open · −${drawOf(one)} power a day` }
  return { state: 'dark', words: 'Dark · short of power' }
}
/** Who near it would say yes: a Friend or closer, in its quarter, who looks after nothing yet. The closest first, two at most. */
export const askable = (life: Town, quarter: Quarter): string[] => Object.keys(life.cast)
  .filter((her) => hasTier(life.bonds[her]?.tier ?? null, 'friend') && !postOf(cityOf(life), her) && quarterOfHer(life, her) === quarter)
  .sort((a, b) => (life.bonds[b]?.bar ?? 0) - (life.bonds[a]?.bar ?? 0) || a.localeCompare(b)).slice(0, 2)

/** The city's facilities (docs/city.md, "Facilities"): each open project, who looks after it and what it draws, and who'd say yes to a
 * public work nobody keeps. Thanking her is on her page. */
function Facilities({ life, herName }: { life: Town; herName: (id: string) => string }) {
  const { send, place } = useGame(), [why, setWhy] = useState<string>(), city = cityOf(life), all = facilitiesOf(city)
  if (!all.length) return null
  const ask = (facility: string, her: string) => { const command: LookAfter = { type: 'life/look-after', facility, her }, reply = send(command); setWhy(reply.ok ? undefined : reply.reason) }
  const tonight = all.filter((one) => onDuty(city, one, life.day + 1, life.seed)).reduce((n, one) => n + drawOf(one), 0), dark = darkOf(city, life.day, life.seed)
  return <section className="fm-facilities" aria-label="Facilities">
    <h3>Facilities<small> · −{tonight} power tonight</small></h3>
    {dark.length > 0 && <p className="fm-dark">Dark today, short of power: {dark.map((one) => projectName(one, place)).join(', ')}</p>}
    <ul>{all.map((one) => { const keeper = keeperOf(city, one), { state, words } = facilityState(city, one, life.day, life.seed)
      return <li key={one.id} data-state={state}>
        <span>{projectName(one, place, one.her && herName(one.her))}<small>{keeper ? `${herName(keeper)} · ` : ''}{words}</small></span>
        {!keeper && askable(life, one.quarter).map((her) => <button key={her} type="button" className="ue-button" data-do="look-after" onClick={() => ask(one.id, her)}>Ask {herName(her)}</button>)}
      </li> })}</ul>
    {why && <p role="alert">{why}</p>}
  </section>
}

const STORE_WORDS: Readonly<Record<Store, string>> = { power: 'Power', fuel: 'Lamp fuel', budget: 'The budget' }
const DIAL_WORDS: Readonly<Record<Dial, string>> = { steady: 'Steady', lean: 'Save', bright: 'Stock up' }
const DAY_WORDS = ['Today', 'Tomorrow']
/** What a dial does each day, said plainly: +2 power, -1 lamp fuel. */
const dialNote = (dial: Dial) => STORES.flatMap((store) => { const n = (UPKEEP.orders[dial] as Partial<Record<Store, number>>)[store]; return n ? [`${n > 0 ? '+' : ''}${n} ${STORE_WORDS[store].toLowerCase()}`] : [] }).join(', ')
/** Amounts said plainly: +4 power, +2 the budget. */
const amountsNote = (amounts: Readonly<Record<string, number>>) => Object.entries(amounts).filter(([, n]) => n > 0).map(([store, n]) => `+${n} ${(STORE_WORDS[store as Store] ?? store).toLowerCase()}`).join(', ')

/** The city's upkeep and gathering (docs/city.md, "Upkeep: power, lantern fuel and the budget" and "Gathering"): its stores, the
 * dial they settle on each day, what yesterday changed, what's running short, what's ready to gather, and the market's week. */
function Upkeep({ life, quarterName }: { life: Town; quarterName: (q: Quarter) => string }) {
  const { state, send, person } = useGame(), view = state<StoresState>('stores'), [why, setWhy] = useState<string>()
  if (!view) return null
  const city = cityOf(life), dark = dimmed(view, city.standing), changed = view.last?.day === life.day ? view.last.changed : undefined
  const act = (command: object) => { const reply = send(command as never); setWhy(reply.ok ? undefined : reply.reason) }
  const turn = (order: Dial) => act({ type: 'stores/order', order })
  const due = ready(view, UPKEEP as unknown as StoresConfig), gather = amountsNote(due.amounts)
  const keepers = keepersOf(city.projects), rest = view.open.shops && keepers.length > 0 && keepers.every((her) => resting(her, life.day, life.seed))
  const menu = cropOf(view) >= GATHER.menu.crop
  return <section className="fm-upkeep" aria-label="The city's upkeep">
    <ul>{STORES.map((store) => { const have = view.have[store] ?? 0, cap = UPKEEP.stores[store].cap, short = view.short[store] ?? 0
      return <li key={store} data-short={short || undefined}><span>{STORE_WORDS[store]}</span><meter min={0} max={cap} value={have} aria-label={`${have} of ${cap}`} /><b>{have}</b>
        {changed?.[store] ? <small>{changed[store]! > 0 ? '+' : ''}{changed[store]}</small> : null}{short > 0 && <small>Short {short} {short === 1 ? 'day' : 'days'}</small>}</li> })}</ul>
    {dark.length > 0 && <p className="fm-dark">Lights down this afternoon: {dark.map(quarterName).join(', ')}</p>}
    {menu && <p className="fm-menu">The café has a garden menu from what the gardens grew: a meal with her sends a supper more down with you tonight. Gather it, and it’s sold instead.</p>}
    <div className="fm-dials" role="group" aria-label="The budget's dial">{DIALS.map((dial) =>
      <button key={dial} type="button" className="ue-button" data-dial={dial} aria-pressed={view.order === dial} onClick={() => turn(dial)}>{DIAL_WORDS[dial]}<small>{dialNote(dial)}</small></button>)}</div>
    <div className="fm-gather">
      <button type="button" className="ue-button" data-do="gather" disabled={!gather && !due.back.length} onClick={() => act({ type: 'stores/gather' })}>Gather<small>{gather || (due.back.length ? 'The trade run’s back' : 'Nothing’s ready yet')}</small></button>
      {!view.open.gardens && <button type="button" className="ue-button" data-do="gardens" onClick={() => act({ type: 'stores/build', source: 'gardens' } satisfies FarmStoresCommand)}>Set up the rooftop gardens<small>−{GATHER.gardens.setup} the budget</small></button>}
      {rest && <small>The shops’ keepers rest today: {keepers.map((id) => person(id)?.short ?? person(id)?.name).filter(Boolean).join(', ')}</small>}
      {view.away.length > 0 && <small>Trade runs away: {view.away.map((one) => `back in ${Math.max(0, UPKEEP.runs.trade.days - one.days)} ${UPKEEP.runs.trade.days - one.days === 1 ? 'day' : 'days'}`).join(', ')}</small>}
    </div>
    <Market life={life} act={act} />
    {why && <p role="alert">{why}</p>}
  </section>
}

/** The market's board: a unit of power and of lamp fuel, priced for the week ahead, and a lot bought at today's. */
function Market({ life, act }: { life: Town; act: (command: object) => void }) {
  const goods = ['power', 'fuel'] as const
  return <table className="fm-market" aria-label="The market this week">
    <thead><tr><th scope="col">The market</th>{weekOf('power', life.day, life.seed).map((_, i) => <th key={i} scope="col">{DAY_WORDS[i] ?? `+${i}`}</th>)}<th /></tr></thead>
    <tbody>{goods.map((store) => { const week = weekOf(store, life.day, life.seed), low = Math.min(...week)
      return <tr key={store}><th scope="row">{STORE_WORDS[store]}</th>{week.map((price, i) => <td key={i} data-low={price === low || undefined}>{price}</td>)}
        <td><button type="button" className="ue-button" data-do={`buy-${store}`} onClick={() => act({ type: 'stores/buy', store } satisfies FarmStoresCommand)}>Buy {GATHER.market.lot}<small> · −{lotCost(store, life.day, life.seed)}</small></button></td></tr> })}</tbody>
  </table>
}

/** The council sits today (docs/city.md, "The council"): each line waiting, how its five seats lean, and once a sitting a seat to
 * lean on for a line that's short, at 2 of her quarter's standing. Unheard, it sits by itself at the day's end. */
function Council({ life, quarterName, herName }: { life: Town; quarterName: (q: Quarter) => string; herName: (id: string) => string }) {
  const { send, place } = useGame(), city = cityOf(life), lines = waiting(city, life.day), [lean, setLean] = useState<{ seat: Quarter; project: string }>()
  const seatName = (seat: Quarter) => place(`council/${seat}`)?.name ?? quarterName(seat)
  const sit = () => { const command: Sit = { type: 'life/council', ...(lean && { lean }) }; send(command) }
  if (!lines.length) return null
  return <section className="fm-council" aria-label="The council">
    <h3>The council sits today</h3>
    <ul>{lines.map((line) => {
      const votes = votesOn(city, line, life.seed, lean?.project === line.id ? lean.seat : undefined), yes = votes.filter((one) => one.yes).length
      return <li key={line.id}><span>{projectName(line, place, line.her && herName(line.her))}</span><b>{yes} of {votes.length}</b>
        {!carried(votes) && !lean && <span className="fm-lean">{votes.filter((one) => !one.yes).map((one) =>
          <button key={one.seat} type="button" className="ue-button" data-do="lean" onClick={() => setLean({ seat: one.seat, project: line.id })}>Lean on {seatName(one.seat)} · −{CITY.standing.lean}</button>)}</span>}
      </li>
    })}</ul>
    <button type="button" className="ue-button" data-main data-do="sit" onClick={sit}>Hear the vote</button>
  </section>
}

/** What the desk says about today's matter, and where each answer can be seen. */
function matterWords(matter: Matter, quarterName: (q: Quarter) => string, herName: (id: string) => string, named: (id: string) => { name: string } | undefined) {
  if (matter.kind === 'door') {
    const { quarter, rank } = matter.project, [, a, b] = WORKS[quarter][(rank ?? 1) - 1]!, effects = WORK_EFFECTS[quarter][(rank ?? 1) - 1]!, title = projectName(matter.project, named)
    return { title, ask: 'Which should we open?', answers: [{ label: a, note: EFFECT_WORDS[effects[0]] }, { label: b, note: EFFECT_WORDS[effects[1]] }], see: () => quarter }
  }
  if (matter.kind === 'hers') {
    const her = herName(matter.her)
    return { title: her ? `${her} has a plan` : 'A plan of hers', ask: `${KIND_WORDS[dealKind(matter.her)]}. Where should it go?`, answers: [{ label: 'Where she wants it', note: quarterName(matter.quarter) }, { label: 'Where it’s needed', note: quarterName(matter.lowest) }], see: () => matter.quarter }
  }
  if (matter.kind === 'belt') {
    const farm = named(farmId(matter.quarter))?.name ?? plainName(farmId(matter.quarter))
    return { title: `${farm}: its agreement`, ask: 'Its crew asks for a little more this season.', answers: [{ label: 'Keep it as it stands', note: '' }, { label: 'Give the crew what they ask', note: `−${BELT.ask} the budget · two from its cart each morning` }], see: () => matter.quarter }
  }
  const [a, b] = matter.quarters
  return { title: 'Two quarters, one request', ask: 'Who gets it?', answers: [{ label: quarterName(a), note: '' }, { label: quarterName(b), note: '' }], see: (choice: 0 | 1) => matter.quarters[choice] }
}

/** After supper, the guest room for whoever's train is too late (docs/city.md, "Your house"): one of the table stays, and she's at the
 * café first thing in the morning. Nobody's obligation, and nothing else follows from it. */
export function GuestRoom({ life }: { life: LifeState }) {
  const { send, person } = useGame(), [why, setWhy] = useState<string>()
  const night = life.evening, stayed = (life as Town).stayed
  if (night?.as !== 'supper' || life.part !== 'evening') return null
  const table = [...night.with, ...(night.guest ? [night.guest] : [])], name = (id: string) => person(id)?.short ?? person(id)?.name ?? ''
  if (stayed?.day === life.day + 1) return <p className="ue-button fm-guest" role="status">{name(stayed.heroine)} has the guest room tonight</p>
  const offer = (heroine: string) => { const command: LifeCommand = { type: 'life/stayed', heroine, ...AT_HOME }, reply = send(command); setWhy(reply.ok ? undefined : reply.reason) }
  return <div className="fm-guest" role="group" aria-label="The guest room">
    {table.map((id) => <button key={id} type="button" className="ue-button" data-do="guest" onClick={() => offer(id)}>Offer {name(id)} the guest room</button>)}
    {why && <p role="alert">{why}</p>}
  </div>
}

/** On her shift, a date can start right where you found her. A day off takes the same two parts. */
export function LongDate({ life, her }: { life: LifeState; her: string }) {
  const { go, place } = useGame()
  const [open, setOpen] = useState(false)
  const picker = useRef<HTMLDialogElement>(null)
  if (!earlyDates(life, her).length) return null
  const where = placeOf(life, 'farm', her)
  return <>
    <button type="button" className="ue-button fm-shift" aria-haspopup="dialog" onClick={() => { setOpen(true); picker.current?.showModal() }}>
      {where.doing === 'work' ? 'Work date' : 'Start early'} · {place(where.spot)?.name ?? 'Here'}
    </button>
    <dialog ref={picker} className="fm-early" aria-label="Start early" onClose={() => setOpen(false)}>
      <button className="ue-button" type="button" onClick={() => picker.current?.close()}>Back</button>
      {open && <EarlyPicker key={her} her={her} onBegin={() => go('home')} />}
    </dialog>
  </>
}

function EarlyPicker({ her, onBegin }: { her: string; onBegin: () => void }) {
  const it = useLife()
  return <>
    {it.trouble && <p role="alert">{it.trouble}</p>}
    <div className="ul-card"><DatePicker it={it} her={her} early onBegin={onBegin} /></div>
  </>
}

/** The first stop is a friendly throw. Any score takes the same stop. Life handles the stalls and shared dusk. */
export function Throw({ life }: { life: LifeState }) {
  const { send, go } = useGame()
  const [throws, setThrows] = useState<number[]>([])
  const target = (life.day + life.seed + throws.length) % 3
  const finish = (contest: boolean) => {
    const command: LifeCommand = { type: 'life/stop', stall: contest ? 3 : 0 }
    if (send(command).ok) go('home')
  }
  return <section className="ue-pick fm-paper fm-throw">
    <article>
      <h2>Hoop toss</h2>
      {throws.length < 3 ? <>
        <p role="status">Hit the lit peg · {throws.length + 1} of 3</p>
        <div className="fm-pegs">{['Left', 'Middle', 'Right'].map((title, n) =>
          <button key={title} className="ue-button" data-main={n === target || undefined} onClick={() => setThrows([...throws, Number(target === n)])}>
            {n === target && '★ '}{title}
          </button>)}</div>
        {!throws.length && <button className="ue-button" onClick={() => finish(false)}>Visit the first stall</button>}
      </> : <>
        <p role="status">{throws.reduce((a, b) => a + b, 0)} of 3 · Everyone gets a ribbon</p>
        <button className="ue-button" data-main onClick={() => finish(true)}>Take a ribbon</button>
      </>}
    </article>
  </section>
}
