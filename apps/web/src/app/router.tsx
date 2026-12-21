import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'

const CanonEntry = lazy(() => import('../lanternwell/CanonEntry'))

export const ROUTES: RouteObject[] = [
  { path: '/lanternwell/*', element: <Suspense fallback={<p className="p-4 text-ink-soft">Loading…</p>}><CanonEntry /></Suspense> },
  { path: '*', element: <Navigate to="/lanternwell/home" replace /> },
]

export const router = createBrowserRouter(ROUTES)
