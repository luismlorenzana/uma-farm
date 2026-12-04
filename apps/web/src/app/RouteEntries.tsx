import { lazy } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { useGame } from '../save/game'

const FarmMap = lazy(() => import('../loop/FarmMap'))
const TownPage = lazy(() => import('../town/TownPage'))
const RegionalEntry = lazy(() => import('../world/RegionalEntry'))

export function FarmEntry() {
  const regional = useGame(state => !!state.save?.region?.edition)
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const localFarm = ['region', 'peek', 'tile'].some(key => params.has(key))
  return regional && !localFarm ? <Navigate to={'/valley' + location.search} replace /> : <FarmMap />
}

export function TownEntry() {
  const regional = useGame(state => !!state.save?.region?.edition)
  const [params] = useSearchParams()
  const detailed = params.get('view') === 'people' || ['at', 'district', 'talk', 'uma'].some(key => params.has(key))
  return regional && !detailed ? <RegionalEntry entry="town" /> : <TownPage />
}
