import { lazy } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { useGame } from '../save/game'

const FarmMap = lazy(() => import('../loop/FarmMap'))
const TownPage = lazy(() => import('../town/TownPage'))
const RegionalEntry = lazy(() => import('../world/RegionalEntry'))

export function FarmEntry() {
  const regional = useGame(state => !!state.save?.region?.edition)
  const location = useLocation()
  return regional ? <Navigate to={'/valley' + location.search} replace /> : <FarmMap />
}

export function TownEntry() {
  const regional = useGame(state => !!state.save?.region?.edition)
  const [params] = useSearchParams()
  return regional && params.size === 0 ? <RegionalEntry entry="town" /> : <TownPage />
}
