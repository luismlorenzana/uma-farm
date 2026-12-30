// A place on a phone that can't draw it: who's here, and every door, as buttons on paper. Nothing in the city is out of reach.
import { Picture } from '@luismlorenzana/uma-engine/react'
import type { PlaceDesign, PlaceDoor } from '@luismlorenzana/uma-stage/formats'
import { seasonalLook, type LifeState } from '@luismlorenzana/uma-life'
import type { PlaceViewPerson } from '@luismlorenzana/uma-stage/place'

const ARROW = { n: '▲', s: '▼', e: '▶', w: '◀' } as const
export function OnPaper({ design, title, people, life, doorName, busy, onTalk, onDoor }: {
  design: PlaceDesign; title: string; people: readonly PlaceViewPerson[]; life: LifeState; doorName: (door: PlaceDoor) => string; busy: boolean; onTalk: (id: string) => void; onDoor: (door: PlaceDoor) => void
}) {
  return (
    <div className="cy-flat" role="group" aria-label={title} data-ready inert={busy || undefined}>
      {people.filter((p) => !p.quiet).map((p) => <button key={p.id} type="button" className="cy-her ul-person" disabled={busy} data-new={p.mark === '?' || undefined} data-wants={p.mark === '!' && !life.bonds[p.id]?.tier || undefined} aria-label={`Talk to ${p.name}`} onClick={() => onTalk(p.id)}>{p.mark === '?' ? <i>?</i> : <i><Picture slot={{ kind: 'expression', subject: p.id, look: seasonalLook(life, p.id) }} /></i>}{p.name}</button>)}
      {design.doors.map((door) => <button key={door.id} type="button" data-door={door.id} aria-label={`Go to ${doorName(door)}`} onClick={() => onDoor(door)}><span aria-hidden>{ARROW[door.side]}</span>{doorName(door)}</button>)}
    </div>
  )
}
