import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { homeSceneFor, isHomeDateScene } from '@farm/domain'
import { useLocation, useNavigate } from 'react-router'
import { syncCanonSave, useCanonCloudSave } from './cloud-save'
import { FARM_DEVICE_ORIGIN } from '../save/device-storage'
import { type ReleaseChoice } from './book'
import { loadCanonRelease, readCanonArchive } from './delivery'
import { GameProvider } from './GameContext'
import { MAYOR_PRONOUNS, type MayorPronoun } from './identity'
import { LanternwellStage, RenderSettings, useRenderSetting, Workspace } from './Lanternwell'
import { adoptProfile, canonOpeningComplete, prepareCanonProfile, readCanonProfile, rememberCanonLocation, renameCanonMayor, type ProfileView } from './profile'

import { calendarHref } from './SocialPlay'
import { chapterHref, homeOrigin, personHref, tabHref, withHomeReturn } from './model'

function resumeLocation(view: ProfileView) {
  if (!canonOpeningComplete(view.play)) return tabHref('home')
  const story = view.play.home.activeStory
  if (view.play.home.activeDate || isHomeDateScene(story)) {
    const anchor = view.location ? homeOrigin(view.location, view.rules.edition) : undefined
    return withHomeReturn(calendarHref, anchor?.href)
  }
  const chapter = view.play.active && chapterHref(view.play.active.chapter)
  if (!story || (chapter && chapter === view.location?.split('?')[0])) return chapter ?? view.location ?? tabHref('home')
  const venue = homeSceneFor(view.rules.edition, story.actor, story.scene)?.place
  return personHref(story.actor, venue ? '?at=' + encodeURIComponent(venue) : '')
}

function MayorFields({ name, pronouns, setName, setPronouns }: {
  name: string; pronouns: MayorPronoun; setName: (name: string) => void; setPronouns: (value: MayorPronoun) => void
}) {
  return <>
    <label className="lw-field">Name<input autoComplete="off" maxLength={64} required value={name}
      onChange={event => setName(event.target.value)} /></label>
    <label className="lw-field">Pronouns<select value={pronouns} onChange={event => setPronouns(event.target.value as MayorPronoun)}>
      {MAYOR_PRONOUNS.map(value => <option value={value} key={value}>
        {value === 'they' ? 'they/them' : value === 'she' ? 'she/her' : 'he/him'}</option>)}
    </select></label>
  </>
}

function MayorProfile({ identity, change }: {
  identity: NonNullable<ProfileView['identity']>; change: (input: NonNullable<ProfileView['identity']>) => Promise<void>
}) {
  const [name, setName] = useState(identity.name)
  const [pronouns, setPronouns] = useState(identity.pronouns)
  const [status, setStatus] = useState('')
  return <form className="lw-profile" onSubmit={event => {
    event.preventDefault()
    void change({ name, pronouns }).then(() => setStatus('Profile saved.')).catch(reason => setStatus(
      reason instanceof Error ? reason.message : 'Profile could not save.',
    ))
  }}>
    <MayorFields name={name} pronouns={pronouns} setName={setName} setPronouns={setPronouns} />
    <div className="lw-action-row"><button type="submit">Save profile</button></div>
    {status && <p role="status">{status}</p>}
  </form>
}

function CanonGame({ owner, cloud }: { owner: string; cloud: boolean }) {
  const [view, setView] = useState<ProfileView>()
  const [choice, setChoice] = useState<ReleaseChoice>()
  const [attempt, setAttempt] = useState(0)
  const [started, setStarted] = useState(false)
  const [naming, setNaming] = useState(false)
  const [settings, setSettings] = useState(false)
  const render = useRenderSetting()
  const navigate = useNavigate()
  const location = useLocation()
  const ref = view?.ref
  const canRemember = view && canonOpeningComplete(view.play)
  useEffect(() => {
    if (started && canRemember && ref) {
      void rememberCanonLocation(ref, location.pathname + location.search).catch(() => { /* Progress is saved by the journal. */ })
    }
  }, [started, canRemember, ref, location.pathname, location.search])
  const [syncStatus, setSyncStatus] = useState(cloud ? 'Checking cloud save…' : 'Saved on this device')
  const [conflict, setConflict] = useState<number>()
  const syncing = useRef(false)
  const syncNow = useCallback(async () => {
    if (!cloud || syncing.current) return
    syncing.current = true
    setSyncStatus('Syncing…')
    try {
      const result = await syncCanonSave(owner)
      setConflict(result.kind === 'conflict' ? result.cloudRevision : undefined)
      setSyncStatus(result.kind === 'conflict' ? 'The other device has a different save. This device still has your progress.' : 'Synced')
      if (result.kind === 'synced' && result.view) {
        setView(result.view)
        navigate(resumeLocation(result.view), { replace: true })
      }
    } catch {
      setSyncStatus('Saved on this device. Cloud sync is unavailable.')
    } finally { syncing.current = false }
  }, [cloud, owner, navigate])

  useEffect(() => {
    if (!started || !cloud) return
    const timer = window.setTimeout(() => void syncNow(), 900)
    return () => window.clearTimeout(timer)
  }, [started, cloud, view?.revision, view?.pin.release, location.key, syncNow])

  useEffect(() => {
    if (!cloud || !started) return
    const online = () => { void syncNow() }
    window.addEventListener('online', online)
    return () => window.removeEventListener('online', online)
  }, [cloud, started, syncNow])

  async function loadOtherDevice() {
    if (conflict === undefined || syncing.current) return
    syncing.current = true
    try {
      const synced = await useCanonCloudSave(owner, conflict)
      setView(synced)
      setConflict(undefined)
      setSyncStatus('Synced. The previous device copy was kept for recovery.')
      navigate(resumeLocation(synced), { replace: true })
    } catch (reason) {
      setSyncStatus(reason instanceof Error ? reason.message : 'The other device save could not open.')
    } finally { syncing.current = false }
  }

  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [pronouns, setPronouns] = useState<MayorPronoun>('they')

  useEffect(() => {
    let active = true
    const deviceCleanup = new AbortController()
    function retireEarlierProgress(release?: ReleaseChoice) {
      if (!cloud || deviceCleanup.signal.aborted || window.location.origin !== FARM_DEVICE_ORIGIN) return
      void (async () => {
        const choice = release ?? await loadCanonRelease()
        if (deviceCleanup.signal.aborted) return
        const { retireDeviceProgress } = await import('./retired-device')
        await retireDeviceProgress(owner, choice.book, deviceCleanup.signal)
      })().catch(() => { /* A later verified launch can retry local cleanup. */ })
    }
    void (async () => {
      let authorized = false
      let saved = await readCanonProfile(owner, readCanonArchive)
      if (cloud) {
        try {
          const result = await syncCanonSave(owner)
          authorized = true
          if (!active) return
          if (result.kind === 'conflict') {
            setConflict(result.cloudRevision)
            setSyncStatus('The other device has a different save. This device still has your progress.')
          } else {
            saved = result.view ?? saved
            setSyncStatus(saved ? 'Synced' : 'Cloud save ready')
          }
        } catch {
          if (!saved) throw new Error('Connect to check for an existing Lanternwell save.')
          if (active) setSyncStatus('Saved on this device. Cloud sync is unavailable.')
        }
      }
      if (!active) return
      if (saved) {
        setView(saved)
        if (authorized) retireEarlierProgress()
        return
      }
      const release = await loadCanonRelease()
      if (active) {
        setChoice(release)
        if (authorized) retireEarlierProgress(release)
      }
    })().catch(reason => {
      if (active) setError(reason instanceof Error ? reason.message : 'Lanternwell could not open.')
    })
    return () => {
      active = false
      deviceCleanup.abort()
    }
  }, [owner, attempt, cloud])

  function retry() {
    setError('')
    setChoice(undefined)
    setView(undefined)
    setStarted(false)
    setNaming(false)
    setAttempt(value => value + 1)
  }

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending || !choice) return
    setPending(true)
    setError('')
    try {
      const saved = await prepareCanonProfile(owner, choice.book, { name, pronouns }, readCanonArchive)
      setView(saved)
      navigate(resumeLocation(saved), { replace: true })
      setStarted(true)
    }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Lanternwell could not start.') }
    finally { setPending(false) }
  }

  async function update() {
    if (!view || pending) return
    setPending(true)
    setError('')
    try {
      const result = await adoptProfile(view, await loadCanonRelease())
      if ('view' in result) {
        setView(result.view)
        return result.kind === 'current' ? 'Story is up to date.' : 'Story updated.'
      }
      return result.reason
    } catch (reason) {
      return reason instanceof Error ? reason.message : 'The Story update could not load.'
    } finally { setPending(false) }
  }

  async function changeIdentity(input: NonNullable<ProfileView['identity']>) {
    if (!view) return
    setView(await renameCanonMayor(view, input))
    void syncNow()
  }

  if (view && started) return <GameProvider view={view} changeView={setView} chooseProfile={retry}>
    <Workspace catalog={view.rules.edition} chooseProfile={retry} updateStory={update} updating={pending} leaveToTitle={retry}
      profile={view.identity && <MayorProfile key={view.journalKey}
        identity={view.identity} change={changeIdentity} />}
      saveSync={<fieldset className="lw-options"><legend>Save &amp; Sync</legend>
        <p role="status" className="lw-note">{syncStatus}</p>
        {cloud && <div className="lw-action-row">
          <button type="button" onClick={() => void syncNow()}>Sync now</button>
          {conflict !== undefined && conflict > 0 && <button type="button" onClick={() => void loadOtherDevice()}>Use other device save</button>}
        </div>}
      </fieldset>} />
  </GameProvider>

  return <main className="lw-shell"><div className="lw-empty lw-gate lw-profiles">
    <h1>Uma Farm</h1>
    {view ? <div className="lw-action-row"><button type="button" onClick={() => {
      navigate(resumeLocation(view), { replace: true })
      setStarted(true)
    }}>Continue</button></div>
      : choice && naming ? <form onSubmit={event => void start(event)} className="lw-profile">
      <h2>Welcome, Mayor</h2>
      <p>Choose the name and pronouns you use in Lanternwell.</p>
      <MayorFields name={name} pronouns={pronouns} setName={setName} setPronouns={setPronouns} />
      <div className="lw-action-row"><button type="submit" disabled={pending}>Begin</button></div>
    </form> : choice ? <div className="lw-action-row"><button type="button" onClick={() => setNaming(true)}>Play</button></div>
      : !error && <p role="status">Opening Lanternwell…</p>}
    {!naming && <div className="lw-action-row">
      <button type="button" aria-expanded={settings} onClick={() => setSettings(!settings)}>Settings</button>
      {settings && <RenderSettings mode={render.mode} changeMode={render.changeMode} />}
    </div>}
    {error && <p role="alert">{error}</p>}
    {error && !choice && <div className="lw-action-row"><button type="button" onClick={retry}>Try again</button></div>}
  </div></main>
}

export default function CanonEntry() {
  return <LanternwellStage>{(owner, cloud) => <CanonGame key={owner} owner={owner} cloud={cloud} />}</LanternwellStage>
}
