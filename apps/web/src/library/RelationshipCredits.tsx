import { allocateRelationshipCredits, cancelRelationshipReservation, levelWords, relationshipFundingGap, touched, type StoryPack } from '@farm/domain'
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { useMemo, useRef, useState } from 'react'
import { commit, currentLoopSave, useLoopSave } from '../save/game'
import { useValley, type TownScope } from '../world/town-scope'

type Props = {
  pack: StoryPack
  nameOf: (id: string) => string
  initial?: string
  scope?: TownScope
}

export function RelationshipCredits({ pack, nameOf, initial, scope }: Props) {
  const save = useLoopSave()
  const valley = useValley()
  const homes = valley?.region.homeTown
  const town = scope ?? (initial ? homes?.[initial] : undefined) ?? valley?.current
  const ledger = save?.relationshipCredits
  const roster = useMemo(() => new Set(pack.cast.umas.map(uma => uma.characterId).filter(id =>
    !homes || (town && town !== 'all' ? homes[id] === town : !!homes[id]))), [pack, homes, town])
  const [open, setOpen] = useState(false)
  const [recipient, select] = useState(initial ?? '')
  const [query, setQuery] = useState('')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [message, setMessage] = useState('')
  const selected = roster.has(recipient) ? recipient : ''
  const name = selected ? nameOf(selected) : ''
  const regionLabel = valley?.names.find(row => row.id === town)?.name ?? (valley ? 'All towns' : undefined)
  if (!save || !ledger) return null
  const route = save.arrivals.includes(selected) ? save.love[selected] : undefined
  const gap = selected ? relationshipFundingGap(ledger, selected, route) : 0
  const limit = Math.min(ledger.available, gap)
  const value = amount.trim() ? Number(amount) : limit
  const reservation = ledger.pending[selected] ?? 0
  const funded = ledger.funding[selected]?.amount ?? 0
  const matching = [...roster].filter(id => nameOf(id).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
  function pick(id: string) {
    select(id)
    setAmount('')
    setMessage('')
  }
  async function transfer(cancel = false) {
    if (busyRef.current) return
    const now = currentLoopSave()
    if (!now?.relationshipCredits || now.relationshipCredits !== ledger) return setMessage('The balance changed. Review it and try again.')
    busyRef.current = true
    setBusy(true)
    setMessage('')
    try {
      const relationshipCredits = cancel
        ? cancelRelationshipReservation(ledger!, selected)
        : allocateRelationshipCredits(ledger!, roster, selected, value, now.arrivals.includes(selected) ? now.love[selected] : undefined)
      await commit(touched({ ...now, relationshipCredits }, new Date().toISOString()))
      setAmount('')
      setMessage(cancel ? 'Reservation returned.' : route ? 'Credits assigned to her next heart.' : 'Credits reserved for her first meeting.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The transfer couldn’t be saved.')
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }
  return <>
    <Button variant="secondary" onClick={() => { pick(initial ?? ''); setQuery(''); setOpen(true) }}>Relationship Credits</Button>
    {open && <Sheet open onClose={() => setOpen(false)} title="Relationship Credits" label="Relationship Credits">
      <div className="space-y-3 pb-4">
        <p className="font-semibold">{ledger.available.toLocaleString()} credits available</p>
        <p className="text-sm text-ink-soft">One credit adds one point. Spending credits and playing a funded heart event use no actions.</p>
        <label className="block text-sm">Find an Uma
          <input type="search" value={query} onChange={event => setQuery(event.target.value)}
            className="mt-1 h-11 w-full rounded-md border border-hairline bg-panel px-2" />
        </label>
        <label className="block text-sm">{regionLabel ? `Recipient · ${regionLabel}` : 'Recipient'}
          <select value={selected} onChange={event => pick(event.target.value)}
            className="mt-1 h-11 w-full rounded-md border border-hairline bg-panel px-2">
            <option value="">Choose an Uma</option>
            {selected && !matching.includes(selected) && <option value={selected}>{name}</option>}
            {matching.map(id => <option key={id} value={id}>{nameOf(id)}</option>)}
          </select>
        </label>
        {matching.length === 0 && <p className="text-sm text-ink-soft">No matching Umas.</p>}
        {selected && <section className="space-y-2">
          <p>{route ? levelWords(route, true) : 'Credits apply after her first meeting.'}</p>
          {reservation > 0 && <p>{reservation} reserved for her first meeting.</p>}
          {funded > 0 && <p>{funded} assigned to this heart.</p>}
          {limit > 0 && <>
            <label className="block text-sm">Points to add · {gap} needed
              <input type="number" min={1} max={limit} step={1} value={amount} placeholder={String(limit)}
                onChange={event => setAmount(event.target.value)}
                className="mt-1 h-11 w-full rounded-md border border-hairline bg-panel px-2" />
            </label>
            <Button disabled={busy || !Number.isSafeInteger(value) || value < 1 || value > limit} onClick={() => void transfer()}>
              {route ? 'Apply credits' : 'Reserve credits'}
            </Button>
          </>}
          {reservation > 0 && <Button disabled={busy} variant="secondary" onClick={() => void transfer(true)}>Release reservation</Button>}
        </section>}
        {message && <p role="status">{message}</p>}
      </div>
    </Sheet>}
  </>
}
