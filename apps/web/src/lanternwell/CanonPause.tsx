import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { HomeStoryReceipt } from '@farm/domain'
import { ChapterJournal } from './ChapterPlay'
import { useLanternwellGame } from './GameContext'
import { FirstMorningReplay, HomeStoryLines, homeStoryLabel } from './HomeStoryPlay'
import { chapterTitle, type CatalogIndex } from './model'

function JournalEntry({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <details className="lw-log" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{label}</summary>
    {open && children}
  </details>
}

function CanonJournal({ index }: { index: CatalogIndex }) {
  const game = useLanternwellGame()
  if (!game) return null
  const home = game.play.home
  const active = home.activeStory && (home.activeStory.root ?? home.activeStory.key)
  const memories = new Map<string, HomeStoryReceipt[]>()
  for (const row of home.storyLog ?? []) {
    const key = row.root ?? row.key
    if (row.event === 'opening' || key === active) continue
    const entries = memories.get(key) ?? []
    entries.push(row)
    memories.set(key, entries)
  }
  const played = Object.values(game.play.journal)
  return <>
    <FirstMorningReplay />
    {[...memories].reverse().map(([key, entries]) => {
      const settled = entries.filter(row => row.event !== 'decision').at(-1) ?? entries[0]!
      const name = game.rules.people.get(settled.actor)?.name
      return <JournalEntry key={key} label={name ? name + ' · ' + homeStoryLabel(settled) : homeStoryLabel(settled)}>
        <HomeStoryLines entries={entries} />
      </JournalEntry>
    })}
    {played.map(receipt => {
      const chapter = index.chapters.get(receipt.chapter)
      return chapter && <JournalEntry key={chapter.id} label={chapterTitle(chapter, index)}>
        <ChapterJournal receipt={receipt} game={game} />
      </JournalEntry>
    })}
    {!memories.size && !played.length && !(home.storyLog ?? []).some(row => row.event === 'opening') &&
      <p className="lw-note">No journal entries yet.</p>}
  </>
}

type Pane = 'Menu' | 'Journal' | 'Profile' | 'Settings'

export function CanonPause({ index, close, title, invoker, profile, display, saveSync, updateStory, updating }: {
  index: CatalogIndex
  close: () => void
  title: () => void
  invoker: HTMLElement | null
  profile?: ReactNode
  display: ReactNode
  saveSync?: ReactNode
  updateStory?: () => Promise<string | undefined>
  updating?: boolean
}) {
  const auth = useAuth()
  const game = useLanternwellGame()
  const [pane, setPane] = useState<Pane>('Menu')
  const [status, setStatus] = useState('')
  const id = useId()
  const sheet = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  useLayoutEffect(() => {
    const dialog = sheet.current
    const previous = invoker ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    if (!dialog) return
    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.open = true
    return () => {
      if (typeof dialog.close === 'function') dialog.close()
      else dialog.open = false
      queueMicrotask(() => { if (previous?.isConnected) previous.focus() })
    }
  }, [invoker])
  useLayoutEffect(() => { heading.current?.focus() }, [pane])

  return <dialog className="lw-pause" ref={sheet} aria-modal="true" aria-labelledby={id} onCancel={event => {
    event.preventDefault()
    close()
  }}>
    <header className="lw-pause-header">
      <h2 id={id} ref={heading} tabIndex={-1}>{pane}</h2>
      <div className="lw-action-row">
        {pane !== 'Menu' && <button type="button" onClick={() => setPane('Menu')}>Back to Menu</button>}
        <button type="button" onClick={close}>Close</button>
      </div>
    </header>
    {pane === 'Menu' && <nav className="lw-pause-entries" aria-label="Pause menu">
      {(['Journal', 'Profile', 'Settings'] as const).map(page =>
        <button key={page} type="button" onClick={() => setPane(page)}>{page}</button>)}
      <button type="button" disabled={game?.pending || updating} onClick={title}>Title</button>
    </nav>}
    {pane === 'Journal' && <CanonJournal index={index} />}
    {pane === 'Profile' && profile}
    {pane === 'Settings' && <>
      {display}
      {saveSync}
      <fieldset className="lw-options"><legend>Account</legend>
        <div className="lw-action-row">
          {updateStory && <button type="button" disabled={updating || game?.pending}
            onClick={() => void updateStory().then(message => setStatus(message ?? ''))}>Check for Story update</button>}
          {auth.authRequired && <button type="button" onClick={() => void auth.signOut()}>Sign out</button>}
        </div>
        {status && <p role="status" className="lw-note">{status}</p>}
      </fieldset>
    </>}
  </dialog>
}
