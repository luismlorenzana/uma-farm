import {
  agendaLink, calendarDay, canSpendForEvent, festivalsOf, householdTitle, NO_BIRTHDAYS, relationshipEventCost, rungName,
  type FarmSave,
} from '@farm/domain'
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { UmaIdentity } from '../dialogue/UmaIdentity'
import { dismissSummary } from '../loop/actions'
import { readyLines } from '../loop/hearts-view'
import { gold } from '../loop/money-words'
import { shortDate } from '../loop/words'
import { useMaster } from '../master/master'
import { namer } from '../story/people'
import { useSpecialDays, useStory } from '../story/story'
import { farmHref, regionalHref, withTownScope, useValley } from './town-scope'
import { ValleyIcon } from './ValleyIcon'

export default function ValleyMorning({ save }: { save: FarmSave }) {
  const valley = useValley()
  const pack = useStory()
  const special = useSpecialDays()
  const master = useMaster()
  const navigate = useNavigate()
  const opening = useRef(false)
  const [notice, setNotice] = useState('')
  if (!valley || !pack || !save.summary) return null
  const days = special ?? { festivals: festivalsOf(pack), birthdays: NO_BIRTHDAYS }
  const day = calendarDay(save, pack, days, save.calendar.day)
  const nameOf = namer(master.status === 'ready' ? master.view : null, pack)
  const labels = new Map(valley.names.map(town => [town.id, town.name]))
  const ready = readyLines(save, pack).filter(row => canSpendForEvent(save, relationshipEventCost(save, row.id), days))
  const local = ready.filter(row => valley.region.homeTown[row.id] === valley.current)
  const later = valley.names.flatMap(({ id }) => id === valley.current ? [] : ready.filter(row => valley.region.homeTown[row.id] === id))
  const occasions = day.faces.filter(face => face.occasions.length || face.night
    || face.reasons.includes('birthday') || face.reasons.includes('anniversary'))
  const homeScenes = save.summary.hearts.flatMap(line => {
    if (line.kind !== 'level' && line.kind !== 'moved') return []
    const scene = line.kind === 'level' ? line.rung : 'moving-in'
    if (!save.roster[line.id] || save.library?.[line.id]?.first[`life:${scene}`] !== undefined) return []
    return [{ id: line.id, scene, label: line.kind === 'level' ? rungName(line.rung) : 'Moving in',
      link: line.kind === 'level' ? `/valley?level=${line.id}:${line.rung}` : `/valley?life=moving-in:${line.id}` }]
  })
  const bill = save.farm.accounts?.at(-1)
  const cell = 'flex min-h-11 items-center justify-between gap-2 border-b border-hairline px-1 text-[14px]'
  const openAt = async (to: string) => {
    if (opening.current) return
    opening.current = true
    try {
      await dismissSummary()
      navigate(to, { replace: true })
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Couldn’t start the day.')
    } finally { opening.current = false }
  }
  return <Sheet open onClose={() => void dismissSummary()} size="wide" title={`Morning · ${shortDate(save.calendar.day, save.calendar)}`}
    label="Valley morning" footer={<div className="grid grid-cols-2 gap-2">
      <Link to="/valley?sheet=fast-advance" state={{ back: true }} className="flex min-h-12 items-center justify-center rounded-sm border border-hairline-strong px-2 font-semibold">
        Fast advance
      </Link>
      <Button className="w-full" onClick={() => void dismissSummary()} data-action="start-day">Start the day</Button>
    </div>}>
    <div className="space-y-2 pb-1" data-valley-morning={save.calendar.day}>
      {valley.current && <nav className="flex flex-wrap items-center gap-2" aria-label="Start in this town">
        <button type="button" className={cell} onClick={() => void openAt(regionalHref('farm', valley.current))}><ValleyIcon symbol="field" /> Farm map ›</button>
        <button type="button" className={cell} onClick={() => void openAt(regionalHref('town', valley.current))}><ValleyIcon symbol="town" /> Town map ›</button>
        <button type="button" className={cell} onClick={() => valley.current && void openAt(farmHref(valley.current, 'work'))}><ValleyIcon symbol="work" /> Work board ›</button>
      </nav>}
      {notice && <p role="alert" className="text-sm text-danger">{notice}</p>}
      <section aria-label="Events today" data-section="events-today">
        <h3 className="text-micro">Events today</h3>
        {save.longGame?.morning && <Link className={cell} to="/valley?visitMorning=1">Wake up with {save.longGame.morning.who.map(nameOf).join(' and ')} ›</Link>}
        {homeScenes.map(({ id, scene, label, link }) => <Link key={`${id}:${scene}`} className={cell} to={link} state={{ back: true }}>
          <UmaIdentity save={save} id={id} name={nameOf(id)} detail={label} /> <span>Play ›</span>
        </Link>)}
        {day.festival && <Link className={cell} to={agendaLink(save.calendar.day, '/valley')}>{day.festival.name} <span>Details ›</span></Link>}
        {day.celebrations.map(celebration => <Link key={celebration} className={cell}
          to={agendaLink(save.calendar.day, '/valley')}>{householdTitle(celebration)} <span>Details ›</span></Link>)}
        {occasions.length > 0 && <Link className={cell} to={agendaLink(save.calendar.day, '/valley')}>
          <span className="flex min-w-0 flex-wrap gap-2">{occasions.slice(0, 3).map(face =>
            <UmaIdentity key={face.id} save={save} id={face.id} name={nameOf(face.id)} />)}{occasions.length > 3 && `+${occasions.length - 3}`}</span>
          <span>Occasions ›</span>
        </Link>}
        {local.slice(0, 5).map(row => <Link key={row.id} className={cell} to={`/valley?event=${row.id}`} state={{ back: true }}>
          <UmaIdentity save={save} id={row.id} name={nameOf(row.id)} detail={rungName(row.rung)} /> <span>Play ›</span>
        </Link>)}
        {local.length > 5 && <Link className={cell} to={withTownScope('/hearts?filter=ready', valley.current)}>More ready events ›</Link>}
        {later.length > 0 && <details className="text-[13px]">
          <summary className="min-h-11 cursor-pointer py-2">{later.length} ready in other towns</summary>
          <ul>{later.map(row => <li key={row.id}><Link className={cell} to={`/valley?event=${row.id}`} state={{ back: true }}>
            <UmaIdentity save={save} id={row.id} name={nameOf(row.id)} detail={labels.get(valley.region.homeTown[row.id]!)} /> <span>Play ›</span>
          </Link></li>)}</ul>
        </details>}
        {!day.festival && !day.celebrations.length && !ready.length && !occasions.length && !homeScenes.length && !save.longGame?.morning &&
          <p className="py-1 text-[13px] text-ink-soft">No events ready. <Link to="/valley?sheet=calendar" className="font-semibold text-accent">Calendar ›</Link></p>}
      </section>
      {bill && <details className="rounded-md border border-hairline px-2.5">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Valley report</summary>
        <p className="text-[13px]">{gold(bill.shipping)} shipping · {gold(bill.food)} food · {gold(bill.upkeep)} upkeep.</p>
        <Link className={cell} to="/book">Ledger ›</Link>
      </details>}
    </div>
  </Sheet>
}
