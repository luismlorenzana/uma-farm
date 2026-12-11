import { greaterLoveOf, levelWords, TRUE_LOVE, type FarmSave } from '@farm/domain'
import { HeartIcon } from '@luismlorenzana/uma-kit/ui'
import { useRef, useState } from 'react'
import { ValleyIcon } from '../world/ValleyIcon'
import { Avatar } from './Avatar'

type Relationships = Pick<FarmSave, 'love' | 'longGame' | 'roster'>

export function relationshipLabel(save: Relationships, id: string): string {
  const love = save.love[id]
  if (!love) return save.roster[id] ? 'Acquaintance' : 'Not met yet'
  if (love.stage !== 'spouse') return levelWords(love, true)
  const { points } = greaterLoveOf(save, id)
  return points >= TRUE_LOVE ? 'True Love' : `Greater Love ${points}`
}

function relationshipMark(save: Relationships, id: string) {
  const love = save.love[id]
  if (!love) return { kind: 'unranked', colour: '#9aa9b6', short: save.roster[id] ? 'Met' : '—' } as const
  switch (love.stage) {
    case 'friendship': case 'confession':
      return { kind: 'friendship', colour: '#7fd8aa', short: `F${love.level}` } as const
    case 'romance': case 'proposal':
      return { kind: 'romance', colour: '#f198bb', short: `R${love.level}` } as const
    case 'wedding':
      return { kind: 'engaged', colour: '#eac584', short: 'Eng.' } as const
    case 'spouse': {
      const { points } = greaterLoveOf(save, id)
      return points >= TRUE_LOVE
        ? { kind: 'true-love', colour: '#dfbdff', short: 'True' } as const
        : { kind: 'greater-love', colour: '#ff7883', short: `GL${points}` } as const
    }
  }
}

export function RelationshipBadge({ save, id, compact = false }: { save: Relationships; id: string; compact?: boolean }) {
  const { kind, colour, short } = relationshipMark(save, id)
  const label = relationshipLabel(save, id)
  return <span className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-semibold tabular-nums" data-relationship={kind}
    title={label} style={{ color: colour }}>
    <span aria-hidden="true" className="inline-flex items-center">
      {kind === 'unranked' ? <ValleyIcon symbol="person" size={13} />
        : kind === 'engaged' ? <ValleyIcon symbol="rings" size={14} />
        : kind === 'true-love' ? <ValleyIcon symbol="trueLove" size={16} />
        : <HeartIcon variant={kind === 'friendship' ? 'line' : 'solid'} size={kind === 'greater-love' ? 16 : 14} />}
    </span>
    {compact ? <><span aria-hidden="true">{short}</span><span className="sr-only">{label}</span></> : label}
  </span>
}

export function UmaIdentity({ save, id, name, detail }: { save: Relationships; id: string; name: string; detail?: string | undefined }) {
  return <span className="flex min-w-0 items-center gap-2" data-uma-identity={id}>
    <span className="w-8 shrink-0"><Avatar id={id} size={32} label={name} /></span>
    <span className="min-w-0">
      <strong className="block truncate text-sm">{name}</strong>
      <small className="flex min-w-0 items-center gap-1 text-[11px]">
        <RelationshipBadge save={save} id={id} />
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
