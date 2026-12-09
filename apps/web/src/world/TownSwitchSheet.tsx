import { Sheet } from '@luismlorenzana/uma-kit/ui'
import { Link, useLocation } from 'react-router'
import { Avatar } from '../dialogue/Avatar'
import { byRelationship } from '../loop/relationship-order'
import { useMaster } from '../master/master'
import { useGame } from '../save/game'
import { namer } from '../story/people'
import { useStory } from '../story/story'
import { isTownSector, regionalHref, townSwitchHref, useValley } from './town-scope'
import { farmRankOf } from '@farm/domain'
import { townSymbol, ValleyIcon } from './ValleyIcon'

const shortcut = 'flex min-h-11 items-center justify-center rounded-md border border-hairline px-2 text-[13px] font-semibold text-ink-soft'

export default function TownSwitchSheet({ onClose }: { onClose(): void }) {
  const { pathname, search } = useLocation()
  const valley = useValley()
  const save = useGame(state => state.save)
  const master = useMaster()
  const pack = useStory()
  if (!save || !valley) return null
  const nameOf = namer(master.status === 'ready' ? master.view : null, pack)
  const compare = byRelationship(save)
  const query = new URLSearchParams(search)
  const scope = query.get('town')
  const selected = scope === 'all' ? null : isTownSector(scope) ? scope : valley.current
  return <Sheet open onClose={onClose} size="wide" label="Choose a town" title="Towns">
    <ul className="space-y-1" aria-label="Valley towns">
      {valley.names.map(({ id, name, farm }) => {
        const residents = valley.members.map(member => member.storyId)
          .filter(actor => valley.region.homeTown[actor] === id && save.roster[actor])
          .sort((a, b) => compare(a, b) || nameOf(a).localeCompare(nameOf(b)) || a.localeCompare(b)).slice(0, 5)
        const destination = townSwitchHref(pathname, query, id)
        const townMap = regionalHref('town', id)
        const farmMap = regionalHref('farm', id)
        return <li key={id} data-town-option={id} className={`flex items-center gap-1.5 rounded-lg border p-1 ${id === selected ? 'border-accent/60 bg-accent/5' : 'border-hairline bg-panel'}`}>
          <Link to={destination} replace aria-current={id === selected ? 'location' : undefined} aria-label={`Browse ${name}`}
            className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-md px-1.5">
            <span className="min-w-0">
              <span className="block text-[14px] font-bold leading-tight"><ValleyIcon symbol={townSymbol(id)} /> {name}</span>
              <span className="block text-[12px] leading-tight text-ink-soft">{farm} · Rank {farmRankOf((id === 'town-1' ? save.farm : valley.region.farms[id]?.farm)?.points ?? 0)}</span>
              {id === valley.current && <span className="block text-[11px] font-semibold leading-tight text-accent">Active pass</span>}
            </span>
            {residents.length > 0 && <span className="flex shrink-0 items-center gap-0.5" data-town-relationships>
              {residents.map(actor => <Avatar key={actor} id={actor} size={24} label={nameOf(actor)} className="w-6!" />)}
            </span>}
          </Link>
          {destination !== townMap && <Link to={townMap} replace className={shortcut} aria-label={`${name} town map`}>Town</Link>}
          {destination !== farmMap && <Link to={farmMap} replace className={shortcut} aria-label={`${farm} map`}>Farm</Link>}
        </li>
      })}
    </ul>
    <nav aria-label="Shared maps" className="mt-1.5 flex gap-2">
      <Link to="/valley" replace className={shortcut}>Valley map</Link>
      <Link to="/valley?view=estate" replace className={shortcut}>Shared estate</Link>
    </nav>
  </Sheet>
}
