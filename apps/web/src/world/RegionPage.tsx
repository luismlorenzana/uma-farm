import {
  chop, configuredDuos, dateOf, dateSchedule, encodeRegionalSave, estateVisitBlock, estateVisitOf, ESTATE_WINGS, finishRegionalPlayPhase, fish, forage, goodCount, HARBOUR_INN, harvestTile, houseRegionalSpouse, NO_BIRTHDAYS,
  launchCast, LAUNCH_CAST, newLove, newRosterUma, newSave, noPack, openRegionalSave, parseRegionalTurn, parseSave, payBuild,
  plantTile, playRegionalFarmAction, professionCounter, professionShift, professionWorker, REGION_TOWNS, REGION_TOWN_ORDER, regionalActionsLeft, regionalFarm, regionalPhaseKey, regionalStaff,
  SEASON_NAMES, seedId, spendEstateVisit, startRegionalPlay, tillTile, townInPlay, upgradeRoster, visitBeats, waterTile, withLaunchProfessions,
  regionalActorActive, regionalPresence, stayAtEstate, farmRankOf, placeBuilt, benchOpen, townLocation, type EstateWing, type FarmSave, type RegionalPlay, type RegionTown, type SaveV9, type Visit,
} from '@farm/domain'
import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ESTATE_PAINTING } from './estate-painting'
import { VALLEY_PAINTING } from './valley-painting'
import { FARM_REGIONS, REGIONS, regionUrl, type FarmRegion } from './farm-regions'
import { FARM_PAINTINGS } from './farm-paintings'
import { PaintedPanorama } from './PaintedPanorama'
import { farmPresence } from './farm-presence'
import { WorldPlate } from './WorldPlate'
import RegionalOfficeServices from './RegionalOfficeServices'
import { isRoom } from './room-specs'
import { masterReady, useMaster } from '../master/master'
import { talentsFor, useTalents } from '../loop/talents'
import { currentEdition, specialDays, useStory } from '../story/story'
import { namer } from '../story/people'
import { farmHref, regionalStepLabel, withTownScope } from './town-scope'
import { byRelationship } from '../loop/relationship-order'
import { LazyAvatar } from '../dialogue/Avatar'
import { RelationshipBadge, relationshipLabel, UmaIdentity, UmaPicker } from '../dialogue/UmaIdentity'
import { serviceOf } from '../town/services'
import { officeSymbol, townSymbol, ValleyIcon } from './ValleyIcon'
import { DISTRICTS, TownDistrictMap, TownPanorama, type BuildingEntrance } from './TownPanorama'
import { formerJobDistrict, officeDistrict, TOWN_BUILDINGS, TOWN_BUILDING_IDS } from './town-buildings'
import './region-page.css'

const PREVIEW_SLOT = 'farm.region-development.v1'
const VisitScene = lazy(() => import('../loop/NightVisits').then(module => ({ default: module.NewVisitScene })))
const PREVIEW_TOWN_NAMES: Record<RegionTown, string> = {
  'town-1': 'Original Town', 'town-2': 'River Town', 'town-3': 'Orchard Town',
  'town-4': 'Woodland Town', 'town-5': 'Ridge Town',
}
const VISIT_KINDS = ['birthday', 'anniversary', 'pajamas'] as const
const FIXTURE_NAMES: Record<string, string> = { '9900001': 'Aster', '9900002': 'Brin' }
const PREVIEW_PACK = withLaunchProfessions(launchCast(noPack(), LAUNCH_CAST))
const PROFESSIONS = PREVIEW_PACK.town?.professions ?? []
const PLACEMENTS = REGION_TOWNS.flatMap((town, sector) => PROFESSIONS.slice(0, 5).flatMap(({ id }, job) =>
  [0, 1].map(partner => ({
    actor: sector < 2 && job === 0 && partner === 0 ? String(9900001 + sector) : String(9930001 + sector * 50 + job * 2 + partner),
    town, profession: id, class: String(job * 2 + partner),
  })),
))
const STAFF = regionalStaff(PREVIEW_PACK, PLACEMENTS)
export const previewHomeTowns = STAFF.homeTown
const PREVIEW_STORY = Object.fromEntries(REGION_TOWNS.map(town => [town, {
  ...launchCast(noPack(), PLACEMENTS.filter(row => row.town === town).map(row => row.actor)), town: STAFF.town[town],
}]))
const previewStory = (town: RegionTown) => PREVIEW_STORY[town]!
const previewName = (id: string) => FIXTURE_NAMES[id] ?? 'Resident ' + (Number(id) - 9930000)

function freshPreview(): RegionalPlay {
  const seed = newSave('region-playtest', '2026-12-02T12:00:00Z')
  const ids = Object.keys(FIXTURE_NAMES)
  const save: FarmSave = {
    ...seed, farmer: { name: 'Robin' }, calendar: { day: 2 },
    roster: Object.fromEntries(ids.map(id => [id, {
      ...newRosterUma(1), farmhand: 1, tasks: [{ kind: 'forage' as const, area: 'woods' as const }],
    }])),
    love: Object.fromEntries(ids.map(id => [id, { ...newLove(), stage: 'spouse', wed: 1 }])),
  }
  const world = startRegionalPlay(upgradeRoster(save), STAFF.homeTown)
  return ids.reduce((state, id, i) => houseRegionalSpouse(state, id, { wing: ESTATE_WINGS[i]!, room: 1 }), world)
}

function readPreview(): RegionalPlay {
  const raw = localStorage.getItem(PREVIEW_SLOT)
  if (!raw) return freshPreview()
  const stored = JSON.parse(raw) as SaveV9 | RegionalPlay
  if ('version' in stored) return openRegionalSave(parseSave(stored) as SaveV9)
  const data = stored
  const turn = parseRegionalTurn(data.turn)
  const save = upgradeRoster(parseSave(data.save))
  if (turn.day !== save.calendar.day || REGION_TOWNS.some(town => !data.farms?.[town])) throw new Error('The preview day could not be restored.')
  return { ...data, turn, save, homeTown: STAFF.homeTown }
}

type FarmAction = (farm: FarmSave) => FarmSave

function FarmDetails({ farm, section, disabled, act, path }: {
  farm: FarmSave; section: FarmRegion; disabled: boolean; act(rule: FarmAction): void; path: string
}) {
  const [plotTile, setPlotTile] = useState<number | null>(null)
  const tiles = farm.fields.plots[0]!.tiles
  const chosen = plotTile ?? Math.max(0, tiles.findIndex(tile => tile.ground === 'clear' || tile.ground === 'tilled'))
  const tile = tiles[chosen]!
  const canWork = (label: string, handler: FarmAction, locked = false) =>
    <button className="region-control" disabled={disabled || locked} type="button" onClick={() => act(handler)}>{label}</button>
  if (section === 'farm') return <>
    <p>{goodCount(farm.items, seedId('carrot'))} carrot seeds · {goodCount(farm.items, 'carrot')} carrots in stock</p>
    <div className="region-field" aria-label="Field plot">
      {tiles.map((spot, index) => <button type="button" key={index} aria-pressed={chosen === index}
        data-tile={index} data-ground={spot.ground} data-crop={spot.crop ?? undefined}
        aria-label={`Tile ${index + 1}, ${spot.crop ?? spot.ground}`} onClick={() => setPlotTile(index)}>
        {spot.crop ? spot.ready ? '🥕' : spot.watered ? '💧' : '🌱' : spot.ground === 'clear' ? '·' : spot.ground === 'tilled' ? '≋' : '✦'}
      </button>)}
    </div>
    <div className="region-controls">
      {canWork('Till', save => tillTile(save, chosen), tile.ground !== 'clear')}
      {canWork('Plant carrot', save => plantTile(save, chosen, seedId('carrot')), tile.ground !== 'tilled' || !!tile.crop)}
      {canWork('Water', save => waterTile(save, chosen), !tile.crop || !!tile.watered || !!tile.ready)}
      {canWork('Harvest', save => harvestTile(save, chosen).save, !tile.ready)}
    </div>
  </>
  if (section === 'forest') return <div className="region-controls">
    {canWork('Forage in the woods', save => forage(save, 'woods').save)}
    {canWork('Chop wood', save => chop(save, 'woods').save)}
  </div>
  if (section === 'pond') return <div className="region-controls">{canWork('Fish at the pond', save => fish(save, 'pond').save)}</div>
  if (section === 'barns') return <p>{farm.ranch.animals.length} animals · {farm.ranch.silo} feed</p>
  if (section === 'living') return <Link className="region-control" to={path + "?view=estate"}>Open shared estate</Link>
  return <>
    <p>{farm.farm.builds.length ? 'Construction due next morning' : 'Workshops and construction'}</p>
    {canWork('Order the Mill', save => payBuild(save, 'mill'), !!farm.buildings.mill || farm.farm.builds.includes('mill'))}
  </>
}

export default function RegionPage({ account, entry }: { account?: { save: SaveV9; commit(save: SaveV9): Promise<void> }; entry?: 'town' } = {}) {
  const edition = account?.save.region.edition ? currentEdition() : null
  const currentStory = useStory()
  const master = useMaster()
  const sharedStory = edition && currentStory ? currentStory : PREVIEW_PACK
  const storyFor = edition?.forTown ?? previewStory
  const birthdays = edition ? specialDays()?.birthdays : undefined
  const path = edition ? '/valley' : account ? '/region/account' : '/region'
  const saving = useRef(false)
  const [pending, setPending] = useState(false)
  const [initial] = useState(() => {
    try { return { value: account ? openRegionalSave(account.save) : readPreview(), error: '' } }
    catch { return { value: freshPreview(), error: 'The previous preview couldn’t be restored.' } }
  })
  const [preview, setPreview] = useState(initial.value)
  const stored = account?.save
  const state = useMemo(() => stored ? openRegionalSave(stored) : preview, [stored, preview])
  const [selectedActor, setSelectedActor] = useState<string | null>(null)
  const [scene, setScene] = useState<{ visit: Visit; slot: number; line: number } | null>(null)
  const latest = useRef(initial.value)
  const [message, setMessage] = useState(initial.error)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const locationTown = params.get('town')
  const phaseTown = townInPlay(state.turn)
  const town = REGION_TOWNS.find(id => id === locationTown) ?? phaseTown ?? 'town-1'
  const mode = params.get('view') ?? entry
  const district = DISTRICTS.find(entry => entry.id === params.get('district'))
  const story = storyFor(town)
  const names = edition ? namer(master.status === 'ready' ? master.view : null, sharedStory) : previewName
  const nameTown = (id: RegionTown) => (edition ? storyFor(id).world?.names?.town : undefined) ?? PREVIEW_TOWN_NAMES[id]
  const farmName = (id: RegionTown) => (edition ? storyFor(id).world?.names?.farm : undefined) ?? `${nameTown(id)} farm`
  const jobs = story.town?.professions ?? []
  const offices = district ? jobs.filter(job => officeDistrict(job) === district.id) : []
  const office = district && jobs.find(job => job.id === params.get('office') &&
    (officeDistrict(job) === district.id || formerJobDistrict(job) === district.id))
  const officePlace = office ? professionCounter(office) : undefined
  const provider = office ? professionWorker(story, state.save, state.turn.day, office.id) : null
  const officeFarm = office ? regionalFarm(state, town) : null
  const onShift = officeFarm && provider && town === phaseTown && state.turn.phase !== 'night'
    && regionalActorActive(state, provider) && dateSchedule(officeFarm, story, provider)[state.turn.phase].activity === 'town' ? provider : null
  const townPresence = useMemo(() => edition && mode === 'town' && state.turn.phase !== 'night' ? [...regionalPresence(state, storyFor)]
    .filter(([id, at]) => at.town === town && regionalActorActive(state, id)) : [], [edition, mode, state, storyFor, town])
  const compare = byRelationship(state.save)
  const peopleAt = (place: string) => townPresence.filter(([, at]) => at.place === place)
    .sort(([a, at], [b, other]) => Number(other.by === 'job') - Number(at.by === 'job') || compare(a, b)).map(([id]) => id)
  const present = edition && office
    ? peopleAt(officePlace!)
    : onShift ? [onShift] : []
  const section = REGIONS.find(id => id === params.get('area'))
  const wing = ESTATE_WINGS.find(id => id === params.get('wing'))
  const date = dateOf(state.turn.day, state.save.calendar)
  const left = regionalActionsLeft(state.turn)
  const phase = regionalPhaseKey(state.turn)
  const farm = mode === 'farm' ? regionalFarm(state, town) : null
  const tonight = !!edition && mode === 'estate' && state.turn.phase === 'night' && !wing && !params.has('rooms')
  const spouse = params.get('spouse')
  const focused = district || section || wing || tonight
  const { of: talentOf } = useTalents()
  const crew = edition && farm && phaseTown === town ? [...farmPresence(farm, story, talentOf).actors.values()] : []
  const crewHere = crew.filter(person => person.region !== 'living')
  const listedCrew = crewHere.length ? crewHere : Object.entries(farm?.roster ?? {}).flatMap(([id, uma]) =>
    uma.farmhand !== undefined ? [{ id, detail: 'Assigned here' }] : [])
  const people = (mode === 'farm' ? listedCrew : town === phaseTown && townPresence.length
    ? townPresence.map(([id, at]) => ({ id, detail: townLocation(story, at.place)?.name }))
    : Object.entries(state.homeTown).flatMap(([id, home]) => home === town && regionalActorActive(state, id) ? [{ id, detail: 'Resident' }] : []))
    .sort((a, b) => compare(a.id, b.id))
  async function change(rule: (current: RegionalPlay) => RegionalPlay | Promise<RegionalPlay>): Promise<boolean> {
    if (saving.current) return false
    saving.current = true
    setPending(true)
    try {
      const next = await rule(account ? state : latest.current)
      const packed = encodeRegionalSave(next)
      if (account) await account.commit(packed)
      else {
        localStorage.setItem(PREVIEW_SLOT, JSON.stringify(packed))
        latest.current = next
        setPreview(next)
      }
      setMessage('')
      return true
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The action couldn’t be completed.')
      return false
    } finally {
      saving.current = false
      setPending(false)
    }
  }
  const townLink = (id: RegionTown, kind: 'town' | 'farm' = 'town') => path + '?view=' + kind + '&town=' + id
  const districtLink = district ? townLink(town) + '&district=' + district.id : townLink(town)
  const officeLink = (id: string) => districtLink + '&office=' + encodeURIComponent(id)
  const buildingEntrances = district ? TOWN_BUILDING_IDS.filter(id => TOWN_BUILDINGS[id].district === district.id).map<BuildingEntrance>(id => {
    const counter = offices.find(job => professionCounter(job) === id)
    return {
      id, label: TOWN_BUILDINGS[id].label,
      to: counter ? officeLink(counter.id) : withTownScope('/town?at=' + id + '&fromDistrict=' + district.id, town),
      residents: peopleAt(id),
    }
  }) : []
  const townName = nameTown(town)
  const phaseLabel = state.turn.phase === 'night' ? 'Shared night' : nameTown(phaseTown!) + ' · ' + (state.turn.phase === 'morning' ? 'Morning' : 'Afternoon')
  const nextLabel = regionalStepLabel(state.turn)
  const advance = () => change(async current => {
    const talents = edition && current.turn.phase !== 'afternoon' ? talentsFor(await masterReady()) : undefined
    return finishRegionalPlayPhase(current, phase, storyFor, talents)
  })
  const sceneLines = scene ? visitBeats(sharedStory, scene.visit).flatMap(beat => beat.steps.flatMap(step =>
    'say' in step ? [step.line] : 'narrate' in step ? [step.narrate] : [])) : []
  const duos = configuredDuos(state.save, sharedStory)
  const plan = (id: string, kind: Visit['kind'], partner?: string) => estateVisitOf(state, id, sharedStory, kind, birthdays, partner)
  const plans = (id: string) => {
    const solo = VISIT_KINDS.flatMap(kind => plan(id, kind) ?? [])
    const pairs = duos.filter(pair => pair[0] === id || pair[1] === id)
    return [...solo, ...pairs.flatMap(pair => {
      const partner = pair[0] === id ? pair[1] : pair[0]
      return VISIT_KINDS.flatMap(kind => plan(id, kind, partner) ?? [])
    })]
  }
  const startVisit = (visit: Visit) => {
    const current = account ? state : latest.current
    setMessage('')
    setScene({ visit, slot: current.visitors.length, line: 0 })
  }
  return <main className="region-page" data-regional-playtest data-regional-shell={edition ? true : undefined}>
    {!edition && <header className="region-top">
      <Link className="region-control" to={path}>Region map</Link>
      <div className="region-status">
        <strong data-region-date>{SEASON_NAMES[date.season]} {date.day} · Year {date.year}</strong>
        <span data-region-phase>{phaseLabel} · {left} actions</span>
      </div>
      <button type="button" className="region-control region-next" disabled={!!scene || pending} onClick={() => void advance()}>{nextLabel}</button>
    </header>}
    <div className="region-content">
      {edition && mode && <nav className="region-map-tools" aria-label="Map controls" data-farm-sector={farm ? town : undefined}>
        <Link className="region-control" to={path} aria-label="Valley map"><ValleyIcon symbol="valley" /></Link>
        {farm ? <Link className="region-map-title" to={farmHref(town, 'rank')} state={{ back: true }} aria-label={`${farmName(town)} Farm Rank ${farmRankOf(farm.farm.points)}`}>
          <ValleyIcon symbol={townSymbol(town)} /> <span><strong>{farmName(town)}</strong>
            <small>Rank {farmRankOf(farm.farm.points)} <span title={`${farm.fields.plots.length} plots`}><ValleyIcon symbol="field" size={12} /> {farm.fields.plots.length}</span>
              <span title={`${farm.ranch.animals.length} animals`}><ValleyIcon symbol="animal" size={12} /> {farm.ranch.animals.length}</span></small></span>
        </Link> : <strong className="region-map-title">{mode === 'estate' ? 'Shared estate' : townName}</strong>}
        <div className="region-map-actions">
          {farm && <>
            <Link className="region-control gap-1" to={farmHref(town, 'work')} state={{ back: true }}><ValleyIcon symbol="work" /> Work</Link>
            <Link className="region-control gap-1" to={farmHref(town, 'stock')} state={{ back: true }} aria-label="Warehouse"><ValleyIcon symbol="crate" /> Stock</Link>
          </>}
          {mode === 'town' && <Link className="region-control gap-1" to={farmHref(town, 'shop')} state={{ back: true }}><ValleyIcon symbol={officeSymbol('grocer')} /> Shop</Link>}
          {farm && <Link className="region-control gap-1" to={farmHref(town, 'next')} state={{ back: true }} aria-label="What Next?">
            <ValleyIcon symbol="next" /> Goals
          </Link>}
          {mode === 'town' && <Link className="region-control gap-1" to={withTownScope('/town?view=people', town)} state={{ back: true }}>
            <ValleyIcon symbol="friends" /> People
          </Link>}
          {mode === 'estate' && state.turn.phase === 'night' && !tonight && <>
            <span className="region-visit-count">{state.visitors.length} visits tonight</span>
            {left === 0 && state.visitors.length > 0 && <button type="button" className="region-control" disabled={state.stay || pending}
              onClick={() => void change(stayAtEstate)}>{state.stay ? 'Staying tonight' : 'Stay after the last visit'}</button>}
          </>}
          {mode === 'estate' && state.turn.phase === 'night' && <Link className="region-control" to={path + '?view=estate' + (tonight ? '&rooms=1' : '')}>{tonight ? 'Rooms' : 'Tonight'}</Link>}
        </div>
      </nav>}
      <div className="region-map-body" data-destination={edition && focused ? true : undefined}
        data-painted-district={edition && district && !office ? true : undefined}
        data-estate-split={edition && (tonight || !!wing) || undefined}>
      {office && officePlace ? <div className="region-office-stage" data-office-room={office.id} data-office-place={officePlace}>
        <WorldPlate save={officeFarm!} place={officePlace} room={isRoom(officePlace) ? officePlace : 'estate-office'}
          cast={present.map(id => ({ id, name: names(id), outfit: 'spring' }))} open={id => {
            if (edition) navigate(withTownScope(`/town?view=people&uma=${id}&at=${officePlace}`, town), { state: { back: true } })
            else setSelectedActor(id)
          }} />
      </div> : mode === 'town' ? (edition && district
        ? <TownDistrictMap town={town} district={district.id} name={`${townName} · ${district.name}`} buildings={buildingEntrances} nameOf={names} />
        : <TownPanorama town={town} name={townName} href={townLink(town)} />)
        : mode === 'farm' ? <PaintedPanorama kind="farm" town={town} name={farmName(town)} selected={section} painting={FARM_PAINTINGS[town]}
          entrances={REGIONS.map(id => ({
            id, footprint: FARM_PAINTINGS[town].entrances[id],
            label: id === 'living' ? 'Estate gate' : id === 'work' ? 'Workshops' : FARM_REGIONS[id].label,
            to: edition && id === 'living' ? path + '?view=estate'
              : edition && id !== 'work' ? withTownScope(regionUrl(id), town)
                : townLink(town, 'farm') + '&area=' + id,
          }))} />
        : mode === 'estate' ? <PaintedPanorama kind="estate" name="Shared estate" painting={ESTATE_PAINTING} selected={wing}
          entrances={ESTATE_WINGS.map((id, index) => ({ id, label: 'Wing ' + (index + 1), footprint: ESTATE_PAINTING.wings[id],
            to: path + '?view=estate&wing=' + id }))} />
        : <PaintedPanorama kind="valley" name="Valley map" painting={VALLEY_PAINTING} selected={phaseTown ?? 'estate'}
          entrances={[
            ...REGION_TOWN_ORDER.flatMap(id => {
              const number = REGION_TOWNS.indexOf(id) + 1
              const landmarks = VALLEY_PAINTING.sectors[id]
              return [
                { id, label: nameTown(id), to: townLink(id), footprint: landmarks.town },
                { id: 'farm-' + number, label: edition ? farmName(id) : 'Farm ' + number, to: townLink(id, 'farm'), footprint: landmarks.farm },
              ]
            }),
            { id: 'estate', label: 'Shared estate', to: path + '?view=estate', footprint: VALLEY_PAINTING.estate },
          ]} />}
      {focused && <aside className="region-detail" data-tonight-panel={tonight || undefined} aria-label={tonight ? 'Night visits' : 'Selected destination'}>
        {!tonight && <Link className="region-control region-close" to={office && district ? districtLink
          : district ? townLink(town) : section ? townLink(town, 'farm') : path + '?view=estate&rooms=1'}>{district && !office ? 'Town map' : 'Close'}</Link>}
        {district && <>
          <h2>{office?.name ?? district.name}</h2>
          <p>{townName}</p>
          {office && <div data-region-staff={onShift ?? ''}>
            <p>{onShift ? names(onShift) + ' is on duty' : serviceOf(office.id) ? 'Service information' : 'Meeting place'}</p>
            {edition && office.id === 'innkeeper' && <Link className="region-control" data-region-inn-directory
              to={withTownScope(`/town?at=${HARBOUR_INN}&sheet=inn`, town)} state={{ back: true }}>Resident directory ›</Link>}
            {selectedActor && present.includes(selectedActor) && <Link to={'/town?view=people&talk=' + selectedActor}>Talk with {names(selectedActor)}</Link>}
            <ul className="region-offices" aria-label="Office schedule">{office.partners.filter((id): id is string => id !== null && regionalActorActive(state, id)).map(id => {
              const shift = professionShift(story, id, state.turn.day)
              return <li key={id}><UmaIdentity save={state.save} id={id} name={names(id)} detail={shift === 'town' ? 'Town shift' : shift === 'farm' ? 'Farm day' : 'Day off'} /></li>
            })}</ul>
          </div>}
          {office && officeFarm && <RegionalOfficeServices key={town + office.id} office={office.id} save={officeFarm} pack={story}
            town={edition ? town : undefined} active={phaseTown === town} busy={pending} left={left}
            inn={edition && office.id === 'innkeeper' ? { town, homeTown: state.homeTown, estate: state.estate } : undefined}
            change={rule => change(current => playRegionalFarmAction(current, phase, town, rule))} />}
          {office && edition && <ul className="region-offices" aria-label="Other counters in this building">
            {offices.filter(job => job.id !== office.id && professionCounter(job) === officePlace).map(job => <li key={job.id}>
              <Link className="region-office-link gap-2" data-region-office={job.id} to={officeLink(job.id)}><ValleyIcon symbol={officeSymbol(job.id)} />{job.name}</Link>
            </li>)}
          </ul>}
          {office && edition && !!present.length && <details className="region-night-locked">
            <summary>Here now · {present.length}</summary>
            <ul className="region-offices">{present.map(id => <li key={id}>
              <Link className="region-office-link" to={withTownScope(`/town?view=people&uma=${id}&at=${officePlace}`, town)} state={{ back: true }}>
                <UmaIdentity save={state.save} id={id} name={names(id)} />
              </Link>
            </li>)}</ul>
          </details>}
          {!office && <ul className="region-offices">{offices.map(job => <li key={job.id}>
            <Link className="region-office-link gap-2" data-region-office={job.id} to={officeLink(job.id)}><ValleyIcon symbol={officeSymbol(job.id)} /> <span>{job.name}<small className="block text-ink-soft">{serviceOf(job.id)?.title ?? 'Meeting place'}</small></span></Link>
          </li>)}{edition && buildingEntrances.filter(building => !offices.some(job => professionCounter(job) === building.id)).map(building => <li key={building.id}>
            <Link className="region-office-link" to={building.to} state={{ back: true }}>{building.label}</Link>
          </li>)}</ul>}
        </>}
        {section && farm && <>
          <h2>{FARM_REGIONS[section].label}</h2>
          <p>{farmName(town)}{phaseTown !== town && ' · Daytime pass closed'}{farm.today.crew && ' · Morning crew finished'}</p>
          {edition ? <>
            {section === 'farm' && <p>{farm.fields.plots.length} open plots</p>}
            {section === 'barns' && <p>{['coop', 'barn'].map(id => `${id === 'coop' ? 'Coop' : 'Barn'} ${placeBuilt(farm, id as 'coop' | 'barn') ? 'built' : 'unbuilt'}`).join(' · ')} · {farm.ranch.animals.length} animals</p>}
            {section === 'work' && <><p>Forge {placeBuilt(farm, 'forge') ? 'open' : 'opens at Rank 3'} · Ring Bench {benchOpen(farm) ? 'open' : 'locked'}</p>
              <p>{farm.farm.builds.length} projects ordered · {farm.forge?.rack?.length ?? 0} tool copies</p>
              <div className="region-controls">
                <Link className="region-control" to={farmHref(town, 'stock')} state={{ back: true }}>Warehouse</Link>
                <Link className="region-control" to={farmHref(town, 'forge')} state={{ back: true }}>Forge</Link>
                <Link className="region-control" to={farmHref(town, 'bench')} state={{ back: true }}>Ring Bench</Link>
                <Link className="region-control" to={withTownScope(regionUrl('work'), town)} state={{ back: true }}>Stations &amp; construction</Link>
              </div>
            </>}
            {phaseTown !== town && <p>Manual work opens during this farm’s daytime pass.</p>}
            <Link className="region-control" to={farmHref(town, 'work')}>Plan work</Link>
          </> : <FarmDetails key={town + section} farm={farm} section={section} path={path} disabled={phaseTown !== town || left === 0 || pending}
            act={rule => change(current => playRegionalFarmAction(current, phase, town, rule))} />}
        </>}
        {tonight && <TonightList key={spouse ?? 'all'} state={state} left={left} name={names} plan={plan} visit={startVisit} focus={spouse}
          pairs={duos} block={(id, partner) => estateVisitBlock(state, id, sharedStory, birthdays ?? NO_BIRTHDAYS, partner)} />}
        {wing && <Wing state={state} wing={wing} name={names} plans={plans} visit={startVisit}
          assign={(id, room) => change(current => houseRegionalSpouse(current, id, { wing, room }))} />}
      </aside>}
      {scene && edition && <Suspense fallback={<p>Opening visit…</p>}><VisitScene save={state.save} pack={sharedStory} visit={scene.visit}
        nameOf={names} busy={pending} error={message} canStay={left === 1} onClose={() => setScene(null)} onDone={async (visit, stay) => {
          if (await change(current => {
            const completed = spendEstateVisit(current, phase, visit, scene.slot, sharedStory, birthdays)
            return stay ? stayAtEstate(completed) : completed
          })) setScene(null)
        }} /></Suspense>}
      {scene && !edition && <div className="region-visit-overlay" role="dialog" aria-modal="true" aria-label="Night visit">
        <div className="region-visit-dialog">
          <h2>{FIXTURE_NAMES[scene.visit.who[0]] ?? 'Night visit'}</h2>
          <p aria-live="polite">{sceneLines[scene.line]}</p>
          <div className="region-controls">
            <button type="button" className="region-control" onClick={() => setScene(null)}>Leave</button>
            {scene.line + 1 < sceneLines.length
              ? <button type="button" className="region-control region-next" onClick={() => setScene({ ...scene, line: scene.line + 1 })}>Continue</button>
              : <button type="button" className="region-control region-next" disabled={pending} onClick={async () => {
                if (await change(current => spendEstateVisit(current, phase, scene.visit, scene.slot))) setScene(null)
              }}>Goodnight</button>}
          </div>
        </div>
      </div>}
      {message && <p className="region-message" role="status">{message}</p>}
      </div>
      {edition && !focused && people.length > 0 && (mode === 'town' || farm) && <nav className="region-people"
        aria-label={farm ? crewHere.length ? 'Farmhands here' : 'Assigned farmhands' : town === phaseTown && townPresence.length ? 'People here' : 'Town residents'}>
        {people.map(({ id, detail }) => <Link key={id} to={withTownScope(`/town?view=people&uma=${id}`, town)} state={{ back: true }}
          aria-label={`${names(id)} · ${relationshipLabel(state.save, id)}${detail ? ` · ${detail}` : ''}`}
          title={names(id)} data-map-person={id}>
          <LazyAvatar id={id} size={30} name={names(id)} />
          <RelationshipBadge save={state.save} id={id} compact />
        </Link>)}
      </nav>}
    </div>
    {!edition && <footer className="region-foot">
      <span>{account ? 'Development account' : 'Local playtest'}</span>
      {mode === 'town' && <Link to={townLink(town, 'farm')}>To farm ›</Link>}
      {mode === 'farm' && <Link to={townLink(town)}>To town ›</Link>}
      {state.turn.phase === 'night' && mode !== 'estate' && <Link to={path + "?view=estate"}>Night visits ›</Link>}
      {mode === 'estate' && <span>{state.visitors.length} visits tonight</span>}
      {mode === 'estate' && state.turn.phase === 'night' && left === 0 && <button type="button" className="region-control"
        disabled={state.stay || pending} onClick={() => void change(stayAtEstate)}>{state.stay ? 'Staying tonight' : 'Stay after the last visit'}</button>}
    </footer>}
  </main>
}

function TonightList({ state, left, name, plan, visit, pairs, block, focus }: {
  state: RegionalPlay; left: number; name(id: string): string; plan(id: string, kind: Visit['kind'], partner?: string): Visit | null; visit(visit: Visit): void
  pairs: readonly [string, string][]; block(id: string, partner?: string): string | null; focus: string | null
}) {
  const [duo, setDuo] = useState(false)
  const [query, setQuery] = useState('')
  const residents = Object.keys(state.save.love).filter(id => state.save.love[id]?.stage === 'spouse' && regionalActorActive(state, id)).sort(byRelationship(state.save))
  const spouse = focus && residents.includes(focus) ? focus : null
  const label = (plan: Visit) => plan.kind === 'birthday' ? 'Birthday' : plan.kind === 'anniversary' ? 'Anniversary' : 'Visit'
  const needle = query.trim().toLocaleLowerCase()
  const matches = (id: string) => name(id).toLocaleLowerCase().includes(needle)
  const roster = new Set(residents)
  const scopedPairs = pairs.filter(pair => spouse ? pair.includes(spouse) : pair.some(id => roster.has(id)))
  const isDuo = duo && scopedPairs.length > 0
  const candidates: { id: string; partner?: string }[] = isDuo
    ? scopedPairs.map(([a, b]) => a === spouse || (!spouse && roster.has(a)) ? { id: a, partner: b } : { id: b, partner: a })
      .sort((a, b) => byRelationship(state.save)(a.id, b.id))
    : (spouse ? [spouse] : residents).map(id => ({ id }))
  const rows = left ? candidates.filter(({ id, partner }) => matches(id) || (!!partner && matches(partner))).map(({ id, partner }) => {
    // Only occasion visits change with the order of a duo's two spouses.
    const available = VISIT_KINDS.flatMap(kind => [
      plan(id, kind, partner), ...(partner && kind !== 'pajamas' ? [plan(partner, kind, id)] : []),
    ].filter((offer): offer is Visit => offer !== null))
    return { id, partner, available }
  }).sort((a, b) => Number(b.available.some(visit => visit.kind !== 'pajamas')) - Number(a.available.some(visit => visit.kind !== 'pajamas'))) : []
  const available = rows.filter(row => row.available.length)
  const unavailable = rows.filter(row => !row.available.length)
  return <section className="region-tonight" aria-label="Tonight">
    <header className="region-tonight-head">
      <div className="flex items-center justify-between gap-2">
        <h2 className="valley-title"><ValleyIcon symbol="moon" /> Tonight</h2>
        <span className="text-xs text-ink-soft tabular-nums">{left} visits left</span>
      </div>
      {left > 0 && <div className="flex flex-wrap items-center justify-between gap-2">
        {scopedPairs.length > 0 && <div className="region-visit-tabs" role="group" aria-label="Visit type">
          <button type="button" aria-pressed={!isDuo} onClick={() => { setDuo(false); setQuery('') }}>Solo</button>
          <button type="button" aria-pressed={isDuo} onClick={() => { setDuo(true); setQuery('') }}>Duo</button>
        </div>}
        {spouse && <Link className="region-control ml-auto" to="/valley?view=estate" replace>All spouses</Link>}
      </div>}
      {left > 0 && !spouse && candidates.length > 8 && <input type="search" value={query} onChange={event => setQuery(event.currentTarget.value)}
        className="region-night-search" placeholder="Find a spouse" aria-label="Find a spouse" />}
    </header>
    <div className="region-visit-list">
      {state.stay && <p>Staying until morning.</p>}
      {left === 0 && !state.stay && <p>Your visits are complete for tonight.</p>}
      {left > 0 && !residents.length && <p>Spouses with an estate room can visit here.</p>}
      {left > 0 && residents.length > 0 && !available.length && <p>{needle && !rows.length ? 'No matching spouses.' : isDuo ? 'No duos available tonight.' : 'No visits available tonight.'}</p>}
      <ul>{available.map(({ id, partner, available: offers }) => {
        const [first, ...more] = offers
        if (!first) return null
        return <li key={id + ':' + (partner ?? '')}>
          <div className="region-night-row">
            <span className="min-w-0">
              <UmaIdentity save={state.save} id={id} name={name(id)} />
              {partner && <UmaIdentity save={state.save} id={partner} name={name(partner)} />}
            </span>
            <button className="region-control" type="button" onClick={() => visit(first)} aria-label={`${label(first)} · ${first.who.map(name).join(' & ')}`}>
              {label(first)}
            </button>
          </div>
          {more.length > 0 && <div className="region-night-extras">{more.map(plan => <button className="region-control" type="button"
            key={plan.kind + plan.who.join(':')} onClick={() => visit(plan)} aria-label={`${label(plan)} · ${plan.who.map(name).join(' & ')}`}>
            {label(plan)}
          </button>)}</div>}
        </li>
      })}</ul>
      {unavailable.length > 0 && <details className="region-night-locked" open={spouse ? true : undefined}>
        <summary>{unavailable.length} unavailable</summary>
        <ul>{unavailable.map(({ id, partner }) => <li key={id + ':' + (partner ?? '')}>
          <UmaIdentity save={state.save} id={id} name={name(id)} />
          {partner && <UmaIdentity save={state.save} id={partner} name={name(partner)} />}
          <p>{block(id, partner) ?? 'No visit available tonight.'}</p>
        </li>)}</ul>
      </details>}
    </div>
  </section>
}

function Wing({ state, wing, visit, assign, name, plans }: {
  state: RegionalPlay; wing: EstateWing; visit(plan: Visit): void; assign(id: string, room: number): void
  name(id: string): string; plans(id: string): Visit[]
}) {
  const residents = Object.entries(state.estate.residents).filter(([, room]) => room.wing === wing)
  const [selected, select] = useState('')
  const open = Array.from({ length: state.estate.capacity[wing] }, (_, index) => index + 1)
    .find(room => !residents.some(([, occupied]) => occupied.room === room))
  return <>
    <h2>Wing {ESTATE_WINGS.indexOf(wing) + 1}</h2>
    <p>{residents.length} residents</p>
    <ul className="region-offices">{residents.map(([id, room]) => <li key={id}>
      <UmaIdentity save={state.save} id={id} name={name(id)} detail={`Room ${room.room}`} />
      {state.turn.phase === 'night' && plans(id).map(plan => <button key={plan.kind + plan.who.join(':')} className="region-control" type="button"
        onClick={() => visit(plan)}>{plan.who[1] ? 'Visit with ' + name(plan.who[1]) : plan.kind === 'pajamas' ? 'Visit' : plan.kind === 'birthday' ? 'Birthday visit' : 'Anniversary visit'}</button>)}
    </li>)}</ul>
    {open && <div className="region-controls">
      <UmaPicker save={state.save} name={name} value={selected} pick={select} label="Spouse" empty="Choose spouse"
        ids={Object.keys(state.save.love).filter(id => state.save.love[id]?.stage === 'spouse' && regionalActorActive(state, id)).sort(byRelationship(state.save))} />
      <button className="region-control" type="button" disabled={!selected} onClick={() => assign(selected, open)}>Assign room {open}</button>
    </div>}
  </>
}
