import { isRegionalSave, openRegionalSave, regionalFarm, REGION_TOWNS, REGION_TOWN_ORDER, townInPlay, type RegionalTurn, type RegionTown, type StoryPack } from '@farm/domain'
import { useMemo } from 'react'
import { useLocation } from 'react-router'
import { useGame } from '../save/game'
import { currentEdition } from '../story/story'

export type TownScope = RegionTown | 'all'
export const isTownSector = (value: unknown): value is RegionTown => REGION_TOWNS.some(town => town === value)

export function useValley() {
  const region = useGame(state => state.save?.region?.edition ? state.save.region : undefined)
  const edition = currentEdition()
  return useMemo(() => {
    if (!region || !edition) return null
    const names = REGION_TOWN_ORDER.map(id => {
      const words = edition.forTown(id).world?.names
      return { id, name: words?.town ?? id, farm: words?.farm ?? words?.town ?? id }
    })
    return { region, names, current: townInPlay(region.turn),
      members: edition.roster.members.filter(member => !!region.homeTown[member.storyId]) }
  }, [region, edition])
}

export function townScope(value: string | null, current: RegionTown | null | undefined, otherwise: TownScope = 'all'): TownScope {
  return value === 'all' || isTownSector(value) ? value : current ?? otherwise
}

export function regionalHref(view: 'town' | 'farm', town?: RegionTown | null): string {
  return `/valley?view=${view}${town ? `&town=${town}` : ''}`
}

export function useFarmScope(fallback?: RegionTown) {
  const { search } = useLocation()
  const stored = useGame(state => state.save)
  const valley = useValley()
  const asked = new URLSearchParams(search).get('town')
  const town = isTownSector(asked) ? asked : valley ? valley.current ?? fallback : undefined
  const farm = useMemo(() => town && valley && stored && isRegionalSave(stored)
    ? regionalFarm(openRegionalSave(stored), town) : null, [stored, valley, town])
  const name = valley?.names.find(row => row.id === town)
  return { town, farm, name, active: !valley || !!town && valley.current === town, explicit: isTownSector(asked) }
}

export function farmHref(town: RegionTown, feature: 'fields' | 'animals' | 'forge' | 'bench' | 'tools' | 'stock' | 'rings' | 'shop' | 'rank' | 'work' | 'next') {
  const route = {
    fields: '/field', animals: '/?region=barns', forge: '/?region=work&sheet=forge', bench: '/?region=work&sheet=bench',
    tools: '/farm-work', stock: '/warehouse', rings: '/warehouse?shelf=rings', shop: '/valley?view=town&sheet=shop',
    rank: '/valley?view=farm&sheet=rank', work: '/book?view=work', next: '/valley?view=farm&sheet=next',
  }[feature]
  return withTownScope(route, town)
}

/** Carry the current screen to a new town, leaving behind details that belong to a resident, district or farm. */
export function townSwitchHref(path: string, params: URLSearchParams, town: RegionTown): string {
  const listView = (base: string, keys: readonly string[]) => {
    const next = new URLSearchParams({ town })
    for (const key of keys) {
      const value = params.get(key)
      if (value !== null) next.set(key, value)
    }
    return `${base}?${next}`
  }
  const sheet = params.get('sheet')
  if (sheet === 'shop' || sheet === 'rank' || sheet === 'next' || sheet === 'forge' || sheet === 'bench') return farmHref(town, sheet)
  if (sheet === 'requests') return withTownScope('/town?sheet=requests', town)
  if (sheet === 'kitchen' || sheet === 'restaurant') return withTownScope(`/?region=work&sheet=${sheet}`, town)
  if (sheet === 'bin') return withTownScope('/?region=work&sheet=bin', town)
  if (sheet === 'calendar' || sheet === 'events') return listView(path, ['view', 'sheet', 'eventDay', 'eventView', 'calendarDay'])
  if (path === '/library') return listView(path, ['sort', 'bookStatus'])
  if (path === '/book') return listView(path, ['view', 'workCalendar'])
  if (path === '/diary') return listView(path, [])
  if (path === '/warehouse') return farmHref(town, params.get('shelf') === 'rings' ? 'rings' : 'stock')
  if (path === '/hearts') return listView(path, ['filter'])
  if (path === '/town' && params.get('view') === 'people') return `/town?view=people&town=${town}`
  if (path === '/field') return farmHref(town, 'fields')
  if (path === '/farm-work') return farmHref(town, 'tools')
  if (path === '/' && params.has('region')) return listView(path, ['region'])
  if (path === '/' || (path === '/valley' && params.get('view') === 'farm')) return regionalHref('farm', town)
  return regionalHref('town', town)
}

export function regionalStepLabel(turn: RegionalTurn): string {
  if (turn.phase === 'morning') return 'Start afternoon'
  if (turn.phase === 'night') return 'Start next day'
  return turn.index + 1 < turn.towns.length ? 'Next town' : 'Start shared night'
}

export function afterRegionalAfternoon(turn: RegionalTurn): string {
  const town = turn.towns[turn.index + 1]
  return town ? regionalHref('town', town) : '/valley?view=estate'
}

export function withTownScope(to: string, scope?: TownScope | null): string {
  if (!scope) return to
  const fragmentAt = to.indexOf('#')
  const fragment = fragmentAt < 0 ? '' : to.slice(fragmentAt)
  const route = fragmentAt < 0 ? to : to.slice(0, fragmentAt)
  const queryAt = route.indexOf('?')
  const path = queryAt < 0 ? route : route.slice(0, queryAt)
  const next = new URLSearchParams(queryAt < 0 ? '' : route.slice(queryAt + 1))
  next.set('town', scope)
  return `${path}?${next}${fragment}`
}

export function storyInTown(pack: StoryPack, town: TownScope | null | undefined): StoryPack {
  const local = isTownSector(town) ? currentEdition()?.forTown(town) : undefined
  return local ? { ...pack, town: local.town, world: local.world, opening: local.opening } : pack
}

export function TownPicker({ names, value, pick, label = 'Town', all = 'All towns', farms = false, className = '' }: {
  names: NonNullable<ReturnType<typeof useValley>>['names']; value: TownScope; pick(scope: TownScope): void
  label?: string; all?: string | false; farms?: boolean; className?: string
}) {
  return <select aria-label={label} value={value} data-town-picker className={`min-h-11 min-w-0 max-w-full rounded-md border border-hairline-strong bg-panel px-2 text-[13px] font-semibold ${className}`}
    onChange={event => {
      const next = event.target.value
      if (isTownSector(next) || (all !== false && next === 'all')) pick(next)
    }}>
    {all !== false && <option value="all">{all}</option>}
    {names.map(({ id, name, farm }) => <option key={id} value={id}>{farms ? farm : name}</option>)}
  </select>
}
