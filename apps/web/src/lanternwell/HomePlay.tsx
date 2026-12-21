import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { activeQuarter, bondBonus, dateOf, EMPTY_BOND, freeLot, regionalActionsLeft, regionalPhaseKey, REGION_BUDGETS,
  SEASON_NAMES, LANTERNWELL_COMMAND_VERSION, homeRelationshipTier, homeStoryOptions, personalEndingProgress, isHomeParticipant, storyFor, type CrewJob, type FarmJob, type LanternwellPerson, type HomeVisit } from '@farm/domain'
import { useLanternwellGame } from './GameContext'
import { ResidentHomeStories } from './HomeStoryPlay'
import { calendarHref, DateNights, DatesPicker, datesHref, SparkPanel } from './SocialPlay'
import { areaHref, homeOrigin, personHref, tabHref, withHomeReturn } from './model'

const homeUrl = tabHref('home')
export const homeService = (service: string, farm?: string) => homeUrl + '?service=' + service + (farm ? '&farm=' + farm : '')
const phases = { morning: 'Morning', afternoon: 'Afternoon', night: 'Estate night' }
const workNames: Record<FarmJob, string> = {
  gather: 'Gather ore', plant: 'Plant greens', tend: 'Tend greens', harvest: 'Harvest greens', smelt: 'Smelt iron', cook: 'Cook ration',
}

export function HomeClock({ controls = false }: { controls?: boolean }) {
  const game = useLanternwellGame()
  if (!game) return null
  const { play, rules, send, pending } = game
  const turn = play.home.turn
  const date = dateOf(turn.day)
  const quarter = rules.edition.areas.find(area => area.id === activeQuarter(rules.edition, turn))
  const left = regionalActionsLeft(turn)
  const finish = turn.phase === 'morning' ? 'Run crew shift' : turn.phase === 'afternoon' ? 'Finish pass' : 'Start next day'
  return <div className="lw-clock" data-home-day={turn.day} data-home-phase={turn.phase} data-home-spent={turn.spent}>
    <div><strong>{SEASON_NAMES[date.season]} {date.day}, Year {date.year}</strong>
      <span>{quarter ? quarter.name + ' · ' : ''}{phases[turn.phase]}</span>
      <span>{left} / {REGION_BUDGETS[turn.budget][turn.phase]} {turn.phase === 'night' ? 'visits' : 'actions'} left</span></div>
    {controls && <button type="button" disabled={pending || !!play.home.activeDate || !!play.home.activeStory} onClick={() => void send({ kind: 'home-advance', phase: regionalPhaseKey(turn) })}>{finish}</button>}
  </div>
}

export function HomeLinks({ farm }: { farm?: string }) {
  const game = useLanternwellGame()
  const location = useLocation()
  if (!game) return null
  const from = game.identity ? homeOrigin(location.pathname + location.search, game.rules.edition)?.href : undefined
  return <nav className="lw-action-row" aria-label="Home services">
    <Link to={withHomeReturn(homeService('calendar'), from)}>Calendar</Link>
    <Link to={withHomeReturn(datesHref(), from)}>Dates</Link>
    <Link to={withHomeReturn(homeService('work', farm), from)}>Farm work</Link>
    <Link to={withHomeReturn(homeService('stock', farm), from)}>Stock</Link>
    <Link to={withHomeReturn(homeService('visits'), from)}>Visits</Link>
  </nav>
}

function Calendar() {
  const game = useLanternwellGame()
  const [seasonOffset, setSeasonOffset] = useState(0)
  if (!game) return null
  const { play, rules } = game
  const turn = play.home.turn
  const first = Math.max(1, Math.floor((turn.day - 1) / 30) * 30 + 1 + seasonOffset * 30)
  const month = dateOf(first)
  const followups = game.identity ? rules.edition.campaign?.homeStories?.flatMap(({ actor }) => {
    const options = homeStoryOptions(rules.edition, play.home, actor, true)
    const followup = options.find(option => option.event === 'followup' || option.event === 'household-morning')
    const person = rules.people.get(actor)
    return followup && person ? [{ person, morning: followup.event === 'household-morning' }] : []
  }) ?? [] : []
  return <>
    <HomeClock controls />
    <div className="lw-action-row">
      <button type="button" disabled={first === 1} onClick={() => setSeasonOffset(i => i - 1)}>‹ Season</button>
      <strong>{SEASON_NAMES[month.season]} · Year {month.year}</strong>
      <button type="button" onClick={() => setSeasonOffset(i => i + 1)}>Season ›</button>
    </div>
    <div className="lw-month" aria-label="Calendar days">
      {Array.from({ length: 30 }, (_, index) => {
        const day = first + index
        const dates = Object.values(play.home.dates ?? {}).filter(booking => booking.day === day)
        const vows = Object.values(play.home.bonds).filter(bond => bond.wedding === day).length
        return <div key={day} aria-current={day === turn.day ? 'date' : undefined}>
          <span>{index + 1}</span>{dates.length > 0 && <small>Date night</small>}{vows > 0 && <small>{vows} {vows === 1 ? 'wedding' : 'weddings'}</small>}
        </div>
      })}
    </div>
    <DateNights seasonStart={first} />
    {followups.length > 0 && <section className="lw-board-section" aria-label="Today's follow-ups">
      <h2>Today's follow-ups</h2>
      <div className="lw-action-row">{followups.map(({ person, morning }) =>
        <Link key={person.id} to={personHref(person.id)}>{person.name} · {morning ? 'Morning visit' : 'Next-day visit'}</Link>)}</div>
    </section>}
    {Object.entries(play.home.bonds).some(([, bond]) => bond.wedding !== undefined) &&
      <section className="lw-board-section" aria-label="Wedding bookings">
        <h2>Weddings</h2>
        <div className="lw-game-grid">{Object.entries(play.home.bonds).flatMap(([actor, bond]) => {
          const person = rules.people.get(actor)
          if (!person || bond.wedding === undefined) return []
          const date = dateOf(bond.wedding)
          return <Link key={actor} className="lw-game-card lw-profile-link" to={personHref(actor)}>
            <strong>{person.name}</strong><span>{SEASON_NAMES[date.season]} {date.day}</span>
          </Link>
        })}</div>
      </section>}
    <h2 className="lw-subhead">Today's passes</h2>
    <div className="lw-action-row">{rules.edition.areas.filter(area => area.kind === 'quarter').map(area => (
      <Link key={area.id} to={areaHref(area)}>{area.name}{play.home.farms[area.id]?.shift === turn.day ? ' ✓' : ''}</Link>
    ))}</div>
  </>
}

function FarmWork({ farm }: { farm?: string }) {
  const game = useLanternwellGame()
  const [lot, setLot] = useState('')
  if (!game) return null
  const { rules, play, send, pending } = game
  const home = play.home
  const active = activeQuarter(rules.edition, home.turn)
  const id = farm && Object.hasOwn(home.farms, farm) ? farm : active ?? Object.keys(home.farms)[0]!
  const field = home.farms[id]
  const name = rules.edition.areas.find(a => a.id === id)?.name
  if (!field) return null
  const phase = regionalPhaseKey(home.turn)
  const open = active === id && regionalActionsLeft(home.turn) > 0
  const materials = Object.values(home.lots).filter(choice => choice.farm === id &&
    (choice.item === 'ore' || choice.item === 'greens') && freeLot(choice) > 0)
  const material = materials.find(choice => choice.id === lot) ?? materials[0]
  const jobs: FarmJob[] = ['gather', field.crop ? 'harvest' : 'plant', ...(field.crop && !field.crop.tended ? ['tend' as const] : [])]
  return <>
    <HomeClock controls />
    <h2 className="lw-subhead">{name} farm</h2>
    {active !== id && active && <div className="lw-action-row"><Link to={homeService('work', active)}>Open active farm</Link></div>}
    <p className="lw-note">{field.crop ? field.crop.planted < home.turn.day ? 'Greens ready' : field.crop.tended ? 'Greens tended · Ready tomorrow' : 'Greens growing' : 'Field ready to plant'}</p>
    <div className="lw-action-row">{jobs.map(job => <button key={job} type="button"
      disabled={!open || pending || (job === 'harvest' && (field.crop?.planted ?? Infinity) >= home.turn.day)}
      onClick={() => void send({ kind: 'work', phase, farm: id, job })}>{workNames[job]}</button>)}</div>
    <h2 className="lw-subhead">Workshop and kitchen</h2>
    {!materials.length ? <p className="lw-note">Gather ore or harvest greens to process supplies.</p> : <div className="lw-action-row">
      <label className="lw-field">Source lot<select value={material?.id} onChange={event => setLot(event.target.value)}>
        {materials.map(choice => <option key={choice.id} value={choice.id}>{choice.item} · G{choice.grade} · {freeLot(choice)} free</option>)}
      </select></label>
      {material && <button type="button" disabled={!open || pending} onClick={() =>
        void send({ kind: 'work', phase, farm: id, job: material.item === 'ore' ? 'smelt' : 'cook', lot: material.id })}>
        {material.item === 'ore' ? 'Smelt iron' : 'Cook ration'}</button>}
    </div>}
    <div className="lw-action-row">
      <label className="lw-field">Morning crew<select value={field.crew} disabled={pending}
        onChange={event => void send({ kind: 'crew', farm: id, job: event.target.value as CrewJob })}>
        <option value="gather">Gather G1 ore</option><option value="tend">Tend the crop</option><option value="rest">Rest</option>
      </select></label>
      <span>{field.shift === home.turn.day ? 'Shift recorded today' : 'Shift pending'}</span>
      <Link to={homeService('stock', id)}>Open stock</Link>
    </div>
  </>
}

function Stock({ farm }: { farm?: string }) {
  const game = useLanternwellGame()
  if (!game) return null
  const { play, rules, send, pending } = game
  const stock = Object.values(play.home.lots).filter(lot => (!farm || lot.farm === farm) && lot.quantity > 0)
  return <>
    <div className="lw-action-row">
      {farm && <Link to={homeService('stock')}>All farms</Link>}
      {rules.edition.areas.filter(area => area.kind === 'quarter').map(area =>
        <Link key={area.id} to={homeService('stock', area.id)} aria-current={farm === area.id ? 'page' : undefined}>{area.name}</Link>)}
    </div>
    {!stock.length && <p className="lw-note">The stockroom is empty.</p>}
    <div className="lw-game-grid">{stock.map(lot => <article className="lw-game-card" key={lot.id}>
      <strong>{rules.edition.areas.find(area => area.id === lot.farm)?.name} · {lot.item} G{lot.grade}</strong>
      <span>{freeLot(lot)} free · {lot.reserved} reserved</span>
      <div className="lw-action-row">
        <button type="button" disabled={pending || lot.reserved >= lot.quantity}
          onClick={() => void send({ kind: 'reserve', lot: lot.id, count: lot.reserved + 1 })}>Reserve 1</button>
        <button type="button" disabled={pending || lot.reserved === 0}
          onClick={() => void send({ kind: 'reserve', lot: lot.id, count: lot.reserved - 1 })}>Release 1</button>
      </div>
    </article>)}</div>
  </>
}

export function ResidentVisit({ person }: { person: LanternwellPerson }) {
  const game = useLanternwellGame()
  if (!game) return null
  const { rules, play, send, pending } = game
  const home = play.home
  const bond = Object.hasOwn(home.bonds, person.id) ? home.bonds[person.id]! : EMPTY_BOND
  const phase = regionalPhaseKey(home.turn)
  const night = home.turn.phase === 'night'
  const local = night ? bond.trust > 0 : activeQuarter(rules.edition, home.turn) === person.quarter
  const city = rules.teams.get(person.team)?.city
  const base = !local && city && Object.hasOwn(play.road.opened, city) ? city : undefined
  const available = (local || !!base) && !!regionalActionsLeft(home.turn) && !pending && bond.visited !== phase
  const currentRules = rules.commandVersion >= LANTERNWELL_COMMAND_VERSION
  const story = storyFor(rules.edition, person.id)
  const authoredVisit = !!story && !base
  if (game.identity && !story) return null
  const mealScene = homeStoryOptions(rules.edition, home, person.id, !!game.identity).find(option => option.event === 'visit')?.scene.id
  const tier = game.identity ? homeRelationshipTier(home, person.id) : undefined
  const ending = tier === 'True Love' ? personalEndingProgress(rules.edition, home, person.id) : undefined
  const bonus = bondBonus(bond)
  const actions: { visit: HomeVisit; label: string; available: boolean }[] = [{ visit: 'talk', label: night ? 'Spend a night visit' : 'Visit', available: true }]
  if (authoredVisit) actions.length = 0
  if (person.romance && bond.trust >= 3) {
    if (!bond.romance && (!authoredVisit || !story?.courtship)) actions.push({ visit: 'court', label: 'Ask to court', available: true })
    else if (!currentRules && bond.romance < 10) actions.push({ visit: 'date', label: 'Go on a date', available: true })
    if ((!game.identity || !story?.lifecycle?.proposal) &&
      bond.romance >= 5 && !bond.spouse && bond.wedding === undefined) actions.push({ visit: 'propose', label: 'Book wedding', available: true })
    if ((!game.identity || !story?.lifecycle?.wedding) && bond.wedding !== undefined) {
      actions.push({ visit: 'vows', label: 'Share vows', available: night && home.turn.day >= bond.wedding })
    }
  }
  return <section className="lw-game-card">
    <strong>{person.romance ? 'Relationship' : 'Friendship route'}</strong>
    {tier && <span aria-label="Relationship tier">{tier}</span>}
    {ending && ending !== 'Ready' && <span>{ending === 'Recorded' ? 'Personal ending in Journal' : ending}</span>}
    <span>Friendship {bond.trust}{bond.romance > 0 && ' · Romance ' + bond.romance}{bond.spouse > 0 && ' · Spouse ' + bond.spouse}</span>
    {!currentRules && <span>Next front · +{bonus.hp} HP · +{bonus.guard} opening Guard</span>}
    {bond.wedding !== undefined && <span>Wedding booked for {SEASON_NAMES[dateOf(bond.wedding).season]} {dateOf(bond.wedding).day}</span>}
    {base && <span>Visit booked at the {rules.edition.areas.find(a => a.id === base)?.name} base.</span>}
    <div className="lw-action-row">{actions.map(action => <button key={action.visit} type="button"
      disabled={!available || !action.available || !!home.activeDate || !!home.activeStory}
      onClick={() => void send(currentRules && action.visit === 'talk' ?
        { kind: 'spark-visit', actor: person.id, phase, base } :
        { kind: 'visit', actor: person.id, phase, visit: action.visit, base })}>{action.label}</button>)}</div>
    {story && <ResidentHomeStories actor={person.id} />}
    {currentRules && <SparkPanel person={person} bond={bond} available={available} base={base} authoredVisit={authoredVisit} mealScene={mealScene} />}
  </section>
}

function Visits() {
  const game = useLanternwellGame()
  if (!game) return null
  const { rules, play, send, pending } = game
  const phase = regionalPhaseKey(play.home.turn)
  const sector = activeQuarter(rules.edition, play.home.turn)
  const people = rules.edition.people.filter(person => sector ? person.quarter === sector : (play.home.bonds[person.id]?.trust ?? 0) > 0)
  const homePeople = play.home.turn.phase === 'night' ? people.filter(person => isHomeParticipant(play.home, person.id)) : []
  const followups = Object.values(play.journal).filter(result => result.followup && !result.visited)
  return <>
    <HomeClock controls />
    {play.home.activeDate && <Link className="lw-inline" to={calendarHref}>Continue date</Link>}
    {followups.length > 0 && <section className="lw-game-grid" aria-label="Earned Home stories">
      {followups.map(result => {
        const actor = rules.people.get(result.followup!)
        if (!actor) return null
        const canVisit = sector ? actor.quarter === sector : (play.home.bonds[actor.id]?.trust ?? 0) > 0
        return <div className="lw-game-card" key={result.chapter}><strong>Lost thing · {actor.name}</strong>
          {rules.scripts.get(result.chapter)?.homeThread && <span>{rules.scripts.get(result.chapter)?.homeThread}</span>}
          <button type="button" disabled={!canVisit || !regionalActionsLeft(play.home.turn) || pending || !!play.home.activeStory}
            onClick={() => void send({ kind: 'followup', chapter: result.chapter, phase })}>Deliver at Home</button></div>
      })}
    </section>}
    {homePeople.length > 0 && <section className="lw-board-section" aria-label="Lantern House participants">
      <h2>Lantern House</h2>
      <div className="lw-game-grid">{homePeople.map(person => <Link className="lw-game-card lw-profile-link" key={person.id}
        to={personHref(person.id)}>{person.name}</Link>)}</div>
    </section>}
    {people.length ? <div className="lw-game-grid">{people.filter(person => !homePeople.includes(person)).map(person => <Link className="lw-game-card lw-profile-link" key={person.id}
      to={personHref(person.id)}>{person.name} ›</Link>)}</div> : <p className="lw-note">Meet residents during their daytime passes to open night visits.</p>}
  </>
}

export function HomeService({ service, farm, actor, place }: { service: string; farm?: string; actor?: string; place?: string }) {
  const titles: Record<string, string> = { calendar: 'Home calendar', dates: 'Dates', work: 'Farm work', stock: 'Farm stock', visits: 'Home visits' }
  const game = useLanternwellGame()
  const location = useLocation()
  const origin = game?.identity ? homeOrigin(location.pathname + location.search, game.rules.edition) : undefined
  return <>
    <div className="lw-crumb"><Link to={origin?.href ?? homeUrl}>‹ {origin?.label ?? 'Home map'}</Link></div>
    <header className="lw-title"><h1>{titles[service] ?? 'Home'}</h1></header>
    <HomeLinks farm={farm} />
    {service === 'calendar' && <Calendar />}
    {service === 'dates' && <DatesPicker key={(actor ?? '') + '/' + (place ?? '')} actor={actor} place={place} />}
    {service === 'work' && <FarmWork key={farm ?? 'active'} farm={farm} />}
    {service === 'stock' && <Stock farm={farm} />}
    {service === 'visits' && <Visits />}
  </>
}
