import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { DerivedVisuals, LanternwellCommand, LanternwellPlay, LanternwellRules } from '@farm/domain'
import { loadLanternwellVisuals, readCanonArchive, readLanternwellArchive } from './delivery'
import { readProfile, settleProfile, StaleLanternwell, type ProfileView } from './profile'

import { mayorWords, type MayorIdentity } from './identity'

export interface GameContextValue {
  release: string
  identity?: MayorIdentity
  words: (text: string) => string
  play: LanternwellPlay
  rules: LanternwellRules
  pending: boolean
  visuals: DerivedVisuals | 'loading' | undefined
  send: (command: LanternwellCommand) => Promise<boolean>
}

export const LanternwellPause = createContext(false)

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
  const release = view.pin.release
  const [art, setArt] = useState<{ release: string; visual?: DerivedVisuals }>()
  useEffect(() => {
    let active = true
    void loadLanternwellVisuals(release).then(visual => {
      if (active) setArt({ release, visual })
    })
    return () => { active = false }
  }, [release])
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
        try { changeView(await readProfile(view.ref, view.ref.family === 'canon' ? readCanonArchive : readLanternwellArchive)) }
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

  return <GameContext.Provider value={blocked ? null : { release, identity: view.identity, words: text => mayorWords(text, view.identity), play: view.play, rules: view.rules, pending, send,
    visuals: art?.release === release ? art.visual : 'loading' }}>
    {error && <div className="lw-status" role="alert"><span>{error}</span>
      {blocked ? <button type="button" onClick={chooseProfile}>{view.identity ? 'Reload game' : 'Choose profile'}</button> :
        <button type="button" onClick={() => setError('')}>Dismiss</button>}</div>}
    {!blocked && children}
  </GameContext.Provider>
}
