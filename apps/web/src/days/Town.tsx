// docs/life.md and docs/city.md. The day and its overlays share Life's one clock.
import { useGame } from '@luismlorenzana/uma-engine/react'
import { placeOf, plainName, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { DatePicker, useLife } from '@luismlorenzana/uma-life/react'
import { carried, CITY, dealKind, DIALS, dimmed, isCouncilDay, QUARTERS, stepOf, STORES, UPKEEP, votesOn, waiting, WORK_EFFECTS, type Dial, type Effect, type Matter, type Project, type Quarter, type Store, type StoresView } from '@farm/rules/world'
import { useRef, useState } from 'react'
import { packId } from '../city/who'
import { cityOf, deskMatter, KIND_WORDS, WORKS, type Ribbon, type Sit, type Town } from './projects'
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
  const { send, go, place, person } = useGame()
  const town = life as Town, city = cityOf(town), matter = deskMatter(town), answered = life.desk?.day === life.day
  const quarterName = (quarter: Quarter) => place(packId(quarter))?.name ?? plainName(packId(quarter))
  const herName = (id: string) => person(id)?.short ?? person(id)?.name ?? ''
  const choose = (choice: 0 | 1) => { const reply: LifeCommand = { type: 'life/desk', matter: 0, choice }; send(reply) }
  const cut = (project: string) => { const command: Ribbon = { type: 'life/ribbon', project }; send(command) }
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
      {hand.length > 0 && <ul className="fm-hand">{hand.map((one) => { const step = stepOf(one, life.day); return <li key={one.id}>
        <span>{projectName(one, place, one.her && herName(one.her))}</span>
        {step === 'ribbon' ? <button type="button" className="ue-button" data-do="ribbon" onClick={() => cut(one.id)}>Cut the ribbon</button> : <small>{STEP_WORDS[step]}</small>}
      </li> })}</ul>}
      <Upkeep life={town} quarterName={quarterName} />
      {isCouncilDay(life.day) && city.sat !== life.day && <Council life={town} quarterName={quarterName} herName={herName} />}
    </aside>
  </section>
}

const STORE_WORDS: Readonly<Record<Store, string>> = { power: 'Power', fuel: 'Lamp fuel', budget: 'The budget' }
const DIAL_WORDS: Readonly<Record<Dial, string>> = { steady: 'Steady', lean: 'Save', bright: 'Stock up' }
/** What a dial does each day, said plainly: +2 power, -1 lamp fuel. */
const dialNote = (dial: Dial) => STORES.flatMap((store) => { const n = (UPKEEP.orders[dial] as Partial<Record<Store, number>>)[store]; return n ? [`${n > 0 ? '+' : ''}${n} ${STORE_WORDS[store].toLowerCase()}`] : [] }).join(', ')

/** The city's upkeep (docs/city.md, "Upkeep: power, lantern fuel and the budget"): its three stores, the dial they settle on each
 * day, what yesterday changed, and what's running short. */
function Upkeep({ life, quarterName }: { life: Town; quarterName: (q: Quarter) => string }) {
  const { state, send } = useGame(), view = state<StoresView & { order: string }>('stores')
  if (!view) return null
  const dark = dimmed(view, cityOf(life).standing), changed = view.last?.day === life.day ? view.last.changed : undefined
  const turn = (order: Dial) => { send({ type: 'stores/order', order } as never) }
  return <section className="fm-upkeep" aria-label="The city's upkeep">
    <ul>{STORES.map((store) => { const have = view.have[store] ?? 0, cap = UPKEEP.stores[store].cap, short = view.short[store] ?? 0
      return <li key={store} data-short={short || undefined}><span>{STORE_WORDS[store]}</span><meter min={0} max={cap} value={have} aria-label={`${have} of ${cap}`} /><b>{have}</b>
        {changed?.[store] ? <small>{changed[store]! > 0 ? '+' : ''}{changed[store]}</small> : null}{short > 0 && <small>Short {short} {short === 1 ? 'day' : 'days'}</small>}</li> })}</ul>
    {dark.length > 0 && <p className="fm-dark">Lights down this afternoon: {dark.map(quarterName).join(', ')}</p>}
    <div className="fm-dials" role="group" aria-label="The budget's dial">{DIALS.map((dial) =>
      <button key={dial} type="button" className="ue-button" data-dial={dial} aria-pressed={view.order === dial} onClick={() => turn(dial)}>{DIAL_WORDS[dial]}<small>{dialNote(dial)}</small></button>)}</div>
  </section>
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
  const [a, b] = matter.quarters
  return { title: 'Two quarters, one request', ask: 'Who gets it?', answers: [{ label: quarterName(a), note: '' }, { label: quarterName(b), note: '' }], see: (choice: 0 | 1) => matter.quarters[choice] }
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
