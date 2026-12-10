import { useLocation, useNavigate } from 'react-router'
import { isTownSector, TownPicker, townSwitchHref, useValley } from './town-scope'
import { townSymbol, ValleyIcon } from './ValleyIcon'

/** The selected farm and its turn are separate axes on every shared service panel. */
export function FarmContext({ changeTown = false }: { changeTown?: boolean }) {
  const valley = useValley()
  const location = useLocation()
  const navigate = useNavigate()
  const query = new URLSearchParams(location.search)
  const selected = query.get('town')
  const name = valley?.names.find(town => town.id === (isTownSector(selected) ? selected : valley.current ?? 'town-1'))
  if (!name || !valley) return null
  const active = valley.names.find(town => town.id === valley.current)
  const phase = valley.region.turn.phase === 'morning' ? 'Morning' : 'Afternoon'
  return <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-hairline bg-panel px-2 py-1.5 text-xs"
    data-farm-context={name.id}>
    <div className="min-w-0">
      <b className="flex items-center gap-1"><ValleyIcon symbol={townSymbol(name.id)} size={14} />{name.farm} · {name.name}</b>
      <span className="text-ink-soft" data-scope-turn={valley.current ?? 'night'}>
        {active ? active.id === name.id ? `${phase} · Your turn` : `Browsing · ${active.name} has the turn` : 'Browsing · Shared night'}
      </span>
    </div>
    {changeTown && <TownPicker names={valley.names} value={name.id} all={false} farms label="Choose farm" pick={id => {
      if (isTownSector(id)) navigate(townSwitchHref(location.pathname, query, id), { replace: true })
    }} />}
  </div>
}
