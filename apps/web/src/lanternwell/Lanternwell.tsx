import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { BootGates } from '@luismlorenzana/uma-kit/places'
import { KitStage } from '@luismlorenzana/uma-kit/ui'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import type { LanternwellCatalog } from '@farm/domain'
import { signInEnabled } from '../app/firebase-config'
import { Upright } from '../app/Upright'
import { Atlas, StopList, type RenderMode } from './Atlas'
import { ChapterBoard, People, useCatalog } from './Directories'
import { loadLanternwellProfile } from './delivery'
import { GameProvider, useLanternwellGame } from './GameContext'
import { HomeClock, HomeLinks, HomeService, homeService } from './HomePlay'
import { chapterHref, TABS, indexCatalog, tabHref, type Tab } from './model'
import './lanternwell.css'
import './playable.css'

const openPreview = async () => ({ firstLaunch: false })
const labels: Record<Tab, string> = { home: 'Home', road: 'Road', chapters: 'Chapters', people: 'People', menu: 'Menu' }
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

function LanternwellMenu({ mode, changeMode }: { mode: RenderMode; changeMode: (mode: RenderMode) => void }) {
  return <>
    <header className="lw-title"><h1>Menu</h1></header>
    <fieldset className="lw-options">
      <legend>Rendering</legend>
      {(['balanced', 'saver'] as const).map(option => <label key={option}>
        <input type="radio" name="render-mode" value={option} checked={mode === option} onChange={() => changeMode(option)} />
        {option === 'balanced' ? 'Balanced' : 'Saver'}
      </label>)}
    </fieldset>
    <StopList name="Farm links" stops={[
      { id: 'valley', name: 'Return to your farm', to: '/' },
      { id: 'calendar', name: 'Home calendar', to: homeService('calendar') },
      { id: 'account', name: 'Farm account', to: '/account' },
    ]} />
    <p className="lw-note">Lanternwell progress is saved on this device.</p>
  </>
}

function Workspace({ catalog }: { catalog: LanternwellCatalog }) {
  const game = useLanternwellGame()
  const parts = (useParams()['*'] ?? '').split('/').filter(Boolean)
  const first = parts[0] as Tab | undefined
  const tab = first && TABS.includes(first) ? first : undefined
  const route = parts.slice(1)
  const area = route[0]
  const index = useMemo(() => indexCatalog(catalog), [catalog])
  const trail = useRef<Trail>(initialTrail())
  const [mode, setMode] = useState(readMode)
  const { pathname, search } = useLocation()
  const params = new URLSearchParams(search)
  const service = tab === 'home' ? params.get('service') : null
  const content = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!tab) return
    trail.current[tab] = pathname + search
    if (tab === 'home' || tab === 'road') trail.current.nearby = area && index.areas.has(area) ? area : undefined
    try { sessionStorage.setItem(TRAIL_KEY, JSON.stringify(trail.current)) } catch { /* Session navigation still works. */ }
  }, [tab, pathname, search, area, index])
  useEffect(() => { if (content.current) content.current.scrollTop = 0 }, [pathname])
  const changeMode = (next: RenderMode) => {
    setMode(next)
    try { localStorage.setItem(RENDER_KEY, next) } catch { /* Session setting still works. */ }
  }

  if (!tab) return <Navigate to={tabHref('home')} replace />
  const invalidChild = (tab === 'chapters' || tab === 'people') && route.length > 1
  return <div className="lw-shell" data-render-mode={mode}>
    <nav className="lw-rail" aria-label="Lanternwell navigation">
      {TABS.map(item => <Link key={item} to={item === tab ? tabHref(item) : trail.current[item] ?? tabHref(item)}
        aria-current={item === tab ? 'page' : undefined}><span aria-hidden="true">{marks[item]}</span>{labels[item]}</Link>)}
    </nav>
    <div className="lw-frame">
      <div className="lw-top"><span>Lanternwell</span><span>{catalog.source === 'draft' ? 'Story draft · Rehearsal' : 'World'}</span>{game?.play.active && <Link to={chapterHref(game.play.active.chapter)}>Continue</Link>}</div>
      <main className="lw-content" ref={content}>
        {invalidChild ? <div className="lw-empty"><h1>Page unavailable</h1><Link to={tabHref(tab)}>Back to {labels[tab]}</Link></div> : <>
          {service ? <HomeService service={service} farm={params.get('farm') ?? undefined} /> : <>
            {tab === 'home' && <><HomeClock controls /><HomeLinks farm={area && catalog.areas.some(row => row.id === area && row.kind === 'quarter') ? area : undefined} /></>}
            {tab === 'road' && <HomeClock />}
            {(tab === 'home' || tab === 'road') && <Atlas tab={tab} route={route} catalog={catalog} index={index} mode={mode} />}
          </>}
          {tab === 'chapters' && <ChapterBoard catalog={catalog} index={index} selected={area} here={trail.current.nearby} />}
          {tab === 'people' && <People catalog={catalog} index={index} selected={area} />}
          {tab === 'menu' && <LanternwellMenu mode={mode} changeMode={changeMode} />}
        </>}
      </main>
    </div>
  </div>
}

function Preview({ owner }: { owner: string }) {
  const load = useCallback(() => loadLanternwellProfile(owner), [owner])
  const { catalog, error, loaded, retry } = useCatalog(load)
  if (catalog) return <GameProvider owner={owner} edition={catalog}><Workspace catalog={catalog} /></GameProvider>
  return <main className="lw-shell"><div className="lw-empty lw-gate">
    <h1>Lanternwell</h1>
    <p role="status">{!loaded ? 'Loading the world…' : error ? 'The world could not load.' : 'The world preview is unavailable.'}</p>
    {loaded && <div className="lw-chapter-meta"><button type="button" onClick={retry}>Try again</button><Link to="/">Return to your farm</Link></div>}
  </div></main>
}

export default function Lanternwell() {
  const auth = useAuth()
  if (import.meta.env.PROD && !signInEnabled) {
    return <main className="lw-shell"><div className="lw-empty lw-gate"><h1>Lanternwell</h1><p>Sign-in is unavailable in this build.</p></div></main>
  }
  return <>
    <div className="fixed inset-0" data-landscape>
      <KitStage layout="landscape">
        <BootGates auth={auth} boot={openPreview} words={{ name: 'Uma Farm', tagline: 'Lanternwell' }}>
          <Preview key={auth.user?.uid ?? 'local-dev'} owner={auth.user?.uid ?? 'local-dev'} />
        </BootGates>
      </KitStage>
    </div>
    <Upright />
  </>
}
