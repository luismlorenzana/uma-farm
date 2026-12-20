import { useState } from 'react'
import { freeLot, frontReadiness, frontSeats, type ChapterNode, type ChapterRun } from '@farm/domain'
import type { GameContextValue } from './GameContext'

type Encounter = Extract<ChapterNode, { kind: 'encounter' }>

export function FrontPrepare({ node, front, run, game }: {
  node: ChapterNode; front: Encounter; run: ChapterRun; game: GameContextValue
}) {
  const seats = frontSeats(front)
  const [selection, select] = useState(() => front.fighters.slice(0, seats).map(fighter => fighter.id))
  const [fitting, setFitting] = useState('')
  const [actor, setActor] = useState('')
  const [ration, setRation] = useState('')
  const { rules, play, send, pending } = game
  const ready = frontReadiness(play, front)
  const lots = Object.values(play.home.lots).filter(lot => freeLot(lot) > 0)
  const iron = lots.filter(lot => lot.item === 'iron')
  const rations = lots.filter(lot => lot.item === 'ration' && (front.rationGrade === undefined || lot.grade === front.rationGrade))
  const unit = iron.find(lot => lot.id === fitting)
  const packed = rations.find(lot => lot.id === ration)
  const gear = unit?.grade === 2 ? 'charm' : 'blade'
  const eligible = ready.filter(fighter => selection.includes(fighter.id) && !play.gear[fighter.id]?.[gear])
  const wearer = eligible.find(fighter => fighter.id === actor) ?? eligible[0]
  const canFit = !fitting || (unit && wearer && play.fittings > 0)
  const label = (id: string) => rules.edition.areas.find(area => area.id === id)?.name ?? id
  return <section className="lw-board-section">
    <h2>Prepare · Front {run.fronts.length + 1}</h2>
    <p className="lw-note">{run.stance === 'guard' ? 'Reinforced lantern' : 'Extra starting Focus'} · {selection.length}/{seats} seats · {play.fittings} fittings</p>
    <div className="lw-game-grid">{ready.map(fighter => {
      const chosen = selection.includes(fighter.id)
      return <label className="lw-game-card lw-prep-fighter" key={fighter.id}>
        <span><input type="checkbox" checked={chosen} disabled={pending || seats === ready.length || (!chosen && selection.length >= seats)}
          onChange={() => select(chosen ? selection.filter(id => id !== fighter.id) : [...selection, fighter.id])} />
        <strong>{rules.people.get(fighter.id)?.name}</strong></span>
        <span>{fighter.element ?? fighter.style} · {14 + fighter.hp} HP · {fighter.guard} bond Guard</span>
        <span>Spark {fighter.spark}/100 · {chosen && fighter.cost ? 'Uses ' + fighter.cost : chosen ? 'Base strength' : 'Benched'}</span>
        {play.gear[fighter.id]?.blade && <small>Blade equipped</small>}
        {play.gear[fighter.id]?.charm && <small>Charm equipped</small>}
      </label>
    })}</div>
    <div className="lw-action-row">
      {iron.length > 0 && <label className="lw-field">Fit equipment<select value={fitting} onChange={event => setFitting(event.target.value)}>
        <option value="">Keep loadout</option>
        {iron.map(lot => <option key={lot.id} value={lot.id}>
          {label(lot.farm)} · G{lot.grade} iron · {lot.grade === 1 ? 'Blade +1 Power' : 'Charm +1 Guard'}
        </option>)}
      </select></label>}
      {unit && <label className="lw-field">Equip fighter<select value={wearer?.id ?? ''} onChange={event => setActor(event.target.value)}>
        {eligible.length === 0 && <option value="">No eligible fighter</option>}
        {eligible.map(fighter => <option key={fighter.id} value={fighter.id}>{rules.people.get(fighter.id)?.name}</option>)}
      </select></label>}
      {rations.length > 0 && <label className="lw-field">Pack ration<select value={ration} onChange={event => setRation(event.target.value)}>
        <option value="">None</option>{rations.map(lot => <option key={lot.id} value={lot.id}>{label(lot.farm)} · G{lot.grade}</option>)}
      </select></label>}
      <button type="button" className="lw-primary" disabled={pending || selection.length !== seats || !canFit || (!!ration && !packed)}
        onClick={() => void send({ kind: 'enter-front', node: node.id, fighters: selection,
          ...(unit && wearer && { fitting: { actor: wearer.id, lot: unit.id, gear } }),
          ...(packed && { ration: { lot: packed.id, grade: packed.grade } }),
        })}>{front.arena === 'surface' ? 'Enter the breach' : 'Enter the Hollow'}</button>
    </div>
  </section>
}
