import { greaterLoveOf, levelWords, TRUE_LOVE, type FarmSave } from '@farm/domain'
import { useRef, useState } from 'react'
import { Avatar } from './Avatar'

type Relationships = Pick<FarmSave, 'love' | 'longGame' | 'roster'>

export function relationshipLabel(save: Relationships, id: string): string {
  const love = save.love[id]
  if (!love) return save.roster[id] ? 'Acquaintance' : 'Not met yet'
  if (love.stage !== 'spouse') return levelWords(love, true)
  const { points } = greaterLoveOf(save, id)
  return points >= TRUE_LOVE ? 'True Love' : `Greater Love ${points}`
}

export function UmaIdentity({ save, id, name, detail }: { save: Relationships; id: string; name: string; detail?: string | undefined }) {
  return <span className="flex min-w-0 items-center gap-2" data-uma-identity={id}>
    <Avatar id={id} size={32} label={name} className="shrink-0" />
    <span className="min-w-0">
      <strong className="block truncate text-sm">{name}</strong>
      <small className="flex min-w-0 items-center gap-1 text-[11px]">
        <span className="shrink-0 text-[#d94170]" aria-hidden>♥</span>{relationshipLabel(save, id)}
        {detail && <span className="truncate opacity-80">· {detail}</span>}
      </small>
    </span>
  </span>
}

export function UmaPicker({ save, name, ids, value, pick, label, empty, clearable = true, detail, locked, disabled = false }: {
  save: Relationships; name(id: string): string; ids: readonly string[]; value: string; pick(id: string): void
  label: string; empty: string; clearable?: boolean; detail?(id: string): string | null | undefined
  locked?(id: string): string | null; disabled?: boolean
}) {
  const details = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const matching = open ? ids.filter(id => name(id).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) : []
  const choose = (id: string) => {
    if (details.current) {
      details.current.open = false
      details.current.querySelector('summary')?.focus()
    }
    pick(id)
  }
  return <details ref={details} className="min-w-0 rounded-md border border-hairline-strong bg-panel text-ink" onToggle={event => {
    setOpen(event.currentTarget.open)
    if (!event.currentTarget.open) setQuery('')
  }}>
    <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-1 px-2 py-1" aria-label={label}>
      {value ? <UmaIdentity save={save} id={value} name={name(value)} detail={detail?.(value) ?? undefined} /> : empty}<span aria-hidden>⌄</span>
    </summary>
    {open && <div className="max-h-40 min-w-0 overflow-y-auto overscroll-contain px-1 pb-1" aria-label={label}>
      {ids.length > 12 && <input type="search" aria-label={`Find ${label.toLowerCase()}`} placeholder="Find an Uma" value={query}
        onChange={event => setQuery(event.target.value)} className="min-h-11 w-full rounded border border-hairline bg-panel px-2" />}
      {value && clearable && <button type="button" onClick={() => choose('')} disabled={disabled} className="block min-h-11 w-full px-2 text-left">{empty}</button>}
      {matching.map(id => {
        const issue = locked?.(id)
        return <button key={id} type="button" className="flex min-h-11 w-full items-center rounded px-2 text-left hover:bg-sunken disabled:opacity-60"
          disabled={disabled || !!issue} aria-pressed={id === value} onClick={() => choose(id)}>
          <UmaIdentity save={save} id={id} name={name(id)} detail={issue ?? detail?.(id) ?? undefined} />
        </button>
      })}
      {!matching.length && <p className="px-2 py-1 text-sm text-ink-soft">No eligible Umas.</p>}
    </div>}
  </details>
}
