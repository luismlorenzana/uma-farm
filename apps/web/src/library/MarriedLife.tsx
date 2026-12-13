import { ANNIVERSARY_LOOK_POINTS, EVENINGS, formalLooks, greaterLoveOf, mayPlayNightLevel, PAJAMA_POINTS, PAJAMA_SLOTS, rungName, TRUE_LOVE, visitLookKind, type FarmSave, type NightKind, type StoryPack } from '@farm/domain'
import { Link } from 'react-router'
import { NightReplayLinks } from '../loop/NightReplayLinks'
import { libraryDate } from './LibraryPage'

export function MarriedLife({ save, pack, id, nameOf }: { save: FarmSave; pack: StoryPack; id: string; nameOf: (id: string) => string }) {
  const heart = greaterLoveOf(save, id)
  const ready = (['s2', 's4'] as const).filter(rung => mayPlayNightLevel(save, id, rung) && save.library?.[id]?.first[`life:${rung}`] === undefined)
  const collections: readonly { kind: NightKind; title: string; looks: { slot: number; points: number }[] }[] = [
    { kind: 'pajamas', title: 'Pajamas', looks: PAJAMA_SLOTS.map(slot => ({ slot, points: PAJAMA_POINTS[slot - 1]! })) },
    { kind: 'anniversary', title: 'Birthday and anniversary outfits', looks: ANNIVERSARY_LOOK_POINTS.map((points, i) => ({ slot: i + 1, points })) },
  ]
  return <>
    <h2>Married Life</h2>
    <p data-greater-love={heart.points}>{heart.trueDay ? `True Love · ${libraryDate(heart.trueDay)}` : `Greater Love · ${heart.points}/${TRUE_LOVE}`}</p>
    <progress className="lib-greater-love" aria-label="Greater Love" value={heart.points} max={TRUE_LOVE} />
    {collections.map(({ kind, title, looks }) => {
      const seen = new Set(heart.memories.flatMap(visit => {
        const index = visit.who.indexOf(id)
        return visitLookKind(visit, index) === kind ? [visit.looks[index]] : []
      }))
      const open = (slot: number, points: number) => kind === 'anniversary' ? formalLooks(save, id).includes(slot) : heart.points >= points
      return <section key={kind} className="pb-2">
        <h3>{title} · {looks.filter(({ slot }) => seen.has(slot)).length}/{looks.length} seen</h3>
        <ul className="grid grid-cols-5 gap-1" aria-label={title}>
          {looks.map(({ slot, points }) => <li key={slot} className={!open(slot, points) ? 'rounded bg-ink/85 px-1 py-2 text-center text-white' : 'rounded border border-hairline px-1 py-2 text-center'}>
            <strong>{slot}</strong>
            <small className="block">{seen.has(slot) ? 'Seen' : open(slot, points) ? 'Open' : heart.points < points ? points + ' ♥' : 'Heirloom'}</small>
          </li>)}
        </ul>
      </section>
    })}
    <Link className="lib-button" to={`/library?uma=${id}&page=jewelry`} replace>Jewelry and occasion looks ›</Link>
    {ready.map(rung => <Link className="lib-button" key={rung} to={`/library?uma=${id}&page=married&level=${id}:${rung}`} state={{ back: true }}>
      Play {rungName(rung)} ›
    </Link>)}
    <h3>Night memories</h3>
    <ul className="lib-lines">
      {heart.memories.map((visit, index) => {
        const own = visit.who.indexOf(id)
        const withUma = visit.who.find(who => who !== id)
        const occasion = visit.kind === 'anniversary' ? `Anniversary ${visit.anniversary}` : visit.kind === 'birthday' ? 'Birthday night' : null
        const look = visitLookKind(visit, own) === 'anniversary' ? 'Occasion look' : 'Pajamas'
        const label = `${occasion ? occasion + ' · ' : ''}${look} ${visit.looks[own]}`
        return <li key={index}>
          <span>{label}{withUma && ` · With ${nameOf(withUma)}`}</span>
          <small>{libraryDate(visit.day)}</small>
          <NightReplayLinks save={save} visit={visit} owner={id} index={index} className="lib-button" />
        </li>
      })}
      {save.longGame?.outings?.map((outing, index) => outing.who.includes(id) && <li key={`outing:${index}`}>
        <span>{EVENINGS[outing.kind].name} · With {nameOf(outing.who.find(who => who !== id)!)}</span>
        <small>{libraryDate(outing.day)}</small>
        <Link className="lib-button" to={`/library?uma=${id}&page=married&visitReplay=${id}:e${index}`} state={{ back: true }}>Replay</Link>
      </li>)}
    </ul>
  </>
}
