import { isRegionalSave, migrateRegionalSave, touched } from '@farm/domain'
import { useState } from 'react'
import { commit, useGame, useLoopSave } from '../save/game'
import RegionPage, { previewHomeTowns } from './RegionPage'

/** Exercises the same device and server save path on a dedicated local test account. */
export default function RegionalAccountPreview() {
  const save = useLoopSave()
  const [opening, setOpening] = useState(false)
  const [error, setError] = useState('')
  if (!save) return <p>Opening the farm…</p>
  if (isRegionalSave(save)) {
    return <RegionPage account={{
      save,
      commit: async next => {
        if (useGame.getState().save !== save) throw new Error('A newer farm save arrived. Try the action again.')
        await commit(touched(next, new Date().toISOString()))
      },
    }} />
  }
  return <main className="region-account-start">
    <h1>Open the five-town playtest</h1>
    <p>Your current local development farm becomes the first farm. A safety copy keeps your original save.</p>
    <button className="region-control" type="button" disabled={opening} onClick={async () => {
      setOpening(true)
      setError('')
      try { await commit(touched(migrateRegionalSave(save, previewHomeTowns), new Date().toISOString())) }
      catch (error) { setError(error instanceof Error ? error.message : 'The farm couldn’t be opened.') }
      finally { setOpening(false) }
    }}>Open region</button>
    {error && <p role="status">{error}</p>}
  </main>
}
