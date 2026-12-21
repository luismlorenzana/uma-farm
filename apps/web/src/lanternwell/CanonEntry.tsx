import { useEffect, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { type ReleaseChoice } from './book'
import { loadCanonRelease, readCanonArchive } from './delivery'
import { GameProvider } from './GameContext'
import { MAYOR_PRONOUNS, type MayorPronoun } from './identity'
import { LanternwellStage, Workspace } from './Lanternwell'
import { adoptProfile, canonOpeningComplete, prepareCanonProfile, readCanonProfile, rememberCanonLocation, type ProfileView } from './profile'

import { calendarHref } from './SocialPlay'
import { chapterHref, personHref, tabHref } from './model'

function resumeLocation(view: ProfileView) {
  if (!canonOpeningComplete(view.play)) return tabHref('home')
  if (view.location) return view.location
  const story = view.play.home.activeStory
  if (view.play.active) return chapterHref(view.play.active.chapter)
  if (view.play.home.activeDate) return calendarHref
  return story ? personHref(story.actor) : tabHref('home')
}

function CanonGame({ owner }: { owner: string }) {
  const [view, setView] = useState<ProfileView>()
  const [choice, setChoice] = useState<ReleaseChoice>()
  const [attempt, setAttempt] = useState(0)
  const [started, setStarted] = useState(false)
  const [naming, setNaming] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const ref = view?.ref
  const canRemember = view && canonOpeningComplete(view.play)
  useEffect(() => {
    if (started && canRemember && ref) {
      void rememberCanonLocation(ref, location.pathname + location.search).catch(() => { /* Progress is saved by the journal. */ })
    }
  }, [started, canRemember, ref, location.pathname, location.search])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [pronouns, setPronouns] = useState<MayorPronoun>('they')

  useEffect(() => {
    let active = true
    void (async () => {
      const saved = await readCanonProfile(owner, readCanonArchive)
      if (!active) return
      if (saved) {
        setView(saved)
        return
      }
      const release = await loadCanonRelease()
      if (active) setChoice(release)
    })().catch(reason => {
      if (active) setError(reason instanceof Error ? reason.message : 'Lanternwell could not open.')
    })
    return () => { active = false }
  }, [owner, attempt])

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

  if (view && started) return <GameProvider view={view} changeView={setView} chooseProfile={retry}>
    <Workspace catalog={view.rules.edition} chooseProfile={retry} updateStory={update} updating={pending} leaveToTitle={retry} />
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
      <label className="lw-field">Name<input autoComplete="off" maxLength={64} required value={name}
        onChange={event => setName(event.target.value)} /></label>
      <label className="lw-field">Pronouns<select value={pronouns} onChange={event => setPronouns(event.target.value as MayorPronoun)}>
        {MAYOR_PRONOUNS.map(value => <option value={value} key={value}>
          {value === 'they' ? 'they/them' : value === 'she' ? 'she/her' : 'he/him'}</option>)}
      </select></label>
      <div className="lw-action-row"><button type="submit" disabled={pending}>Begin</button></div>
    </form> : choice ? <div className="lw-action-row"><button type="button" onClick={() => setNaming(true)}>Play</button></div>
      : !error && <p role="status">Opening Lanternwell…</p>}
    {error && <p role="alert">{error}</p>}
    {error && !choice && <div className="lw-action-row"><button type="button" onClick={retry}>Try again</button></div>}
  </div></main>
}

export default function CanonEntry() {
  return <LanternwellStage>{owner => <CanonGame key={owner} owner={owner} />}</LanternwellStage>
}
