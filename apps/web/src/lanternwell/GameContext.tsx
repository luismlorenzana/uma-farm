import { createContext, useContext, useRef, useState, type ReactNode } from 'react'
import type { LanternwellCommand, LanternwellPlay, LanternwellRules } from '@farm/domain'
import { readLanternwellArchive } from './delivery'
import { readProfile, settleProfile, StaleLanternwell, type ProfileView } from './profile'

export interface GameContextValue {
  play: LanternwellPlay
  rules: LanternwellRules
  pending: boolean
  send: (command: LanternwellCommand) => Promise<boolean>
}

const GameContext = createContext<GameContextValue | null>(null)
export const useLanternwellGame = () => useContext(GameContext)

export function GameProvider({ view, changeView, chooseProfile, children }: {
  view: ProfileView
  changeView: (view: ProfileView) => void
  chooseProfile: () => void
  children: ReactNode
}) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const writing = useRef(false)

  async function send(command: LanternwellCommand) {
    if (blocked || writing.current) return false
    writing.current = true
    setPending(true)
    setError('')
    try {
      changeView(await settleProfile(view, command))
      return true
    } catch (reason) {
      if (reason instanceof StaleLanternwell) {
        try { changeView(await readProfile(view.ref, readLanternwellArchive)) }
        catch (failure) {
          setBlocked(true)
          setError(failure instanceof Error ? failure.message : 'The Lanternwell save could not load.')
          return false
        }
      }
      setError(reason instanceof Error ? reason.message : 'Your last action could not be saved.')
      return false
    } finally {
      writing.current = false
      setPending(false)
    }
  }

  return <GameContext.Provider value={blocked ? null : { play: view.play, rules: view.rules, pending, send }}>
    {error && <div className="lw-status" role="alert"><span>{error}</span>
      {blocked ? <button type="button" onClick={chooseProfile}>Choose profile</button> :
        <button type="button" onClick={() => setError('')}>Dismiss</button>}</div>}
    {!blocked && children}
  </GameContext.Provider>
}
