import { EVENINGS, greaterLoveOf, mayPlayNightLevel, rungName, TRUE_LOVE, type FarmSave, type StoryPack } from '@farm/domain'
import { Link } from 'react-router'
import { NightReplayLinks } from '../loop/NightReplayLinks'
import { libraryDate } from './LibraryPage'

export function MarriedLife({ save, pack, id, nameOf }: { save: FarmSave; pack: StoryPack; id: string; nameOf: (id: string) => string }) {
  const heart = greaterLoveOf(save, id)
  const ready = (['s2', 's4'] as const).filter(rung => mayPlayNightLevel(save, id, rung) && save.library?.[id]?.first[`life:${rung}`] === undefined)
  return <>
    <h2>Married Life</h2>
    <p data-greater-love={heart.points}>{heart.trueDay ? `True Love · ${libraryDate(heart.trueDay)}` : `Greater Love · ${heart.points}/${TRUE_LOVE}`}</p>
    <progress className="lib-greater-love" aria-label="Greater Love" value={heart.points} max={TRUE_LOVE} />
    <Link className="lib-button" to={`/library?uma=${id}&page=jewelry`} replace>Jewelry ›</Link>
    {ready.map(rung => <Link className="lib-button" key={rung} to={`/library?uma=${id}&page=married&level=${id}:${rung}`} state={{ back: true }}>
      Play {rungName(rung)} ›
    </Link>)}
    <h3>Night memories</h3>
    <ul className="lib-lines">
      {heart.memories.map((visit, index) => {
        const withUma = visit.who.find(who => who !== id)
        const label = visit.kind === 'anniversary' ? `Anniversary ${visit.anniversary}` : visit.kind === 'birthday' ? 'Birthday night' : 'Night visit'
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
