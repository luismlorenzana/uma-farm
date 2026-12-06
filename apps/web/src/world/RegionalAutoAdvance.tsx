import { regionalPhaseKey, type RegionalTurn } from '@farm/domain'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { advanceRegionalPhase } from '../loop/actions'
import { afterRegionalAfternoon } from './town-scope'

/** Runs after the last action's scene or sheet closes. The phase key also makes reloads safe. */
export default function RegionalAutoAdvance({ turn }: { turn: RegionalTurn }) {
  const navigate = useNavigate()
  const attempted = useRef(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (attempted.current) return
    attempted.current = true
    void advanceRegionalPhase(regionalPhaseKey(turn)).then(advanced => {
      if (advanced && turn.phase === 'afternoon') navigate(afterRegionalAfternoon(turn), { replace: true })
    }).catch(error => {
      console.error('Could not advance the Valley pass', error)
      setFailed(true)
    })
  }, [navigate, turn])
  return failed ? <p className="px-2 py-1 text-[13px] text-danger" role="alert">Couldn’t advance. Tap the action counter to retry.</p> : null
}
