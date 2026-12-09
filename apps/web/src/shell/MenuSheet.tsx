// The menu, "Every place" (uma-kit's PlaceMenu, as uma-rpg's): the farm's places by kind, locked ones marked, the field
// with its ripe tiles, then Account and the switch "Ask before ending the day", and the
// build at the foot. `?sheet=menu` on the route it opens over, so Back closes it.
import { MAP_PLACES, readyTiles, type FarmPlaceGroup, type FarmSave } from '@farm/domain'
import { PlaceMenu, type MenuGroup } from '@luismlorenzana/uma-kit/shell'
import { Sheet } from '@luismlorenzana/uma-kit/ui'
import { useLocation } from 'react-router'
import { APP_BUILD_ID } from '../app/build'
import { setAskBeforeEnd, useAskBeforeEnd } from '../loop/ask'
import { lockOf, placeLink } from '../loop/farm-map'
import { useLoopSave } from '../save/game'
import { farmHref, isTownSector, regionalHref, townScope, useValley, withTownScope } from '../world/town-scope'

const ACCOUNT = { key: 'account', name: 'Account', to: '/account' }
const NEXT = { key: 'next', name: 'What Next?', to: '/?sheet=next' }
const GUIDES = { key: 'guide', name: 'Farm guides', to: '/guide' }

export function MenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const valley = useValley()
  return (
    <Sheet open={open} onClose={onClose} title={valley ? 'Valley menu' : 'Every place'}>
      <LoopMenu />
      <p className="mt-4 text-center text-[12px] text-ink-faint">Build {APP_BUILD_ID}</p>
    </Sheet>
  )
}

const GROUPS: readonly { group: FarmPlaceGroup; label: string }[] = [
  { group: 'gathering', label: 'Gathering' }, { group: 'station', label: 'Stations' }, { group: 'ranch', label: 'The ranch' },
  { group: 'workshop', label: 'Workshops' }, { group: 'yard', label: 'The yard' }, { group: 'town', label: 'The town' },
]

/** The farm's places by kind, each opening its screen once it's landed (the bin, the Warehouse, the shop; the woods'
 * edge, the pond's and a station's menus), else its quick look on the map. The Fields count their ripe tiles. */
export function loopMenuGroups(save: FarmSave | null): MenuGroup[] {
  const ready = new Map<string, number>(save ? [['fields', readyTiles(save)]] : [])
  return GROUPS.map(({ group, label }) => ({
    key: group, label,
    places: MAP_PLACES.filter((p) => p.group === group).map((p) => ({
      key: p.id, name: p.name, to: save ? placeLink(save, p) : `/?peek=${p.id}`, count: ready.get(p.id) ?? 0, locked: !save || lockOf(save, p) !== null,
    })),
  }))
}

function LoopMenu() {
  const save = useLoopSave()
  const ask = useAskBeforeEnd()
  const { search } = useLocation()
  const valley = useValley()
  const scope = valley ? townScope(new URLSearchParams(search).get('town'), valley.current) : undefined
  const current = valley?.names.find(town => town.id === valley.current)
  const viewed = valley?.names.find(town => town.id === scope)
  const places = loopMenuGroups(save)
  const valleyGroups: MenuGroup[] = valley ? [
    { key: 'valley', label: 'Valley', places: [
      { key: 'region', name: 'Valley map', to: '/valley' },
      { key: 'estate', name: 'Shared estate', to: '/valley?view=estate' },
      { key: 'library', name: 'Uma Library', to: withTownScope('/library', scope) },
      { key: 'people', name: 'People', to: withTownScope('/town?view=people', scope) },
      { key: 'calendar', name: 'Calendar', to: withTownScope('/valley?sheet=calendar', scope) },
      { key: 'work', name: 'Work calendar', to: withTownScope('/book?view=work&workCalendar=1', isTownSector(scope) ? scope : current?.id) },
      { key: 'farm-map', name: 'Farm map', to: regionalHref('farm', viewed?.id ?? current?.id) },
    ] },
    { key: 'towns', label: 'Towns', places: valley.names.map(({ id, name }) => ({ key: id, name, to: regionalHref('town', id) })) },
    ...(current ? [{ key: 'current-farm', label: current.farm, places: [
      { key: 'farm-board', name: 'Work board', to: withTownScope('/book?view=work', current.id) },
      { key: 'farm-tools', name: 'Farm tools', to: farmHref(current.id, 'tools') },
    ] }, ...places.filter(group => group.key !== 'town')] : []),
  ] : places
  return (
    <>
      {valley && <p className="mb-2 text-[13px] text-ink-soft" data-menu-location>{current ? `${current.name} · ${valley.region.turn.phase === 'morning' ? 'Morning' : 'Afternoon'}` : 'Shared night'}</p>}
      <PlaceMenu groups={valleyGroups} extra={[viewed ? { ...NEXT, to: farmHref(viewed.id, 'next') } : NEXT, GUIDES, ACCOUNT]} />
      <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-hairline px-3 py-1" data-setting="ask-end-day">
        <span className="text-[14px] font-semibold">Ask before ending the day</span>
        {/* A 44 pt target around the track, as the Notifications switch. */}
        <button type="button" role="switch" aria-checked={ask} aria-label="Ask before ending the day" onClick={() => setAskBeforeEnd(!ask)}
          className="flex h-11 w-16 shrink-0 items-center justify-center">
          <span className={`relative h-8 w-14 rounded-full transition-colors ${ask ? 'bg-accent' : 'bg-sunken'}`}>
            <span className={`absolute top-1 size-6 rounded-full bg-white shadow-2 transition-all ${ask ? 'left-7' : 'left-1'}`} />
          </span>
        </button>
      </div>
    </>
  )
}
