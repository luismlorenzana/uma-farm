// docs/life.md. The day and its overlays share Life's one clock.
import { useGame } from '@luismlorenzana/uma-engine/react'
import { placeOf, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { DatePicker, useLife } from '@luismlorenzana/uma-life/react'
import { useRef, useState } from 'react'
import { matterFor, streetSign, WORKS } from './projects'
import { earlyDates } from './early'
import './town.css'

export function Desk({ life }: { life: LifeState }) {
  const { send, go } = useGame()
  const today = life.desk?.day === life.day
  const matter = today ? life.desk!.matter % WORKS.length : matterFor(life)
  const [quarter, title, a, b] = WORKS[matter]!
  const choose = (choice: 0 | 1) => {
    const reply: LifeCommand = { type: 'life/desk', matter, choice }
    send(reply)
  }
  return <section className="ue-pick fm-paper fm-desk">
    <header><button type="button" className="ue-button" onClick={() => go('home')}>Back</button><h2>Desk</h2></header>
    <article>
      <h2>{title}</h2>
      {today ? <><p role="status">{streetSign(life, quarter) ?? (life.desk?.choice ? b : a)}</p>
        <button className="ue-button" data-main onClick={() => go('city/' + quarter)}>See it</button></> :
        <><p>Which should we open?</p>
          <button className="ue-button" onClick={() => choose(0)}>{a}</button>
          <button className="ue-button" onClick={() => choose(1)}>{b}</button></>}
    </article>
  </section>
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
