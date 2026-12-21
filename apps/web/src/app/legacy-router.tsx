// Retained Valley route table for recovery work. Production starts in app/router.tsx.
// The pages, inside the shell: `/` the farm map (`?peek=<place>` a quick look: the woods' edge, the pond's, a station);
// `/field` the field's screen, full screen, a plot a page (`?plot=<n>`, `?tile=<i>` a tile's actions, `?row=<r>` a
// row's); the Hearts tab `/hearts` (`?view=work` the roster's album, `?uma=` her profile), `/diary` and `/account`; the Warehouse by stars, `/warehouse` (`?pick=bin` to pick a crate to ship); the
// Town, `/town` (`?view=people` the People list); and the farm's book, `/book`. `/roster` lands on the
// Hearts tab's Work view. Every page but Account loads on demand; anything else goes to the farm.
import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, useLocation, type RouteObject } from 'react-router'

import { officialValley, OFFICIAL_VALLEY_PATH } from './valley-profile'

const Root = lazy(() => import('./Root').then(module => ({ default: module.Root })))
const Shell = lazy(() => import('../shell/Shell').then(module => ({ default: module.Shell })))
const Lanternwell = lazy(() => import('../lanternwell/Lanternwell'))
const FarmMap = lazy(() => import('../loop/FarmMap'))
const FarmEntry = lazy(() => import('./RouteEntries').then(module => ({ default: module.FarmEntry })))
const FieldScreen = lazy(() => import('../loop/FieldScreen'))
const HeartsPage = lazy(() => import('../loop/HeartsPage'))
const LibraryPage = lazy(() => import('../library/LibraryPage'))
const DiaryPage = lazy(() => import('../loop/DiaryPage'))
const WarehousePage = lazy(() => import('../loop/WarehousePage'))
const TownEntry = lazy(() => import('./RouteEntries').then(module => ({ default: module.TownEntry })))
const BookPage = lazy(() => import('../book/BookPage'))
const GuidePage = lazy(() => import('../guide/GuidePage'))
const AccountView = lazy(() => import('../home/AccountView').then(module => ({ default: module.AccountView })))
const RegionPreview = import.meta.env.DEV ? lazy(() => import('../world/RegionPage')) : null
const RegionalEntry = lazy(() => import('../world/RegionalEntry'))
const RegionAccountPreview = import.meta.env.DEV && import.meta.env.VITE_FARM_STORY === 'stand-in' && import.meta.env.VITE_REGION_SAVE_PLAYTEST === '1'
  ? lazy(() => import('../world/RegionalAccountPreview')) : null

const loading = (page: ReactNode) => <Suspense fallback={<p className="p-4 text-ink-soft">Loading…</p>}>{page}</Suspense>

/** `/roster`: the Hearts tab's Work view, her `?uma=` kept. */
function RosterRoute() {
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  params.delete('view')
  const rest = params.toString()
  return <Navigate to={`/hearts?view=work${rest ? `&${rest}` : ''}`} replace state={location.state} />
}
export const ROUTES: RouteObject[] = [
  { index: true, element: loading(<FarmEntry />) },
  { path: 'valley', element: loading(<RegionalEntry />) },
  { path: 'farm-work', element: loading(<FarmMap />) },
  { path: 'field', element: loading(<FieldScreen />) },
  { path: 'roster', element: <RosterRoute /> },
  { path: 'hearts', element: loading(<HeartsPage />) },
  { path: 'library', element: loading(<LibraryPage />) },
  { path: 'diary', element: loading(<DiaryPage />) },
  { path: 'warehouse', element: loading(<WarehousePage />) },
  { path: 'town', element: loading(<TownEntry />) },
  { path: 'book', element: loading(<BookPage />) },
  { path: 'guide', element: loading(<GuidePage />) },
  { path: 'account', element: loading(<AccountView />) },
  { path: '*', element: <Navigate to="/" replace /> },
]

export const createLegacyFarmRouter = () => createBrowserRouter([
  ...(!officialValley ? [{ path: 'lanternwell/*', element: loading(<Lanternwell />) }] : []),
  ...(RegionPreview ? [{ path: 'region', element: loading(<RegionPreview />) }] : []),
  {
    element: loading(<Root />),
    children: [
      ...(RegionAccountPreview ? [{ path: 'region/account', element: loading(<RegionAccountPreview />) }] : []),
      { element: loading(<Shell />), children: ROUTES },
    ],
  },
], officialValley ? { basename: OFFICIAL_VALLEY_PATH } : undefined)
