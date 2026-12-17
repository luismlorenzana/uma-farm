import { makeLanternwellRules, type LanternwellCommand, type LanternwellEdition,
  type LanternwellPlay, type LanternwellRules } from '@farm/domain'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { commitProfile, profileId, readProfile, StaleLanternwell } from './profile'

export interface GameContextValue {
  play: LanternwellPlay
  rules: LanternwellRules
  pending: boolean
  send: (command: LanternwellCommand) => Promise<boolean>
}

const GameContext = createContext<GameContextValue | null>(null)
export const useLanternwellGame = () => useContext(GameContext)

type SaveView = Awaited<ReturnType<typeof readProfile>> & { id: string }

export function GameProvider({ owner, edition, children }: { owner: string; edition: LanternwellEdition; children: ReactNode }) {
  const rules = useMemo(() => makeLanternwellRules(edition), [edition])
  const [view, setView] = useState<SaveView>()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const writing = useRef(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    void (async () => {
      const id = await profileId(owner, edition)
      const saved = await readProfile(id, rules)
      if (active) setView({ id, ...saved })
    })().catch(reason => { if (active) setError(reason instanceof Error ? reason.message : 'The Lanternwell save could not load.') })
    return () => { active = false }
  }, [owner, edition, rules, attempt])

  async function send(command: LanternwellCommand) {
    if (!view || writing.current) return false
    writing.current = true
    setPending(true)
    setError('')
    try {
      const saved = await commitProfile(view.id, view.revision, command, view.play, rules)
      setView({ ...saved, id: view.id })
      return true
    } catch (reason) {
      if (reason instanceof StaleLanternwell) {
        try { setView({ ...await readProfile(view.id, rules), id: view.id }) }
        catch { setView(undefined) }
      }
      setError(reason instanceof Error ? reason.message : 'Your last action could not be saved.')
      return false
    } finally {
      writing.current = false
      setPending(false)
    }
  }

  return <GameContext.Provider value={view ? { play: view.play, rules, pending, send } : null}>
    {!view && <div className="lw-status" role={error ? 'alert' : 'status'}>
      <span>{error || 'Opening your Lanternwell save…'}</span>
      {error && <button type="button" onClick={() => { setError(''); setAttempt(previous => previous + 1) }}>Try again</button>}
    </div>}
    {view && error && <div className="lw-status" role="alert"><span>{error}</span>
      <button type="button" onClick={() => setError('')}>Dismiss</button></div>}
    {children}
  </GameContext.Provider>
}
