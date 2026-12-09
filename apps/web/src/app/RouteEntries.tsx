import { lazy, type ReactNode } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { useGame } from '../save/game'
import { regionalHref, useFarmScope } from '../world/town-scope'

const FarmMap = lazy(() => import('../loop/FarmMap'))
const TownPage = lazy(() => import('../town/TownPage'))
const RegionalEntry = lazy(() => import('../world/RegionalEntry'))

export function FarmEntry() {
  const regional = useGame(state => !!state.save?.region?.edition)
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const localFarm = ['region', 'peek', 'tile'].some(key => params.has(key))
  return regional && !localFarm ? <Navigate to={'/valley' + location.search} replace /> : <FarmTurnRoute><FarmMap /></FarmTurnRoute>
}

/** An action route may only use the displayed farm when its turn is active. */
export function FarmTurnRoute({ children, area }: { children: ReactNode; area?: 'farm' | 'work' }) {
  const { explicit, town, active } = useFarmScope()
  if (explicit && town && !active) return <Navigate to={regionalHref('farm', town) + (area ? `&area=${area}` : '')} replace />
  return children
}

export function TownEntry() {
  const regional = useGame(state => !!state.save?.region?.edition)
  const [params] = useSearchParams()
  const detailed = params.get('view') === 'people' || ['at', 'district', 'talk', 'uma'].some(key => params.has(key))
  return regional && !detailed ? <RegionalEntry entry="town" /> : <TownPage />
}
