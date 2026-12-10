// The menu, "Every place" (uma-kit's PlaceMenu, as uma-rpg's): the farm's places by kind, locked ones marked, the field
// with its ripe tiles, then Account and the switch "Ask before ending the day", and the
// build at the foot. `?sheet=menu` on the route it opens over, so Back closes it.
import { MAP_PLACES, readyTiles, type FarmPlaceGroup, type FarmSave } from '@farm/domain'
import { PlaceMenu, type MenuGroup } from '@luismlorenzana/uma-kit/shell'
import { Sheet } from '@luismlorenzana/uma-kit/ui'
import { Link, useLocation } from 'react-router'
import { APP_BUILD_ID } from '../app/build'
import { setAskBeforeEnd, useAskBeforeEnd } from '../loop/ask'
import { lockOf, placeLink } from '../loop/farm-map'
import { useLoopSave } from '../save/game'
import { farmHref, isTownSector, regionalHref, townScope, useFarmScope, useValley, withTownScope } from '../world/town-scope'
import { placeSymbol, townSymbol, ValleyIcon, type ValleySymbol } from '../world/ValleyIcon'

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
  const activeSave = useLoopSave()
  const ask = useAskBeforeEnd()
  const { search } = useLocation()
  const valley = useValley()
  const scope = valley ? townScope(new URLSearchParams(search).get('town'), valley.current) : undefined
  const current = valley?.names.find(town => town.id === valley.current)
  const viewed = valley?.names.find(town => town.id === scope)
  const farm = useFarmScope('town-1')
  const places = loopMenuGroups(farm.farm ?? activeSave)
  const valleyGroups: MenuGroup[] = valley ? [
    { key: 'quick', label: farm.name?.farm ?? 'Valley', places: [
      { key: 'people', name: 'People', to: withTownScope('/town?view=people', scope) },
      ...(farm.town ? [
        { key: 'farm-board', name: 'Work board', to: farmHref(farm.town, 'work') },
        { key: 'next', name: 'What Next?', to: farmHref(farm.town, 'next') },
        { key: 'farm-tools', name: 'Workshop', to: farmHref(farm.town, 'tools') },
        { key: 'shop', name: 'Shop', to: farmHref(farm.town, 'shop') },
        { key: 'rings', name: 'Wedding rings', to: farmHref(farm.town, 'rings') },
      ] : []),
      { key: 'calendar', name: 'Calendar', to: withTownScope('/valley?sheet=calendar', scope) },
      { key: 'work', name: 'Work calendar', to: withTownScope('/book?view=work&workCalendar=1', isTownSector(scope) ? scope : current?.id) },
    ] },
    { key: 'valley', label: 'Maps and places', places: [
      { key: 'region', name: 'Valley map', to: '/valley' },
      { key: 'estate', name: 'Shared estate', to: '/valley?view=estate' },
      { key: 'library', name: 'Uma Library', to: withTownScope('/library', scope) },
      { key: 'farm-map', name: 'Farm map', to: regionalHref('farm', viewed?.id ?? current?.id) },
    ] },
    { key: 'towns', label: 'Towns', places: valley.names.map(({ id, name }) => ({ key: id, name, to: regionalHref('town', id) })) },
    ...(farm.town ? places.filter(group => group.key !== 'town').map(group => ({ ...group, places: group.places.map(place => ({
      ...place, to: withTownScope(place.to, farm.town),
    })) })) : []),
  ] : places
  return (
    <>
      {valley && <p className="mb-2 text-[13px] text-ink-soft" data-menu-location>{current ? `${current.name} · ${valley.region.turn.phase === 'morning' ? 'Morning' : 'Afternoon'}` : 'Shared night'}</p>}
      {valley ? <ValleyMenu groups={valleyGroups} /> : <PlaceMenu groups={valleyGroups} extra={[NEXT, GUIDES, ACCOUNT]} />}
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

const menuSymbols: Record<string, ValleySymbol> = { region: 'valley', people: 'friends', 'farm-map': 'field', 'farm-board': 'work', 'farm-tools': 'forge', guide: 'guide' }

function ValleyMenu({ groups }: { groups: readonly MenuGroup[] }) {
  const links = (places: MenuGroup['places']) => <ul className="grid grid-cols-2 gap-1">
    {places.map(place => <li key={place.key}>
      <Link to={place.to} state={{ back: true }} className="valley-menu-link text-sm font-semibold">
        <ValleyIcon symbol={isTownSector(place.key) ? townSymbol(place.key) : menuSymbols[place.key] ?? placeSymbol(place.key)} />
        <span className="flex-1">{place.name}</span>
        {place.locked && <ValleyIcon symbol="lock" size={14} />}
        {!!place.count && <span className="text-xs tabular-nums text-ink-soft">{place.count}</span>}
      </Link>
    </li>)}
  </ul>
  return <nav aria-label="Valley destinations" className="space-y-2" data-valley-menu>
    {groups.map(group => group.key === 'quick' ? <section key={group.key}>
      <h3 className="font-display py-1 text-sm font-semibold">{group.label}</h3>{links(group.places)}
    </section> : <details key={group.key} className="rounded border border-hairline px-2 pb-1">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{group.label}</summary>{links(group.places)}
    </details>)}
    {links([GUIDES, ACCOUNT])}
  </nav>
}
