import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'

const CanonEntry = lazy(() => import('../lanternwell/CanonEntry'))
// The new edition, on its own (uma-platform P260): not linked from here, loaded only at its own address.
const NextGame = lazy(() => import('../next/NextGame'))

export const ROUTES: RouteObject[] = [
  { path: '/lanternwell/*', element: <Suspense fallback={<p className="p-4 text-ink-soft">Loading…</p>}><CanonEntry /></Suspense> },
  { path: '/next/*', element: <Suspense fallback={null}><NextGame /></Suspense> },
  { path: '*', element: <Navigate to="/lanternwell/home" replace /> },
]

export const router = createBrowserRouter(ROUTES)
