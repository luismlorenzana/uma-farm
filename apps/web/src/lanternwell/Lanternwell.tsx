import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { BootGates } from '@luismlorenzana/uma-kit/places'
import { KitStage } from '@luismlorenzana/uma-kit/ui'
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import type { LanternwellCatalog } from '@farm/domain'
import { signInEnabled } from '../app/firebase-config'
import { Upright } from '../app/Upright'
import { Atlas, StopList, type RenderMode } from './Atlas'
import { ChapterBoard, People } from './Directories'
import type { ReleaseChoice } from './book'
import { loadLanternwellSelection, readLanternwellArchive, type LanternwellSelection } from './delivery'
import { adoptProfile, canonOpeningComplete, prepareProfile, profileRef, readProfile, restoreCheckpoint, type ProfileListing, type ProfileView } from './profile'
import { GameProvider, useLanternwellGame } from './GameContext'
import { calendarHref } from './SocialPlay'
import { HomeClock, HomeLinks, HomeService, homeService } from './HomePlay'
import { HomeOpening } from './HomeStoryPlay'
import { chapterHref, personHref, TABS, indexCatalog, tabHref, type Tab } from './model'
import './lanternwell.css'
import './playable.css'

const openPreview = async () => ({ firstLaunch: false })
const labels: Record<Tab, string> = { home: 'Home', road: 'Road', chapters: 'Chapters', people: 'People', menu: 'Menu' }
const canonTabs: readonly Tab[] = ['home', 'people', 'chapters', 'menu']
const marks: Record<Tab, string> = { home: '⌂', road: '◇', chapters: '▤', people: '◎', menu: '⋯' }
const TRAIL_KEY = 'farm.lanternwell.trail.v1'
const RENDER_KEY = 'farm.lanternwell.render.v1'
type Trail = Partial<Record<Tab, string>> & { nearby?: string }

function initialTrail(): Trail {
  try {
    const remembered = JSON.parse(sessionStorage.getItem(TRAIL_KEY) ?? '{}') as Trail
    const trail: Trail = {}
    for (const tab of TABS) {
      const view = remembered[tab]
      const prefix = tabHref(tab)
      if (typeof view === 'string' && (view === prefix || view.startsWith(prefix + '/') || view.startsWith(prefix + '?'))) trail[tab] = view
    }
    if (typeof remembered.nearby === 'string') trail.nearby = remembered.nearby
    return trail
  } catch { return {} }
}

function readMode(): RenderMode {
  try { return localStorage.getItem(RENDER_KEY) === 'saver' ? 'saver' : 'balanced' } catch { return 'balanced' }
}

export function useRenderSetting() {
  const [mode, setMode] = useState(readMode)
  const changeMode = (next: RenderMode) => {
    setMode(next)
    try { localStorage.setItem(RENDER_KEY, next) } catch { /* Session setting still works. */ }
  }
  return { mode, changeMode }
}

export function RenderSettings({ mode, changeMode }: { mode: RenderMode; changeMode: (mode: RenderMode) => void }) {
  return <fieldset className="lw-options">
    <legend>Rendering</legend>
    {(['balanced', 'saver'] as const).map(option => <label key={option}>
      <input type="radio" name="render-mode" value={option} checked={mode === option} onChange={() => changeMode(option)} />
      {option === 'balanced' ? 'Balanced' : 'Saver'}
    </label>)}
  </fieldset>
}

function CanonAccount() {
  const auth = useAuth()
  return <fieldset className="lw-options">
    <legend>Account</legend>
    {auth.authRequired && <div className="lw-action-row"><button type="button" onClick={() => void auth.signOut()}>Sign out</button></div>}
  </fieldset>
}

function LanternwellMenu({ mode, changeMode, chooseProfile, updateStory, updating, leaveToTitle, saveSync, profile }: {
  mode: RenderMode; changeMode: (mode: RenderMode) => void; chooseProfile: () => void
  updateStory?: () => Promise<string | undefined>; updating?: boolean; leaveToTitle?: () => void; saveSync?: ReactNode; profile?: ReactNode
}) {
  const game = useLanternwellGame()
  const [updateStatus, setUpdateStatus] = useState('')
  const identity = game?.identity
  return <>
    <header className="lw-title"><h1>Menu</h1>{identity && <p>{identity.name} · {identity.pronouns}</p>}</header>
    {profile}
    <RenderSettings mode={mode} changeMode={changeMode} />
    <StopList name="Farm links" stops={[
      ...(!identity ? [{ id: 'valley', name: 'Return to your farm', to: '/' }] : []),
      { id: 'calendar', name: 'Home calendar', to: homeService('calendar') },
      { id: 'journal', name: 'Journal', to: tabHref('chapters') + '?view=journal' },
      ...(!identity ? [{ id: 'account', name: 'Farm account', to: '/account' }] : []),
    ]} />
    <div className="lw-chapter-meta lw-profile-actions">{updateStory
      ? <button type="button" disabled={updating || game?.pending} onClick={() => void updateStory().then(status => setUpdateStatus(status ?? ''))}>
        Check for Story update</button>
      : <button type="button" disabled={game?.pending} onClick={chooseProfile}>Choose profile</button>}</div>
    {updateStatus && <p role="status" className="lw-note">{updateStatus}</p>}
    {identity ? <>
      {leaveToTitle && <div className="lw-chapter-meta lw-profile-actions"><button type="button" onClick={leaveToTitle}>Title</button></div>}
      {saveSync}
      <CanonAccount />
    </> : <p className="lw-note">Lanternwell progress is saved on this device.</p>}
  </>
}

export function Workspace({ catalog, chooseProfile, updateStory, updating, leaveToTitle, saveSync, profile }: {
  catalog: LanternwellCatalog; chooseProfile: () => void; updateStory?: () => Promise<string | undefined>; updating?: boolean; leaveToTitle?: () => void; saveSync?: ReactNode; profile?: ReactNode
}) {
  const game = useLanternwellGame()
  const canon = !!game?.identity
  const opening = !!(game?.identity && !canonOpeningComplete(game.play))
  const parts = (useParams()['*'] ?? '').split('/').filter(Boolean)
  const first = parts[0] as Tab | undefined
  const tab = first && TABS.includes(first) ? first : undefined
  const route = parts.slice(1)
  const area = route[0]
  const index = useMemo(() => indexCatalog(catalog), [catalog])
  const trail = useRef<Trail>(canon ? {} : initialTrail())
  const { mode, changeMode } = useRenderSetting()
  const { pathname, search } = useLocation()
  const params = new URLSearchParams(search)
  const service = tab === 'home' ? params.get('service') : null
  const content = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!tab || opening || canon && service === 'calendar') return
    trail.current[tab] = pathname + search
    if (tab === 'home' || tab === 'road') trail.current.nearby = area && index.areas.has(area) ? area : undefined
    if (canon) return
    try { sessionStorage.setItem(TRAIL_KEY, JSON.stringify(trail.current)) } catch { /* Session navigation still works. */ }
  }, [tab, pathname, search, area, index, opening, canon, service])
  useEffect(() => { if (content.current) content.current.scrollTop = 0 }, [pathname])
  if (opening) {
    if (pathname !== tabHref('home') || search) return <Navigate to={tabHref('home')} replace />
    return <div className="lw-shell"><div className="lw-frame">
      <div className="lw-top"><span>Lanternwell</span><span>First morning</span></div>
      <main className="lw-content">
        <header className="lw-title"><h1>Lantern House</h1></header>
        <HomeOpening firstMorning />
      </main>
    </div></div>
  }
  if (!tab) return <Navigate to={tabHref('home')} replace />
  const story = game?.play.home.activeStory
  const dateStory = story?.event === 'invitation' || story?.event === 'stay' || story?.event === 'decline'
  const invalidChild = (tab === 'chapters' || tab === 'people') && route.length > 1
  return <div className="lw-shell" data-render-mode={mode}>
    <nav className="lw-rail" data-canon={canon || undefined} aria-label="Lanternwell navigation">
      {(canon ? canonTabs : TABS).map(item => <Fragment key={item}>
        <Link to={item === tab ? tabHref(item) : trail.current[item] ?? tabHref(item)}
          aria-current={item === tab && (!canon || service !== 'calendar') ? 'page' : undefined}>
          {!canon && <span aria-hidden="true">{marks[item]}</span>}{canon && item === 'people' ? 'Heroines' : labels[item]}</Link>
        {canon && item === 'home' && <Link to={calendarHref} aria-current={service === 'calendar' ? 'page' : undefined}>
          Calendar</Link>}
      </Fragment>)}
    </nav>
    <div className="lw-frame">
      <div className="lw-top"><span>Lanternwell</span><span>{canon ? (tab === 'road' || tab === 'chapters' ? 'Lamplighter' : 'Mayor') : editionLabel(catalog.source)}</span>{game?.play.active && <Link to={chapterHref(game.play.active.chapter)}>Continue chapter</Link>}
        {(game?.play.home.activeDate || dateStory) && <Link to={calendarHref}>Continue date</Link>}
        {story?.event === 'opening' ? <Link to={tabHref('home')}>Continue opening</Link>
          : story && !dateStory && <Link to={personHref(story.actor)}>Continue visit</Link>}</div>
      <main className="lw-content" ref={content}>
        {invalidChild ? <div className="lw-empty"><h1>Page unavailable</h1><Link to={tabHref(tab)}>Back to {labels[tab]}</Link></div> : <>
          {service ? <HomeService service={service} farm={params.get('farm') ?? undefined}
            actor={params.get('actor') ?? undefined} place={params.get('place') ?? undefined} /> : <>
            {tab === 'home' && <><HomeClock controls /><HomeOpening /><HomeLinks farm={area && catalog.areas.some(row => row.id === area && row.kind === 'quarter') ? area : undefined} /></>}
            {tab === 'road' && <HomeClock />}
            {(tab === 'home' || tab === 'road') && <Atlas tab={tab} route={route} catalog={catalog} index={index} mode={mode} />}
          </>}
          {tab === 'chapters' && <ChapterBoard catalog={catalog} index={index} selected={area} here={trail.current.nearby} />}
          {tab === 'people' && <People catalog={catalog} index={index} selected={area} />}
          {tab === 'menu' && <LanternwellMenu mode={mode} changeMode={changeMode} chooseProfile={chooseProfile} updateStory={updateStory} updating={updating} leaveToTitle={leaveToTitle} saveSync={saveSync} profile={profile} />}
        </>}
      </main>
    </div>
  </div>
}

const editionLabel = (kind: LanternwellCatalog['source']) =>
  kind === 'accepted' ? 'Accepted Story' : kind === 'rehearsal' ? 'Rehearsal' : 'Development Draft'

function Preview({ owner }: { owner: string }) {
  const [view, setView] = useState<ProfileView>()
  const [selection, setSelection] = useState<LanternwellSelection>()
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [opening, setOpening] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let live = true
    void loadLanternwellSelection(owner).then(result => {
      if (live) setSelection(result)
    }, reason => {
      if (live) setError(reason instanceof Error ? reason.message : 'Lanternwell could not load.')
    }).finally(() => { if (live) setLoaded(true) })
    return () => { live = false }
  }, [owner, attempt])

  function retry() {
    setError('')
    setSelection(undefined)
    setLoaded(false)
    setAttempt(value => value + 1)
  }

  function chooseProfile() {
    setView(undefined)
    retry()
  }

  async function open(load: () => Promise<ProfileView>) {
    setError('')
    setOpening(true)
    try {
      setView(await load())
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'This Lanternwell profile could not open.')
    } finally {
      setOpening(false)
    }
  }

  function updateProfile(saved: ProfileListing, choice: ReleaseChoice) {
    return open(async () => {
      const update = await adoptProfile(await readProfile(saved, readLanternwellArchive), choice)
      if (!('view' in update)) throw new Error(update.reason)
      return update.view
    })
  }

  if (view) return <GameProvider view={view} changeView={setView} chooseProfile={chooseProfile}>
    <Workspace catalog={view.rules.edition} chooseProfile={chooseProfile} />
  </GameProvider>
  const choices = new Map(selection?.choices.map(choice => [profileRef(owner, choice).id, choice]))
  const rows = new Map<string, ProfileListing | undefined>(selection?.profiles.map(profile => [profile.id, profile]))
  for (const id of choices.keys()) if (!rows.has(id)) rows.set(id, undefined)

  return <main className="lw-shell"><div className="lw-empty lw-gate lw-profiles">
    <h1>Lanternwell</h1>
    {!loaded && <p role="status">Loading profiles…</p>}
    {loaded && !rows.size && !error && <p>Lanternwell is unavailable.</p>}
    {error && <p role="alert">{error}</p>}
    {selection?.warnings.map(warning => <p key={warning} role="status">{warning}</p>)}
    {[...rows].map(([id, saved]) => {
      const choice = choices.get(id)
      const scope = saved ?? choice!
      const label = editionLabel(scope.kind)
      return <section key={id} className="lw-profile">
        <h2>{label}{scope.profile !== scope.kind && <small>{scope.profile}</small>}{saved?.restoredFrom && <small>Restored · {saved.release?.slice(0, 8)}</small>}</h2>
        <div className="lw-chapter-meta">
          <button type="button" disabled={opening} onClick={() => void open(() => saved ? readProfile(saved, readLanternwellArchive) : prepareProfile(owner, choice!, readLanternwellArchive))}
            aria-label={(saved ? 'Continue ' : 'Start ') + label + ' ' + scope.profile}>{saved ? 'Continue' : 'Start'}</button>
          {saved && choice && (saved.release !== choice.book.pin.release || saved.commands !== choice.book.pin.commands) && <button type="button" disabled={opening}
            onClick={() => void updateProfile(saved, choice)} aria-label={'Update ' + label + ' ' + scope.profile}>Use latest</button>}
        </div>
      </section>
    })}
    {selection?.checkpoints.map(checkpoint => <section key={checkpoint.id} className="lw-profile">
      <h2>{editionLabel(checkpoint.kind)} <small>{checkpoint.profile === checkpoint.kind ? '' : checkpoint.profile + ' · '}{checkpoint.release.slice(0, 8)}</small></h2>
      <div className="lw-chapter-meta"><button type="button" disabled={opening}
        onClick={() => void open(() => restoreCheckpoint(owner, checkpoint.id, readLanternwellArchive))}>Resume checkpoint</button></div>
    </section>)}
    <div className="lw-chapter-meta lw-profile-actions">
      {loaded && <button type="button" disabled={opening} onClick={retry}>Try again</button>}
      <Link to="/">Return to your farm</Link>
    </div>
  </div></main>
}


export function LanternwellStage({ children }: { children: (owner: string, cloud: boolean) => ReactNode }) {
  const auth = useAuth()
  if (import.meta.env.PROD && !signInEnabled) {
    return <main className="lw-shell"><div className="lw-empty lw-gate"><h1>Lanternwell</h1><p>Sign-in is unavailable in this build.</p></div></main>
  }
  return <>
    <div className="fixed inset-0" data-landscape>
      <KitStage layout="landscape">
        <BootGates auth={auth} boot={openPreview} words={{ name: 'Uma Farm', tagline: 'Lanternwell' }}>
          {children(auth.user?.uid ?? 'local-dev', auth.authRequired && !!auth.user)}
        </BootGates>
      </KitStage>
    </div>
    <Upright />
  </>
}

export default function Lanternwell() {
  return <LanternwellStage>{owner => <Preview key={owner} owner={owner} />}</LanternwellStage>
}
